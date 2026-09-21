"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrdersModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const order_entity_1 = require("../../entities/order.entity");
const order_item_entity_1 = require("../../entities/order-item.entity");
const order_item_topping_entity_1 = require("../../entities/order-item-topping.entity");
const payment_entity_1 = require("../../entities/payment.entity");
const order_status_history_entity_1 = require("../../entities/order-status-history.entity");
const coupon_entity_1 = require("../../entities/coupon.entity");
const coupon_usage_entity_1 = require("../../entities/coupon-usage.entity");
const store_entity_1 = require("../../entities/store.entity");
const reward_point_entity_1 = require("../../entities/reward-point.entity");
const product_variant_entity_1 = require("../../entities/product-variant.entity");
const topping_entity_1 = require("../../entities/topping.entity");
const cart_module_1 = require("../cart/cart.module");
const addresses_module_1 = require("../addresses/addresses.module");
const payment_module_1 = require("../../payment/payment.module");
const orders_service_1 = require("./orders.service");
const orders_controller_1 = require("./orders.controller");
let OrdersModule = class OrdersModule {
};
exports.OrdersModule = OrdersModule;
exports.OrdersModule = OrdersModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                order_entity_1.Order,
                order_item_entity_1.OrderItem,
                order_item_topping_entity_1.OrderItemTopping,
                payment_entity_1.Payment,
                order_status_history_entity_1.OrderStatusHistory,
                coupon_entity_1.Coupon,
                coupon_usage_entity_1.CouponUsage,
                store_entity_1.Store,
                reward_point_entity_1.RewardPoint,
                product_variant_entity_1.ProductVariant,
                topping_entity_1.Topping
            ]),
            cart_module_1.CartModule,
            addresses_module_1.AddressesModule,
            payment_module_1.PaymentModule
        ],
        controllers: [orders_controller_1.OrdersController],
        providers: [orders_service_1.OrdersService]
    })
], OrdersModule);
