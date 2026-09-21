"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VnpayService = void 0;
const common_1 = require("@nestjs/common");
const crypto = __importStar(require("crypto"));
let VnpayService = class VnpayService {
    createPayment(orderId, amount, ipAddr = '127.0.0.1') {
        const tmnCode = process.env.VNPAY_TMN_CODE;
        const secretKey = process.env.VNPAY_HASH_SECRET;
        let vnpUrl = process.env.VNPAY_URL;
        const returnUrl = process.env.VNPAY_RETURN_URL;
        if (!tmnCode || !secretKey || !vnpUrl || !returnUrl) {
            console.warn('VNPAY config missing, returning dummy URL');
            return { provider: 'VNPay', checkoutUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html' };
        }
        const date = new Date();
        const createDate = this.formatDate(date);
        // Calculate expire date (15 mins later)
        date.setMinutes(date.getMinutes() + 15);
        const expireDate = this.formatDate(date);
        let vnp_Params = {
            vnp_Version: '2.1.0',
            vnp_Command: 'pay',
            vnp_TmnCode: tmnCode,
            vnp_Locale: 'vn',
            vnp_CurrCode: 'VND',
            vnp_TxnRef: orderId,
            vnp_OrderInfo: `Thanh_toan_don_hang_${orderId}`,
            vnp_OrderType: 'other',
            vnp_Amount: Math.round(amount * 100), // VNPAY requires amount in VND * 100 (integer)
            vnp_ReturnUrl: returnUrl,
            vnp_IpAddr: ipAddr,
            vnp_CreateDate: createDate,
            vnp_ExpireDate: expireDate
        };
        vnp_Params = this.sortObject(vnp_Params);
        const signData = this.stringifyParams(vnp_Params);
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(signData).digest('hex');
        vnp_Params['vnp_SecureHash'] = signed;
        vnpUrl += '?' + this.stringifyParams(vnp_Params);
        return {
            provider: 'VNPay',
            checkoutUrl: vnpUrl
        };
    }
    verifyCallback(query) {
        const secretKey = process.env.VNPAY_HASH_SECRET;
        if (!secretKey)
            return { verified: false, isSuccess: false, orderId: null };
        let vnp_Params = { ...query };
        const secureHash = vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHashType'];
        vnp_Params = this.sortObject(vnp_Params);
        const signData = this.stringifyParams(vnp_Params);
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(signData).digest('hex');
        if (secureHash === signed) {
            const isSuccess = vnp_Params['vnp_ResponseCode'] === '00';
            return { verified: true, isSuccess, orderId: vnp_Params['vnp_TxnRef'] };
        }
        return { verified: false, isSuccess: false, orderId: null };
    }
    sortObject(obj) {
        const sorted = {};
        const keys = Object.keys(obj).sort();
        for (const key of keys) {
            sorted[encodeURIComponent(key)] = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
        }
        return sorted;
    }
    stringifyParams(params) {
        const parts = [];
        for (const key in params) {
            if (Object.prototype.hasOwnProperty.call(params, key)) {
                parts.push(`${key}=${params[key]}`);
            }
        }
        return parts.join('&');
    }
    formatDate(date) {
        // VNPay strictly requires GMT+7 time
        const gmt7Date = new Date(date.getTime() + (7 * 60 * 60 * 1000) + (date.getTimezoneOffset() * 60 * 1000));
        const pad = (n) => (n < 10 ? '0' + n : n);
        return `${gmt7Date.getFullYear()}${pad(gmt7Date.getMonth() + 1)}${pad(gmt7Date.getDate())}${pad(gmt7Date.getHours())}${pad(gmt7Date.getMinutes())}${pad(gmt7Date.getSeconds())}`;
    }
};
exports.VnpayService = VnpayService;
exports.VnpayService = VnpayService = __decorate([
    (0, common_1.Injectable)()
], VnpayService);
