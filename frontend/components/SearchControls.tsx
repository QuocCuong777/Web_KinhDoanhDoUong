'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Search, X, ArrowUpDown } from 'lucide-react';

type Props = {
  initialSearch: string;
  initialSort: string;
};

export default function SearchControls({ initialSearch, initialSort }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState(initialSort);
  const isFirstRender = useRef(true);

  function applyFilters(nextSearch: string, nextSort: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (nextSearch.trim()) params.set('search', nextSearch.trim());
    else params.delete('search');
    if (nextSort === 'newest') params.delete('sort');
    else params.set('sort', nextSort);
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : '/', { scroll: false });
  }

  // Debounced live search
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (search.trim() !== (searchParams.get('search') || '')) {
        applyFilters(search, sort);
      }
    }, 380);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search input */}
      <div className="relative flex-1 sm:flex-none">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e8d80]" />
        <input
          type="text"
          placeholder="Tìm món yêu thích..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') applyFilters(search, sort);
          }}
          className="h-9 w-full rounded-full border border-[#e9dccf] bg-[#fffcf8] pl-9 pr-8 text-xs text-[#2e211b] outline-none transition focus:border-[#d97745] focus:ring-2 focus:ring-[#d97745]/20 sm:w-56"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              applyFilters('', sort);
            }}
            aria-label="Xóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9e8d80] hover:text-[#2e211b]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Sort select */}
      <div className="relative flex items-center">
        <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#9e8d80]" />
        <select
          value={sort}
          onChange={(e) => {
            const nextSort = e.target.value;
            setSort(nextSort);
            applyFilters(search, nextSort);
          }}
          aria-label="Sắp xếp sản phẩm"
          className="h-9 cursor-pointer rounded-full border border-[#e9dccf] bg-[#fffcf8] pl-8 pr-4 text-xs font-medium text-[#2e211b] outline-none transition focus:border-[#d97745]"
        >
          <option value="newest">Mới nhất</option>
          <option value="price_asc">Giá tăng dần</option>
          <option value="price_desc">Giá giảm dần</option>
        </select>
      </div>
    </div>
  );
}
