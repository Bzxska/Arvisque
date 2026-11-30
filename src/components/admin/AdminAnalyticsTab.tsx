import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { computeAnalytics, formatMnt } from '../../utils/storeLogic';
import type { Order, Product, StoreConfig } from '../../types/store';

type RangeKey = 'all' | 7 | 30 | 90;

export function AdminAnalyticsTab({
  orders,
  products,
  storeConfig,
}: {
  orders: Order[];
  products: Product[];
  storeConfig: StoreConfig;
}) {
  const [range, setRange] = useState<RangeKey>(30);

  const analytics = useMemo(
    () => computeAnalytics(orders, products, range),
    [orders, products, range]
  );

  const cur = storeConfig.currency;

  const renderDelta = (pct: number | null) => {
    if (pct === null) return <span className="text-[11px] text-zinc-500">Бүх хугацаа</span>;
    const positive = pct >= 0;
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums ${
          positive ? 'text-emerald-400' : 'text-red-400'
        }`}
      >
        {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {positive ? `+${pct}%` : `${pct}%`} өмнөх үеэс
      </span>
    );
  };

  const totalFunnelBase = Math.max(1, analytics.totalOrders);
  const funnelRows = [
    {
      label: 'Төлбөр шалгаж байна',
      count: analytics.statusCounts.pending_verification,
      barClass: 'bg-amber-500',
    },
    {
      label: 'Төлбөр баталгаажсан',
      count: analytics.statusCounts.verified,
      barClass: 'bg-emerald-500',
    },
    {
      label: 'Хүргэлтэд гарсан',
      count: analytics.statusCounts.shipped,
      barClass: 'bg-sky-500',
    },
    {
      label: 'Цуцлагдсан',
      count: analytics.statusCounts.cancelled,
      barClass: 'bg-red-500',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#F4F4F6]">
            Борлуулалт ба Аналитик
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Түүхэн захиалгын бүртгэл дээр суурилсан орлого, хэмжээний эрэлт ба үлдэгдлийн хяналт.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#111319] border border-[#272A34] p-1">
          {(
            [
              ['all', 'Бүх хугацаа'],
              [7, '7 хоног'],
              [30, '30 хоног'],
              [90, '90 хоног'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={String(val)}
              type="button"
              onClick={() => setRange(val)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                range === val
                  ? 'bg-[#F4F4F6] text-[#090A0E] font-semibold'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#111319] border border-[#272A34] p-6 space-y-2">
          <p className="text-xs text-[#A1A1AA]">Нийт борлуулалт (Цуцлагдаагүй)</p>
          <p className="font-mono text-2xl font-semibold text-[#F4F4F6] tabular-nums">
            {formatMnt(analytics.grossRevenue, cur)}
          </p>
          {renderDelta(analytics.deltas.grossRevenuePct)}
        </div>

        <div className="bg-[#111319] border border-[#272A34] p-6 space-y-2">
          <p className="text-xs text-[#A1A1AA]">Баталгаажсан орлого</p>
          <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {formatMnt(analytics.verifiedRevenue, cur)}
          </p>
          {renderDelta(analytics.deltas.verifiedRevenuePct)}
        </div>

        <div className="bg-[#111319] border border-[#272A34] p-6 space-y-2">
          <p className="text-xs text-[#A1A1AA]">Шалгагдаж буй орлого</p>
          <p className="font-mono text-2xl font-semibold text-amber-400 tabular-nums">
            {formatMnt(analytics.pendingRevenue, cur)}
          </p>
          <span className="text-[11px] font-mono text-[#A1A1AA] tabular-nums">
            {analytics.statusCounts.pending_verification} захиалга хүлээгдэж буй
          </span>
        </div>

        <div className="bg-[#111319] border border-[#272A34] p-6 space-y-2">
          <p className="text-xs text-[#A1A1AA]">Дундаж захиалгын дүн</p>
          <p className="font-mono text-2xl font-semibold text-[#F4F4F6] tabular-nums">
            {formatMnt(analytics.averageOrderValue, cur)}
          </p>
          {renderDelta(analytics.deltas.aovPct)}
        </div>

        <div className="bg-[#111319] border border-[#272A34] p-6 space-y-2">
          <p className="text-xs text-[#A1A1AA]">Нийт захиалга</p>
          <p className="font-mono text-2xl font-semibold text-[#F4F4F6] tabular-nums">
            {analytics.totalOrders}
          </p>
          {renderDelta(analytics.deltas.ordersPct)}
        </div>
      </div>

      {/* Charts Row 1: Revenue Trend & Order Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#111319] border border-[#272A34] p-6 sm:p-7 space-y-5">
          <h3 className="text-sm font-semibold text-[#F4F4F6]">Орлогын чиг хандлага</h3>
          {analytics.revenueTrend.length === 0 ? (
            <p className="text-xs text-[#A1A1AA] py-16 text-center">
              Сонгосон хугацаанд борлуулалтын өгөгдөл алга.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#272A34" />
                  <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
                  <YAxis stroke="#A1A1AA" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111319',
                      border: '1px solid #272A34',
                      color: '#F4F4F6',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="gross"
                    name="Нийт дүн"
                    stroke="#2E90FA"
                    fill="#2E90FA"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="verified"
                    name="Баталгаажсан"
                    stroke="#10B981"
                    fill="#10B981"
                    fillOpacity={0.18}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#111319] border border-[#272A34] p-6 sm:p-7 space-y-5">
          <h3 className="text-sm font-semibold text-[#F4F4F6]">Захиалгын төлөвийн юүлүүр</h3>
          <div className="space-y-4 pt-2">
            {funnelRows.map((row) => {
              const pct = Math.round((row.count / totalFunnelBase) * 100);
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A1A1AA]">{row.label}</span>
                    <span className="font-mono text-[#F4F4F6] tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#090A0E] overflow-hidden">
                    <div className={`h-full ${row.barClass}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Category Breakdown & Size Demand vs Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#111319] border border-[#272A34] p-6 sm:p-7 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-[#F4F4F6]">Ангиллын борлуулалт</h3>
            <p className="text-[11px] text-[#A1A1AA] mt-0.5">
              Өмнөх ангиллуудын түүхэн борлуулалт хадгалагдана.
            </p>
          </div>
          {analytics.categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[#A1A1AA] py-10 text-center">Өгөгдөл алга.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#272A34] text-[#A1A1AA] font-mono">
                    <th className="py-3 pr-3">Ангилал</th>
                    <th className="py-3 px-3 text-right">Зарагдсан</th>
                    <th className="py-3 pl-3 text-right">Орлого</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
                  {analytics.categoryBreakdown.map((cat) => (
                    <tr key={cat.category}>
                      <td className="py-3 pr-3 font-sans text-[#F4F4F6]">{cat.category}</td>
                      <td className="py-3 px-3 text-right text-[#A1A1AA]">{cat.units} ш</td>
                      <td className="py-3 pl-3 text-right text-[#F4F4F6] font-semibold">
                        {formatMnt(cat.revenue, cur)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-[#111319] border border-[#272A34] p-6 sm:p-7 space-y-5">
          <h3 className="text-sm font-semibold text-[#F4F4F6]">
            Хэмжээний эрэлт vs Одоогийн үлдэгдэл
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.sizeDemand}>
                <CartesianGrid strokeDasharray="3 3" stroke="#272A34" />
                <XAxis dataKey="size" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111319',
                    border: '1px solid #272A34',
                    color: '#F4F4F6',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="soldUnits" name="Зарагдсан" fill="#2E90FA" />
                <Bar dataKey="currentStock" name="Агуулахын үлдэгдэл" fill="#525866" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Products + Low/Out-of-Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#111319] border border-[#272A34] p-6 sm:p-7 space-y-5">
          <h3 className="text-sm font-semibold text-[#F4F4F6]">Хамгийн их борлуулалттай загварууд</h3>
          {analytics.topProducts.length === 0 ? (
            <p className="text-xs text-[#A1A1AA] py-8 text-center">Захиалгын өгөгдөл алга.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#272A34] text-[#A1A1AA] font-mono">
                    <th className="py-3 pr-3">Бүтээгдэхүүн</th>
                    <th className="py-3 px-3">SKU</th>
                    <th className="py-3 px-3 text-right">Тоо</th>
                    <th className="py-3 pl-3 text-right">Орлого</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
                  {analytics.topProducts.map((p) => (
                    <tr key={`${p.productId}-${p.sku}`}>
                      <td className="py-3 pr-3 font-sans text-[#F4F4F6]">{p.name}</td>
                      <td className="py-3 px-3 text-[#A1A1AA]">{p.sku}</td>
                      <td className="py-3 px-3 text-right text-[#A1A1AA]">{p.units}</td>
                      <td className="py-3 pl-3 text-right text-[#F4F4F6] font-semibold">
                        {formatMnt(p.revenue, cur)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#111319] border border-[#272A34] p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-[#F4F4F6]">Үлдэгдлийн анхааруулга</h3>
          </div>

          {analytics.outOfStockProducts.length === 0 && analytics.lowStockProducts.length === 0 ? (
            <p className="text-xs text-emerald-400 py-4">
              Бүх идэвхтэй бүтээгдэхүүний үлдэгдэл хангалттай байна.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {analytics.outOfStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between bg-red-950/30 border border-red-500/25 px-3.5 py-2.5"
                >
                  <span className="text-red-200 font-medium">{p.name}</span>
                  <span className="font-mono text-red-400">Дууссан (0)</span>
                </div>
              ))}
              {analytics.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between bg-amber-950/30 border border-amber-500/25 px-3.5 py-2.5"
                >
                  <span className="text-amber-100 font-medium">{p.name}</span>
                  <span className="font-mono text-amber-400 tabular-nums">
                    Цөөн ({p.totalStock} ш)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
