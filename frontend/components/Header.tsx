'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type UserInfo = { fullName: string; email: string; role?: string };

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) setUser(JSON.parse(raw));
  }, []);

  function logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#e9dccf] bg-[rgba(255,252,248,0.95)] shadow-[0_8px_30px_rgba(111,78,55,0.08)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-y-3 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        <Link href="/" className="flex items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#f8f5f0] text-lg sm:text-xl ring-1 ring-[#e9dccf]">
            ☕
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold tracking-[0.15em] sm:tracking-[0.2em] text-[#2e211b]">COFFEE HOUSE</p>
            <p className="hidden sm:block text-xs text-[#6b5e55]">Đồ uống thơm ngon mỗi ngày</p>
          </div>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3 text-xs sm:text-sm">
          <Link href="/#menu" className="rounded-full px-2 py-1.5 sm:px-3 sm:py-2 text-[#6b5e55] transition hover:bg-[#f8f5f0] hover:text-[#2e211b]">
            Thực đơn
          </Link>
          <Link href="/cart" className="rounded-full px-2 py-1.5 sm:px-3 sm:py-2 text-[#6b5e55] transition hover:bg-[#f8f5f0] hover:text-[#2e211b]">
            Giỏ hàng
          </Link>
          <Link href="/orders/confirm" className="hidden rounded-full px-3 py-2 text-[#6b5e55] transition hover:bg-[#f8f5f0] hover:text-[#2e211b] md:inline">
            Tra cứu
          </Link>
          {user ? (
            <>
              <Link href="/orders" className="hidden rounded-full px-3 py-2 text-[#6b5e55] transition hover:bg-[#f8f5f0] hover:text-[#2e211b] sm:inline">
                Đơn hàng
              </Link>
              <Link href="/profile" className="hidden rounded-full px-3 py-2 text-[#6b5e55] transition hover:bg-[#f8f5f0] hover:text-[#2e211b] sm:inline">
                Hồ sơ
              </Link>
              <span className="hidden rounded-full bg-[#f8f5f0] px-3 py-2 text-[#6b5e55] md:inline">{user.fullName}</span>
              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-[#e9dccf] px-3 py-1.5 sm:px-4 sm:py-2 text-[#6b5e55] transition hover:bg-[#f8f5f0]"
              >
                Thoát
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-[#6f4e37] px-3 py-1.5 sm:px-4 sm:py-2 font-semibold text-[#fffcf8] transition hover:bg-[#c08a4b]"
            >
              Đăng nhập
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
