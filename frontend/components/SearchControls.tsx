'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

type Props = {
  initialSearch: string;
  initialSort: string;
};

export default function SearchControls({ initialSearch, initialSort }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState(initialSort);

  function applyFilters(nextSearch: string, nextSort: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (nextSearch.trim()) params.set('search', nextSearch.trim());
    else params.delete('search');
    if (nextSort === 'newest') params.delete('sort');
    else params.set('sort', nextSort);
    router.push(`/?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex items-center gap-2">
      {/* Search input */}
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#9e8d80]">
          🔍
        </span>
        <input
          type="search"
          placeholder="Tìm kiếm..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') applyFilters(search, sort);
          }}
          className="h-9 w-44 rounded-full border border-[#e9dccf] bg-[#fffcf8] pl-8 pr-3 text-xs text-[#2e211b] outline-none transition focus:border-[#d97745] focus:ring-2 focus:ring-[#d97745]/20 sm:w-52"
        />
      </div>

      {/* Sort select */}
      <select
        value={sort}
        onChange={(e) => {
          const nextSort = e.target.value;
          setSort(nextSort);
          applyFilters(search, nextSort);
        }}
        className="h-9 rounded-full border border-[#e9dccf] bg-[#fffcf8] px-3 text-xs text-[#2e211b] outline-none transition focus:border-[#d97745]"
      >
        <option value="newest">Mới nhất</option>
        <option value="price_asc">Giá tăng dần</option>
        <option value="price_desc">Giá giảm dần</option>
      </select>

      {/* Search button */}
      <button
        type="button"
        onClick={() => applyFilters(search, sort)}
        className="flex h-9 items-center gap-1 rounded-full bg-[#6f4e37] px-4 text-xs font-semibold text-white transition hover:bg-[#c08a4b] active:scale-95"
      >
        Tìm
      </button>
    </div>
  );
}
