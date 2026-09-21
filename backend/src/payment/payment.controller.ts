import { Controller, Get, Post, Query, Body, Res, Param, NotFoundException, BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import { MomoService } from './momo.service';
import { VnpayService } from './vnpay.service';
import { VietQRService } from './vietqr.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Payment } from '../entities/payment.entity';
import { Order } from '../entities/order.entity';
import { OrderStatusHistory } from '../entities/order-status-history.entity';
import { Repository } from 'typeorm';
import { PaymentStatus, OrderStatus } from '../common/enums';
import { CartService } from '../modules/cart/cart.service';

@Controller('payment')
export class PaymentController {
  constructor(
    private readonly momoService: MomoService,
    private readonly vnpayService: VnpayService,
    private readonly vietqrService: VietQRService,
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderStatusHistory) private readonly historyRepo: Repository<OrderStatusHistory>,
    private readonly cartService: CartService
  ) {}

  @Get('vnpay-callback')
  async vnpayCallback(@Query() query: any, @Res() res: Response) {
    const result = this.vnpayService.verifyCallback(query);
    if (result.verified && result.isSuccess && result.orderId) {
      await this.updatePaymentStatus(result.orderId, 'vnpay');
    }
    const frontendUrl = process.env.VNPAY_FRONTEND_RETURN_URL || 'http://localhost:3000/checkout/payment-result';
    res.redirect(`${frontendUrl}?method=vnpay&success=${result.isSuccess ? 'true' : 'false'}&orderId=${result.orderId || ''}`);
  }

  @Post('momo-callback')
  async momoCallback(@Body() body: any, @Res() res: Response) {
    const result = this.momoService.verifyCallback(body);
    if (result.verified && result.isSuccess && result.orderId) {
      await this.updatePaymentStatus(result.orderId, 'momo');
    }
    res.status(204).send();
  }

  @Get('momo-return')
  momoReturn(@Query() query: any, @Res() res: Response) {
    const result = this.momoService.verifyCallback(query);
    const returnUrl = process.env.MOMO_RETURN_URL || 'http://localhost:3000/checkout/payment-result';
    res.redirect(`${returnUrl}?method=momo&success=${result.isSuccess ? 'true' : 'false'}&orderId=${result.orderId || ''}`);
  }

  /**
   * Lấy QR code chuyển khoản cho một đơn hàng đang chờ thanh toán.
   */
  @Get('bank-transfer/qr/:orderId')
  async getBankTransferQR(@Param('orderId') orderId: string) {
    const id = Number(orderId);
    if (isNaN(id)) throw new BadRequestException('orderId không hợp lệ');

    const order = await this.orderRepo.findOne({ where: { orderId: id } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const payment = await this.paymentRepo.findOne({ where: { orderId: id } });
    if (!payment) throw new NotFoundException('Không tìm thấy thông tin thanh toán');

    if (payment.status === PaymentStatus.PAID) {
      return { alreadyPaid: true, message: 'Đơn hàng đã được thanh toán' };
    }

    const qrInfo = this.vietqrService.createPayment(order.orderId.toString(), Number(payment.amount));
    return { alreadyPaid: false, ...qrInfo };
  }

  /**
   * Admin/Staff xác nhận đã nhận tiền chuyển khoản.
   */
  @Post('bank-transfer/confirm')
  async confirmBankTransfer(@Body() body: { orderId: number; transactionCode?: string }) {
    const { orderId, transactionCode } = body;
    if (!orderId) throw new BadRequestException('Thiếu orderId');

    const payment = await this.paymentRepo.findOne({ where: { orderId } });
    if (!payment) throw new NotFoundException('Không tìm thấy thông tin thanh toán');

    if (payment.status === PaymentStatus.PAID) {
      return { message: 'Đơn hàng đã được xác nhận thanh toán trước đó' };
    }

    payment.status = PaymentStatus.PAID;
    payment.paidAt = new Date();
    if (transactionCode) {
      payment.transactionCode = transactionCode;
    }
    await this.paymentRepo.save(payment);

    const order = await this.orderRepo.findOne({ where: { orderId } });
    if (order && order.orderStatus === OrderStatus.PENDING) {
      order.orderStatus = OrderStatus.CONFIRMED;
      await this.orderRepo.save(order);

      await this.historyRepo.save({
        orderId: order.orderId,
        status: OrderStatus.CONFIRMED,
        createdBy: null
      });

      if (order.userId) {
        await this.cartService.clearCart(order.userId);
      }
    }

    return { message: 'Xác nhận thanh toán chuyển khoản thành công', orderId };
  }

  private async updatePaymentStatus(orderCodeOrId: string, gateway: string) {
    try {
      const orderId = Number(orderCodeOrId);
      if (isNaN(orderId)) return;

      const payment = await this.paymentRepo.findOne({ where: { orderId } });
      if (payment && payment.status === PaymentStatus.PENDING) {
        payment.status = PaymentStatus.PAID;
        payment.paidAt = new Date();
        await this.paymentRepo.save(payment);

        const order = await this.orderRepo.findOne({ where: { orderId } });
        if (order) {
          order.orderStatus = OrderStatus.CONFIRMED;
          await this.orderRepo.save(order);

          await this.historyRepo.save({
            orderId: order.orderId,
            status: OrderStatus.CONFIRMED,
            createdBy: null
          });
          
          if (order.userId) {
            await this.cartService.clearCart(order.userId);
          }
        }
      }
    } catch (err) {
      console.error(`Error updating payment status for ${gateway}`, err);
    }
  }
}

