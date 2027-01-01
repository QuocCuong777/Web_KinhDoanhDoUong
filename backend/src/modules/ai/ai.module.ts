import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../../entities/product.entity';
import { ProductVariant } from '../../entities/product-variant.entity';
import { Category } from '../../entities/category.entity';
import { Topping } from '../../entities/topping.entity';
import { Coupon } from '../../entities/coupon.entity';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [TypeOrmModule.forFeature([Product, ProductVariant, Category, Topping, Coupon])],
  controllers: [AiController],
  providers: [AiService]
})
export class AiModule {}
