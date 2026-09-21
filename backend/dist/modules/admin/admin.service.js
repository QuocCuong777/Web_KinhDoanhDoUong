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
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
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
const enums_1 = require("../../common/enums");
let AdminService = class AdminService {
    constructor(orderRepo, orderItemRepo, orderItemToppingRepo, productRepo, variantRepo, toppingRepo, productToppingRepo, categoryRepo, userRepo, roleRepo, historyRepo, couponRepo, inventoryRepo, inventoryTxRepo, bannerRepo, reviewRepo, storeRepo) {
        this.orderRepo = orderRepo;
        this.orderItemRepo = orderItemRepo;
        this.orderItemToppingRepo = orderItemToppingRepo;
        this.productRepo = productRepo;
        this.variantRepo = variantRepo;
        this.toppingRepo = toppingRepo;
        this.productToppingRepo = productToppingRepo;
        this.categoryRepo = categoryRepo;
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.historyRepo = historyRepo;
        this.couponRepo = couponRepo;
        this.inventoryRepo = inventoryRepo;
        this.inventoryTxRepo = inventoryTxRepo;
        this.bannerRepo = bannerRepo;
        this.reviewRepo = reviewRepo;
        this.storeRepo = storeRepo;
    }
    // 1. DASHBOARD & STATS
    async getStats() {
        const [totalOrders, totalProducts, totalUsers, pendingOrders, completedOrders, cancelledOrders] = await Promise.all([
            this.orderRepo.count(),
            this.productRepo.count({ where: { status: enums_1.RecordStatus.ACTIVE } }),
            this.userRepo.count(),
            this.orderRepo.count({ where: { orderStatus: enums_1.OrderStatus.PENDING } }),
            this.orderRepo.count({ where: { orderStatus: enums_1.OrderStatus.COMPLETED } }),
            this.orderRepo.count({ where: { orderStatus: enums_1.OrderStatus.CANCELLED } })
        ]);
        // Total Revenue (Completed orders)
        const revenueResult = await this.orderRepo
            .createQueryBuilder('order')
            .select('SUM(order.total)', 'totalRevenue')
            .where('order.orderStatus = :status', { status: enums_1.OrderStatus.COMPLETED })
            .getRawOne();
        const totalRevenue = Number(revenueResult?.totalRevenue || 0);
        // Today Revenue
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayRevenueResult = await this.orderRepo
            .createQueryBuilder('order')
            .select('SUM(order.total)', 'todayRevenue')
            .where('order.orderStatus = :status', { status: enums_1.OrderStatus.COMPLETED })
            .andWhere('order.createdAt >= :todayStart', { todayStart })
            .getRawOne();
        const todayRevenue = Number(todayRevenueResult?.todayRevenue || 0);
        // Top 5 selling products
        const topProductsRaw = await this.orderItemRepo
            .createQueryBuilder('item')
            .innerJoin('item.variant', 'variant')
            .innerJoin('variant.product', 'product')
            .innerJoin('item.order', 'order')
            .select('product.name', 'productName')
            .addSelect('SUM(item.quantity)', 'totalSold')
            .addSelect('SUM(item.lineTotal)', 'totalRevenue')
            .where('order.orderStatus = :status', { status: enums_1.OrderStatus.COMPLETED })
            .groupBy('product.productId')
            .orderBy('totalSold', 'DESC')
            .limit(5)
            .getRawMany();
        const topProducts = topProductsRaw.map((p) => ({
            productName: p.productName,
            totalSold: Number(p.totalSold || 0),
            totalRevenue: Number(p.totalRevenue || 0)
        }));
        return {
            totalOrders,
            totalProducts,
            totalUsers,
            pendingOrders,
            completedOrders,
            cancelledOrders,
            totalRevenue,
            todayRevenue,
            topProducts
        };
    }
    // 2. ORDER MANAGEMENT
    async getOrders(status, search) {
        const qb = this.orderRepo
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.store', 'store')
            .orderBy('order.createdAt', 'DESC');
        if (status) {
            qb.andWhere('order.orderStatus = :status', { status });
        }
        if (search) {
            qb.andWhere('(order.orderCode LIKE :search OR order.shipReceiverName LIKE :search OR order.shipPhone LIKE :search OR user.fullName LIKE :search)', { search: `%${search}%` });
        }
        const orders = await qb.getMany();
        return orders.map((order) => ({
            orderId: order.orderId,
            orderCode: order.orderCode,
            total: Number(order.total),
            subtotal: Number(order.subtotal),
            discount: Number(order.discount),
            shippingFee: Number(order.shippingFee),
            orderStatus: order.orderStatus,
            paymentMethod: order.paymentMethod,
            createdAt: order.createdAt,
            shipReceiverName: order.shipReceiverName,
            shipPhone: order.shipPhone,
            customerName: order.user?.fullName ?? order.guestName ?? order.shipReceiverName ?? 'Khách vãng lai',
            isGuest: order.userId == null,
            storeName: order.store?.storeName ?? 'Hệ thống'
        }));
    }
    async getOrderDetail(id) {
        const order = await this.orderRepo.findOne({
            where: { orderId: id },
            relations: ['user', 'address', 'coupon', 'store']
        });
        if (!order) {
            throw new common_1.NotFoundException('Không tìm thấy đơn hàng');
        }
        const items = await this.orderItemRepo.find({
            where: { orderId: id },
            relations: ['variant', 'variant.product']
        });
        const itemsWithToppings = await Promise.all(items.map(async (item) => {
            const toppings = await this.orderItemToppingRepo.find({
                where: { orderItemId: item.orderItemId },
                relations: ['topping']
            });
            return {
                orderItemId: item.orderItemId,
                productName: item.variant?.product?.name || 'Sản phẩm',
                size: item.variant?.size || 'M',
                sku: item.variant?.sku || '',
                unitPrice: Number(item.unitPrice),
                quantity: item.quantity,
                lineTotal: Number(item.lineTotal),
                sugarLevel: item.sugarLevel,
                iceLevel: item.iceLevel,
                note: item.note,
                toppings: toppings.map((t) => ({
                    name: t.topping?.name || 'Topping',
                    quantity: t.quantity,
                    price: Number(t.price)
                }))
            };
        }));
        const history = await this.historyRepo.find({
            where: { orderId: id },
            order: { createdAt: 'ASC' }
        });
        return {
            orderId: order.orderId,
            orderCode: order.orderCode,
            subtotal: Number(order.subtotal),
            discount: Number(order.discount),
            shippingFee: Number(order.shippingFee),
            total: Number(order.total),
            orderStatus: order.orderStatus,
            paymentMethod: order.paymentMethod,
            note: order.note,
            createdAt: order.createdAt,
            customer: {
                fullName: order.user?.fullName || order.guestName || order.shipReceiverName || 'Khách vãng lai',
                email: order.user?.email || order.guestEmail || '',
                phone: order.user?.phone || order.guestPhone || order.shipPhone || ''
            },
            shipping: {
                receiverName: order.shipReceiverName,
                phone: order.shipPhone,
                street: order.shipStreet,
                ward: order.shipWard,
                district: order.shipDistrict,
                province: order.shipProvince
            },
            store: order.store ? { storeId: order.store.storeId, storeName: order.store.storeName } : null,
            coupon: order.coupon ? { code: order.coupon.code, discountValue: Number(order.coupon.discountValue) } : null,
            items: itemsWithToppings,
            history: history.map((h) => ({
                status: h.status,
                note: h.note,
                createdAt: h.createdAt
            }))
        };
    }
    async updateOrderStatus(orderId, status, note) {
        const order = await this.orderRepo.findOne({ where: { orderId } });
        if (!order) {
            throw new common_1.NotFoundException('Không tìm thấy đơn hàng');
        }
        if (!Object.values(enums_1.OrderStatus).includes(status)) {
            throw new common_1.BadRequestException('Trạng thái không hợp lệ');
        }
        order.orderStatus = status;
        await this.orderRepo.save(order);
        await this.historyRepo.save({
            orderId: order.orderId,
            status: status,
            note: note || null,
            createdBy: null
        });
        return {
            message: 'Cập nhật trạng thái thành công',
            orderId,
            orderStatus: status
        };
    }
    // 3. PRODUCT, VARIANT & TOPPING MANAGEMENT
    async getProductsAdmin() {
        const products = await this.productRepo.find({
            relations: ['category'],
            order: { createdAt: 'DESC' }
        });
        const result = [];
        for (const product of products) {
            const variants = await this.variantRepo.find({
                where: { productId: product.productId }
            });
            const productToppings = await this.productToppingRepo.find({
                where: { productId: product.productId },
                relations: ['topping']
            });
            const minPrice = variants.length
                ? Math.min(...variants.map((v) => Number(v.price)))
                : 0;
            result.push({
                productId: product.productId,
                categoryId: product.categoryId,
                categoryName: product.category?.categoryName ?? null,
                name: product.name,
                slug: product.slug,
                description: product.description,
                thumbnail: product.thumbnail,
                status: product.status,
                minPrice,
                variants: variants.map((v) => ({
                    variantId: v.variantId,
                    size: v.size,
                    price: Number(v.price),
                    sku: v.sku,
                    status: v.status
                })),
                toppingIds: productToppings.map((pt) => pt.toppingId),
                toppings: productToppings.map((pt) => pt.topping?.name).filter(Boolean)
            });
        }
        return result;
    }
    async saveProduct(body) {
        const { productId, categoryId, name, slug, description, thumbnail, variants, toppingIds } = body;
        let product;
        if (productId) {
            const existing = await this.productRepo.findOne({ where: { productId } });
            if (!existing)
                throw new common_1.NotFoundException('Không tìm thấy sản phẩm');
            existing.categoryId = categoryId;
            existing.name = name;
            existing.slug = slug;
            existing.description = description || '';
            if (thumbnail)
                existing.thumbnail = thumbnail;
            product = await this.productRepo.save(existing);
        }
        else {
            product = await this.productRepo.save({
                categoryId,
                name,
                slug,
                description: description || '',
                thumbnail: thumbnail || '/images/products/default.jpg',
                status: enums_1.RecordStatus.ACTIVE
            });
        }
        // Process Variants
        if (Array.isArray(variants) && variants.length > 0) {
            for (const v of variants) {
                if (v.variantId) {
                    await this.variantRepo.update({ variantId: v.variantId }, { size: v.size, price: v.price, sku: v.sku || `${slug}-${v.size}` });
                }
                else {
                    const newVariant = await this.variantRepo.save({
                        productId: product.productId,
                        size: v.size,
                        price: v.price,
                        costPrice: '0',
                        sku: v.sku || `${slug}-${v.size}-${Date.now()}`,
                        status: enums_1.RecordStatus.ACTIVE
                    });
                    // Ensure inventory record exists
                    const existingInv = await this.inventoryRepo.findOne({ where: { variantId: newVariant.variantId } });
                    if (!existingInv) {
                        await this.inventoryRepo.save({
                            variantId: newVariant.variantId,
                            quantity: 100,
                            minQuantity: 10
                        });
                    }
                }
            }
        }
        // Process Toppings assignment
        if (Array.isArray(toppingIds)) {
            await this.productToppingRepo.delete({ productId: product.productId });
            for (const topId of toppingIds) {
                await this.productToppingRepo.save({
                    productId: product.productId,
                    toppingId: Number(topId)
                });
            }
        }
        return { message: 'Lưu sản phẩm thành công', productId: product.productId };
    }
    async toggleProductStatus(id) {
        const product = await this.productRepo.findOne({ where: { productId: id } });
        if (!product)
            throw new common_1.NotFoundException('Không tìm thấy sản phẩm');
        product.status = product.status === enums_1.RecordStatus.ACTIVE ? enums_1.RecordStatus.INACTIVE : enums_1.RecordStatus.ACTIVE;
        await this.productRepo.save(product);
        return { message: 'Đổi trạng thái thành công', status: product.status };
    }
    // TOPPINGS
    async getToppings() {
        const toppings = await this.toppingRepo.find({ order: { toppingId: 'DESC' } });
        return toppings.map((t) => ({
            toppingId: t.toppingId,
            name: t.name,
            price: Number(t.price),
            image: t.image,
            status: t.status
        }));
    }
    async saveTopping(body) {
        const { toppingId, name, price, image } = body;
        if (toppingId) {
            await this.toppingRepo.update({ toppingId }, { name, price, image });
        }
        else {
            await this.toppingRepo.save({
                name,
                price,
                image: image || null,
                status: enums_1.RecordStatus.ACTIVE
            });
        }
        return { message: 'Lưu topping thành công' };
    }
    async toggleToppingStatus(id) {
        const topping = await this.toppingRepo.findOne({ where: { toppingId: id } });
        if (!topping)
            throw new common_1.NotFoundException('Không tìm thấy topping');
        topping.status = topping.status === enums_1.RecordStatus.ACTIVE ? enums_1.RecordStatus.INACTIVE : enums_1.RecordStatus.ACTIVE;
        await this.toppingRepo.save(topping);
        return { message: 'Đổi trạng thái topping thành công', status: topping.status };
    }
    // 4. CATEGORIES
    async getCategories() {
        const categories = await this.categoryRepo.find({ order: { categoryName: 'ASC' } });
        return Promise.all(categories.map(async (cat) => {
            const count = await this.productRepo.count({ where: { categoryId: cat.categoryId } });
            return {
                categoryId: cat.categoryId,
                categoryName: cat.categoryName,
                description: cat.description,
                status: cat.status,
                productCount: count
            };
        }));
    }
    async saveCategory(body) {
        const { categoryId, categoryName, description } = body;
        if (categoryId) {
            await this.categoryRepo.update({ categoryId }, { categoryName, description });
        }
        else {
            await this.categoryRepo.save({ categoryName, description, status: enums_1.RecordStatus.ACTIVE });
        }
        return { message: 'Lưu danh mục thành công' };
    }
    async toggleCategoryStatus(id) {
        const cat = await this.categoryRepo.findOne({ where: { categoryId: id } });
        if (!cat)
            throw new common_1.NotFoundException('Không tìm thấy danh mục');
        cat.status = cat.status === enums_1.RecordStatus.ACTIVE ? enums_1.RecordStatus.INACTIVE : enums_1.RecordStatus.ACTIVE;
        await this.categoryRepo.save(cat);
        return { message: 'Đổi trạng thái danh mục thành công', status: cat.status };
    }
    // 5. USERS & ROLES
    async getUsers(search, roleId) {
        const qb = this.userRepo.createQueryBuilder('user').leftJoinAndSelect('user.role', 'role').orderBy('user.createdAt', 'DESC');
        if (search) {
            qb.andWhere('(user.fullName LIKE :search OR user.email LIKE :search OR user.phone LIKE :search)', {
                search: `%${search}%`
            });
        }
        if (roleId) {
            qb.andWhere('user.roleId = :roleId', { roleId });
        }
        const users = await qb.getMany();
        const roles = await this.roleRepo.find();
        const userList = await Promise.all(users.map(async (u) => {
            const orderCount = await this.orderRepo.count({ where: { userId: u.userId } });
            return {
                userId: u.userId,
                fullName: u.fullName,
                email: u.email,
                phone: u.phone,
                roleId: u.roleId,
                roleName: u.role?.roleName || 'customer',
                totalPoint: u.totalPoint,
                status: u.status,
                createdAt: u.createdAt,
                orderCount
            };
        }));
        return { users: userList, roles };
    }
    async updateUserRole(userId, roleId) {
        const user = await this.userRepo.findOne({ where: { userId } });
        if (!user)
            throw new common_1.NotFoundException('Không tìm thấy người dùng');
        user.roleId = roleId;
        await this.userRepo.save(user);
        return { message: 'Cập nhật quyền thành công' };
    }
    async toggleUserStatus(userId) {
        const user = await this.userRepo.findOne({ where: { userId } });
        if (!user)
            throw new common_1.NotFoundException('Không tìm thấy người dùng');
        user.status = user.status === enums_1.RecordStatus.ACTIVE ? enums_1.RecordStatus.INACTIVE : enums_1.RecordStatus.ACTIVE;
        await this.userRepo.save(user);
        return { message: 'Đổi trạng thái tài khoản thành công', status: user.status };
    }
    // 6. COUPONS / PROMOTIONS
    async getCoupons() {
        const coupons = await this.couponRepo.find({ order: { couponId: 'DESC' } });
        return coupons.map((c) => ({
            couponId: c.couponId,
            code: c.code,
            discountType: c.discountType,
            discountValue: Number(c.discountValue),
            minOrder: Number(c.minOrder),
            maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
            quantity: c.quantity,
            startDate: c.startDate,
            endDate: c.endDate,
            status: c.status
        }));
    }
    async saveCoupon(body) {
        const { couponId, code, discountType, discountValue, minOrder, maxDiscount, quantity, startDate, endDate } = body;
        if (couponId) {
            await this.couponRepo.update({ couponId }, {
                code,
                discountType,
                discountValue,
                minOrder,
                maxDiscount: maxDiscount || null,
                quantity,
                startDate: new Date(startDate),
                endDate: new Date(endDate)
            });
        }
        else {
            await this.couponRepo.save({
                code,
                discountType,
                discountValue,
                minOrder: minOrder || 0,
                maxDiscount: maxDiscount || null,
                quantity: quantity || 100,
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                status: enums_1.RecordStatus.ACTIVE
            });
        }
        return { message: 'Lưu mã giảm giá thành công' };
    }
    async toggleCouponStatus(id) {
        const coupon = await this.couponRepo.findOne({ where: { couponId: id } });
        if (!coupon)
            throw new common_1.NotFoundException('Không tìm thấy mã giảm giá');
        coupon.status = coupon.status === enums_1.RecordStatus.ACTIVE ? enums_1.RecordStatus.INACTIVE : enums_1.RecordStatus.ACTIVE;
        await this.couponRepo.save(coupon);
        return { message: 'Đổi trạng thái mã thành công', status: coupon.status };
    }
    async deleteCoupon(id) {
        await this.couponRepo.delete({ couponId: id });
        return { message: 'Xóa mã giảm giá thành công' };
    }
    // 7. INVENTORY MANAGEMENT
    async getInventory() {
        const variants = await this.variantRepo.find({
            relations: ['product'],
            order: { productId: 'DESC' }
        });
        const result = [];
        for (const v of variants) {
            let inv = await this.inventoryRepo.findOne({ where: { variantId: v.variantId } });
            if (!inv) {
                inv = await this.inventoryRepo.save({
                    variantId: v.variantId,
                    quantity: 100,
                    minQuantity: 10
                });
            }
            result.push({
                inventoryId: inv.inventoryId,
                variantId: v.variantId,
                productName: v.product?.name || 'Sản phẩm',
                size: v.size,
                sku: v.sku,
                price: Number(v.price),
                quantity: inv.quantity,
                minQuantity: inv.minQuantity,
                updatedAt: inv.updatedAt,
                status: inv.quantity <= 0 ? 'out_of_stock' : inv.quantity <= inv.minQuantity ? 'low_stock' : 'in_stock'
            });
        }
        return result;
    }
    async updateInventory(variantId, quantity, type = 'import', note) {
        let inv = await this.inventoryRepo.findOne({ where: { variantId } });
        if (!inv) {
            inv = await this.inventoryRepo.save({
                variantId,
                quantity: 0,
                minQuantity: 10
            });
        }
        const change = Number(quantity);
        if (type === 'import') {
            inv.quantity += change;
        }
        else if (type === 'set') {
            inv.quantity = change;
        }
        else {
            inv.quantity = Math.max(0, inv.quantity - change);
        }
        await this.inventoryRepo.save(inv);
        await this.inventoryTxRepo.save({
            inventoryId: inv.inventoryId,
            type: type === 'import' ? enums_1.InventoryTransactionType.IMPORT : enums_1.InventoryTransactionType.EXPORT,
            quantityChange: change,
            note: note || 'Cập nhật kho từ Admin',
            createdBy: null
        });
        return { message: 'Cập nhật số lượng kho thành công', quantity: inv.quantity };
    }
    // 8. BANNERS
    async getBanners() {
        return this.bannerRepo.find({ order: { sortOrder: 'ASC' } });
    }
    async saveBanner(body) {
        const { bannerId, image, title, link, sortOrder } = body;
        if (bannerId) {
            await this.bannerRepo.update({ bannerId }, { image, title, link, sortOrder });
        }
        else {
            await this.bannerRepo.save({
                image,
                title: title || null,
                link: link || null,
                sortOrder: sortOrder || 0,
                status: enums_1.RecordStatus.ACTIVE
            });
        }
        return { message: 'Lưu banner thành công' };
    }
    async toggleBannerStatus(id) {
        const b = await this.bannerRepo.findOne({ where: { bannerId: id } });
        if (!b)
            throw new common_1.NotFoundException('Không tìm thấy banner');
        b.status = b.status === enums_1.RecordStatus.ACTIVE ? enums_1.RecordStatus.INACTIVE : enums_1.RecordStatus.ACTIVE;
        await this.bannerRepo.save(b);
        return { message: 'Đổi trạng thái banner thành công', status: b.status };
    }
    async deleteBanner(id) {
        await this.bannerRepo.delete({ bannerId: id });
        return { message: 'Xóa banner thành công' };
    }
    // 9. REVIEWS
    async getReviews() {
        const reviews = await this.reviewRepo.find({
            relations: ['product', 'user'],
            order: { createdAt: 'DESC' }
        });
        return reviews.map((r) => ({
            reviewId: r.reviewId,
            productName: r.product?.name || 'Sản phẩm',
            userName: r.user?.fullName || 'Khách hàng',
            rating: r.rating,
            comment: r.comment,
            reply: r.reply,
            replyAt: r.replyAt,
            createdAt: r.createdAt
        }));
    }
    async replyReview(reviewId, reply, adminUserId) {
        const rev = await this.reviewRepo.findOne({ where: { reviewId } });
        if (!rev)
            throw new common_1.NotFoundException('Không tìm thấy đánh giá');
        rev.reply = reply;
        rev.replyAt = new Date();
        if (adminUserId)
            rev.repliedBy = adminUserId;
        await this.reviewRepo.save(rev);
        return { message: 'Phản hồi đánh giá thành công' };
    }
    async deleteReview(reviewId) {
        await this.reviewRepo.delete({ reviewId });
        return { message: 'Xóa đánh giá thành công' };
    }
    // 10. STORES
    async getStores() {
        return this.storeRepo.find({ order: { storeId: 'ASC' } });
    }
    async saveStore(body) {
        const { storeId, storeName, phone, address, latitude, longitude } = body;
        if (storeId) {
            await this.storeRepo.update({ storeId }, { storeName, phone, address, latitude, longitude });
        }
        else {
            await this.storeRepo.save({
                storeName,
                phone,
                address,
                latitude: latitude || '10.7731000',
                longitude: longitude || '106.7042000',
                status: enums_1.RecordStatus.ACTIVE
            });
        }
        return { message: 'Lưu chi nhánh cửa hàng thành công' };
    }
    async toggleStoreStatus(id) {
        const st = await this.storeRepo.findOne({ where: { storeId: id } });
        if (!st)
            throw new common_1.NotFoundException('Không tìm thấy cửa hàng');
        st.status = st.status === enums_1.RecordStatus.ACTIVE ? enums_1.RecordStatus.INACTIVE : enums_1.RecordStatus.ACTIVE;
        await this.storeRepo.save(st);
        return { message: 'Đổi trạng thái cửa hàng thành công', status: st.status };
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(1, (0, typeorm_1.InjectRepository)(order_item_entity_1.OrderItem)),
    __param(2, (0, typeorm_1.InjectRepository)(order_item_topping_entity_1.OrderItemTopping)),
    __param(3, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(4, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __param(5, (0, typeorm_1.InjectRepository)(topping_entity_1.Topping)),
    __param(6, (0, typeorm_1.InjectRepository)(product_topping_entity_1.ProductTopping)),
    __param(7, (0, typeorm_1.InjectRepository)(category_entity_1.Category)),
    __param(8, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(9, (0, typeorm_1.InjectRepository)(role_entity_1.Role)),
    __param(10, (0, typeorm_1.InjectRepository)(order_status_history_entity_1.OrderStatusHistory)),
    __param(11, (0, typeorm_1.InjectRepository)(coupon_entity_1.Coupon)),
    __param(12, (0, typeorm_1.InjectRepository)(inventory_entity_1.Inventory)),
    __param(13, (0, typeorm_1.InjectRepository)(inventory_transaction_entity_1.InventoryTransaction)),
    __param(14, (0, typeorm_1.InjectRepository)(banner_entity_1.Banner)),
    __param(15, (0, typeorm_1.InjectRepository)(review_entity_1.Review)),
    __param(16, (0, typeorm_1.InjectRepository)(store_entity_1.Store)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], AdminService);
