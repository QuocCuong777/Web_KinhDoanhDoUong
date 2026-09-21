import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { ProductVariant } from './product-variant.entity';

@Entity('inventory')
export class Inventory {
  @PrimaryGeneratedColumn({ name: 'inventory_id' })
  inventoryId!: number;

  @Column({ name: 'variant_id', unique: true })
  variantId!: number;

  @Column({ type: 'int', default: 0 })
  quantity!: number;

  @Column({ name: 'min_quantity', type: 'int', default: 10 })
  minQuantity!: number;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => ProductVariant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'variant_id' })
  variant!: ProductVariant;
}
