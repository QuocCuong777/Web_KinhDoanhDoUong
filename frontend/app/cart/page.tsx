'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Coffee, Minus, Plus, Trash2, ShoppingBag, ArrowRight, StickyNote } from 'lucide-react';
import Header from '@/components/Header';
import { useCart, useConfirm, useToast } from '@/components/Providers';
import { getToken } from '@/lib/auth';
import { getCart, removeCartItem, updateCartItem, clearCart } from '@/lib/api';
import { getGuestCart, updateGuestCartItem, removeGuestCartItem, clearGuestCart } from '@/lib/guest-cart';
import type { Cart, CartItem } from '@/lib/types';
import { formatPrice, formatImageUrl } from '@/lib/format';

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { refreshCartCount } = useCart();
  const { confirm } = useConfirm();
  const { toast } = useToast();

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
      await refreshCartCount();
    } else if (!isGuest) {
      const token = getToken();
      if (!token) return;
      try {
        const data = await updateCartItem(token, item.cartItemId, { quantity });
        setCart(data);
        await refreshCartCount();
      } catch {
        toast('Không thể cập nhật số lượng', 'error');
      }
    }
  }

  async function removeItem(item: CartItem) {
    if (isGuest && item.localId) {
      const updated = removeGuestCartItem(item.localId);
      setCart(updated);
      await refreshCartCount();
      toast(`Đã xóa ${item.productName} khỏi giỏ`, 'info');
    } else if (!isGuest) {
      const token = getToken();
      if (!token) return;
      try {
        const data = await removeCartItem(token, item.cartItemId);
        setCart(data);
        await refreshCartCount();
        toast(`Đã xóa ${item.productName} khỏi giỏ`, 'info');
      } catch {
        toast('Không thể xóa sản phẩm', 'error');
      }
    }
  }

  async function clearAll() {
    const ok = await confirm({
      title: 'Xóa toàn bộ giỏ hàng?',
      description: 'Tất cả đồ uống bạn đã chọn sẽ bị xóa khỏi giỏ hàng hiện tại.',
      confirmText: 'Xóa tất cả',
      cancelText: 'Giữ lại',
      danger: true
    });
    if (!ok) return;

    if (isGuest) {
      clearGuestCart();
      setCart({ cartId: 0, items: [], subtotal: 0 });
      await refreshCartCount();
      toast('Đã xóa toàn bộ giỏ hàng', 'info');
    } else {
      const token = getToken();
      if (!token) return;
      try {
        const data = await clearCart(token);
        setCart(data);
        await refreshCartCount();
        toast('Đã xóa toàn bộ giỏ hàng', 'info');
      } catch {
        toast('Có lỗi xảy ra khi xóa giỏ hàng', 'error');
      }
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-8 text-[#2e211b] sm:px-6">
        <div className="mx-auto max-w-4xl rounded-[32px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-5 shadow-[0_24px_70px_rgba(111,78,55,0.08)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#2e211b]">Giỏ hàng của bạn</h1>
              {!loading && cart && cart.items.length > 0 && (
                <p className="mt-1 text-sm text-[#8c7a6b]">
                  {cart.items.reduce((s, i) => s + i.quantity, 0)} ly đang chờ pha chế
                </p>
              )}
            </div>
            {!loading && cart && cart.items.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa tất cả
              </button>
            )}
          </div>

          {/* Skeleton loading */}
          {loading && (
            <div className="mt-8 space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="flex gap-4 rounded-[24px] border border-[#e9dccf] bg-white p-5">
                  <div className="h-20 w-20 animate-pulse rounded-2xl bg-[#f1e5d6]" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-5 w-1/3 animate-pulse rounded bg-[#f1e5d6]" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-[#f8efe2]" />
                    <div className="h-8 w-28 animate-pulse rounded-full bg-[#f8efe2]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-600">
              {error}
            </div>
          )}

          {!loading && cart && cart.items.length === 0 && (
            <div className="mt-10 flex flex-col items-center rounded-[24px] border border-dashed border-[#e9dccf] bg-[#faf6f2] px-6 py-14 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#c08a4b] shadow-sm">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[#2e211b]">Giỏ hàng đang trống</h2>
              <p className="mt-1 max-w-sm text-sm text-[#8c7a6b]">
                Hãy khám phá thực đơn cà phê, trà sữa và sinh tố tươi ngon để chọn ly yêu thích nhé!
              </p>
              <Link
                href="/#menu"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5"
              >
                Khám phá thực đơn
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {!loading && cart && cart.items.length > 0 && (
            <div className="mt-7 space-y-4">
              {cart.items.map((item) => (
                <div
                  key={item.localId ?? item.cartItemId}
                  className="rounded-[24px] border border-[#e9dccf] bg-white p-5 shadow-sm transition hover:border-[#dcc6ae]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#faf6f2] text-[#c08a4b]">
                        {item.thumbnail ? (
                          <img
                            src={formatImageUrl(item.thumbnail)}
                            alt={item.productName}
                            className="h-full w-full object-cover object-center"
                          />
                        ) : (
                          <Coffee className="h-8 w-8" />
                        )}
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-[#2e211b] sm:text-lg">{item.productName}</h3>
                        <p className="mt-1 text-xs font-medium text-[#6b5e55] sm:text-sm">
                          Size {item.size}
                          {item.sugarLevel && ` · Đường ${item.sugarLevel}`}
                          {item.iceLevel && ` · ${item.iceLevel}`}
                        </p>
                        {item.toppings.length > 0 && (
                          <p className="mt-1 text-xs font-semibold text-[#c08a4b]">
                            + {item.toppings.map((t) => t.name).join(', ')}
                          </p>
                        )}
                        {item.note && (
                          <p className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#faf6f2] px-2.5 py-1 text-xs text-[#6b5e55]">
                            <StickyNote className="h-3 w-3 text-[#d97745]" />
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-lg font-extrabold text-[#d97745]">{formatPrice(item.lineTotal)}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#f5ede3] pt-3.5">
                    <div className="inline-flex items-center gap-1 rounded-full border border-[#e9dccf] bg-[#faf6f2] p-1">
                      <button
                        type="button"
                        onClick={() => changeQty(item, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#6f4e37] shadow-sm transition hover:bg-[#d97745] hover:text-white"
                        aria-label="Giảm số lượng"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-[#2e211b]">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => changeQty(item, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#6f4e37] shadow-sm transition hover:bg-[#d97745] hover:text-white"
                        aria-label="Tăng số lượng"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-100 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-100 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>
              ))}

              <div className="rounded-[24px] border border-[#e9dccf] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between text-lg">
                  <span className="font-medium text-[#6b5e55]">Tạm tính</span>
                  <span className="text-2xl font-extrabold text-[#d97745]">{formatPrice(cart.subtotal)}</span>
                </div>
                <p className="mt-1.5 text-xs text-[#8c7a6b]">
                  Phí giao hàng và mã giảm giá sẽ được áp dụng ở bước thanh toán.
                </p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/#menu"
                    className="flex-1 rounded-full border border-[#e9dccf] bg-[#faf6f2] py-3 text-center text-sm font-bold text-[#6f4e37] transition hover:bg-[#f1e5d6]"
                  >
                    Chọn thêm món
                  </Link>
                  <Link
                    href="/checkout"
                    className="inline-flex flex-[1.5] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] py-3 text-center text-sm font-bold text-white shadow-lg shadow-[#d97745]/25 transition hover:-translate-y-0.5"
                  >
                    Tiến hành thanh toán
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
