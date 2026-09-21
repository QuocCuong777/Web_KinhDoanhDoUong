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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const shopping_cart_entity_1 = require("../../entities/shopping-cart.entity");
const cart_item_entity_1 = require("../../entities/cart-item.entity");
const cart_item_topping_entity_1 = require("../../entities/cart-item-topping.entity");
const product_variant_entity_1 = require("../../entities/product-variant.entity");
const topping_entity_1 = require("../../entities/topping.entity");
const enums_1 = require("../../common/enums");
let CartService = class CartService {
    constructor(cartRepo, cartItemRepo, cartItemToppingRepo, variantRepo, toppingRepo) {
        this.cartRepo = cartRepo;
        this.cartItemRepo = cartItemRepo;
        this.cartItemToppingRepo = cartItemToppingRepo;
        this.variantRepo = variantRepo;
        this.toppingRepo = toppingRepo;
    }
    async getCart(userId) {
        const cart = await this.getOrCreateCart(userId);
        return this.buildCartResponse(cart.cartId);
    }
    async addItem(userId, dto) {
        const cart = await this.getOrCreateCart(userId);
        await this.ensureVariantActive(dto.variantId);
        if (dto.toppings?.length) {
            await this.validateToppings(dto.toppings.map((t) => t.toppingId));
        }
        const existingItems = await this.cartItemRepo.find({
            where: {
                cartId: cart.cartId,
                variantId: dto.variantId,
                sugarLevel: dto.sugarLevel ?? (0, typeorm_2.IsNull)(),
                iceLevel: dto.iceLevel ?? (0, typeorm_2.IsNull)(),
                note: dto.note ?? (0, typeorm_2.IsNull)()
            }
        });
        let matchedItem = null;
        const newToppingIds = dto.toppings?.map(t => t.toppingId).sort() || [];
        for (const ei of existingItems) {
            const existingToppings = await this.cartItemToppingRepo.find({
                where: { cartItemId: ei.cartItemId }
            });
            const existingToppingIds = existingToppings.map(t => t.toppingId).sort();
            if (newToppingIds.length === existingToppingIds.length) {
                const isSame = newToppingIds.every((val, index) => val === existingToppingIds[index]);
                if (isSame) {
                    matchedItem = ei;
                    break;
                }
            }
        }
        if (matchedItem) {
            matchedItem.quantity += (dto.quantity ?? 1);
            await this.cartItemRepo.save(matchedItem);
        }
        else {
            const item = await this.cartItemRepo.save({
                cartId: cart.cartId,
                variantId: dto.variantId,
                quantity: dto.quantity ?? 1,
                sugarLevel: dto.sugarLevel ?? null,
                iceLevel: dto.iceLevel ?? null,
                note: dto.note ?? null
            });
            if (dto.toppings?.length) {
                for (const topping of dto.toppings) {
                    await this.cartItemToppingRepo.save({
                        cartItemId: item.cartItemId,
                        toppingId: topping.toppingId,
                        quantity: topping.quantity ?? 1
                    });
                }
            }
        }
        return this.buildCartResponse(cart.cartId);
    }
    async updateItem(userId, cartItemId, dto) {
        const cart = await this.getOrCreateCart(userId);
        const item = await this.cartItemRepo.findOne({
            where: { cartItemId, cartId: cart.cartId }
        });
        if (!item) {
            throw new common_1.NotFoundException('Khong tim thay mon trong gio hang');
        }
        if (dto.quantity !== undefined)
            item.quantity = dto.quantity;
        if (dto.sugarLevel !== undefined)
            item.sugarLevel = dto.sugarLevel;
        if (dto.iceLevel !== undefined)
            item.iceLevel = dto.iceLevel;
        if (dto.note !== undefined)
            item.note = dto.note;
        await this.cartItemRepo.save(item);
        if (dto.toppings !== undefined) {
            await this.cartItemToppingRepo.delete({ cartItemId });
            if (dto.toppings.length > 0) {
                await this.validateToppings(dto.toppings.map((t) => t.toppingId));
                for (const topping of dto.toppings) {
                    await this.cartItemToppingRepo.save({
                        cartItemId,
                        toppingId: topping.toppingId,
                        quantity: topping.quantity ?? 1
                    });
                }
            }
        }
        return this.buildCartResponse(cart.cartId);
    }
    async removeItem(userId, cartItemId) {
        const cart = await this.getOrCreateCart(userId);
        const item = await this.cartItemRepo.findOne({
            where: { cartItemId, cartId: cart.cartId }
        });
        if (!item) {
            throw new common_1.NotFoundException('Khong tim thay mon trong gio hang');
        }
        await this.cartItemRepo.delete({ cartItemId });
        return this.buildCartResponse(cart.cartId);
    }
    async clearCart(userId) {
        const cart = await this.getOrCreateCart(userId);
        const items = await this.cartItemRepo.find({ where: { cartId: cart.cartId } });
        for (const item of items) {
            await this.cartItemToppingRepo.delete({ cartItemId: item.cartItemId });
        }
        await this.cartItemRepo.delete({ cartId: cart.cartId });
        return { cartId: cart.cartId, items: [], subtotal: 0 };
    }
    async getOrCreateCart(userId) {
        let cart = await this.cartRepo.findOne({ where: { userId } });
        if (!cart) {
            cart = await this.cartRepo.save({ userId });
        }
        return cart;
    }
    async buildCartResponse(cartId) {
        const items = await this.cartItemRepo.find({ where: { cartId } });
        let subtotal = 0;
        const enrichedItems = [];
        for (const item of items) {
            const variant = await this.variantRepo.findOne({
                where: { variantId: item.variantId },
                relations: ['product']
            });
            if (!variant)
                continue;
            const cartToppings = await this.cartItemToppingRepo.find({
                where: { cartItemId: item.cartItemId }
            });
            let toppingsTotal = 0;
            const toppings = [];
            for (const ct of cartToppings) {
                const topping = await this.toppingRepo.findOne({ where: { toppingId: ct.toppingId } });
                if (!topping)
                    continue;
                const linePrice = Number(topping.price) * ct.quantity;
                toppingsTotal += linePrice;
                toppings.push({
                    toppingId: topping.toppingId,
                    name: topping.name,
                    price: Number(topping.price),
                    quantity: ct.quantity
                });
            }
            const unitPrice = Number(variant.price);
            const lineTotal = (unitPrice + toppingsTotal / item.quantity) * item.quantity;
            subtotal += lineTotal;
            enrichedItems.push({
                cartItemId: item.cartItemId,
                variantId: variant.variantId,
                productId: variant.productId,
                productName: variant.product?.name ?? '',
                thumbnail: variant.product?.thumbnail ?? null,
                size: variant.size,
                unitPrice,
                quantity: item.quantity,
                sugarLevel: item.sugarLevel,
                iceLevel: item.iceLevel,
                note: item.note,
                toppings,
                lineTotal
            });
        }
        return {
            cartId,
            items: enrichedItems,
            subtotal
        };
    }
    async ensureVariantActive(variantId) {
        const variant = await this.variantRepo.findOne({
            where: { variantId, status: enums_1.RecordStatus.ACTIVE }
        });
        if (!variant) {
            throw new common_1.NotFoundException('Khong tim thay bien the san pham');
        }
    }
    async validateToppings(toppingIds) {
        for (const toppingId of toppingIds) {
            const topping = await this.toppingRepo.findOne({
                where: { toppingId, status: enums_1.RecordStatus.ACTIVE }
            });
            if (!topping) {
                throw new common_1.BadRequestException(`Topping ${toppingId} khong hop le`);
            }
        }
    }
};
exports.CartService = CartService;
exports.CartService = CartService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(shopping_cart_entity_1.ShoppingCart)),
    __param(1, (0, typeorm_1.InjectRepository)(cart_item_entity_1.CartItem)),
    __param(2, (0, typeorm_1.InjectRepository)(cart_item_topping_entity_1.CartItemTopping)),
    __param(3, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __param(4, (0, typeorm_1.InjectRepository)(topping_entity_1.Topping)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], CartService);
