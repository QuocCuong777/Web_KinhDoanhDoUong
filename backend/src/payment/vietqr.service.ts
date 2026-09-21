import { Injectable } from '@nestjs/common';

/**
 * VietQR Service - Tạo QR code chuyển khoản ngân hàng qua VietQR Quick Link API (miễn phí).
 *
 * Thông tin tài khoản nhận tiền:
 *   Ngân hàng: MB Bank (BIN: 970422)
 *   Chủ TK   : TRAN QUOC CUONG
 *   Số TK    : 0961933744
 */
@Injectable()
export class VietQRService {
  /** MB Bank BIN code theo chuẩn Napas */
  private readonly BANK_BIN = '970422';
  private readonly BANK_NAME = 'MB Bank';
  private readonly ACCOUNT_NO = '0961933744';
  private readonly ACCOUNT_NAME = 'TRAN QUOC CUONG';
  /** VietQR Quick Link template: compact2 (có logo ngân hàng) */
  private readonly TEMPLATE = 'compact2';

  /**
   * Tạo thông tin thanh toán QR cho một đơn hàng.
   * @param orderId  Mã đơn hàng (dùng làm nội dung chuyển khoản)
   * @param amount   Số tiền cần chuyển (VND, nguyên)
   */
  createPayment(orderId: string, amount: number) {
    const transferContent = `DH ${orderId}`;

    // VietQR Quick Link API - miễn phí, không cần API key
    // Docs: https://www.vietqr.io/danh-sach-api/link-tao-ma-nhanh
    const qrUrl = new URL(
      `https://img.vietqr.io/image/${this.BANK_BIN}-${this.ACCOUNT_NO}-${this.TEMPLATE}.png`
    );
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
}
