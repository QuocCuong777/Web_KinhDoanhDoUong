import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { DiscountType, RecordStatus } from '../common/enums';

@Entity('coupons')
export class Coupon {
  @PrimaryGeneratedColumn({ name: 'coupon_id' })
  couponId!: number;

  @Column({ length: 50, unique: true })
  code!: string;

  @Column({ name: 'discount_type', type: 'enum', enum: DiscountType })
  discountType!: DiscountType;

  @Column({ name: 'discount_value', type: 'decimal', precision: 12, scale: 2 })
  discountValue!: string;

  @Column({ name: 'min_order', type: 'decimal', precision: 12, scale: 2, default: 0 })
  minOrder!: string;

  @Column({ name: 'max_discount', type: 'decimal', precision: 12, scale: 2, nullable: true })
  maxDiscount!: string | null;

  @Column({ type: 'int', default: 0 })
  quantity!: number;

  @Column({ name: 'start_date', type: 'datetime' })
  startDate!: Date;

  @Column({ name: 'end_date', type: 'datetime' })
  endDate!: Date;

  @Column({ type: 'enum', enum: RecordStatus, default: RecordStatus.ACTIVE })
  status!: RecordStatus;
}
