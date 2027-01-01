import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../../entities/order.entity';
import { Payment } from '../../entities/payment.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { OrderItemTopping } from '../../entities/order-item-topping.entity';
import { Product } from '../../entities/product.entity';
import { ProductVariant } from '../../entities/product-variant.entity';
import { Topping } from '../../entities/topping.entity';
import { ProductTopping } from '../../entities/product-topping.entity';
import { Category } from '../../entities/category.entity';
import { User } from '../../entities/user.entity';
import { Role } from '../../entities/role.entity';
import { OrderStatusHistory } from '../../entities/order-status-history.entity';
import { Coupon } from '../../entities/coupon.entity';
import { Inventory } from '../../entities/inventory.entity';
import { InventoryTransaction } from '../../entities/inventory-transaction.entity';
import { Banner } from '../../entities/banner.entity';
import { Review } from '../../entities/review.entity';
import { Store } from '../../entities/store.entity';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      Payment,
      OrderItem,
      OrderItemTopping,
      Product,
      ProductVariant,
      Topping,
      ProductTopping,
      Category,
      User,
      Role,
      OrderStatusHistory,
      Coupon,
      Inventory,
      InventoryTransaction,
      Banner,
      Review,
      Store
    ])
  ],
  controllers: [AdminController],
  providers: [AdminService, JwtAuthGuard, RolesGuard],
  exports: [AdminService]
})
export class AdminModule {}

