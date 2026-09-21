"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VietQRService = void 0;
const common_1 = require("@nestjs/common");
/**
 * VietQR Service - Tạo QR code chuyển khoản ngân hàng qua VietQR Quick Link API (miễn phí).
 *
 * Thông tin tài khoản nhận tiền:
 *   Ngân hàng: MB Bank (BIN: 970422)
 *   Chủ TK   : TRAN QUOC CUONG
 *   Số TK    : 0961933744
 */
let VietQRService = class VietQRService {
    constructor() {
        /** MB Bank BIN code theo chuẩn Napas */
        this.BANK_BIN = '970422';
        this.BANK_NAME = 'MB Bank';
        this.ACCOUNT_NO = '0961933744';
        this.ACCOUNT_NAME = 'TRAN QUOC CUONG';
        /** VietQR Quick Link template: compact2 (có logo ngân hàng) */
        this.TEMPLATE = 'compact2';
    }
    /**
     * Tạo thông tin thanh toán QR cho một đơn hàng.
     * @param orderId  Mã đơn hàng (dùng làm nội dung chuyển khoản)
     * @param amount   Số tiền cần chuyển (VND, nguyên)
     */
    createPayment(orderId, amount) {
        const transferContent = `DH ${orderId}`;
        // VietQR Quick Link API - miễn phí, không cần API key
        // Docs: https://www.vietqr.io/danh-sach-api/link-tao-ma-nhanh
        const qrUrl = new URL(`https://img.vietqr.io/image/${this.BANK_BIN}-${this.ACCOUNT_NO}-${this.TEMPLATE}.png`);
        qrUrl.searchParams.set('amount', String(Math.round(amount)));
        qrUrl.searchParams.set('addInfo', transferContent);
        qrUrl.searchParams.set('accountName', this.ACCOUNT_NAME);
        return {
            provider: 'bank_transfer',
            qrDataUrl: qrUrl.toString(),
            bankName: this.BANK_NAME,
            bankBin: this.BANK_BIN,
            accountNo: this.ACCOUNT_NO,
            accountName: this.ACCOUNT_NAME,
            amount: Math.round(amount),
            transferContent
        };
    }
};
exports.VietQRService = VietQRService;
exports.VietQRService = VietQRService = __decorate([
    (0, common_1.Injectable)()
], VietQRService);
