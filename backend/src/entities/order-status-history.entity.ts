import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { OrderStatus } from '../common/enums';
import { Order } from './order.entity';
import { User } from './user.entity';

@Entity('order_status_histories')
export class OrderStatusHistory {
  @PrimaryGeneratedColumn({ name: 'history_id' })
  historyId!: number;

  @Column({ name: 'order_id' })
  orderId!: number;

  @Column({ type: 'enum', enum: OrderStatus })
  status!: OrderStatus;

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdBy!: number | null;

  @Column({ type: 'text', nullable: true })
  note!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order!: Order;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator!: User | null;
}
