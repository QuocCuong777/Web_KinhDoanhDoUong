'use client';

import { TrendingUp } from 'lucide-react';

export type RevenueDayPoint = {
  date: string;
  label: string;
  orders: number;
  revenue: number;
};

export default function RevenueChart({ data }: { data: RevenueDayPoint[] }) {
  if (!data || data.length === 0) return null;

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);
  const total7Days = data.reduce((sum, d) => sum + d.revenue, 0);
  const total7Orders = data.reduce((sum, d) => sum + d.orders, 0);

  return (
    <div className="rounded-3xl border border-[#e9dccf] bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#faf6f2] text-[#d97745]">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#3f2a1d]">Doanh thu 7 ngày gần nhất</h3>
            <p className="text-xs text-[#8c7a6b]">
              Tổng 7 ngày: <strong className="text-[#3f2a1d]">{total7Days.toLocaleString('vi-VN')} đ</strong> · {total7Orders} đơn
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid h-52 grid-cols-7 items-end gap-2 sm:gap-4">
        {data.map((point) => {
          const heightPct = point.revenue > 0 ? Math.max(10, Math.round((point.revenue / maxRevenue) * 100)) : 4;
          return (
            <div key={point.date} className="group flex h-full flex-col items-center justify-end gap-2">
              <div className="relative flex w-full flex-1 items-end justify-center">
                {/* Hover tooltip */}
                <div className="pointer-events-none absolute -top-11 z-10 hidden whitespace-nowrap rounded-xl bg-[#2e211b] px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg group-hover:block">
                  <div>{point.revenue.toLocaleString('vi-VN')} đ</div>
                  <div className="text-[10px] text-[#f4a261]">{point.orders} đơn hàng</div>
                </div>

                {/* Bar */}
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[44px] rounded-t-xl transition-all duration-300 ${
                    point.revenue > 0
                      ? 'bg-gradient-to-t from-[#6f4e37] to-[#d97745] group-hover:from-[#5a3d2b] group-hover:to-[#e08858]'
                      : 'bg-[#f1e5d6]'
                  }`}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#6b5e55]">{point.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
