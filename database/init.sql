-- CoffeeShopDB - Tao database (chay trong phpMyAdmin hoac MySQL CLI)
CREATE DATABASE IF NOT EXISTS CoffeeShopDB
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE CoffeeShopDB;

-- Bang duoc tao tu dong boi TypeORM (synchronize: true) khi chay backend hoac seed.
-- Chay seed: cd backend && npm run seed
