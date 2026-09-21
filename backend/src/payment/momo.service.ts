import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class MomoService {
  async createPayment(orderId: string, amount: number) {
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
      const data = (await response.json()) as any;
      
      if (data && data.payUrl) {
        return { provider: 'MoMo', checkoutUrl: data.payUrl };
      }
      console.error('MoMo response error', data);
      throw new Error('MoMo failed to return payUrl');
    } catch (err) {
      console.error('MoMo API error', err);
      throw new InternalServerErrorException('Lỗi kết nối cổng thanh toán MoMo');
    }
  }

  verifyCallback(body: any) {
    const accessKey = process.env.MOMO_ACCESS_KEY;
    const secretKey = process.env.MOMO_SECRET_KEY;

    if (!accessKey || !secretKey) return { verified: false, isSuccess: false, orderId: null };

    const {
      partnerCode,
      orderId,
      requestId,
      amount,
      orderInfo,
      orderType,
      transId,
      resultCode,
      message,
      payType,
      responseTime,
      extraData,
      signature
    } = body;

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
}
