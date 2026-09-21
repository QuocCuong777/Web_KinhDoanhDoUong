import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CartItem } from './cart-item.entity';
import { Topping } from './topping.entity';

@Entity('cart_item_toppings')
export class CartItemTopping {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'cart_item_id' })
  cartItemId!: number;

  @Column({ name: 'topping_id' })
  toppingId!: number;

  @Column({ type: 'int', default: 1 })
  quantity!: number;

  @ManyToOne(() => CartItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cart_item_id' })
  cartItem!: CartItem;

  @ManyToOne(() => Topping, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'topping_id' })
  topping!: Topping;
}
