import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm';
import { User } from './user.entity';

@Entity('addresses')
export class Address {
  @PrimaryGeneratedColumn({ name: 'address_id' })
  addressId!: number;

  @Column({ name: 'user_id' })
  userId!: number;

  @Column({ name: 'receiver_name', length: 150 })
  receiverName!: string;

  @Column({ length: 20 })
  phone!: string;

  @Column({ length: 100 })
  province!: string;

  @Column({ length: 100 })
  district!: string;

  @Column({ length: 100 })
  ward!: string;

  @Column({ length: 255 })
  street!: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude!: string | null;

  @Column({ name: 'is_default', default: false })
  isDefault!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;
}
