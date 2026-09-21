'use client';

import { useEffect, useState } from 'react';
import { createReview, getProductReviews, toggleFavorite } from '@/lib/api';
import { getToken } from '@/lib/auth';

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
  const [reviews, setReviews] = useState(initialReviews ?? { averageRating: 0, totalReviews: 0, items: [] });
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    const currentToken = getToken();
    setToken(currentToken);
  }, []);

  useEffect(() => {
    getProductReviews(productId)
      .then(setReviews)
      .catch(() => undefined);
  }, [productId]);

  async function handleFavorite() {
    if (!token) {
      setMessage('Vui lòng đăng nhập để sử dụng chức năng này');
      return;
    }

    try {
      setLoading(true);
      const result = await toggleFavorite(token, productId);
      setIsFavorite(result.isFavorite);
      setMessage(result.message);
    } catch {
      setMessage('Không thể cập nhật yêu thích');
    } finally {
      setLoading(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setMessage('Vui lòng đăng nhập để đánh giá');
      return;
    }

    try {
      setLoading(true);
      await createReview(token, { productId, rating, comment });
      setMessage('Đánh giá đã được gửi');
      setComment('');
      const nextReviews = await getProductReviews(productId);
      setReviews(nextReviews);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Không thể gửi đánh giá');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-[#6b5e55]">Đánh giá cho {productName}</p>
            <p className="text-xl font-semibold text-[#d97745]">{reviews.averageRating.toFixed(1)} / 5</p>
            <p className="text-sm text-[#6b5e55]">{reviews.totalReviews} đánh giá</p>
          </div>
          <button
            type="button"
            onClick={handleFavorite}
            disabled={loading}
            className="rounded-full border border-[#e9dccf] bg-[#f8f5f0] px-4 py-2 text-sm font-medium text-[#6f4e37] transition hover:bg-[#efe1c7]"
          >
            {isFavorite ? '♥ Đã thích' : '♡ Thêm vào yêu thích'}
          </button>
        </div>
      </div>

      {token && (
        <form onSubmit={handleReviewSubmit} className="space-y-3 rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-4">
          <h3 className="font-semibold text-[#2e211b]">Viết đánh giá</h3>
          <div className="flex items-center gap-1 py-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`text-3xl transition-transform hover:scale-110 ${
                  star <= rating ? 'text-[#d97745]' : 'text-[#e9dccf]'
                }`}
              >
                ★
              </button>
            ))}
            <span className="ml-2 text-sm text-[#6b5e55]">{rating} sao</span>
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Nêu cảm nhận của bạn..."
            className="min-h-24 w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-3 py-2 text-[#2e211b]"
          />
          <button type="submit" disabled={loading} className="rounded-full bg-[#6f4e37] px-5 py-2 font-semibold text-[#fffcf8] transition hover:bg-[#c08a4b]">
            {loading ? 'Đang gửi...' : 'Gửi đánh giá'}
          </button>
        </form>
      )}

      <div className="space-y-3 rounded-[24px] border border-[#e9dccf] bg-[#fffcf8] p-4">
        <h3 className="font-semibold text-[#2e211b]">Nhận xét gần đây</h3>
        {reviews.items.length === 0 ? (
          <p className="text-sm text-[#6b5e55]">Chưa có đánh giá nào cho sản phẩm này.</p>
        ) : (
          reviews.items.map((review) => (
            <div key={review.reviewId} className="rounded-xl border border-[#e9dccf] bg-[#f8f5f0] p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#2e211b]">{review.user.fullName}</span>
                <span className="text-[#d97745]">{'★'.repeat(review.rating)}</span>
              </div>
              <p className="mt-2 text-sm text-[#6b5e55]">{review.comment || 'Không có bình luận'}</p>
              {review.reply && <p className="mt-2 text-sm text-[#7a9b58]">Phản hồi: {review.reply}</p>}
            </div>
          ))
        )}
      </div>

      {message && <p className="text-sm text-[#6f4e37]">{message}</p>}
    </div>
  );
}
