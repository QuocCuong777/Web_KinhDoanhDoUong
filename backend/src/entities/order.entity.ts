import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm';
import { OrderStatus, PaymentMethod } from '../common/enums';
import { User } from './user.entity';
import { Address } from './address.entity';
import { Coupon } from './coupon.entity';
import { Store } from './store.entity';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn({ name: 'order_id' })
  orderId!: number;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId!: number | null;

  @Column({ name: 'guest_name', type: 'varchar', length: 150, nullable: true })
  guestName!: string | null;

  @Column({ name: 'guest_phone', type: 'varchar', length: 20, nullable: true })
  guestPhone!: string | null;

  @Column({ name: 'guest_email', type: 'varchar', length: 150, nullable: true })
  guestEmail!: string | null;

  @Column({ name: 'address_id', type: 'int', nullable: true })
  addressId!: number | null;

  @Column({ name: 'coupon_id', type: 'int', nullable: true })
  couponId!: number | null;

  @Column({ name: 'store_id' })
  storeId!: number;

  @Column({ name: 'order_code', length: 30, unique: true })
  orderCode!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  discount!: string;

  @Column({ name: 'shipping_fee', type: 'decimal', precision: 12, scale: 2, default: 0 })
  shippingFee!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  total!: string;

  @Column({ name: 'payment_method', type: 'enum', enum: PaymentMethod })
  paymentMethod!: PaymentMethod;

  @Column({ name: 'order_status', type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  orderStatus!: OrderStatus;

  @Column({ type: 'text', nullable: true })
  note!: string | null;

  @Column({ name: 'ship_receiver_name', type: 'varchar', length: 150, nullable: true })
  shipReceiverName!: string | null;

  @Column({ name: 'ship_phone', type: 'varchar', length: 20, nullable: true })
  shipPhone!: string | null;

  @Column({ name: 'ship_province', type: 'varchar', length: 100, nullable: true })
  shipProvince!: string | null;

  @Column({ name: 'ship_district', type: 'varchar', length: 100, nullable: true })
  shipDistrict!: string | null;

  @Column({ name: 'ship_ward', type: 'varchar', length: 100, nullable: true })
  shipWard!: string | null;

  @Column({ name: 'ship_street', type: 'varchar', length: 255, nullable: true })
  shipStreet!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;

  @ManyToOne(() => Address, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'address_id' })
  address!: Address | null;

  @ManyToOne(() => Coupon, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'coupon_id' })
  coupon!: Coupon | null;

  @ManyToOne(() => Store, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'store_id' })
  store!: Store;
}
