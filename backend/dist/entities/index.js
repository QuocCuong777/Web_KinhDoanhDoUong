"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderStatusHistory = exports.Banner = exports.Favorite = exports.CartItemTopping = exports.CartItem = exports.ShoppingCart = exports.Notification = exports.RewardPoint = exports.InventoryTransaction = exports.Inventory = exports.Review = exports.CouponUsage = exports.Payment = exports.OrderItemTopping = exports.OrderItem = exports.Order = exports.Coupon = exports.Store = exports.ProductTopping = exports.Topping = exports.ProductVariant = exports.ProductImage = exports.Product = exports.Category = exports.Address = exports.User = exports.Role = exports.entities = void 0;
const role_entity_1 = require("./role.entity");
Object.defineProperty(exports, "Role", { enumerable: true, get: function () { return role_entity_1.Role; } });
const user_entity_1 = require("./user.entity");
Object.defineProperty(exports, "User", { enumerable: true, get: function () { return user_entity_1.User; } });
const address_entity_1 = require("./address.entity");
Object.defineProperty(exports, "Address", { enumerable: true, get: function () { return address_entity_1.Address; } });
const category_entity_1 = require("./category.entity");
Object.defineProperty(exports, "Category", { enumerable: true, get: function () { return category_entity_1.Category; } });
const product_entity_1 = require("./product.entity");
Object.defineProperty(exports, "Product", { enumerable: true, get: function () { return product_entity_1.Product; } });
const product_image_entity_1 = require("./product-image.entity");
Object.defineProperty(exports, "ProductImage", { enumerable: true, get: function () { return product_image_entity_1.ProductImage; } });
const product_variant_entity_1 = require("./product-variant.entity");
Object.defineProperty(exports, "ProductVariant", { enumerable: true, get: function () { return product_variant_entity_1.ProductVariant; } });
const topping_entity_1 = require("./topping.entity");
Object.defineProperty(exports, "Topping", { enumerable: true, get: function () { return topping_entity_1.Topping; } });
const product_topping_entity_1 = require("./product-topping.entity");
Object.defineProperty(exports, "ProductTopping", { enumerable: true, get: function () { return product_topping_entity_1.ProductTopping; } });
const store_entity_1 = require("./store.entity");
Object.defineProperty(exports, "Store", { enumerable: true, get: function () { return store_entity_1.Store; } });
const coupon_entity_1 = require("./coupon.entity");
Object.defineProperty(exports, "Coupon", { enumerable: true, get: function () { return coupon_entity_1.Coupon; } });
const order_entity_1 = require("./order.entity");
Object.defineProperty(exports, "Order", { enumerable: true, get: function () { return order_entity_1.Order; } });
const order_item_entity_1 = require("./order-item.entity");
Object.defineProperty(exports, "OrderItem", { enumerable: true, get: function () { return order_item_entity_1.OrderItem; } });
const order_item_topping_entity_1 = require("./order-item-topping.entity");
Object.defineProperty(exports, "OrderItemTopping", { enumerable: true, get: function () { return order_item_topping_entity_1.OrderItemTopping; } });
const payment_entity_1 = require("./payment.entity");
Object.defineProperty(exports, "Payment", { enumerable: true, get: function () { return payment_entity_1.Payment; } });
const coupon_usage_entity_1 = require("./coupon-usage.entity");
Object.defineProperty(exports, "CouponUsage", { enumerable: true, get: function () { return coupon_usage_entity_1.CouponUsage; } });
const review_entity_1 = require("./review.entity");
Object.defineProperty(exports, "Review", { enumerable: true, get: function () { return review_entity_1.Review; } });
const inventory_entity_1 = require("./inventory.entity");
Object.defineProperty(exports, "Inventory", { enumerable: true, get: function () { return inventory_entity_1.Inventory; } });
const inventory_transaction_entity_1 = require("./inventory-transaction.entity");
Object.defineProperty(exports, "InventoryTransaction", { enumerable: true, get: function () { return inventory_transaction_entity_1.InventoryTransaction; } });
const reward_point_entity_1 = require("./reward-point.entity");
Object.defineProperty(exports, "RewardPoint", { enumerable: true, get: function () { return reward_point_entity_1.RewardPoint; } });
const notification_entity_1 = require("./notification.entity");
Object.defineProperty(exports, "Notification", { enumerable: true, get: function () { return notification_entity_1.Notification; } });
const shopping_cart_entity_1 = require("./shopping-cart.entity");
Object.defineProperty(exports, "ShoppingCart", { enumerable: true, get: function () { return shopping_cart_entity_1.ShoppingCart; } });
const cart_item_entity_1 = require("./cart-item.entity");
Object.defineProperty(exports, "CartItem", { enumerable: true, get: function () { return cart_item_entity_1.CartItem; } });
const cart_item_topping_entity_1 = require("./cart-item-topping.entity");
Object.defineProperty(exports, "CartItemTopping", { enumerable: true, get: function () { return cart_item_topping_entity_1.CartItemTopping; } });
const favorite_entity_1 = require("./favorite.entity");
Object.defineProperty(exports, "Favorite", { enumerable: true, get: function () { return favorite_entity_1.Favorite; } });
const banner_entity_1 = require("./banner.entity");
Object.defineProperty(exports, "Banner", { enumerable: true, get: function () { return banner_entity_1.Banner; } });
const order_status_history_entity_1 = require("./order-status-history.entity");
Object.defineProperty(exports, "OrderStatusHistory", { enumerable: true, get: function () { return order_status_history_entity_1.OrderStatusHistory; } });
exports.entities = [
    role_entity_1.Role,
    user_entity_1.User,
    address_entity_1.Address,
    category_entity_1.Category,
    product_entity_1.Product,
    product_image_entity_1.ProductImage,
    product_variant_entity_1.ProductVariant,
    topping_entity_1.Topping,
    product_topping_entity_1.ProductTopping,
    store_entity_1.Store,
    coupon_entity_1.Coupon,
    order_entity_1.Order,
    order_item_entity_1.OrderItem,
    order_item_topping_entity_1.OrderItemTopping,
    payment_entity_1.Payment,
    coupon_usage_entity_1.CouponUsage,
    review_entity_1.Review,
    inventory_entity_1.Inventory,
    inventory_transaction_entity_1.InventoryTransaction,
    reward_point_entity_1.RewardPoint,
    notification_entity_1.Notification,
    shopping_cart_entity_1.ShoppingCart,
    cart_item_entity_1.CartItem,
    cart_item_topping_entity_1.CartItemTopping,
    favorite_entity_1.Favorite,
    banner_entity_1.Banner,
    order_status_history_entity_1.OrderStatusHistory
];
