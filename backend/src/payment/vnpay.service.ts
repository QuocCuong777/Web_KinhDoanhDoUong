import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class VnpayService {
  createPayment(orderId: string, amount: number, ipAddr: string = '127.0.0.1') {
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

    let vnp_Params: Record<string, string | number> = {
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

  verifyCallback(query: Record<string, string>) {
    const secretKey = process.env.VNPAY_HASH_SECRET;
    if (!secretKey) return { verified: false, isSuccess: false, orderId: null };

    let vnp_Params = { ...query };
    const secureHash = vnp_Params['vnp_SecureHash'];

    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    vnp_Params = this.sortObject(vnp_Params) as any;
    const signData = this.stringifyParams(vnp_Params);
    
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(signData).digest('hex');

    if (secureHash === signed) {
      const isSuccess = vnp_Params['vnp_ResponseCode'] === '00';
      return { verified: true, isSuccess, orderId: vnp_Params['vnp_TxnRef'] };
    }

    return { verified: false, isSuccess: false, orderId: null };
  }

  private sortObject(obj: Record<string, string | number>) {
    const sorted: Record<string, string | number> = {};
    const keys = Object.keys(obj).sort();
    for (const key of keys) {
      sorted[encodeURIComponent(key)] = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
    }
    return sorted;
  }

  private stringifyParams(params: Record<string, string | number>) {
    const parts = [];
    for (const key in params) {
      if (Object.prototype.hasOwnProperty.call(params, key)) {
        parts.push(`${key}=${params[key]}`);
      }
    }
    return parts.join('&');
  }

  private formatDate(date: Date) {
    // VNPay strictly requires GMT+7 time
    const gmt7Date = new Date(date.getTime() + (7 * 60 * 60 * 1000) + (date.getTimezoneOffset() * 60 * 1000));
    const pad = (n: number) => (n < 10 ? '0' + n : n);
    return `${gmt7Date.getFullYear()}${pad(gmt7Date.getMonth() + 1)}${pad(gmt7Date.getDate())}${pad(gmt7Date.getHours())}${pad(gmt7Date.getMinutes())}${pad(gmt7Date.getSeconds())}`;
  }
}
