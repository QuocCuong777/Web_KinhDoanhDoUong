import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import AddToCartForm from '@/components/AddToCartForm';
import ProductDetailActions from '@/components/ProductDetailActions';
import { getProductBySlug } from '@/lib/api';
import { categoryEmoji, formatImageUrl, formatPrice } from '@/lib/format';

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

  const emoji = categoryEmoji(product.categoryName || '');
  const firstImage = product.images?.[0]?.imageUrl;
  const imageUrl = formatImageUrl(product.thumbnail || firstImage);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.12),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] text-[#2e211b]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-[#d97745] transition hover:text-[#6f4e37]">
            ← Quay lại thực đơn
          </Link>

          <div className="mt-6 grid gap-8 rounded-[32px] border border-[#e9dccf] bg-[rgba(255,252,248,0.95)] p-6 shadow-[0_24px_70px_rgba(111,78,55,0.1)] lg:grid-cols-[0.95fr_1.05fr] lg:p-8">
            <div className="flex min-w-0 aspect-square items-center justify-center overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.16),_transparent_50%),linear-gradient(135deg,#f7ebdc_0%,#efe1c7_100%)] text-[8rem] shadow-inner">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                emoji
              )}
            </div>

            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-semibold uppercase tracking-[0.3em] text-[#6f4e37]">
                {product.categoryName}
              </span>
              <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl text-[#2e211b]">{product.name}</h1>
              {product.description && (
                <p className="mt-4 text-base leading-relaxed text-[#6b5e55]">{product.description}</p>
              )}
              <div className="mt-6 rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-4">
                <p className="text-sm text-[#6b5e55]">Giá khởi điểm</p>
                <p className="mt-1 text-3xl font-bold text-[#d97745]">
                  {formatPrice(Math.min(...product.variants.map((v) => v.price)))}
                </p>
              </div>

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
