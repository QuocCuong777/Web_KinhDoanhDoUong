import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShoppingCart } from '../../entities/shopping-cart.entity';
import { CartItem } from '../../entities/cart-item.entity';
import { CartItemTopping } from '../../entities/cart-item-topping.entity';
import { ProductVariant } from '../../entities/product-variant.entity';
import { Topping } from '../../entities/topping.entity';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ShoppingCart,
      CartItem,
      CartItemTopping,
      ProductVariant,
      Topping
    ])
  ],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService]
})
export class CartModule {}
