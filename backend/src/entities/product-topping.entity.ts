import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Product } from './product.entity';
import { Topping } from './topping.entity';

@Entity('product_toppings')
@Unique(['productId', 'toppingId'])
export class ProductTopping {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'product_id' })
  productId!: number;

  @Column({ name: 'topping_id' })
  toppingId!: number;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product!: Product;

  @ManyToOne(() => Topping, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'topping_id' })
  topping!: Topping;
}
