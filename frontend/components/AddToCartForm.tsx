'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Minus, Plus, ShoppingBag, Sparkles, StickyNote } from 'lucide-react';
import type { ProductDetail } from '@/lib/types';
import { addToCart } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { addGuestCartItem } from '@/lib/guest-cart';
import { formatPrice } from '@/lib/format';
import { useCart, useToast } from '@/components/Providers';

type Props = {
  product: ProductDetail;
};

const SUGAR_OPTIONS = ['0%', '30%', '50%', '70%', '100%'];
const ICE_OPTIONS = ['Không đá', 'Ít đá', 'Bình thường', 'Nhiều đá'];

export default function AddToCartForm({ product }: Props) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [variantId, setVariantId] = useState(product.variants[0]?.variantId ?? 0);
  const [quantity, setQuantity] = useState(1);
  const [sugarLevel, setSugarLevel] = useState('70%');
  const [iceLevel, setIceLevel] = useState('Bình thường');
  const [note, setNote] = useState('');
  const [selectedToppings, setSelectedToppings] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { refreshCartCount } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    setIsLoggedIn(!!getToken());
  }, []);

  const variant = product.variants.find((v) => v.variantId === variantId);
  const toppingsTotal = product.toppings
    .filter((t) => selectedToppings.includes(t.toppingId))
    .reduce((sum, t) => sum + t.price, 0);
  const lineTotal = ((variant?.price ?? 0) + toppingsTotal) * quantity;

  function toggleTopping(id: number) {
    setSelectedToppings((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }

  async function performAddToCart() {
    const toppings = product.toppings
      .filter((t) => selectedToppings.includes(t.toppingId))
      .map((t) => ({ toppingId: t.toppingId, name: t.name, price: t.price, quantity: 1 }));

    const trimmedNote = note.trim() || undefined;
    const token = getToken();
    if (token) {
      await addToCart(token, {
        variantId,
        quantity,
        sugarLevel,
        iceLevel,
        note: trimmedNote,
        toppings: toppings.map((t) => ({ toppingId: t.toppingId, quantity: t.quantity }))
      });
    } else {
      addGuestCartItem({
        variantId,
        productId: product.productId,
        productName: product.name,
        thumbnail: product.thumbnail || product.images?.[0]?.imageUrl,
        size: variant?.size ?? '',
        unitPrice: variant?.price ?? 0,
        quantity,
        sugarLevel,
        iceLevel,
        note: trimmedNote ?? null,
        toppings
      });
    }
    await refreshCartCount();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await performAddToCart();
      toast(`Đã thêm ${quantity} × ${product.name} (Size ${variant?.size}) vào giỏ hàng!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể thêm vào giỏ', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleBuyNow(e: React.MouseEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await performAddToCart();
      router.push('/cart');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi khi mua ngay', 'error');
      setLoading(false);
    }
  }

  if (!product.variants.length) {
    return (
      <div className="rounded-2xl border border-[#e9dccf] bg-[#f8f5f0] p-4 text-sm text-[#6b5e55]">
        Sản phẩm hiện chưa có size khả dụng.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-[24px] border border-[#e9dccf] bg-white p-5 shadow-[0_12px_40px_rgba(111,78,55,0.06)] sm:p-6"
    >
      {!isLoggedIn && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#e9dccf] bg-[#faf6f2] px-4 py-3 text-xs leading-relaxed text-[#6b5e55]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#d97745]" />
          <span>
            Bạn đang đặt với tư cách <strong className="text-[#2e211b]">khách vãng lai</strong>. Đăng nhập để tự động gộp giỏ hàng và tích điểm thưởng.
          </span>
        </div>
      )}

      {/* Size */}
      <div>
        <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
          Chọn Size
        </label>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((v) => (
            <button
              key={v.variantId}
              type="button"
              onClick={() => setVariantId(v.variantId)}
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                variantId === v.variantId
                  ? 'border-[#6f4e37] bg-[#6f4e37] text-white shadow-sm'
                  : 'border-[#e9dccf] bg-[#faf6f2] text-[#5a3d2b] hover:border-[#c08a4b] hover:bg-[#f4ece3]'
              }`}
            >
              {v.size} · {formatPrice(v.price)}
            </button>
          ))}
        </div>
      </div>

      {/* Sugar Pills */}
      <div>
        <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
          Mức đường
        </label>
        <div className="flex flex-wrap gap-2">
          {SUGAR_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setSugarLevel(opt)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                sugarLevel === opt
                  ? 'border-[#d97745] bg-[#d97745] text-white shadow-sm'
                  : 'border-[#e9dccf] bg-white text-[#6b5e55] hover:border-[#d97745]/50 hover:text-[#2e211b]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Ice Pills */}
      <div>
        <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
          Mức đá
        </label>
        <div className="flex flex-wrap gap-2">
          {ICE_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setIceLevel(opt)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                iceLevel === opt
                  ? 'border-[#d97745] bg-[#d97745] text-white shadow-sm'
                  : 'border-[#e9dccf] bg-white text-[#6b5e55] hover:border-[#d97745]/50 hover:text-[#2e211b]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Toppings */}
      {product.toppings.length > 0 && (
        <div>
          <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
            Thêm Topping
          </label>
          <div className="flex flex-wrap gap-2">
            {product.toppings.map((t) => {
              const selected = selectedToppings.includes(t.toppingId);
              return (
                <button
                  key={t.toppingId}
                  type="button"
                  onClick={() => toggleTopping(t.toppingId)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    selected
                      ? 'border-[#6f4e37] bg-[#6f4e37] text-white shadow-sm'
                      : 'border-[#e9dccf] bg-[#faf6f2] text-[#6b5e55] hover:border-[#c08a4b]'
                  }`}
                >
                  {t.name} (+{formatPrice(t.price)})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Note */}
      <div>
        <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
          <StickyNote className="h-3.5 w-3.5 text-[#d97745]" />
          Ghi chú cho món (tuỳ chọn)
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={150}
          placeholder="VD: Để đá riêng, ít ngọt hơn một chút, không lấy ống hút..."
          className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-3.5 py-2.5 text-sm text-[#2e211b] outline-none transition focus:border-[#d97745] focus:ring-2 focus:ring-[#d97745]/15"
        />
      </div>

      {/* Quantity */}
      <div className="flex items-center justify-between pt-1">
        <label className="text-xs font-bold uppercase tracking-wider text-[#6b5e55]">Số lượng</label>
        <div className="inline-flex items-center gap-1 rounded-full border border-[#e9dccf] bg-[#faf6f2] p-1">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3f2a1d] shadow-sm transition hover:bg-[#d97745] hover:text-white"
            aria-label="Giảm số lượng"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-9 text-center text-sm font-bold text-[#2e211b]">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3f2a1d] shadow-sm transition hover:bg-[#d97745] hover:text-white"
            aria-label="Tăng số lượng"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Summary & CTA */}
      <div className="flex flex-col gap-4 border-t border-[#e9dccf] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#8c7a6b]">Tạm tính</p>
          <p className="text-2xl font-extrabold text-[#d97745]">{formatPrice(lineTotal)}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#d97745] bg-[#fffcf8] px-5 py-3 text-sm font-bold text-[#d97745] transition hover:bg-[#f8efe2] disabled:opacity-60 sm:flex-none"
          >
            <ShoppingBag className="h-4 w-4" />
            {loading ? 'Đang thêm...' : 'Thêm vào giỏ'}
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={loading}
            className="flex-1 rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#d97745]/25 transition hover:-translate-y-0.5 disabled:opacity-60 sm:flex-none"
          >
            Mua ngay
          </button>
        </div>
      </div>
    </form>
  );
}
