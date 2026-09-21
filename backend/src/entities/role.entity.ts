import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn({ name: 'role_id' })
  roleId!: number;

  @Column({ name: 'role_name', length: 50, unique: true })
  roleName!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;
}
