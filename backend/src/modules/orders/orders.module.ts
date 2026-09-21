import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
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
import { CartModule } from '../cart/cart.module';
import { AddressesModule } from '../addresses/addresses.module';
import { PaymentModule } from '../../payment/payment.module';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      OrderItemTopping,
      Payment,
      OrderStatusHistory,
      Coupon,
      CouponUsage,
      Store,
      RewardPoint,
      ProductVariant,
      Topping
    ]),
    CartModule,
    AddressesModule,
    PaymentModule
  ],
  controllers: [OrdersController],
  providers: [OrdersService]
})
export class OrdersModule {}
