import Link from 'next/link';
import { Coffee, MapPin, Phone, Mail, Clock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[#e9dccf] bg-[#f8f5f0]">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-12 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
        <div className="max-w-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6f4e37] to-[#3f2a1d] text-white shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-base font-bold tracking-[0.18em] text-[#2e211b]">
                COFFEE HOUSE
              </p>
              <p className="text-xs text-[#8c7a6b]">Đồ uống thơm ngon mỗi ngày</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#6b5e55]">
            Mang đến trải nghiệm đồ uống hiện đại, nguyên liệu tuyển chọn và dịch vụ giao hàng nhanh tận nơi cho mọi khoảnh khắc thư giãn.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#e9dccf] bg-white px-3.5 py-1.5 text-xs font-medium text-[#6f4e37]">
            <Clock className="h-3.5 w-3.5 text-[#d97745]" />
            Mở cửa hàng ngày: 07:00 – 22:30
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:min-w-[440px]">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.22em] text-[#6f4e37]">Khám phá</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6b5e55]">
              <li>
                <Link href="/#menu" className="transition hover:text-[#d97745]">
                  Thực đơn đồ uống
                </Link>
              </li>
              <li>
                <Link href="/cart" className="transition hover:text-[#d97745]">
                  Giỏ hàng
                </Link>
              </li>
              <li>
                <Link href="/orders/confirm" className="transition hover:text-[#d97745]">
                  Tra cứu đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/profile" className="transition hover:text-[#d97745]">
                  Tài khoản & Tích điểm
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.22em] text-[#6f4e37]">Liên hệ</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#6b5e55]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#d97745]" />
                <span>325 Tân Thới Hiệp, Quận 12, TP.HCM</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#d97745]" />
                <span>0961 933 744</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#d97745]" />
                <span>wuoccuowg@coffeehouse.vn</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-[#e9dccf] px-4 py-4 text-center text-xs text-[#8c7a6b] sm:px-6 lg:px-8">
        © 2026 Coffee House. Mọi quyền được bảo lưu.
      </div>
    </footer>
  );
}
