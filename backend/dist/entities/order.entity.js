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
exports.Order = void 0;
const typeorm_1 = require("typeorm");
const enums_1 = require("../common/enums");
const user_entity_1 = require("./user.entity");
const address_entity_1 = require("./address.entity");
const coupon_entity_1 = require("./coupon.entity");
const store_entity_1 = require("./store.entity");
let Order = class Order {
};
exports.Order = Order;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ name: 'order_id' }),
    __metadata("design:type", Number)
], Order.prototype, "orderId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'user_id', type: 'int', nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'guest_name', type: 'varchar', length: 150, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "guestName", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'guest_phone', type: 'varchar', length: 20, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "guestPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'guest_email', type: 'varchar', length: 150, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "guestEmail", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'address_id', type: 'int', nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "addressId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'coupon_id', type: 'int', nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "couponId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'store_id' }),
    __metadata("design:type", Number)
], Order.prototype, "storeId", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'order_code', length: 30, unique: true }),
    __metadata("design:type", String)
], Order.prototype, "orderCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", String)
], Order.prototype, "subtotal", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", String)
], Order.prototype, "discount", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'shipping_fee', type: 'decimal', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", String)
], Order.prototype, "shippingFee", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2, default: 0 }),
    __metadata("design:type", String)
], Order.prototype, "total", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'payment_method', type: 'enum', enum: enums_1.PaymentMethod }),
    __metadata("design:type", String)
], Order.prototype, "paymentMethod", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'order_status', type: 'enum', enum: enums_1.OrderStatus, default: enums_1.OrderStatus.PENDING }),
    __metadata("design:type", String)
], Order.prototype, "orderStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "note", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'ship_receiver_name', type: 'varchar', length: 150, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "shipReceiverName", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'ship_phone', type: 'varchar', length: 20, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "shipPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'ship_province', type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "shipProvince", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'ship_district', type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "shipDistrict", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'ship_ward', type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "shipWard", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'ship_street', type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Order.prototype, "shipStreet", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], Order.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", Object)
], Order.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => address_entity_1.Address, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'address_id' }),
    __metadata("design:type", Object)
], Order.prototype, "address", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => coupon_entity_1.Coupon, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'coupon_id' }),
    __metadata("design:type", Object)
], Order.prototype, "coupon", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => store_entity_1.Store, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'store_id' }),
    __metadata("design:type", store_entity_1.Store)
], Order.prototype, "store", void 0);
exports.Order = Order = __decorate([
    (0, typeorm_1.Entity)('orders')
], Order);
