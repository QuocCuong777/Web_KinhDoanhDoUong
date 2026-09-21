"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const order_entity_1 = require("../../entities/order.entity");
const order_item_entity_1 = require("../../entities/order-item.entity");
const order_item_topping_entity_1 = require("../../entities/order-item-topping.entity");
const product_entity_1 = require("../../entities/product.entity");
const product_variant_entity_1 = require("../../entities/product-variant.entity");
const topping_entity_1 = require("../../entities/topping.entity");
const product_topping_entity_1 = require("../../entities/product-topping.entity");
const category_entity_1 = require("../../entities/category.entity");
const user_entity_1 = require("../../entities/user.entity");
const role_entity_1 = require("../../entities/role.entity");
const order_status_history_entity_1 = require("../../entities/order-status-history.entity");
const coupon_entity_1 = require("../../entities/coupon.entity");
const inventory_entity_1 = require("../../entities/inventory.entity");
const inventory_transaction_entity_1 = require("../../entities/inventory-transaction.entity");
const banner_entity_1 = require("../../entities/banner.entity");
const review_entity_1 = require("../../entities/review.entity");
const store_entity_1 = require("../../entities/store.entity");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const admin_controller_1 = require("./admin.controller");
const admin_service_1 = require("./admin.service");
let AdminModule = class AdminModule {
};
exports.AdminModule = AdminModule;
exports.AdminModule = AdminModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                order_entity_1.Order,
                order_item_entity_1.OrderItem,
                order_item_topping_entity_1.OrderItemTopping,
                product_entity_1.Product,
                product_variant_entity_1.ProductVariant,
                topping_entity_1.Topping,
                product_topping_entity_1.ProductTopping,
                category_entity_1.Category,
                user_entity_1.User,
                role_entity_1.Role,
                order_status_history_entity_1.OrderStatusHistory,
                coupon_entity_1.Coupon,
                inventory_entity_1.Inventory,
                inventory_transaction_entity_1.InventoryTransaction,
                banner_entity_1.Banner,
                review_entity_1.Review,
                store_entity_1.Store
            ])
        ],
        controllers: [admin_controller_1.AdminController],
        providers: [admin_service_1.AdminService, jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard],
        exports: [admin_service_1.AdminService]
    })
], AdminModule);
