'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ProductDetail } from '@/lib/types';
import { addToCart } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { addGuestCartItem } from '@/lib/guest-cart';
import { formatPrice } from '@/lib/format';

type Props = {
  product: ProductDetail;
};

export default function AddToCartForm({ product }: Props) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [variantId, setVariantId] = useState(product.variants[0]?.variantId ?? 0);
  const [quantity, setQuantity] = useState(1);
  const [sugarLevel, setSugarLevel] = useState('70%');
  const [iceLevel, setIceLevel] = useState('Bình thường');
  const [selectedToppings, setSelectedToppings] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const router = useRouter();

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

    const token = getToken();
    if (token) {
      await addToCart(token, {
        variantId,
        quantity,
        sugarLevel,
        iceLevel,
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
        note: null,
        toppings
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      await performAddToCart();
      setMessage('Đã thêm vào giỏ hàng!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Không thể thêm vào giỏ');
    } finally {
      setLoading(false);
    }
  }

  async function handleBuyNow(e: React.MouseEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      await performAddToCart();
      router.push('/cart');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Lỗi khi mua ngay');
      setLoading(false);
    }
  }

  if (!product.variants.length) {
    return <p className="text-slate-400">Sản phẩm chưa có size.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-6 shadow-[0_16px_50px_rgba(111,78,55,0.08)]">
      {!isLoggedIn && (
        <p className="rounded-xl border border-[#e9dccf] bg-[#f8f5f0] px-4 py-3 text-sm text-[#6b5e55]">
          Bạn đang mua với tư cách <strong className="text-[#2e211b]">khách vãng lai</strong>. Đăng nhập để
          tích điểm thưởng khi đặt hàng.
        </p>
      )}

      <div>
        <label className="mb-2 block text-sm font-medium text-[#6b5e55]">Size</label>
        <div className="flex min-w-0 flex-wrap gap-2">
          {product.variants.map((v) => (
            <button
              key={v.variantId}
              type="button"
              onClick={() => setVariantId(v.variantId)}
              className={`min-w-0 rounded-xl px-4 py-2 text-sm font-medium transition ${
                variantId === v.variantId
                  ? 'bg-[#6f4e37] text-[#fffcf8]'
                  : 'bg-[#f8f5f0] text-[#6b5e55] hover:bg-[#efe1c7]'
              }`}
            >
              <span className="whitespace-normal break-words">{v.size} — {formatPrice(v.price)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm text-[#6b5e55]">Đường</label>
          <select
            value={sugarLevel}
            onChange={(e) => setSugarLevel(e.target.value)}
            className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-3 py-2 text-[#2e211b]"
          >
            <option>0%</option>
            <option>30%</option>
            <option>50%</option>
            <option>70%</option>
            <option>100%</option>
          </select>
        </div>
        <div>
          <label className="mb-2 block text-sm text-[#6b5e55]">Đá</label>
          <select
            value={iceLevel}
            onChange={(e) => setIceLevel(e.target.value)}
            className="w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-3 py-2 text-[#2e211b]"
          >
            <option>Không đá</option>
            <option>Ít đá</option>
            <option>Bình thường</option>
            <option>Nhiều đá</option>
          </select>
        </div>
      </div>

      {product.toppings.length > 0 && (
        <div>
          <label className="mb-2 block text-sm font-medium text-[#6b5e55]">Topping</label>
          <div className="flex flex-wrap gap-2">
            {product.toppings.map((t) => (
              <button
                key={t.toppingId}
                type="button"
                onClick={() => toggleTopping(t.toppingId)}
                className={`rounded-xl px-3 py-2 text-sm transition ${
                  selectedToppings.includes(t.toppingId)
                    ? 'bg-[#6f4e37] text-[#fffcf8]'
                    : 'bg-[#f8f5f0] text-[#6b5e55] hover:bg-[#efe1c7]'
                }`}
              >
                {t.name} +{formatPrice(t.price)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-4">
        <label className="text-sm text-[#6b5e55]">Số lượng</label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="h-9 w-9 rounded-lg bg-[#e9dccf] hover:bg-[#d97745] hover:text-white text-lg text-[#2e211b] transition-colors"
          >
            −
          </button>
          <span className="w-8 text-center font-medium text-[#2e211b]">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="h-9 w-9 rounded-lg bg-[#e9dccf] hover:bg-[#d97745] hover:text-white text-lg text-[#2e211b] transition-colors"
          >
            +
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#e9dccf] pt-4">
        <div>
          <p className="text-sm text-[#6b5e55]">Tạm tính</p>
          <p className="text-2xl font-bold text-[#d97745]">{formatPrice(lineTotal)}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-[#f8f5f0] border border-[#d97745] px-4 sm:px-6 py-3 font-semibold text-[#d97745] transition hover:bg-[#efe1c7] disabled:opacity-60"
          >
            {loading ? 'Đang thêm...' : 'Thêm vào giỏ'}
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={loading}
            className="rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] px-4 sm:px-8 py-3 font-semibold text-[#fffcf8] transition hover:-translate-y-0.5 shadow-lg shadow-[#d97745]/30 disabled:opacity-60"
          >
            Mua ngay
          </button>
        </div>
      </div>

      {message && (
        <p className={`text-sm ${message.includes('Đã') ? 'text-[#7a9b58]' : 'text-red-500'}`}>
          {message}
        </p>
      )}
    </form>
  );
}
