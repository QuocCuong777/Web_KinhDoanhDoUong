"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
const dotenv_1 = require("dotenv");
const path_1 = require("path");
const typeorm_1 = require("typeorm");
const entities_1 = require("../entities");
(0, dotenv_1.config)({ path: (0, path_1.join)(__dirname, '../../../.env') });
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASS ?? '',
    database: process.env.DB_NAME || 'CoffeeShopDB',
    entities: entities_1.entities,
    synchronize: false,
    charset: 'utf8mb4'
});
