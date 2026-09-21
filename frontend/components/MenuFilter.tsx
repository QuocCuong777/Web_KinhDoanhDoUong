'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import type { Category } from '@/lib/types';
import { categoryEmoji } from '@/lib/format';

type Props = {
  categories: Category[];
};

export default function MenuFilter({ categories }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const active = searchParams.get('category') || 'all';

  function select(id: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    if (id === 'all') {
      params.delete('category');
    } else {
      params.set('category', id);
    }
    router.push(`/?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => select('all')}
        className={`h-9 rounded-full px-4 text-xs font-semibold transition-all duration-150 ${
          active === 'all'
            ? 'bg-[#6f4e37] text-white shadow-sm'
            : 'border border-[#e9dccf] bg-white text-[#6b5e55] hover:border-[#6f4e37] hover:bg-[#f8f5f0] hover:text-[#3f2a1d]'
        }`}
      >
        Tất cả
      </button>

      {categories.map((cat) => (
        <button
          key={cat.categoryId}
          type="button"
          onClick={() => select(String(cat.categoryId))}
          className={`h-9 rounded-full px-4 text-xs font-semibold transition-all duration-150 ${
            active === String(cat.categoryId)
              ? 'bg-[#6f4e37] text-white shadow-sm'
              : 'border border-[#e9dccf] bg-white text-[#6b5e55] hover:border-[#6f4e37] hover:bg-[#f8f5f0] hover:text-[#3f2a1d]'
          }`}
        >
          {categoryEmoji(cat.categoryName)} {cat.categoryName}
        </button>
      ))}
    </div>
  );
}
