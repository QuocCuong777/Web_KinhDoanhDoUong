'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import { lookupGuestOrder } from '@/lib/api';
import { getToken } from '@/lib/auth';
import type { OrderDetail } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { orderStatusLabel, paymentMethodLabel } from '@/lib/order';

function OrderContent({ order }: { order: OrderDetail }) {
  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-[24px] border border-[#7a9b58] bg-[#f5f8ee] p-4 text-sm text-[#4a5d2e]">
        Đặt hàng thành công! Lưu mã đơn <strong>{order.orderCode}</strong> và số điện thoại để tra cứu
        sau này.
      </div>

      <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#2e211b]">{order.orderCode}</h1>
            <p className="mt-1 text-[#6b5e55]">
              {new Date(order.createdAt).toLocaleString('vi-VN')}
            </p>
          </div>
          <span className="h-fit rounded-full bg-[#f1d6b7] px-4 py-2 text-[#6f4e37]">
            {orderStatusLabel(order.orderStatus)}
          </span>
        </div>

        <div className="mt-6 space-y-2 text-sm text-[#6b5e55]">
          <p>
            <strong className="text-[#2e211b]">Giao đến:</strong> {order.shipReceiverName} — {order.shipPhone}
          </p>
          <p>
            {order.shipStreet}, {order.shipWard}, {order.shipDistrict}, {order.shipProvince}
          </p>
          <p>
            <strong className="text-[#2e211b]">Thanh toán:</strong> {paymentMethodLabel(order.paymentMethod)}
          </p>
        </div>
      </div>

      <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6">
        <h2 className="font-semibold text-[#2e211b]">Chi tiết món</h2>
        <div className="mt-4 space-y-3">
          {order.items.map((item) => (
            <div key={item.orderItemId} className="flex items-start justify-between gap-3 text-sm text-[#6b5e55]">
              <div>
                <span className="font-semibold text-[#2e211b]">
                  {item.productName || `Món #${item.variantId}`}
                  {item.size ? ` (Size ${item.size})` : ''} × {item.quantity}
                </span>
                <p className="text-xs text-[#8c7a6b]">
                  {item.sugarLevel && `Đường ${item.sugarLevel}`}
                  {item.iceLevel && ` · ${item.iceLevel}`}
                  {item.toppings?.length > 0 && ` · + ${item.toppings.map((t) => t.name || `Topping #${t.toppingId}`).join(', ')}`}
                  {item.note && ` · Ghi chú: ${item.note}`}
                </p>
              </div>
              <span className="shrink-0 font-semibold text-[#2e211b]">{formatPrice(item.lineTotal)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 border-t border-[#e9dccf] pt-4 space-y-1 text-sm text-[#6b5e55]">
          <div className="flex justify-between">
            <span>Tạm tính</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Phí giao hàng</span>
            <span>{formatPrice(order.shippingFee)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold text-[#d97745]">
            <span>Tổng</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>

      <p className="text-sm text-[#6b5e55]">
        Khách vãng lai không được tích điểm.{' '}
        <Link href="/register" className="text-[#d97745] hover:underline">
          Đăng ký tài khoản
        </Link>{' '}
        để nhận điểm thưởng ở các lần mua sau.
      </p>
    </div>
  );
}

function GuestOrderConfirmPageContent() {
  const searchParams = useSearchParams();
  const [orderCode, setOrderCode] = useState(searchParams.get('orderCode') ?? '');
  const [phone, setPhone] = useState(searchParams.get('phone') ?? '');
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('guestOrderConfirmation');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as OrderDetail;
        setOrder(parsed);
        setLoading(false);
        return;
      } catch {
        localStorage.removeItem('guestOrderConfirmation');
      }
    }

    const token = getToken();
    const code = searchParams.get('orderCode');
    const tel = searchParams.get('phone');
    if (token && code && tel) {
      setLoading(true);
      lookupGuestOrder(code, tel)
        .then(setOrder)
        .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy đơn'))
        .finally(() => setLoading(false));
    }
  }, [searchParams]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await lookupGuestOrder(orderCode.trim(), phone.trim());
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Không tìm thấy đơn');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-8 text-[#2e211b] sm:px-6">
        <div className="mx-auto max-w-3xl rounded-[32px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-6 shadow-[0_24px_70px_rgba(111,78,55,0.1)] sm:p-8">
          <Link href="/" className="text-sm text-[#d97745] hover:underline">
            ← Về trang chủ
          </Link>

          <h1 className="mt-4 text-3xl font-bold text-[#2e211b]">Tra cứu đơn khách vãng lai</h1>
          <p className="mt-2 text-[#6b5e55]">
            Đăng nhập vào tài khoản của bạn để tra cứu đơn hàng đã đặt.
          </p>

          {!order && (
            <form onSubmit={handleLookup} className="mt-6 space-y-4 rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6">
              <input
                placeholder="Mã đơn (VD: CS...)"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                required
              />
              <input
                placeholder="Số điện thoại"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]"
                required
              />
              {error && <p className="text-sm text-red-500">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#6f4e37] py-3 font-semibold text-[#fffcf8] hover:bg-[#c08a4b] disabled:opacity-60"
              >
                {loading ? 'Đang tra cứu...' : 'Tra cứu'}
              </button>
            </form>
          )}

          {loading && !order && searchParams.get('orderCode') && (
            <p className="mt-8 text-[#6b5e55]">Đang tải...</p>
          )}

          {order && <OrderContent order={order} />}
        </div>
      </main>
    </>
  );
}

export default function GuestOrderConfirmPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-8 text-[#2e211b]">Đang tải...</div>}>
      <GuestOrderConfirmPageContent />
    </Suspense>
  );
}
