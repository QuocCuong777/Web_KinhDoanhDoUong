import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { InventoryTransactionType } from '../common/enums';
import { ProductVariant } from './product-variant.entity';

@Entity('inventory_transactions')
export class InventoryTransaction {
  @PrimaryGeneratedColumn({ name: 'transaction_id' })
  transactionId!: number;

  @Column({ name: 'variant_id' })
  variantId!: number;

  @Column({ type: 'enum', enum: InventoryTransactionType })
  type!: InventoryTransactionType;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reason!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => ProductVariant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'variant_id' })
  variant!: ProductVariant;
}
