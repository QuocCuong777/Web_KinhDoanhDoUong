'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { useConfirm, useToast } from '@/components/Providers';
import { getToken } from '@/lib/auth';
import { cancelOrder, getOrder } from '@/lib/api';
import type { OrderDetail } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { orderStatusLabel, paymentMethodLabel } from '@/lib/order';

type Props = { params: { id: string } };

const statusSteps = ['pending', 'confirmed', 'preparing', 'shipping', 'completed'];

export default function OrderDetailPage({ params }: Props) {
  const router = useRouter();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }
    getOrder(token, Number(params.id))
      .then(setOrder)
      .finally(() => setLoading(false));
  }, [params.id, router]);

  async function handleCancel() {
    const token = getToken();
    if (!token || !order) return;
    const ok = await confirm({
      title: `Hủy đơn hàng ${order.orderCode}?`,
      description: 'Đơn hàng sẽ chuyển sang trạng thái Đã hủy và không thể hoàn tác.',
      confirmText: 'Xác nhận hủy',
      cancelText: 'Quay lại',
      danger: true
    });
    if (!ok) return;
    setCancelling(true);
    try {
      await cancelOrder(token, order.orderId);
      const refreshed = await getOrder(token, order.orderId);
      setOrder(refreshed);
      toast('Đã hủy đơn hàng thành công', 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Hủy đơn thất bại', 'error');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-8 text-[#2e211b] sm:px-6">
        <div className="mx-auto max-w-3xl rounded-[32px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-6 shadow-[0_24px_70px_rgba(111,78,55,0.1)] sm:p-8">
          <Link href="/orders" className="text-sm text-[#d97745] hover:underline">
            ← Quay lại danh sách
          </Link>

          {loading && <p className="mt-8 text-[#6b5e55]">Đang tải...</p>}

          {order && (
            <div className="mt-6 space-y-6">
              <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-[#2e211b]">{order.orderCode}</h1>
                    <p className="mt-1 text-[#6b5e55]">
                      {new Date(order.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-fit rounded-full bg-[#f1d6b7] px-4 py-2 text-[#6f4e37]">
                      {orderStatusLabel(order.orderStatus)}
                    </span>
                    {['pending', 'confirmed'].includes(order.orderStatus) && (
                      <button
                        onClick={handleCancel}
                        disabled={cancelling}
                        className="rounded-full border border-red-300 px-4 py-2 text-sm text-red-500"
                      >
                        {cancelling ? 'Đang hủy...' : 'Hủy đơn'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Tiến trình đơn hàng đẹp mắt */}
                <div className="mt-10 mb-6 relative">
                  {/* Đường kẻ ngang (Desktop) */}
                  <div className="absolute top-5 left-[10%] right-[10%] h-[3px] bg-[#e9dccf] rounded-full hidden sm:block"></div>
                  <div
                    className="absolute top-5 left-[10%] h-[3px] bg-[#d97745] rounded-full transition-all duration-700 hidden sm:block"
                    style={{ width: `${(Math.max(statusSteps.indexOf(order.orderStatus), 0) / (statusSteps.length - 1)) * 80}%` }}
                  ></div>
                  
                  {/* Đường kẻ dọc (Mobile) */}
                  <div className="absolute top-5 bottom-5 left-5 w-[3px] bg-[#e9dccf] rounded-full sm:hidden"></div>
                  <div
                    className="absolute top-5 left-5 w-[3px] bg-[#d97745] rounded-full transition-all duration-700 sm:hidden"
                    style={{ height: `${(Math.max(statusSteps.indexOf(order.orderStatus), 0) / (statusSteps.length - 1)) * 100}%` }}
                  ></div>

                  <div className="relative flex flex-col sm:flex-row justify-between gap-8 sm:gap-2">
                    {statusSteps.map((step, index) => {
                      const currentIndex = statusSteps.indexOf(order.orderStatus);
                      const active = index <= currentIndex;
                      const isCurrent = index === currentIndex;
                      
                      return (
                        <div key={step} className="flex sm:flex-col items-center gap-4 sm:gap-3 sm:w-1/5 relative z-10">
                          {/* Nút tròn trạng thái */}
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] transition-all duration-300 ${
                              active
                                ? 'border-[#f8f5f0] bg-[#d97745] text-white shadow-md ring-4 ring-orange-50'
                                : 'border-[#fffcf8] bg-[#e9dccf] text-[#a99c92]'
                            }`}
                          >
                            {active ? (
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <span className="text-sm font-bold">{index + 1}</span>
                            )}
                          </div>
                          
                          {/* Nhãn trạng thái */}
                          <div className={`text-sm font-semibold sm:text-center ${active ? 'text-[#2e211b]' : 'text-[#a99c92]'}`}>
                            {orderStatusLabel(step)}
                            {isCurrent && <p className="text-xs font-normal text-[#d97745] mt-1 sm:block">Cập nhật mới</p>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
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
                  {(order.pointsEarned ?? 0) > 0 && (
                    <p className="text-[#c08a4b]">
                      <strong>Điểm thưởng:</strong> +{order.pointsEarned} điểm
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6">
                <h2 className="font-semibold text-[#2e211b]">Chi tiết món</h2>
                <div className="mt-4 space-y-3">
                  {order.items.map((item) => (
                    <div key={item.orderItemId} className="flex flex-col gap-2 rounded-xl border border-[#e9dccf] bg-[#f8f5f0] p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm text-[#6b5e55]">
                        <div className="font-semibold text-[#2e211b]">
                          {item.quantity} × {item.productName || `Món #${item.variantId}`}
                          {item.size ? ` (Size ${item.size})` : ''}
                        </div>
                        <div className="whitespace-normal break-words text-xs text-[#8c7a6b]">
                          {item.sugarLevel && `Đường: ${item.sugarLevel}`}
                          {item.iceLevel && ` · Đá: ${item.iceLevel}`}
                          {item.toppings?.length > 0 && ` · + ${item.toppings.map((t) => t.name || `Topping #${t.toppingId}`).join(', ')}`}
                          {item.note ? ` · Ghi chú: ${item.note}` : ''}
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#d97745]">{formatPrice(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-[#e9dccf] pt-4 space-y-1 text-sm text-[#6b5e55]">
                  <div className="flex justify-between">
                    <span>Tạm tính</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Giảm giá</span>
                    <span>-{formatPrice(order.discount)}</span>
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

              {order.statusHistories.length > 0 && (
                <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6">
                  <h2 className="font-semibold text-[#2e211b]">Trạng thái</h2>
                  <ul className="mt-4 space-y-2 text-sm text-[#6b5e55]">
                    {order.statusHistories.map((h, i) => (
                      <li key={i}>
                        {orderStatusLabel(h.status)} —{' '}
                        {new Date(h.createdAt).toLocaleString('vi-VN')}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
