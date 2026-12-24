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
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Layers,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { BULK_OCCASION_META } from '../../data/defaults';
import { computeBulkAnalytics, formatMnt } from '../../utils/storeLogic';
import { BULK_ORDER_STATUS_META } from '../OrderTrackingModal';
import type { BulkOrder, BulkOrderStatus, StoreConfig } from '../../types/store';

type RangeKey = 'all' | 7 | 30 | 90;

export function AdminAnalyticsTab({
  orders,
  storeConfig,
  onNavigateToOrders,
}: {
  orders: BulkOrder[];
  storeConfig: StoreConfig;
  onNavigateToOrders?: (status?: 'all' | BulkOrderStatus, orderId?: string | null) => void;
}) {
  const [range, setRange] = useState<RangeKey>(30);

  const analytics = useMemo(
    () => computeBulkAnalytics(orders, range),
    [orders, range]
  );

  const pendingQuotes = useMemo(
    () => orders.filter((o) => o.status === 'quote_requested').slice(0, 5),
    [orders]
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
  const funnelRows: {
    status: BulkOrderStatus;
    label: string;
    count: number;
    barClass: string;
  }[] = [
    {
      status: 'quote_requested',
      label: 'Шинэ үнийн санал',
      count: analytics.statusCounts.quote_requested,
      barClass: 'bg-amber-400',
    },
    {
      status: 'design_approved',
      label: 'Загвар батлагдсан',
      count: analytics.statusCounts.design_approved,
      barClass: 'bg-[#38BDF8]',
    },
    {
      status: 'in_production',
      label: 'Үйлдвэрлэлд орсон',
      count: analytics.statusCounts.in_production,
      barClass: 'bg-[#2E90FA]',
    },
    {
      status: 'ready_for_delivery',
      label: 'Хүргэхэд бэлэн',
      count: analytics.statusCounts.ready_for_delivery,
      barClass: 'bg-emerald-400',
    },
    {
      status: 'cancelled',
      label: 'Цуцлагдсан',
      count: analytics.statusCounts.cancelled,
      barClass: 'bg-red-400',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar Header + Time Range Selector */}
      <div className="rounded-2xl bg-[#111319]/92 backdrop-blur-md border border-[#272A34] px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base sm:text-lg font-semibold tracking-[-0.02em] text-[#F3F4F6]">
            Бөөний үйлдвэрлэлийн аналитик
          </h2>
          <p className="text-xs text-[#A1A6B3] mt-0.5">
            Байгууллага, төгсөлт болон багийн захиалгын дүн, нийт үйлдвэрлэх ширхэг ба хэмжээний эрэлт
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-[#090A0E] border border-[#272A34] p-1 self-start sm:self-auto">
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
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Нийт захиалгын дүн</p>
            <DollarSign className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#F3F4F6] tabular-nums">
            {formatMnt(analytics.totalPipelineValue, cur)}
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.pipelinePct)}
            <span className="text-[11px] font-mono text-[#A1A6B3]/70">
              Дундаж {formatMnt(analytics.averageOrderValue, cur)}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Баталгаажсан үйлдвэрлэл</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {formatMnt(analytics.confirmedRevenue, cur)}
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.confirmedPct)}
            <span className="text-[11px] font-mono text-amber-300 tabular-nums">
              +{formatMnt(analytics.quotePendingValue, cur)} хүсэлт
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Нийт захиалсан ширхэг</p>
            <Layers className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#F3F4F6] tabular-nums">
            {analytics.totalPiecesOrdered.toLocaleString('en-US')} ш
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.piecesPct)}
            <span className="text-[11px] font-mono text-[#A1A6B3]/70 tabular-nums">
              Дундаж {analytics.averagePiecesPerOrder} ш/захиалга
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#A1A6B3]">Нийт бөөний захиалга</p>
            <ClipboardList className="w-4 h-4 text-[#A1A6B3]" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <p className="font-mono text-2xl font-semibold text-[#F3F4F6] tabular-nums">
              {analytics.totalOrders}
            </p>
            {analytics.statusCounts.quote_requested > 0 && (
              <button
                type="button"
                onClick={() => onNavigateToOrders?.('quote_requested')}
                className="text-[11px] font-mono text-amber-300 hover:underline tabular-nums cursor-pointer"
              >
                · {analytics.statusCounts.quote_requested} шинэ хүсэлт
              </button>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]/70">
            {renderDelta(analytics.deltas.ordersPct)}
          </div>
        </div>
      </div>

      {/* Actionable Pending Quotes Banner (if any waiting) */}
      {pendingQuotes.length > 0 && (
        <div className="rounded-2xl bg-[#111319]/92 border border-amber-400/30 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#F3F4F6]">
                Хариу хүлээж буй шинэ үнийн саналууд ({pendingQuotes.length})
              </h3>
              <p className="text-xs text-[#A1A6B3]">
                Дарж шууд тухайн захиалгын дэлгэрэнгүй рүү орно уу
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToOrders?.('quote_requested')}
              className="rounded-lg inline-flex items-center gap-1 px-3 py-1.5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-xs text-[#38BDF8] cursor-pointer whitespace-nowrap"
            >
              <span>Бүгдийг харах</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {pendingQuotes.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onNavigateToOrders?.('quote_requested', o.id)}
                className="rounded-xl bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] p-3.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F3F4F6] truncate">
                    {o.organizationName}
                  </p>
                  <p className="font-mono text-[11px] text-[#A1A6B3] truncate mt-0.5">
                    {o.orderNumber} · {o.totalPieces} ш ·{' '}
                    <span className={BULK_ORDER_STATUS_META[o.status].colorClass}>
                      {BULK_ORDER_STATUS_META[o.status].label}
                    </span>
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#38BDF8] shrink-0 tabular-nums">
                  {formatMnt(o.totalAmount, cur)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Charts Row 1: Revenue Trend & Clickable Production Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#272A34] pb-3.5">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">Захиалгын чиг хандлага</h3>
            <span className="text-[11px] font-mono text-[#A1A6B3]">Өдрөөр ({cur})</span>
          </div>

          {analytics.revenueTrend.length === 0 ? (
            <div className="h-64 rounded-xl flex items-center justify-center border border-dashed border-[#272A34] bg-[#090A0E]/50">
              <p className="text-xs text-[#A1A6B3]">
                Сонгосон хугацаанд бөөний захиалгын өгөгдөл алга.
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
                      borderRadius: '10px',
                      color: '#F3F4F6',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Area
                    type="monotone"
                    dataKey="pipeline"
                    name="Нийт дүн"
                    stroke="#2E90FA"
                    strokeWidth={2}
                    fill="#2E90FA"
                    fillOpacity={0.16}
                  />
                  <Area
                    type="monotone"
                    dataKey="confirmed"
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

        <div className="lg:col-span-4 rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="border-b border-[#272A34] pb-3.5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">Үйлдвэрлэлийн шат</h3>
            <span className="text-[11px] font-mono text-[#A1A6B3] tabular-nums">
              Нийт {analytics.totalOrders}
            </span>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {funnelRows.map((row) => {
              const pct = Math.round((row.count / totalFunnelBase) * 100);
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => onNavigateToOrders?.(row.status)}
                  className="w-full rounded-lg p-2 -mx-2 hover:bg-[#090A0E]/75 transition-colors text-left space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A1A6B3]">{row.label}</span>
                    <span className="font-mono text-[#F3F4F6] tabular-nums">
                      {row.count} <span className="text-[#A1A6B3]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#090A0E] border border-[#272A34] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Occasion Breakdown & Size Demand */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#272A34] pb-3.5">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">Зориулалтаар ангилсан захиалга</h3>
            <p className="text-[11px] text-[#A1A6B3] mt-0.5">
              Төгсөлт, байгууллага, клуб болон эвентийн эрэлт
            </p>
          </div>

          {analytics.occasionBreakdown.length === 0 ? (
            <div className="h-56 rounded-xl flex items-center justify-center border border-dashed border-[#272A34] bg-[#090A0E]/50">
              <p className="text-xs text-[#A1A6B3]">Өгөгдөл алга.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#272A34] text-[#A1A6B3] font-mono text-[11px]">
                    <th className="py-2.5 pr-3">Зориулалт</th>
                    <th className="py-2.5 px-3 text-right">Захиалга</th>
                    <th className="py-2.5 px-3 text-right">Ширхэг</th>
                    <th className="py-2.5 pl-3 text-right">Нийт дүн</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
                  {analytics.occasionBreakdown.map((row) => (
                    <tr key={row.occasion} className="hover:bg-[#090A0E]/40">
                      <td className="py-3 pr-3 font-sans font-medium text-[#F3F4F6]">
                        {BULK_OCCASION_META[row.occasion]?.shortLabel || row.occasion}
                      </td>
                      <td className="py-3 px-3 text-right text-[#A1A6B3]">{row.orders}</td>
                      <td className="py-3 px-3 text-right text-[#38BDF8]">{row.pieces} ш</td>
                      <td className="py-3 pl-3 text-right text-[#F3F4F6] font-semibold">
                        {formatMnt(row.revenue, cur)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#272A34] pb-3.5">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">
              Хэмжээний эрэлт (Нийт захиалагдсан ширхэг)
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
                    borderRadius: '10px',
                    color: '#F3F4F6',
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="orderedUnits"
                  name="Захиалагдсан (ш)"
                  fill="#2E90FA"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Custom Blank Silhouettes */}
      <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#272A34] pb-3.5">
          <h3 className="text-sm font-semibold text-[#F3F4F6]">
            Хамгийн их захиалагдсан суурь загварууд
          </h3>
        </div>
        {analytics.topProducts.length === 0 ? (
          <div className="h-32 rounded-xl flex items-center justify-center border border-dashed border-[#272A34] bg-[#090A0E]/50">
            <p className="text-xs text-[#A1A6B3]">Захиалгын өгөгдөл алга.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#272A34] text-[#A1A6B3] font-mono text-[11px]">
                  <th className="py-2.5 pr-3">Суурь загвар</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3 text-right">Нийт ширхэг</th>
                  <th className="py-2.5 pl-3 text-right">Нийт дүн</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
                {analytics.topProducts.map((p) => (
                  <tr key={`${p.productId}-${p.sku}`} className="hover:bg-[#090A0E]/40">
                    <td className="py-3 pr-3 font-sans font-medium text-[#F3F4F6]">{p.name}</td>
                    <td className="py-3 px-3 text-[#A1A6B3]">{p.sku}</td>
                    <td className="py-3 px-3 text-right text-[#38BDF8]">{p.pieces} ш</td>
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
    </div>
  );
}
