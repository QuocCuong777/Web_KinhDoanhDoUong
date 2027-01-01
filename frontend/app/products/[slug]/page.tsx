import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Header from '@/components/Header';
import AddToCartForm from '@/components/AddToCartForm';
import ProductDetailActions from '@/components/ProductDetailActions';
import ProductGallery from '@/components/ProductGallery';
import { getProductBySlug } from '@/lib/api';
import { formatPrice } from '@/lib/format';

type Props = {
  params: { slug: string };
};

export default async function ProductPage({ params }: Props) {
  let product;
  try {
    product = await getProductBySlug(params.slug);
  } catch {
    notFound();
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] text-[#2e211b]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            href="/#menu"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#d97745] transition hover:text-[#6f4e37]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại thực đơn
          </Link>

          <div className="mt-6 grid gap-8 rounded-[32px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-5 shadow-[0_24px_70px_rgba(111,78,55,0.09)] sm:p-8 lg:grid-cols-[0.95fr_1.05fr]">
            <ProductGallery
              productName={product.name}
              thumbnail={product.thumbnail}
              images={product.images || []}
            />

            <div className="flex min-w-0 flex-col">
              {product.categoryName && (
                <span className="w-fit rounded-full bg-[#f4ece3] px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-[#6f4e37]">
                  {product.categoryName}
                </span>
              )}
              <h1 className="font-display mt-3 text-3xl font-bold leading-tight text-[#2e211b] sm:text-4xl">
                {product.name}
              </h1>
              {product.description && (
                <p className="mt-3 text-sm leading-relaxed text-[#6b5e55] sm:text-base">
                  {product.description}
                </p>
              )}

              {product.variants.length > 0 && (
                <div className="mt-5 flex items-baseline gap-2.5">
                  <span className="text-xs font-medium uppercase tracking-wider text-[#9e8d80]">
                    Giá từ
                  </span>
                  <p className="text-2xl font-extrabold text-[#d97745]">
                    {formatPrice(Math.min(...product.variants.map((v) => v.price)))}
                  </p>
                </div>
              )}

              <div className="mt-6">
                <AddToCartForm product={product} />
              </div>

              <ProductDetailActions productId={product.productId} productName={product.name} />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
