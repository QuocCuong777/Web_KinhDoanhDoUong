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
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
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
const cart_service_1 = require("../cart/cart.service");
const addresses_service_1 = require("../addresses/addresses.service");
const momo_service_1 = require("../../payment/momo.service");
const vnpay_service_1 = require("../../payment/vnpay.service");
const vietqr_service_1 = require("../../payment/vietqr.service");
const enums_1 = require("../../common/enums");
const DEFAULT_SHIPPING_FEE = 15000;
const POINTS_PER_10000_VND = 1;
let OrdersService = class OrdersService {
    constructor(orderRepo, orderItemRepo, orderItemToppingRepo, paymentRepo, historyRepo, couponRepo, couponUsageRepo, storeRepo, rewardPointRepo, variantRepo, toppingRepo, cartService, addressesService, momoService, vnpayService, vietqrService) {
        this.orderRepo = orderRepo;
        this.orderItemRepo = orderItemRepo;
        this.orderItemToppingRepo = orderItemToppingRepo;
        this.paymentRepo = paymentRepo;
        this.historyRepo = historyRepo;
        this.couponRepo = couponRepo;
        this.couponUsageRepo = couponUsageRepo;
        this.storeRepo = storeRepo;
        this.rewardPointRepo = rewardPointRepo;
        this.variantRepo = variantRepo;
        this.toppingRepo = toppingRepo;
        this.cartService = cartService;
        this.addressesService = addressesService;
        this.momoService = momoService;
        this.vnpayService = vnpayService;
        this.vietqrService = vietqrService;
    }
    async create(userId, dto) {
        const cart = await this.cartService.getCart(userId);
        if (!cart.items.length) {
            throw new common_1.BadRequestException('Gio hang trong');
        }
        const lineItems = cart.items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
            sugarLevel: item.sugarLevel,
            iceLevel: item.iceLevel,
            note: item.note,
            toppings: item.toppings.map((t) => ({
                toppingId: t.toppingId,
                quantity: t.quantity,
                price: t.price
            }))
        }));
        let shipping = {
            receiverName: dto.shipReceiverName ?? null,
            phone: dto.shipPhone ?? null,
            province: dto.shipProvince ?? null,
            district: dto.shipDistrict ?? null,
            ward: dto.shipWard ?? null,
            street: dto.shipStreet ?? null,
            addressId: dto.addressId ?? null
        };
        if (dto.addressId) {
            const address = await this.addressesService.findOneForUser(userId, dto.addressId);
            shipping = {
                addressId: address.addressId,
                receiverName: address.receiverName,
                phone: address.phone,
                province: address.province,
                district: address.district,
                ward: address.ward,
                street: address.street
            };
        }
        if (!shipping.receiverName || !shipping.phone || !shipping.street) {
            throw new common_1.BadRequestException('Vui long nhap day du thong tin giao hang');
        }
        const subtotal = cart.subtotal;
        let discount = 0;
        let shippingFee = DEFAULT_SHIPPING_FEE;
        let coupon = null;
        if (dto.couponCode) {
            coupon = await this.validateCoupon(dto.couponCode, subtotal, userId);
            if (coupon.code === 'FREESHIP') {
                shippingFee = 0;
            }
            else {
                discount = this.calculateDiscount(coupon, subtotal);
            }
        }
        const total = Math.max(0, subtotal - discount + shippingFee);
        const order = await this.saveOrder({
            userId,
            guestName: null,
            guestPhone: null,
            guestEmail: null,
            addressId: shipping.addressId,
            coupon,
            subtotal,
            discount,
            shippingFee,
            total,
            paymentMethod: dto.paymentMethod,
            note: dto.note ?? null,
            shipping: {
                receiverName: shipping.receiverName,
                phone: shipping.phone,
                province: shipping.province ?? '',
                district: shipping.district ?? '',
                ward: shipping.ward ?? '',
                street: shipping.street,
                addressId: shipping.addressId
            },
            lineItems,
            createdBy: userId
        });
        if (coupon) {
            await this.couponUsageRepo.save({
                couponId: coupon.couponId,
                userId,
                orderId: order.orderId
            });
            if (coupon.quantity > 0) {
                coupon.quantity -= 1;
                await this.couponRepo.save(coupon);
            }
        }
        if (order.paymentMethod === enums_1.PaymentMethod.COD) {
            await this.cartService.clearCart(userId);
        }
        const pointsEarned = await this.awardLoyaltyPoints(userId, order.orderId, total);
        const detail = await this.findOne(userId, order.orderId);
        let checkoutUrl;
        let bankTransferInfo = null;
        if (order.paymentMethod === enums_1.PaymentMethod.MOMO) {
            const response = await this.momoService.createPayment(order.orderId.toString(), total);
            checkoutUrl = response.checkoutUrl;
        }
        else if (order.paymentMethod === enums_1.PaymentMethod.VNPAY) {
            const response = this.vnpayService.createPayment(order.orderId.toString(), total);
            checkoutUrl = response.checkoutUrl;
        }
        else if (order.paymentMethod === enums_1.PaymentMethod.BANK_TRANSFER) {
            bankTransferInfo = this.vietqrService.createPayment(order.orderId.toString(), total);
        }
        return { ...detail, pointsEarned, isGuest: false, checkoutUrl, bankTransferInfo };
    }
    async createGuestOrder(dto) {
        const lineItems = await this.prepareLineItemsFromDto(dto.items);
        const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
        const shippingFee = DEFAULT_SHIPPING_FEE;
        const total = subtotal + shippingFee;
        const shipping = {
            receiverName: dto.shipReceiverName,
            phone: dto.shipPhone,
            province: dto.shipProvince,
            district: dto.shipDistrict,
            ward: dto.shipWard,
            street: dto.shipStreet,
            addressId: null
        };
        const order = await this.saveOrder({
            userId: null,
            guestName: dto.shipReceiverName,
            guestPhone: dto.shipPhone,
            guestEmail: dto.guestEmail ?? null,
            addressId: null,
            coupon: null,
            subtotal,
            discount: 0,
            shippingFee,
            total,
            paymentMethod: dto.paymentMethod,
            note: dto.note ?? null,
            shipping,
            lineItems,
            createdBy: null
        });
        const detail = await this.findOrderById(order.orderId);
        let checkoutUrl;
        let bankTransferInfo = null;
        if (order.paymentMethod === enums_1.PaymentMethod.MOMO) {
            const response = await this.momoService.createPayment(order.orderId.toString(), total);
            checkoutUrl = response.checkoutUrl;
        }
        else if (order.paymentMethod === enums_1.PaymentMethod.VNPAY) {
            const response = this.vnpayService.createPayment(order.orderId.toString(), total);
            checkoutUrl = response.checkoutUrl;
        }
        else if (order.paymentMethod === enums_1.PaymentMethod.BANK_TRANSFER) {
            bankTransferInfo = this.vietqrService.createPayment(order.orderId.toString(), total);
        }
        return { ...detail, pointsEarned: 0, isGuest: true, checkoutUrl, bankTransferInfo };
    }
    async findGuestOrder(userId, role, orderCode, phone) {
        if (!orderCode?.trim() || !phone?.trim()) {
            throw new common_1.BadRequestException('Vui long nhap ma don hang va so dien thoai');
        }
        const where = {
            orderCode: orderCode.trim().toUpperCase(),
            shipPhone: phone.trim()
        };
        if (role !== 'admin') {
            where.userId = userId;
        }
        const order = await this.orderRepo.findOne({ where });
        if (!order) {
            throw new common_1.NotFoundException('Khong tim thay don hang');
        }
        const detail = await this.findOrderById(order.orderId, userId);
        return { ...detail, pointsEarned: 0, isGuest: false };
    }
    async findAll(userId) {
        const orders = await this.orderRepo.find({
            where: { userId },
            order: { createdAt: 'DESC' }
        });
        return orders.map((o) => this.toSummary(o));
    }
    async findOne(userId, orderId) {
        const order = await this.orderRepo.findOne({ where: { orderId, userId } });
        if (!order) {
            throw new common_1.NotFoundException('Khong tim thay don hang');
        }
        const detail = await this.findOrderById(orderId, userId);
        const pointsEarned = await this.getPointsEarnedForOrder(orderId);
        return { ...detail, pointsEarned, isGuest: false };
    }
    async cancelOrder(userId, orderId) {
        const order = await this.orderRepo.findOne({ where: { orderId, userId } });
        if (!order) {
            throw new common_1.NotFoundException('Khong tim thay don hang');
        }
        const cancellable = [enums_1.OrderStatus.PENDING, enums_1.OrderStatus.CONFIRMED].includes(order.orderStatus);
        if (!cancellable) {
            throw new common_1.BadRequestException('Don hang khong the huy o trang thai nay');
        }
        order.orderStatus = enums_1.OrderStatus.CANCELLED;
        await this.orderRepo.save(order);
        await this.historyRepo.save({
            orderId: order.orderId,
            status: enums_1.OrderStatus.CANCELLED,
            createdBy: userId
        });
        return { message: 'Da huy don hang', orderId: order.orderId };
    }
    async saveOrder(params) {
        const store = await this.storeRepo.findOne({
            where: { status: enums_1.RecordStatus.ACTIVE },
            order: { storeId: 'ASC' }
        });
        if (!store) {
            throw new common_1.BadRequestException('Chua co cua hang hoat dong');
        }
        const orderCode = `CS${Date.now().toString(36).toUpperCase()}`;
        const order = await this.orderRepo.save({
            userId: params.userId,
            guestName: params.guestName,
            guestPhone: params.guestPhone,
            guestEmail: params.guestEmail,
            addressId: params.addressId,
            couponId: params.coupon?.couponId ?? null,
            storeId: store.storeId,
            orderCode,
            subtotal: String(params.subtotal),
            discount: String(params.discount),
            shippingFee: String(params.shippingFee),
            total: String(params.total),
            paymentMethod: params.paymentMethod,
            orderStatus: enums_1.OrderStatus.PENDING,
            note: params.note,
            shipReceiverName: params.shipping.receiverName,
            shipPhone: params.shipping.phone,
            shipProvince: params.shipping.province,
            shipDistrict: params.shipping.district,
            shipWard: params.shipping.ward,
            shipStreet: params.shipping.street
        });
        for (const item of params.lineItems) {
            const orderItem = await this.orderItemRepo.save({
                orderId: order.orderId,
                variantId: item.variantId,
                quantity: item.quantity,
                unitPrice: String(item.unitPrice),
                lineTotal: String(item.lineTotal),
                sugarLevel: item.sugarLevel,
                iceLevel: item.iceLevel,
                note: item.note
            });
            for (const topping of item.toppings) {
                await this.orderItemToppingRepo.save({
                    orderItemId: orderItem.orderItemId,
                    toppingId: topping.toppingId,
                    quantity: topping.quantity,
                    price: String(topping.price)
                });
            }
        }
        await this.paymentRepo.save({
            orderId: order.orderId,
            method: params.paymentMethod,
            gateway: params.paymentMethod === enums_1.PaymentMethod.COD ? null : params.paymentMethod,
            amount: String(params.total),
            status: enums_1.PaymentStatus.PENDING
        });
        await this.historyRepo.save({
            orderId: order.orderId,
            status: enums_1.OrderStatus.PENDING,
            createdBy: params.createdBy
        });
        return order;
    }
    async prepareLineItemsFromDto(items) {
        const lineItems = [];
        for (const dto of items) {
            const variant = await this.variantRepo.findOne({
                where: { variantId: dto.variantId, status: enums_1.RecordStatus.ACTIVE }
            });
            if (!variant) {
                throw new common_1.NotFoundException(`Khong tim thay bien the ${dto.variantId}`);
            }
            const quantity = dto.quantity ?? 1;
            const toppings = [];
            let toppingsTotal = 0;
            if (dto.toppings?.length) {
                for (const t of dto.toppings) {
                    const topping = await this.toppingRepo.findOne({
                        where: { toppingId: t.toppingId, status: enums_1.RecordStatus.ACTIVE }
                    });
                    if (!topping) {
                        throw new common_1.BadRequestException(`Topping ${t.toppingId} khong hop le`);
                    }
                    const toppingQty = t.quantity ?? 1;
                    toppingsTotal += Number(topping.price) * toppingQty;
                    toppings.push({
                        toppingId: topping.toppingId,
                        quantity: toppingQty,
                        price: Number(topping.price)
                    });
                }
            }
            const unitPrice = Number(variant.price);
            const lineTotal = (unitPrice + toppingsTotal / quantity) * quantity;
            lineItems.push({
                variantId: variant.variantId,
                quantity,
                unitPrice,
                lineTotal,
                sugarLevel: dto.sugarLevel ?? null,
                iceLevel: dto.iceLevel ?? null,
                note: dto.note ?? null,
                toppings
            });
        }
        return lineItems;
    }
    async awardLoyaltyPoints(userId, orderId, total) {
        const points = Math.floor(total / 10000) * POINTS_PER_10000_VND;
        if (points <= 0) {
            return 0;
        }
        await this.rewardPointRepo.save({
            userId,
            orderId,
            point: points,
            type: enums_1.RewardPointType.EARN
        });
        return points;
    }
    async getPointsEarnedForOrder(orderId) {
        const record = await this.rewardPointRepo.findOne({
            where: { orderId, type: enums_1.RewardPointType.EARN }
        });
        return record?.point ?? 0;
    }
    async findOrderById(orderId, userId) {
        const order = await this.orderRepo.findOne({
            where: userId === undefined || userId === null ? { orderId } : { orderId, userId }
        });
        if (!order) {
            throw new common_1.NotFoundException('Khong tim thay don hang');
        }
        const items = await this.orderItemRepo.find({ where: { orderId } });
        const enrichedItems = [];
        for (const item of items) {
            const toppings = await this.orderItemToppingRepo.find({
                where: { orderItemId: item.orderItemId }
            });
            enrichedItems.push({
                orderItemId: item.orderItemId,
                variantId: item.variantId,
                quantity: item.quantity,
                unitPrice: Number(item.unitPrice),
                lineTotal: Number(item.lineTotal),
                sugarLevel: item.sugarLevel,
                iceLevel: item.iceLevel,
                note: item.note,
                toppings: toppings.map((t) => ({
                    toppingId: t.toppingId,
                    quantity: t.quantity,
                    price: Number(t.price)
                }))
            });
        }
        const payment = await this.paymentRepo.findOne({ where: { orderId } });
        const histories = await this.historyRepo.find({
            where: { orderId },
            order: { createdAt: 'ASC' }
        });
        return {
            ...this.toSummary(order),
            items: enrichedItems,
            payment: payment
                ? {
                    paymentId: payment.paymentId,
                    method: payment.method,
                    gateway: payment.gateway,
                    amount: Number(payment.amount),
                    status: payment.status,
                    paidAt: payment.paidAt
                }
                : null,
            statusHistories: histories.map((h) => ({
                status: h.status,
                createdAt: h.createdAt
            }))
        };
    }
    toSummary(order) {
        return {
            orderId: order.orderId,
            orderCode: order.orderCode,
            subtotal: Number(order.subtotal),
            discount: Number(order.discount),
            shippingFee: Number(order.shippingFee),
            total: Number(order.total),
            paymentMethod: order.paymentMethod,
            orderStatus: order.orderStatus,
            note: order.note,
            shipReceiverName: order.shipReceiverName,
            shipPhone: order.shipPhone,
            shipProvince: order.shipProvince,
            shipDistrict: order.shipDistrict,
            shipWard: order.shipWard,
            shipStreet: order.shipStreet,
            createdAt: order.createdAt
        };
    }
    async validateCoupon(code, subtotal, userId) {
        const coupon = await this.couponRepo.findOne({
            where: { code: code.toUpperCase(), status: enums_1.RecordStatus.ACTIVE }
        });
        if (!coupon) {
            throw new common_1.BadRequestException('Ma giam gia khong hop le');
        }
        const now = new Date();
        if (now < coupon.startDate || now > coupon.endDate) {
            throw new common_1.BadRequestException('Ma giam gia da het han');
        }
        if (Number(coupon.minOrder) > subtotal) {
            throw new common_1.BadRequestException(`Don hang toi thieu ${Number(coupon.minOrder).toLocaleString('vi-VN')}d`);
        }
        if (coupon.quantity <= 0) {
            throw new common_1.BadRequestException('Ma giam gia da het luot su dung');
        }
        const used = await this.couponUsageRepo.findOne({
            where: { couponId: coupon.couponId, userId }
        });
        if (used) {
            throw new common_1.BadRequestException('Ban da su dung ma giam gia nay');
        }
        return coupon;
    }
    calculateDiscount(coupon, subtotal) {
        if (coupon.discountType === enums_1.DiscountType.PERCENT) {
            let discount = (subtotal * Number(coupon.discountValue)) / 100;
            if (coupon.maxDiscount) {
                discount = Math.min(discount, Number(coupon.maxDiscount));
            }
            return discount;
        }
        return Number(coupon.discountValue);
    }
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(1, (0, typeorm_1.InjectRepository)(order_item_entity_1.OrderItem)),
    __param(2, (0, typeorm_1.InjectRepository)(order_item_topping_entity_1.OrderItemTopping)),
    __param(3, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(4, (0, typeorm_1.InjectRepository)(order_status_history_entity_1.OrderStatusHistory)),
    __param(5, (0, typeorm_1.InjectRepository)(coupon_entity_1.Coupon)),
    __param(6, (0, typeorm_1.InjectRepository)(coupon_usage_entity_1.CouponUsage)),
    __param(7, (0, typeorm_1.InjectRepository)(store_entity_1.Store)),
    __param(8, (0, typeorm_1.InjectRepository)(reward_point_entity_1.RewardPoint)),
    __param(9, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __param(10, (0, typeorm_1.InjectRepository)(topping_entity_1.Topping)),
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
        cart_service_1.CartService,
        addresses_service_1.AddressesService,
        momo_service_1.MomoService,
        vnpay_service_1.VnpayService,
        vietqr_service_1.VietQRService])
], OrdersService);
