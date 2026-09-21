import { Suspense } from 'react';
import Header from '@/components/Header';
import MenuFilter from '@/components/MenuFilter';
import ProductCard from '@/components/ProductCard';
import SearchControls from '@/components/SearchControls';
import { getCategories, getProducts } from '@/lib/api';

export const metadata = {
  title: 'Coffee House — Đồ Uống Thơm Ngon Mỗi Ngày',
  description:
    'Khám phá thực đơn đa dạng: cà phê nguyên chất, trà sữa mịn, sinh tố tươi mát. Đặt hàng online, giao hàng nhanh tận nơi.'
};

type Props = {
  searchParams: { category?: string; search?: string; sort?: string; page?: string };
};

/* ─── helpers ─────────────────────────────────────────────────────────────── */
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
  return qs ? `/?${qs}` : '/';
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

/* ─── page ─────────────────────────────────────────────────────────────────── */
export default async function Home({ searchParams }: Props) {
  const categoryId = searchParams.category ? Number(searchParams.category) : undefined;
  const search = searchParams.search?.trim();
  const sort = searchParams.sort;
  const page = searchParams.page ? Number(searchParams.page) : 1;

  let categories: import('@/lib/types').Category[] = [];
  let products: import('@/lib/types').ProductSummary[] = [];
  let total = 0;
  let pageSize = 12;
  let currentPage = 1;
  let backendError = false;

  try {
    const [categoriesData, productsResponse] = await Promise.all([
      getCategories(),
      getProducts(categoryId, search, sort, page)
    ]);
    categories = categoriesData;
    products = productsResponse.items;
    total = productsResponse.total;
    pageSize = productsResponse.pageSize;
    currentPage = productsResponse.page;
  } catch {
    backendError = true;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageNumbers = buildPageNumbers(currentPage, totalPages);
  const isFiltering = !!(search || categoryId || (sort && sort !== 'newest'));

  return (
    <>
      <Header />
      <main className="min-h-screen text-[#2e211b]">

        {/* Backend offline banner */}
        {backendError && (
          <div className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            ⚠️ Không thể kết nối backend tại{' '}
            <code className="rounded bg-amber-100 px-1 font-mono text-xs">localhost:3001</code>.
            Vui lòng kiểm tra lại.
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            HERO SECTION
        ════════════════════════════════════════════════════════════════════ */}
        <section
          id="hero"
          className="relative overflow-hidden bg-[#fdfbf7]"
        >
          {/* Background decorations */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,_rgba(217,119,69,0.08)_0%,_transparent_70%)] blur-3xl"></div>
          <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle,_rgba(111,78,55,0.06)_0%,_transparent_70%)] blur-3xl"></div>

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-32">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">

              {/* ── LEFT: Copy ─────────────────────────────────────────────── */}
              <div className="flex flex-col gap-8 lg:max-w-2xl z-10">
                {/* Badge */}
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d97745]/30 bg-[#d97745]/10 px-4 py-1.5 text-xs font-bold tracking-widest text-[#d97745] shadow-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d97745] opacity-75"></span>
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#d97745]"></span>
                  </span>
                  THƯƠNG HIỆU ĐỒ UỐNG
                </div>

                {/* Heading */}
                <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight text-[#2e211b] sm:text-5xl md:text-6xl lg:text-[4.5rem]">
                  THỨC TỈNH <br className="hidden sm:block" />
                  <span className="animate-gradient-x text-transparent bg-clip-text bg-gradient-to-r from-[#d97745] via-[#8b5e34] to-[#d97745]">
                    MỌI GIÁC QUAN
                  </span>
                </h1>

                {/* Description */}
                <p className="max-w-xl text-base leading-relaxed text-[#6b5e55] sm:text-lg">
                  Trải nghiệm hương vị tinh tế từ những hạt cà phê thượng hạng và nguyên liệu tươi mới nhất. Đặt hàng online, giao ngay tận tay chỉ trong 30 phút.
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-wrap items-center gap-4 mt-2">
                  <a
                    href="#menu"
                    className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] px-8 py-4 text-sm font-bold text-white shadow-lg shadow-[#d97745]/30 transition-all hover:-translate-y-1 hover:shadow-[#d97745]/40 active:translate-y-0"
                  >
                    Khám phá thực đơn
                    <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </a>
                  <a
                    href="/orders/confirm"
                    className="inline-flex items-center gap-2 rounded-full border-2 border-[#e9dccf] bg-transparent px-8 py-4 text-sm font-bold text-[#6f4e37] transition-all hover:border-[#d97745] hover:text-[#d97745] active:scale-[0.98]"
                  >
                    Tra cứu đơn hàng
                  </a>
                </div>

                {/* Trust badges */}
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-[#8c7a6b] sm:gap-6 sm:text-sm">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fcfaf8] shadow-sm">🌟</div>
                    Đánh giá 4.9/5
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fcfaf8] shadow-sm">🛵</div>
                    Giao siêu tốc
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fcfaf8] shadow-sm">🥇</div>
                    100% Nguyên chất
                  </div>
                </div>
              </div>

              {/* ── RIGHT: Image / Visual ────────────────────────────────────── */}
              <div className="relative mx-auto w-full max-w-lg lg:mx-0 z-10 lg:ml-auto">
                <div className="relative">
                  {/* Backdrop shapes for image */}
                  <div className="absolute -inset-4 rounded-[40px] bg-gradient-to-tr from-[#e9dccf] to-[#f7ebdc] opacity-50 blur-lg transform rotate-3"></div>

                  {/* Main image container */}
                  <div className="relative rounded-[32px] overflow-hidden shadow-2xl shadow-[#6f4e37]/20 border-8 border-white group">
                    <img
                      src="https://images.unsplash.com/photo-1572119865084-43c285814d63?auto=format&fit=crop&q=80&w=1000"
                      alt="Signature Coffee"
                      className="w-full h-[350px] sm:h-[400px] lg:h-[500px] object-cover transition-transform duration-700 group-hover:scale-105"
                    />

                    {/* Floating price badge */}
                    <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 rounded-2xl bg-white/90 p-3 sm:p-4 shadow-xl backdrop-blur-md border border-white/50">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#d97745]">Best Seller</p>
                      <p className="mt-1 text-xl font-extrabold text-[#2e211b]">Caramel Macchiato</p>
                      <div className="mt-2 flex items-center gap-3">
                        <span className="text-lg font-black text-[#d97745]">45.000đ</span>
                        <a href="#menu" className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2e211b] text-white hover:bg-[#d97745] transition-colors">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Decorative floating element */}
                  <div className="absolute -right-4 -top-4 sm:-right-8 sm:-top-8 animate-[bounce_4s_infinite] rounded-full bg-white p-3 sm:p-4 shadow-xl border border-[#f0e6d8]">
                    <span className="text-2xl sm:text-3xl">☕</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            WHY US — 4 benefit cards
        ════════════════════════════════════════════════════════════════════ */}
        <section className="bg-white border-b border-[#f0e6d8]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: '☕',
                  title: 'Nguyên liệu thượng hạng',
                  desc: 'Hạt Arabica và nguyên liệu tươi được chọn lọc kỹ mỗi ngày.'
                },
                {
                  icon: '⚡',
                  title: 'Giao hàng siêu nhanh',
                  desc: 'Đặt online, nhận trong 30 phút với đội giao hàng chuyên nghiệp.'
                },
                {
                  icon: '🎯',
                  title: 'Tùy chỉnh theo ý bạn',
                  desc: 'Chọn đường, đá, topping — mỗi ly là dành riêng cho bạn.'
                },
                {
                  icon: '💳',
                  title: 'Thanh toán đa dạng',
                  desc: 'Tiền mặt, MoMo, VNPay — linh hoạt và bảo mật tuyệt đối.'
                }
              ].map(({ icon, title, desc }) => (
                <div
                  key={title}
                  className="group flex flex-col gap-4 rounded-3xl bg-[#faf6f2] p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[rgba(63,42,29,0.05)]"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-2xl shadow-sm transition-transform duration-300 group-hover:scale-110 border border-[#f0e6d8]">
                    {icon}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#3f2a1d]">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#6b5e55]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            MENU SECTION
        ════════════════════════════════════════════════════════════════════ */}
        <section id="menu" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

          {/* Section header */}
          <div className="mb-8 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-[#d97745]">
                Thực đơn của chúng tôi
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#2e211b] sm:text-3xl">
                Chọn món yêu thích
              </h2>
            </div>
            {total > 0 && (
              <span className="inline-flex items-center rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3.5 py-1.5 text-xs text-[#6b5e55]">
                {total} món có sẵn
              </span>
            )}
          </div>

          {/* Sticky filter bar */}
          <div className="sticky top-[69px] z-30 -mx-4 mb-6 border-y border-[#e9dccf] bg-[rgba(255,252,248,0.97)] px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                <span className="inline-flex items-center gap-1 rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-1 text-xs text-[#6f4e37]">
                  🔍 &quot;{search}&quot;
                </span>
              )}
              {categoryId && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-1 text-xs text-[#6f4e37]">
                  🗂️ {categories.find(c => c.categoryId === categoryId)?.categoryName ?? `Danh mục #${categoryId}`}
                </span>
              )}
              {sort && sort !== 'newest' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-3 py-1 text-xs text-[#6f4e37]">
                  ↕️ {sort === 'price_asc' ? 'Giá tăng dần' : 'Giá giảm dần'}
                </span>
              )}
              <a href="/" className="ml-1 text-xs text-[#c08a4b] underline-offset-2 hover:underline">
                Xoá bộ lọc ✕
              </a>
            </div>
          )}

          {/* Product grid */}
          {products.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-[#e9dccf] bg-[#f8f5f0] py-20 text-center">
              <span className="text-5xl opacity-30">☕</span>
              <p className="text-base font-semibold text-[#6b5e55]">Chưa có sản phẩm nào.</p>
              <p className="text-sm text-[#9e8d80]">Thử thay đổi bộ lọc hoặc tìm kiếm với từ khóa khác.</p>
              <a
                href="/"
                className="mt-1 rounded-full bg-[#6f4e37] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c08a4b]"
              >
                Xem tất cả món
              </a>
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product.productId} product={product} />
                ))}
              </div>

              {/* ── Pagination ─────────────────────────────────────────── */}
              {totalPages > 1 && (
                <div className="mt-10 flex flex-col items-center gap-3">
                  <p className="text-xs text-[#9e8d80]">
                    Trang {currentPage} / {totalPages} &nbsp;·&nbsp; {total} món
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {/* Prev */}
                    {currentPage > 1 ? (
                      <a
                        href={buildPaginationUrl({ search, sort, categoryId, page: currentPage - 1 })}
                        className="flex items-center gap-1.5 rounded-full border border-[#e9dccf] bg-white px-4 py-2 text-sm font-medium text-[#6b5e55] shadow-sm transition hover:border-[#6f4e37] hover:bg-[#f8f5f0] hover:text-[#3f2a1d]"
                      >
                        ← Trước
                      </a>
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full border border-[#f0e6d8] bg-[#f8f5f0] px-4 py-2 text-sm font-medium text-[#c5b8b0] cursor-not-allowed select-none">
                        ← Trước
                      </span>
                    )}

                    {/* Page numbers */}
                    {pageNumbers.map((pageNumber, index) => (
                      <span key={pageNumber} className="flex items-center gap-1.5">
                        {index > 0 && pageNumber - pageNumbers[index - 1] > 1 && (
                          <span className="w-6 text-center text-sm text-[#9e8d80]">…</span>
                        )}
                        <a
                          href={buildPaginationUrl({ search, sort, categoryId, page: pageNumber })}
                          className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-all duration-150 ${pageNumber === currentPage
                            ? 'bg-[#6f4e37] text-white shadow-md'
                            : 'border border-[#e9dccf] bg-white text-[#6b5e55] hover:border-[#6f4e37] hover:bg-[#f8f5f0]'
                            }`}
                        >
                          {pageNumber}
                        </a>
                      </span>
                    ))}

                    {/* Next */}
                    {currentPage < totalPages ? (
                      <a
                        href={buildPaginationUrl({ search, sort, categoryId, page: currentPage + 1 })}
                        className="flex items-center gap-1.5 rounded-full border border-[#e9dccf] bg-white px-4 py-2 text-sm font-medium text-[#6b5e55] shadow-sm transition hover:border-[#6f4e37] hover:bg-[#f8f5f0] hover:text-[#3f2a1d]"
                      >
                        Sau →
                      </a>
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full border border-[#f0e6d8] bg-[#f8f5f0] px-4 py-2 text-sm font-medium text-[#c5b8b0] cursor-not-allowed select-none">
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
