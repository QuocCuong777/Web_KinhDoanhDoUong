import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Playfair_Display } from 'next/font/google';
import './globals.css';
import Providers from '@/components/Providers';
import ConditionalFooter from '@/components/ConditionalFooter';
import AiBaristaWidget from '@/components/AiBaristaWidget';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap'
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
  display: 'swap'
});

export const metadata: Metadata = {
  title: 'Coffee House — Đồ Uống Thơm Ngon Mỗi Ngày',
  description:
    'Khám phá thực đơn đa dạng: cà phê nguyên chất, trà sữa mịn, sinh tố tươi mát. Đặt hàng online, giao hàng nhanh tận nơi.'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${playfairDisplay.variable}`}>
      <body className="antialiased">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <div className="flex-1">{children}</div>
            <ConditionalFooter />
          </div>
          <AiBaristaWidget />
        </Providers>
      </body>
    </html>
  );
}
