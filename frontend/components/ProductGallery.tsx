'use client';

import { useState } from 'react';
import { Coffee } from 'lucide-react';
import { formatImageUrl } from '@/lib/format';

type Props = {
  productName: string;
  thumbnail: string | null;
  images: { imageId: number; imageUrl: string; sortOrder: number }[];
};

export default function ProductGallery({ productName, thumbnail, images }: Props) {
  const allUrls = Array.from(
    new Set(
      [thumbnail, ...images.map((i) => i.imageUrl)]
        .filter((u): u is string => Boolean(u))
        .map((u) => formatImageUrl(u))
        .filter((u): u is string => Boolean(u))
    )
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const currentUrl = allUrls[activeIdx];
  const isBroken = !currentUrl || failed[currentUrl];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex aspect-square min-w-0 items-center justify-center overflow-hidden rounded-[28px] border border-[#f0e6d8] bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.14),_transparent_50%),linear-gradient(135deg,#f7ebdc_0%,#efe1c7_100%)] shadow-inner">
        {!isBroken ? (
          <img
            src={currentUrl}
            alt={productName}
            onError={() => setFailed((prev) => ({ ...prev, [currentUrl]: true }))}
            className="h-full w-full object-cover object-center transition-all duration-300"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-[#c08a4b]/60">
            <Coffee className="h-20 w-20" />
            <span className="text-xs font-medium uppercase tracking-widest text-[#8c7a6b]">
              Coffee House
            </span>
          </div>
        )}
      </div>

      {allUrls.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {allUrls.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                idx === activeIdx
                  ? 'border-[#d97745] ring-2 ring-[#d97745]/25'
                  : 'border-[#e9dccf] opacity-70 hover:opacity-100'
              }`}
            >
              {!failed[url] ? (
                <img
                  src={url}
                  alt={`${productName} ${idx + 1}`}
                  onError={() => setFailed((prev) => ({ ...prev, [url]: true }))}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#f8f5f0] text-[#c08a4b]">
                  <Coffee className="h-5 w-5" />
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
