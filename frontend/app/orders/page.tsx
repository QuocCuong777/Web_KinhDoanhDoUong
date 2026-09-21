'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { getToken } from '@/lib/auth';
import { getOrders } from '@/lib/api';
import type { Order } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { orderStatusLabel, paymentMethodLabel } from '@/lib/order';

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }
    getOrders(token)
      .then(setOrders)
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-8 text-[#2e211b] sm:px-6">
        <div className="mx-auto max-w-4xl rounded-[32px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-6 shadow-[0_24px_70px_rgba(111,78,55,0.1)] sm:p-8">
          <h1 className="text-3xl font-bold text-[#2e211b]">Đơn hàng của tôi</h1>

          {loading && <p className="mt-8 text-[#6b5e55]">Đang tải...</p>}

          {!loading && orders.length === 0 && (
            <p className="mt-8 text-[#6b5e55]">Chưa có đơn hàng nào.</p>
          )}

          <div className="mt-8 space-y-4">
            {orders.map((order) => (
              <Link
                key={order.orderId}
                href={`/orders/${order.orderId}`}
                className="block rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-5 transition hover:border-[#d97745]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[#6f4e37]">{order.orderCode}</p>
                    <p className="mt-1 text-sm text-[#6b5e55]">
                      {new Date(order.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#f8f5f0] px-3 py-1 text-sm text-[#6f4e37]">
                    {orderStatusLabel(order.orderStatus)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#f8f5f0] px-3 py-1 text-[#6b5e55]">{paymentMethodLabel(order.paymentMethod)}</span>
                    <span className="rounded-full bg-[#f1d6b7] px-3 py-1 text-[#6f4e37]">{formatPrice(order.total)}</span>
                  </div>
                  <span className="font-semibold text-[#2e211b]">Xem chi tiết →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
