'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Coffee,
  Plus,
  Check,
  Loader2,
  RotateCcw,
  ExternalLink
} from 'lucide-react';
import { addToCart, askAiBarista } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { addGuestCartItem } from '@/lib/guest-cart';
import { formatImageUrl, formatPrice } from '@/lib/format';
import type { AiProductSuggestion } from '@/lib/types';
import { useCart, useToast } from '@/components/Providers';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: AiProductSuggestion[];
  quickReplies?: string[];
};

const QUICK_PROMPTS = [
  'Gợi ý món dưới 35k',
  'Uống gì cho tỉnh táo?',
  'Có mã giảm giá nào không?',
  'Khách vãng lai thanh toán thế nào?'
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Xin chào! Mình là Barista AI của Coffee House. Bạn đang thèm vị cà phê đậm đà, trà sữa béo mịn hay sinh tố tươi mát? Cứ hỏi mình nhé!'
};

export default function AiBaristaWidget() {
  const pathname = usePathname();
  const { refreshCartCount } = useCart();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [addedId, setAddedId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  // Hide widget inside Admin dashboard
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed
    };

    const nextHistory = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await askAiBarista(trimmed, nextHistory);
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        products: res.products,
        quickReplies: res.quickReplies
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: 'Xin lỗi, Barista AI đang bận pha chế một chút. Bạn thử hỏi lại sau vài giây nhé!'
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickAdd(product: AiProductSuggestion) {
    if (!product.defaultVariantId || addingId === product.productId) return;
    setAddingId(product.productId);
    try {
      const token = getToken();
      if (token) {
        await addToCart(token, {
          variantId: product.defaultVariantId,
          quantity: 1,
          sugarLevel: '70%',
          iceLevel: 'Bình thường',
          toppings: []
        });
      } else {
        addGuestCartItem({
          variantId: product.defaultVariantId,
          productId: product.productId,
          productName: product.name,
          thumbnail: product.thumbnail,
          size: product.defaultSize || 'M',
          unitPrice: product.minPrice,
          quantity: 1,
          sugarLevel: '70%',
          iceLevel: 'Bình thường',
          note: null,
          toppings: []
        });
      }
      await refreshCartCount();
      setAddedId(product.productId);
      toast(`Đã thêm ${product.name} vào giỏ hàng!`, 'success');
      setTimeout(() => setAddedId(null), 1600);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể thêm vào giỏ', 'error');
    } finally {
      setAddingId(null);
    }
  }

  function handleReset() {
    setMessages([INITIAL_MESSAGE]);
    setInput('');
  }

  return (
    <div className="fixed bottom-5 right-5 z-[90] flex flex-col items-end">
      {/* Chat Window */}
      {open && (
        <div className="mb-3 flex h-[540px] max-h-[78vh] w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-[28px] border border-[#e9dccf] bg-[#fffcf8] shadow-[0_24px_70px_rgba(46,33,27,0.22)] animate-fade-in-up sm:w-[395px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#3f2a1d] via-[#5a3d2b] to-[#6f4e37] px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d97745] text-white shadow-md">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-wide">Barista AI</h3>
                <p className="flex items-center gap-1.5 text-[11px] text-white/75">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Tư vấn đồ uống 24/7
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Làm mới hội thoại"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-[#faf6f2] p-4">
            {messages.map((msg, msgIndex) => {
              const isLastMessage = msgIndex === messages.length - 1;
              return (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                    msg.role === 'user'
                      ? 'rounded-br-md bg-gradient-to-r from-[#d97745] to-[#b85a2b] text-white'
                      : 'rounded-bl-md border border-[#e9dccf] bg-white text-[#2e211b]'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Suggested Product Cards */}
                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2.5 w-full max-w-[92%] space-y-2">
                    {msg.products.map((prod) => {
                      const imgUrl = formatImageUrl(prod.thumbnail);
                      const isAdding = addingId === prod.productId;
                      const isAdded = addedId === prod.productId;
                      return (
                        <div
                          key={prod.productId}
                          className="flex items-center gap-3 rounded-2xl border border-[#e9dccf] bg-white p-2.5 shadow-sm transition hover:border-[#d97745]/50"
                        >
                          <Link
                            href={`/products/${prod.slug}`}
                            onClick={() => setOpen(false)}
                            className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#faf6f2] text-[#c08a4b]"
                          >
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt={prod.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Coffee className="h-6 w-6" />
                            )}
                          </Link>

                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/products/${prod.slug}`}
                              onClick={() => setOpen(false)}
                              className="line-clamp-1 text-xs font-bold text-[#2e211b] hover:text-[#d97745]"
                            >
                              {prod.name}
                            </Link>
                            <p className="mt-0.5 text-xs font-extrabold text-[#d97745]">
                              {formatPrice(prod.minPrice)}
                              {prod.defaultSize && (
                                <span className="ml-1 font-normal text-[#8c7a6b]">
                                  · Size {prod.defaultSize}
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/products/${prod.slug}`}
                              onClick={() => setOpen(false)}
                              title="Xem chi tiết"
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e9dccf] bg-[#faf6f2] text-[#6f4e37] transition hover:bg-[#efe1c7]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            {prod.defaultVariantId && (
                              <button
                                type="button"
                                onClick={() => handleQuickAdd(prod)}
                                disabled={isAdding}
                                title="Thêm nhanh vào giỏ"
                                className={`flex h-8 w-8 items-center justify-center rounded-full text-white shadow-sm transition active:scale-95 ${
                                  isAdded
                                    ? 'bg-emerald-600'
                                    : 'bg-[#6f4e37] hover:bg-[#d97745]'
                                }`}
                              >
                                {isAdding ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : isAdded ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Plus className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {/* Dynamic Follow-up Quick Replies */}
                {isLastMessage && !loading && msg.role === 'assistant' && msg.quickReplies && msg.quickReplies.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.quickReplies.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-full border border-[#e9dccf] bg-white px-3 py-1.5 text-xs font-medium text-[#6f4e37] shadow-sm transition hover:border-[#d97745] hover:bg-[#fdf6ef] hover:text-[#d97745]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              );
            })}

            {/* Quick Prompts (shown when conversation is fresh) */}
            {messages.length === 1 && !loading && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-full border border-[#e9dccf] bg-white px-3 py-1.5 text-xs font-medium text-[#6f4e37] shadow-sm transition hover:border-[#d97745] hover:bg-[#fdf6ef] hover:text-[#d97745]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Typing Indicator */}
            {loading && (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[#e9dccf] bg-white px-4 py-3 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#d97745] [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#d97745] [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#d97745] [animation-delay:300ms]" />
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#e9dccf] bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi Barista AI gợi ý món..."
              className="flex-1 rounded-full border border-[#e9dccf] bg-[#faf6f2] px-4 py-2.5 text-sm text-[#2e211b] outline-none transition focus:border-[#d97745] focus:bg-white"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi tin nhắn"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] text-white shadow-md transition hover:opacity-95 active:scale-95 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#3f2a1d] via-[#6f4e37] to-[#d97745] px-4 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#3f2a1d]/25 transition-all hover:-translate-y-0.5 hover:shadow-2xl active:scale-95"
        aria-label={open ? 'Đóng Barista AI' : 'Mở Barista AI'}
      >
        <div className="relative flex h-6 w-6 items-center justify-center">
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#3f2a1d] bg-emerald-400" />
            </>
          )}
        </div>
        <span className="hidden sm:inline">{open ? 'Đóng trợ lý' : 'Hỏi Barista AI'}</span>
      </button>
    </div>
  );
}
