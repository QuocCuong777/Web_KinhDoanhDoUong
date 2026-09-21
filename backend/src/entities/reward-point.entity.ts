import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { RewardPointType } from '../common/enums';
import { User } from './user.entity';
import { Order } from './order.entity';

@Entity('reward_points')
export class RewardPoint {
  @PrimaryGeneratedColumn({ name: 'point_id' })
  pointId!: number;

  @Column({ name: 'user_id' })
  userId!: number;

  @Column({ name: 'order_id', type: 'int', nullable: true })
  orderId!: number | null;

  @Column({ type: 'int' })
  point!: number;

  @Column({ type: 'enum', enum: RewardPointType })
  type!: RewardPointType;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_id' })
  order!: Order | null;
}
