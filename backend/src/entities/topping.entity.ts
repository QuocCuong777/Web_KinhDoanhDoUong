import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { RecordStatus } from '../common/enums';

@Entity('toppings')
export class Topping {
  @PrimaryGeneratedColumn({ name: 'topping_id' })
  toppingId!: number;

  @Column({ length: 150 })
  name!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  price!: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  image!: string | null;

  @Column({ type: 'enum', enum: RecordStatus, default: RecordStatus.ACTIVE })
  status!: RecordStatus;
}
