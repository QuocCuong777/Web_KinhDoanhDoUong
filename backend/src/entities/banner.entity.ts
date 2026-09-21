import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { RecordStatus } from '../common/enums';

@Entity('banners')
export class Banner {
  @PrimaryGeneratedColumn({ name: 'banner_id' })
  bannerId!: number;

  @Column({ length: 500 })
  image!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  title!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  link!: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder!: number;

  @Column({ name: 'start_date', type: 'datetime', nullable: true })
  startDate!: Date | null;

  @Column({ name: 'end_date', type: 'datetime', nullable: true })
  endDate!: Date | null;

  @Column({ type: 'enum', enum: RecordStatus, default: RecordStatus.ACTIVE })
  status!: RecordStatus;
}
