'use client';

import Link from 'next/link';
import { useState } from 'react';
import { KeyRound, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import Header from '@/components/Header';
import { forgotPassword } from '@/lib/api';
import { useToast } from '@/components/Providers';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await forgotPassword(email);
      setMessage(res.message);
      toast('Đã gửi yêu cầu khôi phục mật khẩu', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi yêu cầu khôi phục';
      toast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      <main className="flex min-h-[calc(100vh-72px)] items-center justify-center bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.14),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-12">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-[28px] border border-[#e9dccf] bg-[rgba(255,252,248,0.96)] p-8 shadow-[0_24px_70px_rgba(111,78,55,0.1)]"
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f8efe2] text-[#d97745]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#2e211b]">Quên mật khẩu</h1>
          <p className="mt-2 text-sm text-[#6b5e55]">
            Nhập email tài khoản của bạn để nhận hướng dẫn đặt lại mật khẩu.
          </p>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="mt-6 w-full rounded-xl border border-[#e9dccf] bg-white px-4 py-3 text-sm text-[#2e211b] outline-none transition focus:border-[#d97745] focus:ring-2 focus:ring-[#d97745]/20"
            required
          />

          {message && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d97745] to-[#8b5e34] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Đang gửi...' : 'Gửi hướng dẫn khôi phục'}
          </button>

          <p className="mt-5 text-center text-sm text-[#6b5e55]">
            <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-[#d97745] hover:underline">
              <ArrowLeft className="h-4 w-4" />
              Quay lại đăng nhập
            </Link>
          </p>
        </form>
      </main>
    </>
  );
}
