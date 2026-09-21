import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { RecordStatus } from '../common/enums';

@Entity('stores')
export class Store {
  @PrimaryGeneratedColumn({ name: 'store_id' })
  storeId!: number;

  @Column({ name: 'store_name', length: 200 })
  storeName!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone!: string | null;

  @Column({ type: 'text', nullable: true })
  address!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude!: string | null;

  @Column({ type: 'enum', enum: RecordStatus, default: RecordStatus.ACTIVE })
  status!: RecordStatus;
}
