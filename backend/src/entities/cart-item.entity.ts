import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ShoppingCart } from './shopping-cart.entity';
import { ProductVariant } from './product-variant.entity';

@Entity('cart_items')
export class CartItem {
  @PrimaryGeneratedColumn({ name: 'cart_item_id' })
  cartItemId!: number;

  @Column({ name: 'cart_id' })
  cartId!: number;

  @Column({ name: 'variant_id' })
  variantId!: number;

  @Column({ type: 'int', default: 1 })
  quantity!: number;

  @Column({ name: 'sugar_level', type: 'varchar', length: 20, nullable: true })
  sugarLevel!: string | null;

  @Column({ name: 'ice_level', type: 'varchar', length: 20, nullable: true })
  iceLevel!: string | null;

  @Column({ type: 'text', nullable: true })
  note!: string | null;

  @ManyToOne(() => ShoppingCart, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cart_id' })
  cart!: ShoppingCart;

  @ManyToOne(() => ProductVariant, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'variant_id' })
  variant!: ProductVariant;
}
