"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const momo_service_1 = require("./momo.service");
const vnpay_service_1 = require("./vnpay.service");
const vietqr_service_1 = require("./vietqr.service");
const payment_controller_1 = require("./payment.controller");
const payment_entity_1 = require("../entities/payment.entity");
const order_entity_1 = require("../entities/order.entity");
const order_status_history_entity_1 = require("../entities/order-status-history.entity");
const cart_module_1 = require("../modules/cart/cart.module");
let PaymentModule = class PaymentModule {
};
exports.PaymentModule = PaymentModule;
exports.PaymentModule = PaymentModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([payment_entity_1.Payment, order_entity_1.Order, order_status_history_entity_1.OrderStatusHistory]), cart_module_1.CartModule],
        controllers: [payment_controller_1.PaymentController],
        providers: [momo_service_1.MomoService, vnpay_service_1.VnpayService, vietqr_service_1.VietQRService],
        exports: [momo_service_1.MomoService, vnpay_service_1.VnpayService, vietqr_service_1.VietQRService]
    })
], PaymentModule);
