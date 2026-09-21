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
exports.OrderItemTopping = void 0;
const typeorm_1 = require("typeorm");
const order_item_entity_1 = require("./order-item.entity");
const topping_entity_1 = require("./topping.entity");
let OrderItemTopping = class OrderItemTopping {
};
exports.OrderItemTopping = OrderItemTopping;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ name: 'id' }),
    __metadata("design:type", Number)
], OrderItemTopping.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'order_item_id' }),
    __metadata("design:type", Number)
], OrderItemTopping.prototype, "orderItemId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'topping_id' }),
    __metadata("design:type", Number)
], OrderItemTopping.prototype, "toppingId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 1 }),
    __metadata("design:type", Number)
], OrderItemTopping.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", String)
], OrderItemTopping.prototype, "price", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => order_item_entity_1.OrderItem, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'order_item_id' }),
    __metadata("design:type", order_item_entity_1.OrderItem)
], OrderItemTopping.prototype, "orderItem", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => topping_entity_1.Topping, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'topping_id' }),
    __metadata("design:type", topping_entity_1.Topping)
], OrderItemTopping.prototype, "topping", void 0);
exports.OrderItemTopping = OrderItemTopping = __decorate([
    (0, typeorm_1.Entity)('order_item_toppings')
], OrderItemTopping);
