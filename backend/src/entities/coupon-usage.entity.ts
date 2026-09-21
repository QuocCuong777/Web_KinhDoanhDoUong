import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Coupon } from './coupon.entity';
import { User } from './user.entity';
import { Order } from './order.entity';

@Entity('coupon_usages')
export class CouponUsage {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'coupon_id' })
  couponId!: number;

  @Column({ name: 'user_id' })
  userId!: number;

  @Column({ name: 'order_id' })
  orderId!: number;

  @CreateDateColumn({ name: 'used_at' })
  usedAt!: Date;

  @ManyToOne(() => Coupon, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'coupon_id' })
  coupon!: Coupon;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order!: Order;
}
