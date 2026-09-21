import { config } from 'dotenv';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { entities } from '../entities';

config({ path: join(__dirname, '../../../.env') });

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASS ?? '',
  database: process.env.DB_NAME || 'CoffeeShopDB',
  entities,
  synchronize: false,
  charset: 'utf8mb4'
});
