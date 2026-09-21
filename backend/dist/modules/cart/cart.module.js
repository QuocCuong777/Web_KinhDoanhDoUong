"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const shopping_cart_entity_1 = require("../../entities/shopping-cart.entity");
const cart_item_entity_1 = require("../../entities/cart-item.entity");
const cart_item_topping_entity_1 = require("../../entities/cart-item-topping.entity");
const product_variant_entity_1 = require("../../entities/product-variant.entity");
const topping_entity_1 = require("../../entities/topping.entity");
const cart_service_1 = require("./cart.service");
const cart_controller_1 = require("./cart.controller");
let CartModule = class CartModule {
};
exports.CartModule = CartModule;
exports.CartModule = CartModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                shopping_cart_entity_1.ShoppingCart,
                cart_item_entity_1.CartItem,
                cart_item_topping_entity_1.CartItemTopping,
                product_variant_entity_1.ProductVariant,
                topping_entity_1.Topping
            ])
        ],
        controllers: [cart_controller_1.CartController],
        providers: [cart_service_1.CartService],
        exports: [cart_service_1.CartService]
    })
], CartModule);
