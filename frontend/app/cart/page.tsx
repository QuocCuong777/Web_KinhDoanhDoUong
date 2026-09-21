'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { getToken } from '@/lib/auth';
import { getCart, removeCartItem, updateCartItem, clearCart } from '@/lib/api';
import { getGuestCart, updateGuestCartItem, removeGuestCartItem, clearGuestCart } from '@/lib/guest-cart';
import type { Cart, CartItem } from '@/lib/types';
import { formatPrice, formatImageUrl } from '@/lib/format';

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadCart() {
    const token = getToken();

    if (token) {
      try {
        const data = await getCart(token);
        setCart(data);
        setIsGuest(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được giỏ hàng');
      } finally {
        setLoading(false);
      }
    } else {
      const guestCart = getGuestCart();
      setCart(guestCart);
      setIsGuest(true);
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function changeQty(item: CartItem, quantity: number) {
    if (quantity < 1) return;

    if (isGuest && item.localId) {
      const updated = updateGuestCartItem(item.localId, quantity);
      setCart(updated);
    } else if (!isGuest) {
      const token = getToken();
      if (!token) return;
      const data = await updateCartItem(token, item.cartItemId, { quantity });
      setCart(data);
    }
  }

  async function removeItem(item: CartItem) {
    if (isGuest && item.localId) {
      const updated = removeGuestCartItem(item.localId);
      setCart(updated);
    } else if (!isGuest) {
      const token = getToken();
      if (!token) return;
      const data = await removeCartItem(token, item.cartItemId);
      setCart(data);
    }
  }

  async function clearAll() {
    if (!window.confirm('Bạn có chắc muốn xóa tất cả sản phẩm trong giỏ?')) return;
    if (isGuest) {
      clearGuestCart();
      setCart({ cartId: 0, items: [], subtotal: 0 });
    } else {
      const token = getToken();
      if (!token) return;
      try {
        const data = await clearCart(token);
        setCart(data);
      } catch (err) {
        alert('Có lỗi xảy ra khi xóa giỏ hàng.');
      }
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-8 text-[#2e211b] sm:px-6">
        <div className="mx-auto max-w-4xl rounded-[32px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-6 shadow-[0_24px_70px_rgba(111,78,55,0.1)] sm:p-8">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-[#2e211b]">Giỏ hàng</h1>
            {!loading && cart && cart.items.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 hover:text-red-700"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Xóa tất cả
              </button>
            )}
          </div>

          {loading && <p className="mt-8 text-[#6b5e55]">Đang tải...</p>}
          {error && <p className="mt-8 text-red-500">{error}</p>}

          {!loading && cart && cart.items.length === 0 && (
            <div className="mt-12 rounded-[24px] border border-dashed border-[#e9dccf] bg-[#f8f5f0] p-8 text-center">
              <p className="text-[#6b5e55]">Giỏ hàng trống.</p>
              <Link href="/" className="mt-4 inline-block text-[#d97745] hover:underline">
                Xem thực đơn
              </Link>
            </div>
          )}

          {!loading && cart && cart.items.length > 0 && (
            <div className="mt-8 space-y-4">
              {cart.items.map((item) => (
                <div
                  key={item.localId ?? item.cartItemId}
                  className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex gap-4">
                      {/* Image / Thumbnail */}
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.16),_transparent_50%),linear-gradient(135deg,#f7ebdc_0%,#efe1c7_100%)] text-4xl shadow-inner">
                        {item.thumbnail ? (
                          <img
                            src={formatImageUrl(item.thumbnail)}
                            alt={item.productName}
                            className="h-full w-full object-cover object-center"
                          />
                        ) : (
                          '☕'
                        )}
                      </div>

                      {/* Product Info */}
                      <div>
                        <h3 className="text-lg font-semibold text-[#2e211b]">{item.productName}</h3>
                        <p className="mt-1 text-sm text-[#6b5e55]">
                          Size {item.size}
                          {item.sugarLevel && ` · Đường ${item.sugarLevel}`}
                          {item.iceLevel && ` · ${item.iceLevel}`}
                        </p>
                        {item.toppings.length > 0 && (
                          <p className="mt-1 text-sm text-[#c08a4b]">
                            + {item.toppings.map((t) => t.name).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-lg font-bold text-[#d97745]">{formatPrice(item.lineTotal)}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => changeQty(item, item.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f8f5f0] text-[#6f4e37] transition hover:bg-[#e9dccf]"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-medium text-[#2e211b]">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => changeQty(item, item.quantity + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f8f5f0] text-[#6f4e37] transition hover:bg-[#e9dccf]"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      className="flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50/50 px-3 py-1.5 text-sm font-medium text-red-500 transition hover:bg-red-100 hover:text-red-600"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Xóa
                    </button>
                  </div>
                </div>
              ))}

              <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6">
                <div className="flex justify-between text-lg">
                  <span className="text-[#6b5e55]">Tạm tính</span>
                  <span className="font-bold text-[#d97745]">{formatPrice(cart.subtotal)}</span>
                </div>
                <p className="mt-2 text-sm text-[#6b5e55]">Phí giao hàng tính ở bước thanh toán</p>
                <Link
                  href="/checkout"
                  className="mt-6 block w-full rounded-full bg-[#6f4e37] py-3 text-center font-semibold text-[#fffcf8] hover:bg-[#c08a4b]"
                >
                  Tiến hành thanh toán
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
