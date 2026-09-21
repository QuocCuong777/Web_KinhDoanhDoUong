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
exports.MomoService = void 0;
const common_1 = require("@nestjs/common");
const crypto = __importStar(require("crypto"));
let MomoService = class MomoService {
    async createPayment(orderId, amount) {
        const partnerCode = process.env.MOMO_PARTNER_CODE;
        const accessKey = process.env.MOMO_ACCESS_KEY;
        const secretKey = process.env.MOMO_SECRET_KEY;
        const apiUrl = process.env.MOMO_API_URL;
        const returnUrl = process.env.MOMO_RETURN_URL;
        if (!partnerCode || !accessKey || !secretKey || !apiUrl || !returnUrl) {
            console.warn('MOMO config missing, returning dummy URL');
            return { provider: 'MoMo', checkoutUrl: 'https://test-payment.momo.vn/gw_payment/transaction.do' };
        }
        const requestId = partnerCode + new Date().getTime();
        const orderInfo = `Thanh toan don hang ${orderId}`;
        // Using returnUrl as IPN url for testing since sandbox IPN needs a public endpoint.
        // In production, ipnUrl should be the backend API webhook.
        const notifyUrl = returnUrl;
        const extraData = '';
        const requestType = 'captureWallet';
        // Before sign
        const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${notifyUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${returnUrl}&requestId=${requestId}&requestType=${requestType}`;
        const signature = crypto.createHmac('sha256', secretKey)
            .update(rawSignature)
            .digest('hex');
        const requestBody = {
            partnerCode,
            partnerName: 'Coffee Shop',
            storeId: 'MomoTestStore',
            requestId,
            amount,
            orderId,
            orderInfo,
            redirectUrl: returnUrl,
            ipnUrl: notifyUrl,
            lang: 'vi',
            extraData,
            requestType,
            signature
        };
        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody)
            });
            const data = (await response.json());
            if (data && data.payUrl) {
                return { provider: 'MoMo', checkoutUrl: data.payUrl };
            }
            console.error('MoMo response error', data);
            throw new Error('MoMo failed to return payUrl');
        }
        catch (err) {
            console.error('MoMo API error', err);
            throw new common_1.InternalServerErrorException('Lỗi kết nối cổng thanh toán MoMo');
        }
    }
    verifyCallback(body) {
        const accessKey = process.env.MOMO_ACCESS_KEY;
        const secretKey = process.env.MOMO_SECRET_KEY;
        if (!accessKey || !secretKey)
            return { verified: false, isSuccess: false, orderId: null };
        const { partnerCode, orderId, requestId, amount, orderInfo, orderType, transId, resultCode, message, payType, responseTime, extraData, signature } = body;
        const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`;
        const expectedSignature = crypto.createHmac('sha256', secretKey)
            .update(rawSignature)
            .digest('hex');
        if (signature === expectedSignature) {
            const isSuccess = resultCode === 0;
            return { verified: true, isSuccess, orderId };
        }
        return { verified: false, isSuccess: false, orderId: null };
    }
};
exports.MomoService = MomoService;
exports.MomoService = MomoService = __decorate([
    (0, common_1.Injectable)()
], MomoService);
