import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { OrderItem } from './order-item.entity';
import { Topping } from './topping.entity';

@Entity('order_item_toppings')
export class OrderItemTopping {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'order_item_id' })
  orderItemId!: number;

  @Column({ name: 'topping_id' })
  toppingId!: number;

  @Column({ type: 'int', default: 1 })
  quantity!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price!: string;

  @ManyToOne(() => OrderItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_item_id' })
  orderItem!: OrderItem;

  @ManyToOne(() => Topping, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'topping_id' })
  topping!: Topping;
}
