"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductTopping = void 0;
const typeorm_1 = require("typeorm");
const product_entity_1 = require("./product.entity");
const topping_entity_1 = require("./topping.entity");
let ProductTopping = class ProductTopping {
};
exports.ProductTopping = ProductTopping;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ name: 'id' }),
    __metadata("design:type", Number)
], ProductTopping.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'product_id' }),
    __metadata("design:type", Number)
], ProductTopping.prototype, "productId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'topping_id' }),
    __metadata("design:type", Number)
], ProductTopping.prototype, "toppingId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_entity_1.Product, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'product_id' }),
    __metadata("design:type", product_entity_1.Product)
], ProductTopping.prototype, "product", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => topping_entity_1.Topping, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'topping_id' }),
    __metadata("design:type", topping_entity_1.Topping)
], ProductTopping.prototype, "topping", void 0);
exports.ProductTopping = ProductTopping = __decorate([
    (0, typeorm_1.Entity)('product_toppings'),
    (0, typeorm_1.Unique)(['productId', 'toppingId'])
], ProductTopping);
