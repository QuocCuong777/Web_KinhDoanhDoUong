import {
  BadRequestException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { ShoppingCart } from '../../entities/shopping-cart.entity';
import { CartItem } from '../../entities/cart-item.entity';
import { CartItemTopping } from '../../entities/cart-item-topping.entity';
import { ProductVariant } from '../../entities/product-variant.entity';
import { Topping } from '../../entities/topping.entity';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart-item.dto';
import { RecordStatus } from '../../common/enums';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(ShoppingCart) private readonly cartRepo: Repository<ShoppingCart>,
    @InjectRepository(CartItem) private readonly cartItemRepo: Repository<CartItem>,
    @InjectRepository(CartItemTopping) private readonly cartItemToppingRepo: Repository<CartItemTopping>,
    @InjectRepository(ProductVariant) private readonly variantRepo: Repository<ProductVariant>,
    @InjectRepository(Topping) private readonly toppingRepo: Repository<Topping>
  ) {}

  async getCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);
    return this.buildCartResponse(cart.cartId);
  }

  async addItem(userId: number, dto: AddCartItemDto) {
    const cart = await this.getOrCreateCart(userId);
    await this.ensureVariantActive(dto.variantId);

    if (dto.toppings?.length) {
      await this.validateToppings(dto.toppings.map((t) => t.toppingId));
    }

    const existingItems = await this.cartItemRepo.find({
      where: {
        cartId: cart.cartId,
        variantId: dto.variantId,
        sugarLevel: dto.sugarLevel ?? IsNull(),
        iceLevel: dto.iceLevel ?? IsNull(),
        note: dto.note ?? IsNull()
      }
    });

    let matchedItem: CartItem | null = null;
    const newToppingIds = dto.toppings?.map(t => t.toppingId).sort() || [];

    for (const ei of existingItems) {
      const existingToppings = await this.cartItemToppingRepo.find({
        where: { cartItemId: ei.cartItemId }
      });
      const existingToppingIds = existingToppings.map(t => t.toppingId).sort();
      
      if (newToppingIds.length === existingToppingIds.length) {
        const isSame = newToppingIds.every((val, index) => val === existingToppingIds[index]);
        if (isSame) {
          matchedItem = ei;
          break;
        }
      }
    }

    if (matchedItem) {
      matchedItem.quantity += (dto.quantity ?? 1);
      await this.cartItemRepo.save(matchedItem);
    } else {
      const item = await this.cartItemRepo.save({
        cartId: cart.cartId,
        variantId: dto.variantId,
        quantity: dto.quantity ?? 1,
        sugarLevel: dto.sugarLevel ?? null,
        iceLevel: dto.iceLevel ?? null,
        note: dto.note ?? null
      });

      if (dto.toppings?.length) {
        for (const topping of dto.toppings) {
          await this.cartItemToppingRepo.save({
            cartItemId: item.cartItemId,
            toppingId: topping.toppingId,
            quantity: topping.quantity ?? 1
          });
        }
      }
    }

    return this.buildCartResponse(cart.cartId);
  }

  async updateItem(userId: number, cartItemId: number, dto: UpdateCartItemDto) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.cartItemRepo.findOne({
      where: { cartItemId, cartId: cart.cartId }
    });

    if (!item) {
      throw new NotFoundException('Khong tim thay mon trong gio hang');
    }

    if (dto.quantity !== undefined) item.quantity = dto.quantity;
    if (dto.sugarLevel !== undefined) item.sugarLevel = dto.sugarLevel;
    if (dto.iceLevel !== undefined) item.iceLevel = dto.iceLevel;
    if (dto.note !== undefined) item.note = dto.note;
    await this.cartItemRepo.save(item);

    if (dto.toppings !== undefined) {
      await this.cartItemToppingRepo.delete({ cartItemId });
      if (dto.toppings.length > 0) {
        await this.validateToppings(dto.toppings.map((t) => t.toppingId));
        for (const topping of dto.toppings) {
          await this.cartItemToppingRepo.save({
            cartItemId,
            toppingId: topping.toppingId,
            quantity: topping.quantity ?? 1
          });
        }
      }
    }

    return this.buildCartResponse(cart.cartId);
  }

  async removeItem(userId: number, cartItemId: number) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.cartItemRepo.findOne({
      where: { cartItemId, cartId: cart.cartId }
    });

    if (!item) {
      throw new NotFoundException('Khong tim thay mon trong gio hang');
    }

    await this.cartItemRepo.delete({ cartItemId });
    return this.buildCartResponse(cart.cartId);
  }

  async clearCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);
    const items = await this.cartItemRepo.find({ where: { cartId: cart.cartId } });
    for (const item of items) {
      await this.cartItemToppingRepo.delete({ cartItemId: item.cartItemId });
    }
    await this.cartItemRepo.delete({ cartId: cart.cartId });
    return { cartId: cart.cartId, items: [], subtotal: 0 };
  }

  private async getOrCreateCart(userId: number) {
    let cart = await this.cartRepo.findOne({ where: { userId } });
    if (!cart) {
      cart = await this.cartRepo.save({ userId });
    }
    return cart;
  }

  private async buildCartResponse(cartId: number) {
    const items = await this.cartItemRepo.find({ where: { cartId } });
    let subtotal = 0;

    const enrichedItems = [];
    for (const item of items) {
      const variant = await this.variantRepo.findOne({
        where: { variantId: item.variantId },
        relations: ['product']
      });

      if (!variant) continue;

      const cartToppings = await this.cartItemToppingRepo.find({
        where: { cartItemId: item.cartItemId }
      });

      let toppingsTotal = 0;
      const toppings = [];
      for (const ct of cartToppings) {
        const topping = await this.toppingRepo.findOne({ where: { toppingId: ct.toppingId } });
        if (!topping) continue;
        const linePrice = Number(topping.price) * ct.quantity;
        toppingsTotal += linePrice;
        toppings.push({
          toppingId: topping.toppingId,
          name: topping.name,
          price: Number(topping.price),
          quantity: ct.quantity
        });
      }

      const unitPrice = Number(variant.price);
      const lineTotal = (unitPrice + toppingsTotal / item.quantity) * item.quantity;
      subtotal += lineTotal;

      enrichedItems.push({
        cartItemId: item.cartItemId,
        variantId: variant.variantId,
        productId: variant.productId,
        productName: variant.product?.name ?? '',
        thumbnail: variant.product?.thumbnail ?? null,
        size: variant.size,
        unitPrice,
        quantity: item.quantity,
        sugarLevel: item.sugarLevel,
        iceLevel: item.iceLevel,
        note: item.note,
        toppings,
        lineTotal
      });
    }

    return {
      cartId,
      items: enrichedItems,
      subtotal
    };
  }

  private async ensureVariantActive(variantId: number) {
    const variant = await this.variantRepo.findOne({
      where: { variantId, status: RecordStatus.ACTIVE }
    });
    if (!variant) {
      throw new NotFoundException('Khong tim thay bien the san pham');
    }
  }

  private async validateToppings(toppingIds: number[]) {
    for (const toppingId of toppingIds) {
      const topping = await this.toppingRepo.findOne({
        where: { toppingId, status: RecordStatus.ACTIVE }
      });
      if (!topping) {
        throw new BadRequestException(`Topping ${toppingId} khong hop le`);
      }
    }
  }
}
