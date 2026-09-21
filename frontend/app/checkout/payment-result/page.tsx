'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Link from 'next/link';
import { clearCart } from '@/lib/api';
import { clearGuestCart } from '@/lib/guest-cart';
import { getToken } from '@/lib/auth';

function PaymentResultContent() {
  const searchParams = useSearchParams();
  const method = searchParams.get('method');
  const success = searchParams.get('success');
  const orderId = searchParams.get('orderId');

  const isSuccess = success === 'true';

  useEffect(() => {
    if (isSuccess) {
      const token = getToken();
      if (token) {
        clearCart(token).catch(console.error);
      } else {
        clearGuestCart();
      }
    }
  }, [isSuccess]);

  return (
    <div className="mx-auto max-w-xl text-center rounded-[28px] border border-[#e9dccf] bg-[#fffcf8] p-10 shadow-[0_16px_50px_rgba(111,78,55,0.08)]">
      {isSuccess ? (
        <>
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-green-100 text-green-600">
            <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-[#2e211b]">Thanh toán thành công!</h1>
          <p className="mt-4 text-[#6b5e55] leading-relaxed">
            Cảm ơn bạn đã mua hàng. Đơn hàng <strong>#{orderId}</strong> của bạn đã được thanh toán qua {method === 'vnpay' ? 'VNPay' : 'MoMo'}.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link href={`/orders/${orderId}`} className="rounded-full bg-[#6f4e37] px-6 py-3 font-medium text-white hover:bg-[#c08a4b] transition-colors">
              Xem đơn hàng
            </Link>
            <Link href="/" className="rounded-full border border-[#e9dccf] bg-white px-6 py-3 font-medium text-[#6f4e37] hover:bg-[#f8f5f0] transition-colors">
              Tiếp tục mua sắm
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-red-100 text-red-600">
            <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-[#2e211b]">Thanh toán thất bại</h1>
          <p className="mt-4 text-[#6b5e55] leading-relaxed">
            Rất tiếc, quá trình thanh toán qua {method === 'vnpay' ? 'VNPay' : 'MoMo'} đã bị hủy hoặc xảy ra sự cố. Đơn hàng của bạn hiện đang chờ thanh toán.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link href={`/orders/${orderId}`} className="rounded-full bg-[#6f4e37] px-6 py-3 font-medium text-white hover:bg-[#c08a4b] transition-colors">
              Kiểm tra đơn hàng
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <>
      <Header />
      <main className="min-h-[80vh] bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-16 text-[#2e211b] sm:px-6 flex items-center justify-center">
        <Suspense fallback={<p className="text-[#6b5e55]">Đang tải kết quả...</p>}>
          <PaymentResultContent />
        </Suspense>
      </main>
    </>
  );
}
