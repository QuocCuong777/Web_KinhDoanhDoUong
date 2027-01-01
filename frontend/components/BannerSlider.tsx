'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type { Banner } from '@/lib/types';
import { formatImageUrl } from '@/lib/format';

const FALLBACK_BANNER_IMAGES = [
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&q=80&w=1400',
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=1400'
];

export default function BannerSlider({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (!banners.length) return null;

  const current = banners[index] ?? banners[0];
  const rawImgUrl = formatImageUrl(current.image);
  const useFallback = !rawImgUrl || failedImages[current.bannerId];
  const displayImg = useFallback
    ? FALLBACK_BANNER_IMAGES[index % FALLBACK_BANNER_IMAGES.length]
    : rawImgUrl;

  const prev = () => setIndex((i) => (i - 1 + banners.length) % banners.length);
  const next = () => setIndex((i) => (i + 1) % banners.length);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="group relative overflow-hidden rounded-[28px] border border-[#e9dccf] bg-[#2e211b] shadow-xl shadow-[#6f4e37]/12">
        {/* Background photo with warm editorial gradient */}
        <img
          src={displayImg}
          alt={current.title || 'Ưu đãi Coffee House'}
          onError={() => {
            if (!failedImages[current.bannerId]) {
              setFailedImages((prevMap) => ({ ...prevMap, [current.bannerId]: true }));
            }
          }}
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#221610]/92 via-[#2e211b]/75 to-[#2e211b]/35" />
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#d97745]/25 blur-3xl" />

        {/* Content container — clean padding, zero overlap with controls */}
        <div className="relative z-10 flex min-h-[210px] flex-col justify-between gap-6 p-7 sm:min-h-[235px] sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f4a261]/35 bg-[#d97745]/20 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#f4a261] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                Ưu đãi nổi bật
              </span>
              <h2 className="font-display mt-3 text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {current.title || 'Ưu đãi đặc biệt từ Coffee House'}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-white/80">
                Đặt đồ uống trực tuyến ngay hôm nay để nhận ưu đãi hấp dẫn và giao hàng tận nơi trong 30 phút.
              </p>
            </div>

            <div className="shrink-0">
              <Link
                href={current.link || '/#menu'}
                className="group/btn inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d97745] to-[#c06535] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#d97745]/30 transition-all hover:-translate-y-0.5 hover:from-[#e08252] hover:to-[#d97745]"
              >
                Khám phá ngay
                <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Bottom bar: Dots on left, Prev/Next arrows cleanly grouped on right */}
          {banners.length > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <div className="flex items-center gap-2">
                {banners.map((b, i) => (
                  <button
                    key={b.bannerId}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Chuyển đến banner ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      i === index ? 'w-7 bg-[#f4a261]' : 'w-2 bg-white/35 hover:bg-white/65'
                    }`}
                  />
                ))}
                <span className="ml-2 text-xs font-medium text-white/60">
                  {index + 1} / {banners.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Banner trước"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/25"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Banner tiếp theo"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/25"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
