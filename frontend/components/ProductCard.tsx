'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Coffee, Plus, Loader2, Check } from 'lucide-react';
import type { ProductSummary } from '@/lib/types';
import { formatImageUrl, formatPrice } from '@/lib/format';
import { addToCart, getProductBySlug } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { addGuestCartItem } from '@/lib/guest-cart';
import { useCart, useToast } from '@/components/Providers';

type Props = {
  product: ProductSummary;
};

export default function ProductCard({ product }: Props) {
  const imageUrl = formatImageUrl(product.thumbnail);
  const [imageError, setImageError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const { refreshCartCount } = useCart();
  const { toast } = useToast();

  async function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (adding) return;

    setAdding(true);
    try {
      const detail = await getProductBySlug(product.slug);
      const defaultVariant = detail.variants[0];
      if (!defaultVariant) {
        toast('Sản phẩm hiện chưa có size để đặt', 'error');
        return;
      }

      const token = getToken();
      if (token) {
        await addToCart(token, {
          variantId: defaultVariant.variantId,
          quantity: 1,
          sugarLevel: '70%',
          iceLevel: 'Bình thường',
          toppings: []
        });
      } else {
        addGuestCartItem({
          variantId: defaultVariant.variantId,
          productId: detail.productId,
          productName: detail.name,
          thumbnail: detail.thumbnail || detail.images?.[0]?.imageUrl,
          size: defaultVariant.size,
          unitPrice: defaultVariant.price,
          quantity: 1,
          sugarLevel: '70%',
          iceLevel: 'Bình thường',
          note: null,
          toppings: []
        });
      }

      await refreshCartCount();
      setAdded(true);
      toast(`Đã thêm ${detail.name} (Size ${defaultVariant.size}) vào giỏ!`, 'success');
      setTimeout(() => setAdded(false), 1600);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể thêm vào giỏ hàng', 'error');
    } finally {
      setAdding(false);
    }
  }

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-[24px] border border-[#f0e6d8] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[#e2ccb2] hover:shadow-xl hover:shadow-[rgba(63,42,29,0.09)]"
    >
      {/* Image area */}
      <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#faf6f2]">
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#2e211b]/20 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt={product.name}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-[#c08a4b]/60">
            <Coffee className="h-12 w-12" />
          </div>
        )}

        {/* Category badge */}
        {product.categoryName && (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-white/92 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#3f2a1d] shadow-sm backdrop-blur-md">
            {product.categoryName}
          </span>
        )}

        {/* Variant badge */}
        <span className="absolute bottom-3 left-3 z-10 rounded-full bg-[#2e211b]/70 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
          {product.variantCount} lựa chọn size
        </span>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <h3 className="line-clamp-1 text-base font-bold text-[#2e211b] transition-colors group-hover:text-[#d97745]">
          {product.name}
        </h3>

        {product.description && (
          <p className="line-clamp-2 text-[13px] leading-relaxed text-[#8c7a6b]">
            {product.description}
          </p>
        )}

        {/* Footer */}
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#9e8d80]">Giá từ</p>
            <p className="text-lg font-extrabold text-[#3f2a1d]">
              {formatPrice(product.minPrice)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={adding}
            title="Thêm nhanh vào giỏ hàng"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition-all active:scale-95 ${
              added
                ? 'bg-emerald-600 text-white'
                : 'bg-[#f4ece3] text-[#6f4e37] hover:bg-[#d97745] hover:text-white'
            }`}
            aria-label={`Thêm nhanh ${product.name}`}
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : added ? (
              <Check className="h-4 w-4" />
            ) : (
              <Plus className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}
