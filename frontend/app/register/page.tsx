'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';
import Header from '@/components/Header';
import { useCart, useToast } from '@/components/Providers';
import { register, loginWithGoogle, loginWithFacebook } from '@/lib/api';

/* ── Khai báo type cho Google & Facebook SDK ─────────────────────── */
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (el: HTMLElement, config: Record<string, unknown>) => void;
        };
      };
    };
    FB?: {
      init: (config: Record<string, unknown>) => void;
      login: (cb: (response: { authResponse?: { accessToken: string } }) => void, config: Record<string, unknown>) => void;
    };
    fbAsyncInit?: () => void;
  }
}

export default function RegisterPage() {
  const router = useRouter();
  const { mergeGuestCartToUser } = useCart();
  const { toast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState('');

  /* ── Xử lý kết quả sau khi đăng nhập/đăng ký thành công ──────── */
  const handleAuthSuccess = useCallback(
    async (res: { accessToken: string; user: { role: string; fullName?: string } }) => {
      localStorage.setItem('accessToken', res.accessToken);
      localStorage.setItem('user', JSON.stringify(res.user));
      await mergeGuestCartToUser(res.accessToken);
      toast(`Đăng ký thành công! Chào mừng ${res.user.fullName || 'bạn'}.`, 'success');
      router.push('/');
      router.refresh();
    },
    [router, mergeGuestCartToUser, toast]
  );

  /* ── Đăng ký Email / Password ─────────────────────────────────── */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await register(fullName, email, password, phone || undefined);
      handleAuthSuccess(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  }

  /* ── Google Login ──────────────────────────────────────────────── */
  async function handleGoogleCallback(response: { credential: string }) {
    setSocialLoading('google');
    setError('');
    try {
      const res = await loginWithGoogle(response.credential);
      handleAuthSuccess(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký Google thất bại');
    } finally {
      setSocialLoading('');
    }
  }

  function initGoogle() {
    if (window.google) {
      window.google.accounts.id.initialize({
        client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
        callback: handleGoogleCallback
      });
      const btn = document.getElementById('google-register-btn');
      if (btn) {
        window.google.accounts.id.renderButton(btn, {
          theme: 'outline',
          size: 'large',
          width: '100%',
          text: 'signup_with',
          shape: 'pill',
          logo_alignment: 'center'
        });
      }
    }
  }

  /* ── Facebook Login ────────────────────────────────────────────── */
  async function handleFacebookLogin() {
    setSocialLoading('facebook');
    setError('');
    if (!window.FB) {
      setError('Facebook SDK chưa sẵn sàng. Vui lòng thử lại.');
      setSocialLoading('');
      return;
    }
    window.FB.login(
      async (response) => {
        if (response.authResponse?.accessToken) {
          try {
            const res = await loginWithFacebook(response.authResponse.accessToken);
            handleAuthSuccess(res);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Đăng ký Facebook thất bại');
          }
        } else {
          setError('Đăng ký Facebook bị hủy');
        }
        setSocialLoading('');
      },
      { scope: 'email,public_profile' }
    );
  }

  return (
    <>
      <Header />

      {/* Google Identity Services SDK */}
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={initGoogle}
      />

      {/* Facebook SDK */}
      <Script
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.fbAsyncInit = function() {
              FB.init({
                appId: '${process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || ''}',
                cookie: true,
                xfbml: true,
                version: 'v19.0'
              });
            };
            (function(d, s, id){
              var js, fjs = d.getElementsByTagName(s)[0];
              if (d.getElementById(id)) return;
              js = d.createElement(s); js.id = id;
              js.src = "https://connect.facebook.net/vi_VN/sdk.js";
              fjs.parentNode.insertBefore(js, fjs);
            }(document, 'script', 'facebook-jssdk'));
          `
        }}
      />

      <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_rgba(217,119,69,0.14),_transparent_30%),linear-gradient(135deg,#f8f5f0_0%,#fffcf8_100%)] px-4 py-16">
        <div className="w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/50 bg-white/80 shadow-[0_30px_100px_rgba(111,78,55,0.15)] backdrop-blur-xl lg:grid lg:grid-cols-[0.95fr_1.05fr]">
          <div className="relative flex flex-col justify-end bg-[url('https://images.unsplash.com/photo-1559525839-b184a4d698c7?auto=format&fit=crop&q=80&w=1000')] bg-cover bg-center p-8 sm:p-12">
            <div className="absolute inset-0 bg-gradient-to-t from-[#2e211b]/90 via-[#2e211b]/40 to-transparent"></div>
            <div className="relative z-10 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#d97745]">Join Us</p>
              <h1 className="mt-2 text-4xl font-extrabold leading-[1.1] tracking-tighter sm:text-5xl">
                Trở thành<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#d97745] to-[#f4a261]">thành viên.</span>
              </h1>
              <p className="mt-5 text-sm leading-relaxed text-white/80 max-w-sm">
                Tạo tài khoản để dễ dàng theo dõi đơn hàng, nhận ưu đãi độc quyền và trải nghiệm dịch vụ cá nhân hóa tốt nhất.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col justify-center p-8 sm:p-12">
            <div>
              <h2 className="text-2xl font-bold text-[#2e211b]">Đăng ký</h2>
              <p className="mt-2 text-sm text-[#6b5e55]">Điền thông tin bên dưới để tạo tài khoản mới.</p>
            </div>

            <div className="mt-8 space-y-5">
              <div className="relative">
                <input
                  type="text"
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="peer w-full rounded-2xl border-2 border-transparent bg-gray-50/50 px-4 pb-2.5 pt-6 text-sm text-[#2e211b] outline-none transition-all focus:border-[#d97745] focus:bg-white"
                  placeholder=" "
                  required
                />
                <label
                  htmlFor="fullName"
                  className="pointer-events-none absolute left-4 top-4 origin-[0] -translate-y-2 scale-75 text-sm font-medium text-[#6b5e55] transition-all peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:-translate-y-2 peer-focus:scale-75 peer-focus:text-[#d97745]"
                >
                  Họ tên
                </label>
              </div>

              <div className="relative">
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="peer w-full rounded-2xl border-2 border-transparent bg-gray-50/50 px-4 pb-2.5 pt-6 text-sm text-[#2e211b] outline-none transition-all focus:border-[#d97745] focus:bg-white"
                  placeholder=" "
                  required
                />
                <label
                  htmlFor="email"
                  className="pointer-events-none absolute left-4 top-4 origin-[0] -translate-y-2 scale-75 text-sm font-medium text-[#6b5e55] transition-all peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:-translate-y-2 peer-focus:scale-75 peer-focus:text-[#d97745]"
                >
                  Email
                </label>
              </div>

              <div className="relative">
                <input
                  type="tel"
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="peer w-full rounded-2xl border-2 border-transparent bg-gray-50/50 px-4 pb-2.5 pt-6 text-sm text-[#2e211b] outline-none transition-all focus:border-[#d97745] focus:bg-white"
                  placeholder=" "
                />
                <label
                  htmlFor="phone"
                  className="pointer-events-none absolute left-4 top-4 origin-[0] -translate-y-2 scale-75 text-sm font-medium text-[#6b5e55] transition-all peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:-translate-y-2 peer-focus:scale-75 peer-focus:text-[#d97745]"
                >
                  Số điện thoại
                </label>
              </div>

              <div className="relative">
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="peer w-full rounded-2xl border-2 border-transparent bg-gray-50/50 px-4 pb-2.5 pt-6 text-sm text-[#2e211b] outline-none transition-all focus:border-[#d97745] focus:bg-white"
                  placeholder=" "
                  minLength={6}
                  required
                />
                <label
                  htmlFor="password"
                  className="pointer-events-none absolute left-4 top-4 origin-[0] -translate-y-2 scale-75 text-sm font-medium text-[#6b5e55] transition-all peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:-translate-y-2 peer-focus:scale-75 peer-focus:text-[#d97745]"
                >
                  Mật khẩu
                </label>
              </div>
            </div>

            {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-500">{error}</p>}

            <button
              type="submit"
              disabled={loading || !!socialLoading}
              className="mt-8 w-full rounded-2xl bg-gradient-to-r from-[#d97745] to-[#8b5e34] py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#d97745]/30 transition-all hover:-translate-y-0.5 hover:shadow-[#d97745]/40 active:translate-y-0 disabled:opacity-60"
            >
              {loading ? 'ĐANG ĐĂNG KÝ...' : 'ĐĂNG KÝ'}
            </button>

            {/* ── Phân cách ──────────────────────────────────────── */}
            <div className="mt-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200"></div>
              <span className="text-xs font-medium text-[#6b5e55]/60 uppercase tracking-wider">Hoặc</span>
              <div className="h-px flex-1 bg-gray-200"></div>
            </div>

            {/* ── Social Login Buttons ───────────────────────────── */}
            <div className="mt-6 space-y-3">
              {/* Google — SDK sẽ render nút chính thức vào đây */}
              <div
                id="google-register-btn"
                className="flex items-center justify-center overflow-hidden rounded-2xl [&>div]:!w-full"
              ></div>

              {/* Facebook */}
              <button
                type="button"
                onClick={handleFacebookLogin}
                disabled={!!socialLoading}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#1877F2]/20 bg-[#1877F2]/5 py-3 text-sm font-semibold text-[#1877F2] transition-all hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10 active:scale-[0.98] disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                {socialLoading === 'facebook' ? 'Đang xử lý...' : 'Đăng ký bằng Facebook'}
              </button>
            </div>

            <div className="mt-8 text-center text-sm">
              <p className="text-[#6b5e55]">
                Đã có tài khoản?{' '}
                <Link href="/login" className="font-bold text-[#d97745] hover:underline">
                  Đăng nhập
                </Link>
              </p>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
