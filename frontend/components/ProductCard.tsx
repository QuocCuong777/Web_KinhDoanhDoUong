'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ProductSummary } from '@/lib/types';
import { categoryEmoji, formatImageUrl, formatPrice } from '@/lib/format';

type Props = {
  product: ProductSummary;
};

export default function ProductCard({ product }: Props) {
  const emoji = categoryEmoji(product.categoryName || '');
  const imageUrl = formatImageUrl(product.thumbnail);
  const [imageError, setImageError] = useState(false);

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-[24px] bg-white shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-[rgba(63,42,29,0.08)]"
    >
      {/* Image area */}
      <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#faf6f2]">
        {/* Shine overlay on hover */}
        <div className="absolute inset-0 z-10 bg-gradient-to-tr from-transparent via-white/40 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        {imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt={product.name}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex flex-col items-center gap-2">
            <span className="text-5xl">{emoji}</span>
          </div>
        )}

        {/* Category badge on image */}
        {product.categoryName && (
          <span className="absolute bottom-3 left-3 z-10 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#3f2a1d] shadow-sm backdrop-blur-md">
            {product.categoryName}
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="line-clamp-1 text-base font-bold text-[#2e211b] transition-colors group-hover:text-[#c08a4b]">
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
            <p className="text-[10px] uppercase tracking-wider text-[#9e8d80]">Từ</p>
            <p className="text-lg font-extrabold text-[#3f2a1d]">
              {formatPrice(product.minPrice)}
            </p>
          </div>
          <span className="flex items-center justify-center rounded-full bg-[#f4ece3] px-3 py-1.5 text-[11px] font-bold text-[#6f4e37] transition-colors group-hover:bg-[#3f2a1d] group-hover:text-white">
            {product.variantCount} size
          </span>
        </div>
      </div>
    </Link>
  );
}
