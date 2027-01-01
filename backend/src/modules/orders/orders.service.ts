import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Order } from '../../entities/order.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { OrderItemTopping } from '../../entities/order-item-topping.entity';
import { Payment } from '../../entities/payment.entity';
import { OrderStatusHistory } from '../../entities/order-status-history.entity';
import { Coupon } from '../../entities/coupon.entity';
import { CouponUsage } from '../../entities/coupon-usage.entity';
import { Store } from '../../entities/store.entity';
import { RewardPoint } from '../../entities/reward-point.entity';
import { ProductVariant } from '../../entities/product-variant.entity';
import { Topping } from '../../entities/topping.entity';
import { CartService } from '../cart/cart.service';
import { AddressesModule } from '../addresses/addresses.module';
import { AddressesService } from '../addresses/addresses.service';
import { MomoService } from '../../payment/momo.service';
import { VnpayService } from '../../payment/vnpay.service';
import { VietQRService } from '../../payment/vietqr.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateGuestOrderDto } from './dto/create-guest-order.dto';
import { AddCartItemDto } from '../cart/dto/cart-item.dto';
import {
  DiscountType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RecordStatus,
  RewardPointType
} from '../../common/enums';

const DEFAULT_SHIPPING_FEE = 15000;
const POINTS_PER_10000_VND = 1;

