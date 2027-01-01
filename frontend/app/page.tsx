import { Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Star,
  Truck,
  Award,
  Coffee,
  Zap,
  SlidersHorizontal,
  CreditCard,
  AlertTriangle,
  Search,
  Tag,
  ArrowUpDown,
  X
} from 'lucide-react';
import Header from '@/components/Header';
import BannerSlider from '@/components/BannerSlider';
import MenuFilter from '@/components/MenuFilter';
import ProductCard from '@/components/ProductCard';
import SearchControls from '@/components/SearchControls';
import { getBanners, getCategories, getProducts } from '@/lib/api';
import { formatPrice } from '@/lib/format';

export const metadata = {
  title: 'Coffee House — Đồ Uống Thơm Ngon Mỗi Ngày',
  description:
    'Khám phá thực đơn đa dạng: cà phê nguyên chất, trà sữa mịn, sinh tố tươi mát. Đặt hàng online, giao hàng nhanh tận nơi.'
};

type Props = {
  searchParams: { category?: string; search?: string; sort?: string; page?: string };
};

function buildPaginationUrl(params: {
  search?: string;
  sort?: string;
  categoryId?: number;
  page: number;
}) {
  const p = new URLSearchParams();
  if (params.search) p.set('search', params.search);
  if (params.sort && params.sort !== 'newest') p.set('sort', params.sort);
  if (params.categoryId) p.set('category', String(params.categoryId));
  if (params.page > 1) p.set('page', String(params.page));
  const qs = p.toString();
  return qs ? `/?${qs}#menu` : '/#menu';
}

