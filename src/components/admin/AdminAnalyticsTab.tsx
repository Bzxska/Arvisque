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
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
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

  const formatCompactAxis = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${Math.round(val / 1000)}k`;
    return String(val);
  };

  const renderDelta = (pct: number | null) => {
    if (pct === null) {
      return <span className="text-[11px] font-mono text-[#A1A6B3]/70">Бүх хугацаа</span>;
    }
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
      barClass: 'bg-amber-400',
      dotClass: 'bg-amber-400',
    },
    {
      label: 'Төлбөр баталгаажсан',
      count: analytics.statusCounts.verified,
      barClass: 'bg-emerald-400',
      dotClass: 'bg-emerald-400',
    },
    {
      label: 'Хүргэлтэд гарсан',
      count: analytics.statusCounts.shipped,
      barClass: 'bg-[#38BDF8]',
      dotClass: 'bg-[#38BDF8]',
    },
    {
      label: 'Цуцлагдсан',
      count: analytics.statusCounts.cancelled,
      barClass: 'bg-red-400',
      dotClass: 'bg-red-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar Header + Time Range Selector */}
      <div className="bg-[#111319]/90 backdrop-blur-md border border-[#272A34] px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#F3F4F6]">
            Борлуулалт ба Аналитик
          </h2>
          <p className="text-xs text-[#A1A6B3] mt-0.5">
            Түүхэн захиалгын бүртгэл дээр суурилсан орлого, хэмжээний эрэлт ба үлдэгдлийн хяналт
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-[#090A0E] border border-[#272A34] p-1 self-start sm:self-auto">
          {(
            [
              [7, '7 хоног'],
              [30, '30 хоног'],
              [90, '90 хоног'],
              ['all', 'Бүгд'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={String(val)}
              type="button"
              onClick={() => setRange(val)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                range === val
                  ? 'bg-[#2E90FA] text-white font-semibold'
                  : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Balanced 4-Column KPI Strip (No orphan cards on any breakpoint) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#111319]/90 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Нийт борлуулалт</p>
            <DollarSign className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#F3F4F6] tabular-nums">
            {formatMnt(analytics.grossRevenue, cur)}
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.grossRevenuePct)}
            <span className="text-[11px] font-mono text-[#A1A6B3]/70">Цуцлагдаагүй</span>
          </div>
        </div>

        <div className="bg-[#111319]/90 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Баталгаажсан орлого</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {formatMnt(analytics.verifiedRevenue, cur)}
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.verifiedRevenuePct)}
            <span className="text-[11px] font-mono text-amber-300 tabular-nums">
              +{formatMnt(analytics.pendingRevenue, cur)} хүлээгдэж буй
            </span>
          </div>
        </div>

        <div className="bg-[#111319]/90 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Дундаж захиалга (AOV)</p>
            <TrendingUp className="w-4 h-4 text-[#A1A6B3]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#F3F4F6] tabular-nums">
            {formatMnt(analytics.averageOrderValue, cur)}
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.aovPct)}
          </div>
        </div>

        <div className="bg-[#111319]/90 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Нийт захиалга</p>
            <ShoppingBag className="w-4 h-4 text-[#A1A6B3]" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <p className="font-mono text-2xl font-semibold text-[#F3F4F6] tabular-nums">
              {analytics.totalOrders}
            </p>
            {analytics.statusCounts.pending_verification > 0 && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/35 text-[11px] font-mono text-amber-300 tabular-nums">
                <Clock className="w-3 h-3" />
                {analytics.statusCounts.pending_verification} шалгаж буй
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.ordersPct)}
          </div>
        </div>
      </div>

      {/* Charts Row 1: Revenue Trend & Order Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#272A34] pb-3.5">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">Орлогын чиг хандлага</h3>
            <span className="text-[11px] font-mono text-[#A1A6B3]">Өдрөөр ({cur})</span>
          </div>

          {analytics.revenueTrend.length === 0 ? (
            <div className="h-64 flex items-center justify-center border border-dashed border-[#272A34] bg-[#090A0E]/50">
              <p className="text-xs text-[#A1A6B3]">
                Сонгосон хугацаанд борлуулалтын өгөгдөл алга.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics.revenueTrend}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#272A34" vertical={false} />
                  <XAxis dataKey="date" stroke="#A1A6B3" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#A1A6B3"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={46}
                    tickFormatter={formatCompactAxis}
                  />
                  <Tooltip
                    formatter={(value: unknown) => formatMnt(Number(value) || 0, cur)}
                    contentStyle={{
                      backgroundColor: '#090A0E',
                      border: '1px solid #272A34',
                      color: '#F3F4F6',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Area
                    type="monotone"
                    dataKey="gross"
                    name="Нийт дүн"
                    stroke="#2E90FA"
                    strokeWidth={2}
                    fill="#2E90FA"
                    fillOpacity={0.16}
                  />
                  <Area
                    type="monotone"
                    dataKey="verified"
                    name="Баталгаажсан"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="#10B981"
                    fillOpacity={0.16}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="border-b border-[#272A34] pb-3.5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">Захиалгын төлөвийн юүлүүр</h3>
            <span className="text-[11px] font-mono text-[#A1A6B3] tabular-nums">
              Нийт {analytics.totalOrders}
            </span>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {funnelRows.map((row) => {
              const pct = Math.round((row.count / totalFunnelBase) * 100);
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-[#A1A6B3]">
                      <span className={`w-1.5 h-1.5 rounded-full ${row.dotClass}`} />
                      <span>{row.label}</span>
                    </span>
                    <span className="font-mono text-[#F3F4F6] tabular-nums">
                      {row.count}{' '}
                      <span className="text-[#A1A6B3]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 bg-[#090A0E] border border-[#272A34] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${row.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Category Breakdown & Size Demand vs Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#272A34] pb-3.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#F3F4F6]">Ангиллын борлуулалт</h3>
              <p className="text-[11px] text-[#A1A6B3] mt-0.5">
                Өмнөх ангиллуудын түүхэн борлуулалт хадгалагдана
              </p>
            </div>
          </div>

          {analytics.categoryBreakdown.length === 0 ? (
            <div className="h-56 flex items-center justify-center border border-dashed border-[#272A34] bg-[#090A0E]/50">
              <p className="text-xs text-[#A1A6B3]">Ангиллын борлуулалтын өгөгдөл алга.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#272A34] text-[#A1A6B3] font-mono uppercase text-[11px]">
                    <th className="py-2.5 pr-3">Ангилал</th>
                    <th className="py-2.5 px-3 text-right">Зарагдсан</th>
                    <th className="py-2.5 pl-3 text-right">Орлого</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
                  {analytics.categoryBreakdown.map((cat) => (
                    <tr key={cat.category} className="hover:bg-[#090A0E]/40">
                      <td className="py-3 pr-3 font-sans font-medium text-[#F3F4F6]">
                        {cat.category}
                      </td>
                      <td className="py-3 px-3 text-right text-[#A1A6B3]">{cat.units} ш</td>
                      <td className="py-3 pl-3 text-right text-[#F3F4F6] font-semibold">
                        {formatMnt(cat.revenue, cur)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#272A34] pb-3.5">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">
              Хэмжээний эрэлт vs Одоогийн үлдэгдэл
            </h3>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.sizeDemand}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#272A34" vertical={false} />
                <XAxis dataKey="size" stroke="#A1A6B3" fontSize={11} tickLine={false} />
                <YAxis stroke="#A1A6B3" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090A0E',
                    border: '1px solid #272A34',
                    color: '#F3F4F6',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar dataKey="soldUnits" name="Зарагдсан" fill="#2E90FA" />
                <Bar dataKey="currentStock" name="Агуулахын үлдэгдэл" fill="#525866" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Products + Low/Out-of-Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#272A34] pb-3.5">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">
              Хамгийн их борлуулалттай загварууд
            </h3>
          </div>
          {analytics.topProducts.length === 0 ? (
            <div className="h-40 flex items-center justify-center border border-dashed border-[#272A34] bg-[#090A0E]/50">
              <p className="text-xs text-[#A1A6B3]">Захиалгын өгөгдөл алга.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#272A34] text-[#A1A6B3] font-mono uppercase text-[11px]">
                    <th className="py-2.5 pr-3">Бүтээгдэхүүн</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3 text-right">Тоо</th>
                    <th className="py-2.5 pl-3 text-right">Орлого</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
                  {analytics.topProducts.map((p) => (
                    <tr key={`${p.productId}-${p.sku}`} className="hover:bg-[#090A0E]/40">
                      <td className="py-3 pr-3 font-sans font-medium text-[#F3F4F6]">{p.name}</td>
                      <td className="py-3 px-3 text-[#A1A6B3]">{p.sku}</td>
                      <td className="py-3 px-3 text-right text-[#A1A6B3]">{p.units}</td>
                      <td className="py-3 pl-3 text-right text-[#F3F4F6] font-semibold">
                        {formatMnt(p.revenue, cur)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#272A34] pb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-[#F3F4F6]">Үлдэгдлийн анхааруулга</h3>
            </div>
            <span className="font-mono text-[11px] text-[#A1A6B3] tabular-nums">
              {analytics.outOfStockProducts.length + analytics.lowStockProducts.length} загвар
            </span>
          </div>

          {analytics.outOfStockProducts.length === 0 && analytics.lowStockProducts.length === 0 ? (
            <div className="h-40 flex items-center justify-center border border-dashed border-emerald-500/25 bg-emerald-950/10">
              <p className="text-xs text-emerald-400">
                Бүх идэвхтэй бүтээгдэхүүний үлдэгдэл хангалттай байна.
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-xs max-h-64 overflow-y-auto pr-1">
              {analytics.outOfStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 bg-red-950/25 border border-red-500/30 px-3.5 py-2.5"
                >
                  <span className="text-red-200 font-medium truncate">{p.name}</span>
                  <span className="font-mono text-[11px] text-red-400 shrink-0">Дууссан (0)</span>
                </div>
              ))}
              {analytics.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 bg-amber-950/25 border border-amber-500/30 px-3.5 py-2.5"
                >
                  <span className="text-amber-100 font-medium truncate">{p.name}</span>
                  <span className="font-mono text-[11px] text-amber-400 tabular-nums shrink-0">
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
