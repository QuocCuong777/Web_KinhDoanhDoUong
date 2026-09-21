import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { RecordStatus } from '../common/enums';
import { Product } from './product.entity';

@Entity('product_variants')
export class ProductVariant {
  @PrimaryGeneratedColumn({ name: 'variant_id' })
  variantId!: number;

  @Column({ name: 'product_id' })
  productId!: number;

  @Column({ length: 20 })
  size!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price!: string;

  @Column({ name: 'cost_price', type: 'decimal', precision: 12, scale: 2, default: 0 })
  costPrice!: string;

  @Column({ length: 50, unique: true })
  sku!: string;

  @Column({ type: 'enum', enum: RecordStatus, default: RecordStatus.ACTIVE })
  status!: RecordStatus;

  @Column({ type: 'decimal', precision: 8, scale: 2, nullable: true })
  weight!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  barcode!: string | null;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product!: Product;
}
