'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Coffee,
  ShoppingBag,
  Search,
  Package,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  LogIn
} from 'lucide-react';
import { useCart, useToast } from '@/components/Providers';

type UserInfo = { fullName: string; email: string; role?: string };

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { cartCount, refreshCartCount } = useCart();
  const { toast } = useToast();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const syncUser = () => {
      const raw = localStorage.getItem('user');
      if (raw) {
        try {
          setUser(JSON.parse(raw));
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    };
    syncUser();
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    setUser(null);
    setMobileOpen(false);
    await refreshCartCount();
    toast('Đã đăng xuất khỏi tài khoản', 'info');
    router.push('/');
    router.refresh();
  }

  const isAdmin = user?.role === 'admin' || user?.role === 'staff';

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${
      active
        ? 'bg-[#f4ece3] text-[#3f2a1d] font-semibold'
        : 'text-[#6b5e55] hover:bg-[#f8f5f0] hover:text-[#2e211b]'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-[#e9dccf]/80 bg-[rgba(255,252,248,0.92)] shadow-[0_8px_30px_rgba(111,78,55,0.06)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-2.5 sm:gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6f4e37] to-[#3f2a1d] text-white shadow-md shadow-[#6f4e37]/20 transition-transform group-hover:scale-105">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-bold tracking-[0.14em] text-[#2e211b] sm:text-lg">
              COFFEE HOUSE
            </p>
            <p className="hidden text-[11px] font-medium text-[#8c7a6b] sm:block">
              Đồ uống thơm ngon mỗi ngày
            </p>
          </div>
        </Link>

        {/* Right Side: Navigation + Cart + Auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop Navigation moved to the right */}
          <nav className="hidden items-center gap-1 md:flex">
            <Link href="/#menu" className={navLinkClass(pathname === '/')}>
              Thực đơn
            </Link>
            <Link href="/orders/confirm" className={navLinkClass(pathname === '/orders/confirm')}>
              <Search className="h-4 w-4" />
              Tra cứu
            </Link>
            {user && (
              <>
                <Link
                  href="/orders"
                  className={navLinkClass(pathname?.startsWith('/orders') && pathname !== '/orders/confirm')}
                >
                  <Package className="h-4 w-4" />
                  Đơn hàng
                </Link>
                <Link href="/profile" className={navLinkClass(pathname === '/profile')}>
                  <User className="h-4 w-4" />
                  Hồ sơ
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d97745]/30 bg-[#d97745]/10 px-3.5 py-2 text-sm font-semibold text-[#b85a2b] transition hover:bg-[#d97745] hover:text-white"
              >
                <ShieldCheck className="h-4 w-4" />
                Quản trị
              </Link>
            )}
          </nav>

          {/* Subtle divider on desktop */}
          <div className="hidden h-5 w-px bg-[#e9dccf] md:block" />

          {/* Cart Button with Live Badge */}
          <Link
            href="/cart"
            className="relative inline-flex items-center gap-2 rounded-full border border-[#e9dccf] bg-white px-3.5 py-2 text-sm font-semibold text-[#3f2a1d] shadow-sm transition hover:border-[#d97745] hover:text-[#d97745]"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#d97745] px-1.5 text-[11px] font-bold text-white shadow-sm">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>

          {/* Desktop Auth */}
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="max-w-[140px] truncate rounded-full bg-[#f8f5f0] px-3 py-2 text-xs font-semibold text-[#5a3d2b] transition hover:bg-[#efe1c7]"
                  title={user.fullName}
                >
                  {user.fullName}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e9dccf] px-3.5 py-2 text-xs font-semibold text-[#6b5e55] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Thoát
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6f4e37] to-[#5a3d2b] px-4 py-2 text-sm font-semibold text-[#fffcf8] shadow-sm transition hover:from-[#d97745] hover:to-[#8b5e34]"
              >
                <LogIn className="h-4 w-4" />
                Đăng nhập
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e9dccf] bg-white text-[#3f2a1d] transition hover:bg-[#f8f5f0] md:hidden"
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="border-t border-[#e9dccf] bg-[#fffcf8] px-4 pb-5 pt-3 shadow-xl md:hidden animate-fade-in">
          {user && (
            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-[#f8f5f0] px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#6f4e37] text-sm font-bold text-white">
                {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#2e211b]">{user.fullName}</p>
                <p className="truncate text-xs text-[#6b5e55]">{user.email}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <Link
              href="/#menu"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#2e211b] hover:bg-[#f8f5f0]"
            >
              <Coffee className="h-4 w-4 text-[#d97745]" />
              Thực đơn
            </Link>
            <Link
              href="/cart"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium text-[#2e211b] hover:bg-[#f8f5f0]"
            >
              <span className="flex items-center gap-3">
                <ShoppingBag className="h-4 w-4 text-[#d97745]" />
                Giỏ hàng
              </span>
              {cartCount > 0 && (
                <span className="rounded-full bg-[#d97745] px-2 py-0.5 text-xs font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              href="/orders/confirm"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#2e211b] hover:bg-[#f8f5f0]"
            >
              <Search className="h-4 w-4 text-[#d97745]" />
              Tra cứu đơn hàng
            </Link>

            {user ? (
              <>
                <Link
                  href="/orders"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#2e211b] hover:bg-[#f8f5f0]"
                >
                  <Package className="h-4 w-4 text-[#d97745]" />
                  Đơn hàng của tôi
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#2e211b] hover:bg-[#f8f5f0]"
                >
                  <User className="h-4 w-4 text-[#d97745]" />
                  Hồ sơ & Yêu thích
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl bg-[#d97745]/10 px-4 py-2.5 text-sm font-semibold text-[#b85a2b]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Trang Quản trị (Admin)
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="mt-2 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#6f4e37] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#e9dccf] bg-white py-2.5 text-center text-sm font-semibold text-[#6f4e37]"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