interface PreparedLineItem {
  variantId: number;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  sugarLevel: string | null;
  iceLevel: string | null;
  note: string | null;
  toppings: { toppingId: number; quantity: number; price: number }[];
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem) private readonly orderItemRepo: Repository<OrderItem>,
    @InjectRepository(OrderItemTopping) private readonly orderItemToppingRepo: Repository<OrderItemTopping>,
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(OrderStatusHistory) private readonly historyRepo: Repository<OrderStatusHistory>,
    @InjectRepository(Coupon) private readonly couponRepo: Repository<Coupon>,
    @InjectRepository(CouponUsage) private readonly couponUsageRepo: Repository<CouponUsage>,
    @InjectRepository(Store) private readonly storeRepo: Repository<Store>,
    @InjectRepository(RewardPoint) private readonly rewardPointRepo: Repository<RewardPoint>,
    @InjectRepository(ProductVariant) private readonly variantRepo: Repository<ProductVariant>,
    @InjectRepository(Topping) private readonly toppingRepo: Repository<Topping>,
    private readonly cartService: CartService,
    private readonly addressesService: AddressesService,
    private readonly momoService: MomoService,
    private readonly vnpayService: VnpayService,
    private readonly vietqrService: VietQRService
  ) {}

  async create(userId: number, dto: CreateOrderDto) {
    const cart = await this.cartService.getCart(userId);
    if (!cart.items.length) {
      throw new BadRequestException('Gio hang trong');
    }

    const lineItems: PreparedLineItem[] = cart.items.map((item) => ({
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      sugarLevel: item.sugarLevel,
      iceLevel: item.iceLevel,
      note: item.note,
      toppings: item.toppings.map((t) => ({
        toppingId: t.toppingId,
        quantity: t.quantity,
        price: t.price
      }))
    }));

    let shipping = {
      receiverName: dto.shipReceiverName ?? null,
      phone: dto.shipPhone ?? null,
      province: dto.shipProvince ?? null,
      district: dto.shipDistrict ?? null,
      ward: dto.shipWard ?? null,
      street: dto.shipStreet ?? null,
      addressId: dto.addressId ?? null
    };

    if (dto.addressId) {
      const address = await this.addressesService.findOneForUser(userId, dto.addressId);
      shipping = {
        addressId: address.addressId,
        receiverName: address.receiverName,
        phone: address.phone,
        province: address.province,
        district: address.district,
        ward: address.ward,
        street: address.street
      };
    }

    if (!shipping.receiverName || !shipping.phone || !shipping.street) {
      throw new BadRequestException('Vui long nhap day du thong tin giao hang');
    }

    const subtotal = cart.subtotal;
    let discount = 0;
    let shippingFee = DEFAULT_SHIPPING_FEE;
    let coupon: Coupon | null = null;

    if (dto.couponCode) {
      coupon = await this.validateCoupon(dto.couponCode, subtotal, userId);
      if (coupon.code === 'FREESHIP') {
        shippingFee = 0;
      } else {
        discount = this.calculateDiscount(coupon, subtotal);
      }
    }

    const total = Math.max(0, subtotal - discount + shippingFee);
    const order = await this.saveOrder({
      userId,
      guestName: null,
      guestPhone: null,
      guestEmail: null,
      addressId: shipping.addressId,
      coupon,
      subtotal,
      discount,
      shippingFee,
      total,
      paymentMethod: dto.paymentMethod,
      note: dto.note ?? null,
      shipping: {
        receiverName: shipping.receiverName!,
        phone: shipping.phone!,
        province: shipping.province ?? '',
        district: shipping.district ?? '',
        ward: shipping.ward ?? '',
        street: shipping.street!,
        addressId: shipping.addressId
      },
      lineItems,
      createdBy: userId
    });

    if (coupon) {
      await this.couponUsageRepo.save({
        couponId: coupon.couponId,
        userId,
        orderId: order.orderId
      });
      if (coupon.quantity > 0) {
        coupon.quantity -= 1;
        await this.couponRepo.save(coupon);
      }
    }

    if (order.paymentMethod === PaymentMethod.COD) {
      await this.cartService.clearCart(userId);
    }
    const pointsEarned = await this.awardLoyaltyPoints(userId, order.orderId, total);

    const detail = await this.findOne(userId, order.orderId);
    let checkoutUrl;

    let bankTransferInfo = null;
    if (order.paymentMethod === PaymentMethod.MOMO) {
      const response = await this.momoService.createPayment(order.orderId.toString(), total);
      checkoutUrl = response.checkoutUrl;
    } else if (order.paymentMethod === PaymentMethod.VNPAY) {
      const response = this.vnpayService.createPayment(order.orderId.toString(), total);
      checkoutUrl = response.checkoutUrl;
    } else if (order.paymentMethod === PaymentMethod.BANK_TRANSFER) {
      bankTransferInfo = this.vietqrService.createPayment(order.orderId.toString(), total);
    }

    return { ...detail, pointsEarned, isGuest: false, checkoutUrl, bankTransferInfo };
  }

  async createGuestOrder(dto: CreateGuestOrderDto) {
    if (dto.paymentMethod === PaymentMethod.COD) {
      throw new BadRequestException(
        'Khách vãng lai bắt buộc thanh toán trước (Chuyển khoản QR, MoMo hoặc VNPay)'
      );
    }

    const lineItems = await this.prepareLineItemsFromDto(dto.items);
    const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const shippingFee = DEFAULT_SHIPPING_FEE;
    const total = subtotal + shippingFee;

    const shipping = {
      receiverName: dto.shipReceiverName,
      phone: dto.shipPhone,
      province: dto.shipProvince,
      district: dto.shipDistrict,
      ward: dto.shipWard,
      street: dto.shipStreet,
      addressId: null as number | null
    };

    const order = await this.saveOrder({
      userId: null,
      guestName: dto.shipReceiverName,
      guestPhone: dto.shipPhone,
      guestEmail: dto.guestEmail ?? null,
      addressId: null,
      coupon: null,
      subtotal,
      discount: 0,
      shippingFee,
      total,
      paymentMethod: dto.paymentMethod,
      note: dto.note ?? null,
      shipping,
      lineItems,
      createdBy: null
    });

    const detail = await this.findOrderById(order.orderId);
    let checkoutUrl;

    let bankTransferInfo = null;
    if (order.paymentMethod === PaymentMethod.MOMO) {
      const response = await this.momoService.createPayment(order.orderId.toString(), total);
      checkoutUrl = response.checkoutUrl;
    } else if (order.paymentMethod === PaymentMethod.VNPAY) {
      const response = this.vnpayService.createPayment(order.orderId.toString(), total);
      checkoutUrl = response.checkoutUrl;
    } else if (order.paymentMethod === PaymentMethod.BANK_TRANSFER) {
      bankTransferInfo = this.vietqrService.createPayment(order.orderId.toString(), total);
    }

    return { ...detail, pointsEarned: 0, isGuest: true, checkoutUrl, bankTransferInfo };
  }

  async findGuestOrder(userId: number, role: string, orderCode: string, phone: string) {
    if (!orderCode?.trim() || !phone?.trim()) {
      throw new BadRequestException('Vui long nhap ma don hang va so dien thoai');
    }

    const where: Record<string, unknown> = {
      orderCode: orderCode.trim().toUpperCase(),
      shipPhone: phone.trim()
    };

    if (role !== 'admin') {
      where.userId = userId;
    }

    const order = await this.orderRepo.findOne({ where });

    if (!order) {
      throw new NotFoundException('Khong tim thay don hang');
    }

    const detail = await this.findOrderById(order.orderId, userId);
    return { ...detail, pointsEarned: 0, isGuest: false };
  }

  async findAll(userId: number) {
    const orders = await this.orderRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' }
    });

    return orders.map((o) => this.toSummary(o));
  }

  async findOne(userId: number, orderId: number) {
    const order = await this.orderRepo.findOne({ where: { orderId, userId } });
    if (!order) {
      throw new NotFoundException('Khong tim thay don hang');
    }

    const detail = await this.findOrderById(orderId, userId);
    const pointsEarned = await this.getPointsEarnedForOrder(orderId);
    return { ...detail, pointsEarned, isGuest: false };
  }

  async cancelOrder(userId: number, orderId: number) {
    const order = await this.orderRepo.findOne({ where: { orderId, userId } });
    if (!order) {
      throw new NotFoundException('Khong tim thay don hang');
    }

    const cancellable = [OrderStatus.PENDING, OrderStatus.CONFIRMED].includes(order.orderStatus as OrderStatus);
    if (!cancellable) {
      throw new BadRequestException('Don hang khong the huy o trang thai nay');
    }

    order.orderStatus = OrderStatus.CANCELLED;
    await this.orderRepo.save(order);
    await this.historyRepo.save({
      orderId: order.orderId,
      status: OrderStatus.CANCELLED,
      createdBy: userId
    });

    return { message: 'Da huy don hang', orderId: order.orderId };
  }

  private async saveOrder(params: {
    userId: number | null;
    guestName: string | null;
    guestPhone: string | null;
    guestEmail: string | null;
    addressId: number | null;
    coupon: Coupon | null;
    subtotal: number;
    discount: number;
    shippingFee: number;
    total: number;
    paymentMethod: PaymentMethod;
    note: string | null;
    shipping: {
      receiverName: string;
      phone: string;
      province: string;
      district: string;
      ward: string;
      street: string;
      addressId: number | null;
    };
    lineItems: PreparedLineItem[];
    createdBy: number | null;
  }) {
    const store = await this.storeRepo.findOne({
      where: { status: RecordStatus.ACTIVE },
      order: { storeId: 'ASC' }
    });
    if (!store) {
      throw new BadRequestException('Chua co cua hang hoat dong');
    }

    const orderCode = `CS${Date.now().toString(36).toUpperCase()}`;

    const order = await this.orderRepo.save({
      userId: params.userId,
      guestName: params.guestName,
      guestPhone: params.guestPhone,
      guestEmail: params.guestEmail,
      addressId: params.addressId,
      couponId: params.coupon?.couponId ?? null,
      storeId: store.storeId,
      orderCode,
      subtotal: String(params.subtotal),
      discount: String(params.discount),
      shippingFee: String(params.shippingFee),
      total: String(params.total),
      paymentMethod: params.paymentMethod,
      orderStatus: OrderStatus.PENDING,
      note: params.note,
      shipReceiverName: params.shipping.receiverName,
      shipPhone: params.shipping.phone,
      shipProvince: params.shipping.province,
      shipDistrict: params.shipping.district,
      shipWard: params.shipping.ward,
      shipStreet: params.shipping.street
    });

    for (const item of params.lineItems) {
      const orderItem = await this.orderItemRepo.save({
        orderId: order.orderId,
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice: String(item.unitPrice),
        lineTotal: String(item.lineTotal),
        sugarLevel: item.sugarLevel,
        iceLevel: item.iceLevel,
        note: item.note
      });

      for (const topping of item.toppings) {
        await this.orderItemToppingRepo.save({
          orderItemId: orderItem.orderItemId,
          toppingId: topping.toppingId,
          quantity: topping.quantity,
          price: String(topping.price)
        });
      }
    }

    await this.paymentRepo.save({
      orderId: order.orderId,
      method: params.paymentMethod,
      gateway: params.paymentMethod === PaymentMethod.COD ? null : params.paymentMethod,
      amount: String(params.total),
      status: PaymentStatus.PENDING
    });

    await this.historyRepo.save({
      orderId: order.orderId,
      status: OrderStatus.PENDING,
      createdBy: params.createdBy
    });

    return order;
  }

  private async prepareLineItemsFromDto(items: AddCartItemDto[]): Promise<PreparedLineItem[]> {
    const lineItems: PreparedLineItem[] = [];

    for (const dto of items) {
      const variant = await this.variantRepo.findOne({
        where: { variantId: dto.variantId, status: RecordStatus.ACTIVE }
      });
      if (!variant) {
        throw new NotFoundException(`Khong tim thay bien the ${dto.variantId}`);
      }

      const quantity = dto.quantity ?? 1;
      const toppings: PreparedLineItem['toppings'] = [];
      let toppingsTotal = 0;

      if (dto.toppings?.length) {
        for (const t of dto.toppings) {
          const topping = await this.toppingRepo.findOne({
            where: { toppingId: t.toppingId, status: RecordStatus.ACTIVE }
          });
          if (!topping) {
            throw new BadRequestException(`Topping ${t.toppingId} khong hop le`);
          }
          const toppingQty = t.quantity ?? 1;
          toppingsTotal += Number(topping.price) * toppingQty;
          toppings.push({
            toppingId: topping.toppingId,
            quantity: toppingQty,
            price: Number(topping.price)
          });
        }
      }

      const unitPrice = Number(variant.price);
      const lineTotal = (unitPrice + toppingsTotal / quantity) * quantity;

      lineItems.push({
        variantId: variant.variantId,
        quantity,
        unitPrice,
        lineTotal,
        sugarLevel: dto.sugarLevel ?? null,
        iceLevel: dto.iceLevel ?? null,
        note: dto.note ?? null,
        toppings
      });
    }

    return lineItems;
  }

  private async awardLoyaltyPoints(userId: number, orderId: number, total: number) {
    const points = Math.floor(total / 10000) * POINTS_PER_10000_VND;
    if (points <= 0) {
      return 0;
    }

    await this.rewardPointRepo.save({
      userId,
      orderId,
      point: points,
      type: RewardPointType.EARN
    });

    return points;
  }

  private async getPointsEarnedForOrder(orderId: number) {
    const record = await this.rewardPointRepo.findOne({
      where: { orderId, type: RewardPointType.EARN }
    });
    return record?.point ?? 0;
  }

  private async findOrderById(orderId: number, userId?: number | null) {
    const order = await this.orderRepo.findOne({
      where: userId === undefined || userId === null ? { orderId } : { orderId, userId }
    });
    if (!order) {
      throw new NotFoundException('Khong tim thay don hang');
    }

    const items = await this.orderItemRepo.find({
      where: { orderId },
      relations: ['variant', 'variant.product']
    });
    const enrichedItems = [];

    for (const item of items) {
      const toppings = await this.orderItemToppingRepo.find({
        where: { orderItemId: item.orderItemId },
        relations: ['topping']
      });
      enrichedItems.push({
        orderItemId: item.orderItemId,
        variantId: item.variantId,
        productName: item.variant?.product?.name ?? `Món #${item.variantId}`,
        size: item.variant?.size ?? '',
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
        sugarLevel: item.sugarLevel,
        iceLevel: item.iceLevel,
        note: item.note,
        toppings: toppings.map((t) => ({
          toppingId: t.toppingId,
          name: t.topping?.name ?? `Topping #${t.toppingId}`,
          quantity: t.quantity,
          price: Number(t.price)
        }))
      });
    }

    const payment = await this.paymentRepo.findOne({ where: { orderId } });
    const histories = await this.historyRepo.find({
      where: { orderId },
      order: { createdAt: 'ASC' }
    });

    return {
      ...this.toSummary(order),
      items: enrichedItems,
      payment: payment
        ? {
            paymentId: payment.paymentId,
            method: payment.method,
            gateway: payment.gateway,
            amount: Number(payment.amount),
            status: payment.status,
            paidAt: payment.paidAt
          }
        : null,
      statusHistories: histories.map((h) => ({
        status: h.status,
        createdAt: h.createdAt
      }))
    };
  }

  private toSummary(order: Order) {
    return {
      orderId: order.orderId,
      orderCode: order.orderCode,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      shippingFee: Number(order.shippingFee),
      total: Number(order.total),
      paymentMethod: order.paymentMethod,
      orderStatus: order.orderStatus,
      note: order.note,
      shipReceiverName: order.shipReceiverName,
      shipPhone: order.shipPhone,
      shipProvince: order.shipProvince,
      shipDistrict: order.shipDistrict,
      shipWard: order.shipWard,
      shipStreet: order.shipStreet,
      createdAt: order.createdAt
    };
  }

  async previewCoupon(userId: number, code: string, subtotal: number) {
    if (!code?.trim()) {
      throw new BadRequestException('Vui lòng nhập mã giảm giá');
    }
    const coupon = await this.validateCoupon(code.trim(), subtotal, userId);
    const isFreeship = coupon.code.toUpperCase() === 'FREESHIP';
    const shippingFee = isFreeship ? 0 : DEFAULT_SHIPPING_FEE;
    const discount = isFreeship ? 0 : this.calculateDiscount(coupon, subtotal);

    return {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      isFreeship,
      discount,
      shippingFee,
      message: isFreeship
        ? 'Áp dụng thành công: Miễn phí giao hàng!'
        : `Áp dụng thành công: Giảm ${discount.toLocaleString('vi-VN')}đ!`
    };
  }

  private async validateCoupon(code: string, subtotal: number, userId: number) {
    const coupon = await this.couponRepo.findOne({
      where: { code: code.toUpperCase(), status: RecordStatus.ACTIVE }
    });

    if (!coupon) {
      throw new BadRequestException('Ma giam gia khong hop le');
    }

    const now = new Date();
    if (now < coupon.startDate || now > coupon.endDate) {
      throw new BadRequestException('Ma giam gia da het han');
    }

    if (Number(coupon.minOrder) > subtotal) {
      throw new BadRequestException(
        `Don hang toi thieu ${Number(coupon.minOrder).toLocaleString('vi-VN')}d`
      );
    }

    if (coupon.quantity <= 0) {
      throw new BadRequestException('Ma giam gia da het luot su dung');
    }

    const used = await this.couponUsageRepo.findOne({
      where: { couponId: coupon.couponId, userId }
    });
    if (used) {
      throw new BadRequestException('Ban da su dung ma giam gia nay');
    }

    return coupon;
  }

  private calculateDiscount(coupon: Coupon, subtotal: number) {
    if (coupon.discountType === DiscountType.PERCENT) {
      let discount = (subtotal * Number(coupon.discountValue)) / 100;
      if (coupon.maxDiscount) {
        discount = Math.min(discount, Number(coupon.maxDiscount));
      }
      return discount;
    }
    return Number(coupon.discountValue);
  }
}
