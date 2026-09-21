'use client';

import Link from 'next/link';
import { useState } from 'react';
import Header from '@/components/Header';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(`Nếu email ${email} tồn tại trong hệ thống, hướng dẫn khôi phục mật khẩu sẽ được gửi.`);
  }

  return (
    <>
      <Header />
      <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.14),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-12">
        <form onSubmit={handleSubmit} className="w-full max-w-md rounded-[28px] border border-[#e9dccf] bg-[rgba(255,252,248,0.96)] p-8 shadow-[0_24px_70px_rgba(111,78,55,0.12)]">
          <h1 className="text-2xl font-bold text-[#2e211b]">Quên mật khẩu</h1>
          <p className="mt-2 text-sm text-[#6b5e55]">Nhập email của bạn để nhận hướng dẫn khôi phục.</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="mt-6 w-full rounded-xl border border-[#e9dccf] bg-[#fffcf8] px-4 py-3 text-[#2e211b]" required />
          {message && <p className="mt-4 text-sm text-[#6f4e37]">{message}</p>}
          <button type="submit" className="mt-6 w-full rounded-full bg-[#6f4e37] px-4 py-3 font-semibold text-[#fffcf8]">Gửi hướng dẫn</button>
          <p className="mt-4 text-center text-sm text-[#6b5e55]">
            <Link href="/login" className="text-[#d97745] hover:underline">Quay lại đăng nhập</Link>
          </p>
        </form>
      </main>
    </>
  );
}
