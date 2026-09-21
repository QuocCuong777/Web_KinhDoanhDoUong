import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MomoService } from './momo.service';
import { VnpayService } from './vnpay.service';
import { VietQRService } from './vietqr.service';
import { PaymentController } from './payment.controller';
import { Payment } from '../entities/payment.entity';
import { Order } from '../entities/order.entity';
import { OrderStatusHistory } from '../entities/order-status-history.entity';
import { CartModule } from '../modules/cart/cart.module';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Order, OrderStatusHistory]), CartModule],
  controllers: [PaymentController],
  providers: [MomoService, VnpayService, VietQRService],
  exports: [MomoService, VnpayService, VietQRService]
})
export class PaymentModule {}