function buildPageNumbers(currentPage: number, totalPages: number): number[] {
  const pages = new Set<number>();
  pages.add(1);
  pages.add(totalPages);
  for (let offset = -2; offset <= 2; offset += 1) {
    const num = currentPage + offset;
    if (num > 1 && num < totalPages) pages.add(num);
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export default async function Home({ searchParams }: Props) {
  const categoryId = searchParams.category ? Number(searchParams.category) : undefined;
  const search = searchParams.search?.trim();
  const sort = searchParams.sort;
  const page = searchParams.page ? Number(searchParams.page) : 1;

  let categories: import('@/lib/types').Category[] = [];
  let banners: import('@/lib/types').Banner[] = [];
  let products: import('@/lib/types').ProductSummary[] = [];
  let total = 0;
  let pageSize = 12;
  let currentPage = 1;
  let backendError = false;

  try {
    const [categoriesData, productsResponse, bannersData] = await Promise.all([
      getCategories(),
      getProducts(categoryId, search, sort, page),
      getBanners().catch(() => [])
    ]);
    categories = categoriesData;
    products = productsResponse.items;
    total = productsResponse.total;
    pageSize = productsResponse.pageSize;
    currentPage = productsResponse.page;
    banners = bannersData;
  } catch {
    backendError = true;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageNumbers = buildPageNumbers(currentPage, totalPages);
  const isFiltering = !!(search || categoryId || (sort && sort !== 'newest'));
  const featuredProduct = products[0];

  return (
    <>
      <Header />
      <main className="min-h-screen text-[#2e211b]">
        {/* Backend offline banner */}
        {backendError && (
          <div className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Không thể kết nối backend tại{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">localhost:3001</code>. Vui lòng kiểm tra lại.
            </span>
          </div>
        )}

        {/* HERO SECTION */}
        <section id="hero" className="relative overflow-hidden bg-[#fdfbf7]">
          <div className="absolute right-0 top-0 -mr-20 -mt-20 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,_rgba(217,119,69,0.09)_0%,_transparent_70%)] blur-3xl" />
          <div className="absolute bottom-0 left-0 -mb-20 -ml-20 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,_rgba(111,78,55,0.06)_0%,_transparent_70%)] blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              {/* LEFT: Copy */}
              <div className="z-10 flex flex-col gap-6 lg:max-w-2xl">
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d97745]/30 bg-[#d97745]/10 px-4 py-1.5 text-xs font-bold tracking-widest text-[#d97745] shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d97745] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#d97745]" />
                  </span>
                  THƯƠNG HIỆU ĐỒ UỐNG
                </div>

                <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight text-[#2e211b] sm:text-5xl md:text-6xl">
                  Thức tỉnh <br className="hidden sm:block" />
                  <span className="bg-gradient-to-r from-[#d97745] via-[#8b5e34] to-[#d97745] bg-clip-text text-transparent">
                    mọi giác quan
                  </span>
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#6b5e55] sm:text-lg">
                  Trải nghiệm hương vị tinh tế từ những hạt cà phê thượng hạng và nguyên liệu tươi mới nhất. Đặt hàng online, giao ngay tận tay chỉ trong 30 phút.
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#menu"
                    className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#d97745]/25 transition-all hover:-translate-y-0.5 hover:shadow-[#d97745]/40 active:translate-y-0"
                  >
                    Khám phá thực đơn
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </a>
                  <Link
                    href="/orders/confirm"
                    className="inline-flex items-center gap-2 rounded-full border-2 border-[#e9dccf] bg-white/70 px-7 py-3.5 text-sm font-bold text-[#6f4e37] transition-all hover:border-[#d97745] hover:text-[#d97745]"
                  >
                    Tra cứu đơn hàng
                  </Link>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-5 text-xs font-medium text-[#6b5e55] sm:text-sm">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#f0e6d8] bg-white text-[#d97745] shadow-sm">
                      <Star className="h-4 w-4 fill-[#d97745]" />
                    </div>
                    Đánh giá 4.9/5
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#f0e6d8] bg-white text-[#6f4e37] shadow-sm">
                      <Truck className="h-4 w-4" />
                    </div>
                    Giao siêu tốc 30p
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#f0e6d8] bg-white text-[#6f4e37] shadow-sm">
                      <Award className="h-4 w-4" />
                    </div>
                    100% Nguyên chất
                  </div>
                </div>
              </div>

              {/* RIGHT: Visual */}
              <div className="relative z-10 mx-auto w-full max-w-lg lg:ml-auto lg:mr-0">
                <div className="relative">
                  <div className="absolute -inset-4 rotate-3 rounded-[40px] bg-gradient-to-tr from-[#e9dccf] to-[#f7ebdc] opacity-60 blur-lg" />

                  <div className="group relative overflow-hidden rounded-[32px] border-8 border-white shadow-2xl shadow-[#6f4e37]/15">
                    <img
                      src="https://images.unsplash.com/photo-1572119865084-43c285814d63?auto=format&fit=crop&q=80&w=1000"
                      alt="Coffee House Signature"
                      className="h-[340px] w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:h-[400px] lg:h-[460px]"
                    />

                    {/* Dynamic Featured Product Card */}
                    <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/60 bg-white/92 p-4 shadow-xl backdrop-blur-md sm:bottom-6 sm:left-6 sm:right-auto sm:min-w-[240px]">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#d97745]">
                        Gợi ý hôm nay
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-[#2e211b]">
                        {featuredProduct ? featuredProduct.name : 'Cà phê sữa đá'}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-4">
                        <span className="text-base font-black text-[#d97745]">
                          {featuredProduct ? formatPrice(featuredProduct.minPrice) : '25.000đ'}
                        </span>
                        <Link
                          href={featuredProduct ? `/products/${featuredProduct.slug}` : '/#menu'}
                          className="inline-flex items-center gap-1 rounded-full bg-[#2e211b] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#d97745]"
                        >
                          Đặt ngay
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DYNAMIC PROMO BANNERS FROM DB */}
        <BannerSlider banners={banners} />

        {/* WHY US */}
        <section className="mt-10 border-y border-[#f0e6d8] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  Icon: Coffee,
                  title: 'Nguyên liệu thượng hạng',
                  desc: 'Hạt Arabica và nguyên liệu tươi được chọn lọc kỹ mỗi ngày.'
                },
                {
                  Icon: Zap,
                  title: 'Giao hàng siêu nhanh',
                  desc: 'Đặt online, nhận trong 30 phút với đội ngũ giao hàng chuyên nghiệp.'
                },
                {
                  Icon: SlidersHorizontal,
                  title: 'Tùy chỉnh theo gu',
                  desc: 'Chọn mức đường, đá, topping và ghi chú riêng cho từng ly.'
                },
                {
                  Icon: CreditCard,
                  title: 'Thanh toán linh hoạt',
                  desc: 'Hỗ trợ Tiền mặt, VietQR, MoMo, VNPay an toàn và nhanh chóng.'
                }
              ].map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="group flex flex-col gap-3.5 rounded-3xl border border-[#f5ede3] bg-[#faf6f2] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[rgba(63,42,29,0.06)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f0e6d8] bg-white text-[#d97745] shadow-sm transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#3f2a1d]">{title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#6b5e55]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MENU SECTION */}
        <section id="menu" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#d97745]">
                Thực đơn của chúng tôi
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-[#2e211b] sm:text-3xl">
                Chọn món yêu thích
              </h2>
            </div>
            {total > 0 && (
              <span className="inline-flex w-fit items-center rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3.5 py-1.5 text-xs font-medium text-[#6b5e55]">
                {total} món có sẵn
              </span>
            )}
          </div>

          {/* Sticky filter bar */}
          <div className="sticky top-16 z-30 -mx-4 mb-6 border-y border-[#e9dccf] bg-[rgba(255,252,248,0.96)] px-4 py-3 backdrop-blur-md sm:top-[72px] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <Suspense fallback={<div className="h-9 w-56 animate-pulse rounded-full bg-[#f1d6b7]/60" />}>
                <MenuFilter categories={categories} />
              </Suspense>
              <Suspense fallback={<div className="h-9 w-64 animate-pulse rounded-full bg-[#f1d6b7]/60" />}>
                <SearchControls initialSearch={search || ''} initialSort={sort || 'newest'} />
              </Suspense>
            </div>
          </div>

          {/* Active filter indicator */}
          {isFiltering && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#9e8d80]">Đang lọc:</span>
              {search && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-1 text-xs font-medium text-[#6f4e37]">
                  <Search className="h-3 w-3" /> &quot;{search}&quot;
                </span>
              )}
              {categoryId && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-1 text-xs font-medium text-[#6f4e37]">
                  <Tag className="h-3 w-3" />{' '}
                  {categories.find((c) => c.categoryId === categoryId)?.categoryName ?? `Danh mục #${categoryId}`}
                </span>
              )}
              {sort && sort !== 'newest' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-1 text-xs font-medium text-[#6f4e37]">
                  <ArrowUpDown className="h-3 w-3" />{' '}
                  {sort === 'price_asc' ? 'Giá tăng dần' : 'Giá giảm dần'}
                </span>
              )}
              <Link
                href="/#menu"
                scroll={false}
                className="ml-1 inline-flex items-center gap-1 text-xs font-semibold text-[#d97745] hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                Xoá bộ lọc
              </Link>
            </div>
          )}

          {/* Product grid */}
          {products.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-[#e9dccf] bg-[#f8f5f0] py-20 text-center">
              <Coffee className="h-12 w-12 text-[#c08a4b]/50" />
              <p className="text-base font-semibold text-[#6b5e55]">Không tìm thấy sản phẩm phù hợp.</p>
              <p className="text-sm text-[#9e8d80]">Thử thay đổi bộ lọc hoặc tìm kiếm với từ khóa khác.</p>
              <Link
                href="/#menu"
                className="mt-1 rounded-full bg-[#6f4e37] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c08a4b]"
              >
                Xem tất cả món
              </Link>
            </div>
          ) : (
            <>
              <div className="stagger-children grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product.productId} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex flex-col items-center gap-3">
                  <p className="text-xs text-[#9e8d80]">
                    Trang {currentPage} / {totalPages} &nbsp;·&nbsp; {total} món
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {currentPage > 1 ? (
                      <Link
                        href={buildPaginationUrl({ search, sort, categoryId, page: currentPage - 1 })}
                        className="flex items-center gap-1.5 rounded-full border border-[#e9dccf] bg-white px-4 py-2 text-sm font-medium text-[#6b5e55] shadow-sm transition hover:border-[#6f4e37] hover:bg-[#f8f5f0] hover:text-[#3f2a1d]"
                      >
                        ← Trước
                      </Link>
                    ) : (
                      <span className="flex cursor-not-allowed select-none items-center gap-1.5 rounded-full border border-[#f0e6d8] bg-[#f8f5f0] px-4 py-2 text-sm font-medium text-[#c5b8b0]">
                        ← Trước
                      </span>
                    )}

                    {pageNumbers.map((pageNumber, index) => (
                      <span key={pageNumber} className="flex items-center gap-1.5">
                        {index > 0 && pageNumber - pageNumbers[index - 1] > 1 && (
                          <span className="w-6 text-center text-sm text-[#9e8d80]">…</span>
                        )}
                        <Link
                          href={buildPaginationUrl({ search, sort, categoryId, page: pageNumber })}
                          className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-all duration-150 ${
                            pageNumber === currentPage
                              ? 'bg-[#6f4e37] text-white shadow-md'
                              : 'border border-[#e9dccf] bg-white text-[#6b5e55] hover:border-[#6f4e37] hover:bg-[#f8f5f0]'
                          }`}
                        >
                          {pageNumber}
                        </Link>
                      </span>
                    ))}

                    {currentPage < totalPages ? (
                      <Link
                        href={buildPaginationUrl({ search, sort, categoryId, page: currentPage + 1 })}
                        className="flex items-center gap-1.5 rounded-full border border-[#e9dccf] bg-white px-4 py-2 text-sm font-medium text-[#6b5e55] shadow-sm transition hover:border-[#6f4e37] hover:bg-[#f8f5f0] hover:text-[#3f2a1d]"
                      >
                        Sau →
                      </Link>
                    ) : (
                      <span className="flex cursor-not-allowed select-none items-center gap-1.5 rounded-full border border-[#f0e6d8] bg-[#f8f5f0] px-4 py-2 text-sm font-medium text-[#c5b8b0]">
                        Sau →
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </>
  );
}
