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
exports.PaymentController = void 0;
const common_1 = require("@nestjs/common");
const momo_service_1 = require("./momo.service");
const vnpay_service_1 = require("./vnpay.service");
const vietqr_service_1 = require("./vietqr.service");
const typeorm_1 = require("@nestjs/typeorm");
const payment_entity_1 = require("../entities/payment.entity");
const order_entity_1 = require("../entities/order.entity");
const order_status_history_entity_1 = require("../entities/order-status-history.entity");
const typeorm_2 = require("typeorm");
const enums_1 = require("../common/enums");
const cart_service_1 = require("../modules/cart/cart.service");
let PaymentController = class PaymentController {
    constructor(momoService, vnpayService, vietqrService, paymentRepo, orderRepo, historyRepo, cartService) {
        this.momoService = momoService;
        this.vnpayService = vnpayService;
        this.vietqrService = vietqrService;
        this.paymentRepo = paymentRepo;
        this.orderRepo = orderRepo;
        this.historyRepo = historyRepo;
        this.cartService = cartService;
    }
    async vnpayCallback(query, res) {
        const result = this.vnpayService.verifyCallback(query);
        if (result.verified && result.isSuccess && result.orderId) {
            await this.updatePaymentStatus(result.orderId, 'vnpay');
        }
        const frontendUrl = process.env.VNPAY_FRONTEND_RETURN_URL || 'http://localhost:3000/checkout/payment-result';
        res.redirect(`${frontendUrl}?method=vnpay&success=${result.isSuccess ? 'true' : 'false'}&orderId=${result.orderId || ''}`);
    }
    async momoCallback(body, res) {
        const result = this.momoService.verifyCallback(body);
        if (result.verified && result.isSuccess && result.orderId) {
            await this.updatePaymentStatus(result.orderId, 'momo');
        }
        res.status(204).send();
    }
    momoReturn(query, res) {
        const result = this.momoService.verifyCallback(query);
        const returnUrl = process.env.MOMO_RETURN_URL || 'http://localhost:3000/checkout/payment-result';
        res.redirect(`${returnUrl}?method=momo&success=${result.isSuccess ? 'true' : 'false'}&orderId=${result.orderId || ''}`);
    }
    /**
     * Lấy QR code chuyển khoản cho một đơn hàng đang chờ thanh toán.
     */
    async getBankTransferQR(orderId) {
        const id = Number(orderId);
        if (isNaN(id))
            throw new common_1.BadRequestException('orderId không hợp lệ');
        const order = await this.orderRepo.findOne({ where: { orderId: id } });
        if (!order)
            throw new common_1.NotFoundException('Không tìm thấy đơn hàng');
        const payment = await this.paymentRepo.findOne({ where: { orderId: id } });
        if (!payment)
            throw new common_1.NotFoundException('Không tìm thấy thông tin thanh toán');
        if (payment.status === enums_1.PaymentStatus.PAID) {
            return { alreadyPaid: true, message: 'Đơn hàng đã được thanh toán' };
        }
        const qrInfo = this.vietqrService.createPayment(order.orderId.toString(), Number(payment.amount));
        return { alreadyPaid: false, ...qrInfo };
    }
    /**
     * Admin/Staff xác nhận đã nhận tiền chuyển khoản.
     */
    async confirmBankTransfer(body) {
        const { orderId, transactionCode } = body;
        if (!orderId)
            throw new common_1.BadRequestException('Thiếu orderId');
        const payment = await this.paymentRepo.findOne({ where: { orderId } });
        if (!payment)
            throw new common_1.NotFoundException('Không tìm thấy thông tin thanh toán');
        if (payment.status === enums_1.PaymentStatus.PAID) {
            return { message: 'Đơn hàng đã được xác nhận thanh toán trước đó' };
        }
        payment.status = enums_1.PaymentStatus.PAID;
        payment.paidAt = new Date();
        if (transactionCode) {
            payment.transactionCode = transactionCode;
        }
        await this.paymentRepo.save(payment);
        const order = await this.orderRepo.findOne({ where: { orderId } });
        if (order && order.orderStatus === enums_1.OrderStatus.PENDING) {
            order.orderStatus = enums_1.OrderStatus.CONFIRMED;
            await this.orderRepo.save(order);
            await this.historyRepo.save({
                orderId: order.orderId,
                status: enums_1.OrderStatus.CONFIRMED,
                createdBy: null
            });
            if (order.userId) {
                await this.cartService.clearCart(order.userId);
            }
        }
        return { message: 'Xác nhận thanh toán chuyển khoản thành công', orderId };
    }
    async updatePaymentStatus(orderCodeOrId, gateway) {
        try {
            const orderId = Number(orderCodeOrId);
            if (isNaN(orderId))
                return;
            const payment = await this.paymentRepo.findOne({ where: { orderId } });
            if (payment && payment.status === enums_1.PaymentStatus.PENDING) {
                payment.status = enums_1.PaymentStatus.PAID;
                payment.paidAt = new Date();
                await this.paymentRepo.save(payment);
                const order = await this.orderRepo.findOne({ where: { orderId } });
                if (order) {
                    order.orderStatus = enums_1.OrderStatus.CONFIRMED;
                    await this.orderRepo.save(order);
                    await this.historyRepo.save({
                        orderId: order.orderId,
                        status: enums_1.OrderStatus.CONFIRMED,
                        createdBy: null
                    });
                    if (order.userId) {
                        await this.cartService.clearCart(order.userId);
                    }
                }
            }
        }
        catch (err) {
            console.error(`Error updating payment status for ${gateway}`, err);
        }
    }
};
exports.PaymentController = PaymentController;
__decorate([
    (0, common_1.Get)('vnpay-callback'),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "vnpayCallback", null);
__decorate([
    (0, common_1.Post)('momo-callback'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "momoCallback", null);
__decorate([
    (0, common_1.Get)('momo-return'),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PaymentController.prototype, "momoReturn", null);
__decorate([
    (0, common_1.Get)('bank-transfer/qr/:orderId'),
    __param(0, (0, common_1.Param)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "getBankTransferQR", null);
__decorate([
    (0, common_1.Post)('bank-transfer/confirm'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "confirmBankTransfer", null);
exports.PaymentController = PaymentController = __decorate([
    (0, common_1.Controller)('payment'),
    __param(3, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(4, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(5, (0, typeorm_1.InjectRepository)(order_status_history_entity_1.OrderStatusHistory)),
    __metadata("design:paramtypes", [momo_service_1.MomoService,
        vnpay_service_1.VnpayService,
        vietqr_service_1.VietQRService,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        cart_service_1.CartService])
], PaymentController);
