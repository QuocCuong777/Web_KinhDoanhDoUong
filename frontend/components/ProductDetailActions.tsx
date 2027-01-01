'use client';

import { useEffect, useState } from 'react';
import { Heart, Star, MessageSquare } from 'lucide-react';
import { createReview, getMyFavorites, getProductReviews, toggleFavorite } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { useToast } from '@/components/Providers';

type ReviewItem = {
  reviewId: number;
  rating: number;
  comment: string | null;
  reply: string | null;
  createdAt: string;
  user: { userId: number; fullName: string; avatar: string | null };
};

type Props = {
  productId: number;
  productName: string;
  initialReviews?: { averageRating: number; totalReviews: number; items: ReviewItem[] };
};

export default function ProductDetailActions({ productId, productName, initialReviews }: Props) {
  const [token, setToken] = useState<string | null>(null);
  const [reviews, setReviews] = useState(
    initialReviews ?? { averageRating: 0, totalReviews: 0, items: [] }
  );
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    const currentToken = getToken();
    setToken(currentToken);
    if (currentToken) {
      getMyFavorites(currentToken)
        .then((favs) => {
          setIsFavorite(favs.some((f) => f.productId === productId));
        })
        .catch(() => undefined);
    }
  }, [productId]);

  useEffect(() => {
    getProductReviews(productId)
      .then(setReviews)
      .catch(() => undefined);
  }, [productId]);

  async function handleFavorite() {
    if (!token) {
      toast('Vui lòng đăng nhập để lưu món yêu thích', 'info');
      return;
    }

    try {
      setLoading(true);
      const result = await toggleFavorite(token, productId);
      setIsFavorite(result.isFavorite);
      toast(result.isFavorite ? 'Đã thêm vào danh sách yêu thích' : 'Đã bỏ khỏi yêu thích', 'success');
    } catch {
      toast('Không thể cập nhật yêu thích', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      toast('Vui lòng đăng nhập để đánh giá', 'info');
      return;
    }

    try {
      setLoading(true);
      await createReview(token, { productId, rating, comment });
      toast('Cảm ơn bạn đã gửi đánh giá!', 'success');
      setComment('');
      const nextReviews = await getProductReviews(productId);
      setReviews(nextReviews);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể gửi đánh giá', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#e9dccf] bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#faf6f2] text-[#d97745]">
            <Star className="h-6 w-6 fill-[#d97745]" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#8c7a6b]">Đánh giá cho {productName}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-[#2e211b]">
                {reviews.averageRating.toFixed(1)}
              </span>
              <span className="text-xs text-[#8c7a6b]">/ 5 ({reviews.totalReviews} đánh giá)</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFavorite}
          disabled={loading}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
            isFavorite
              ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
              : 'border-[#e9dccf] bg-[#faf6f2] text-[#6f4e37] hover:bg-[#f1e5d6]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
          {isFavorite ? 'Đã yêu thích' : 'Yêu thích'}
        </button>
      </div>

      {token && (
        <form onSubmit={handleReviewSubmit} className="space-y-3 rounded-[24px] border border-[#e9dccf] bg-white p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#2e211b]">
            <MessageSquare className="h-4 w-4 text-[#d97745]" />
            Viết đánh giá của bạn
          </h3>
          <div className="flex items-center gap-1 py-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-0.5 transition-transform hover:scale-110"
                aria-label={`${star} sao`}
              >
                <Star
                  className={`h-6 w-6 ${
                    star <= rating ? 'fill-[#d97745] text-[#d97745]' : 'text-[#e2d4c5]'
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 text-xs font-semibold text-[#6b5e55]">{rating} / 5 sao</span>
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ cảm nhận về hương vị, độ ngọt, dịch vụ..."
            className="min-h-[88px] w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-3.5 py-2.5 text-sm text-[#2e211b] outline-none transition focus:border-[#d97745]"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-[#6f4e37] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#c08a4b] disabled:opacity-60"
          >
            {loading ? 'Đang gửi...' : 'Gửi đánh giá'}
          </button>
        </form>
      )}

      <div className="space-y-3 rounded-[24px] border border-[#e9dccf] bg-white p-5">
        <h3 className="text-sm font-bold text-[#2e211b]">Nhận xét gần đây</h3>
        {reviews.items.length === 0 ? (
          <p className="text-sm text-[#8c7a6b]">Chưa có đánh giá nào cho sản phẩm này.</p>
        ) : (
          reviews.items.map((review) => (
            <div key={review.reviewId} className="rounded-2xl border border-[#f0e6d8] bg-[#faf6f2] p-3.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[#2e211b]">{review.user.fullName}</span>
                <div className="flex items-center gap-0.5 text-[#d97745]">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-[#d97745]" />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-sm text-[#6b5e55]">{review.comment || 'Không có bình luận'}</p>
              {review.reply && (
                <p className="mt-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-[#5a7a3a]">
                  Phản hồi từ quán: {review.reply}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
