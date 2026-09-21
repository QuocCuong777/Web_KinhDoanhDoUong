import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-[#e9dccf] bg-[#f8f5f0]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
        <div className="max-w-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fffcf8] text-xl ring-1 ring-[#e9dccf]">
              ☕
            </div>
            <div>
              <p className="text-base font-semibold tracking-[0.2em] text-[#2e211b]">COFFEE HOUSE</p>
              <p className="text-xs text-[#6b5e55]">Đồ uống thơm ngon mỗi ngày</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-7 text-[#6b5e55]">
            Mang đến trải nghiệm đồ uống hiện đại, tiện lợi và đầy cảm hứng cho mọi khoảnh khắc thư giãn.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:min-w-[420px] lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-[#6f4e37]">Liên kết</h3>
            <ul className="mt-4 space-y-2 text-sm text-[#6b5e55]">
              <li>
                <Link href="/" className="transition hover:text-[#2e211b]">
                  Thực đơn
                </Link>
              </li>
              <li>
                <Link href="/cart" className="transition hover:text-[#2e211b]">
                  Giỏ hàng
                </Link>
              </li>
              <li>
                <Link href="/orders/confirm" className="transition hover:text-[#2e211b]">
                  Tra cứu đơn hàng
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-[#6f4e37]">Liên hệ</h3>
            <ul className="mt-4 space-y-2 text-sm text-[#6b5e55]">
              <li>📍 325, Tân Thới Hiệp, Quận 12</li>
              <li>📞 0961933744</li>
              <li>✉️ wuoccuowg@coffeehouse.vn</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-[#e9dccf] px-4 py-4 text-center text-sm text-[#6b5e55] sm:px-6 lg:px-8">
        © 2026 Coffee House. Mọi quyền được bảo lưu.
      </div>
    </footer>
  );
}
