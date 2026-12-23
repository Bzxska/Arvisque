import React, { useMemo, useState } from 'react';
import { Download, ExternalLink, Printer, Save, Search, Trash2 } from 'lucide-react';
import {
  deleteBulkOrderById,
  updateBulkOrderAdminNote,
  updateBulkOrderStatus,
} from '../../lib/firestoreService';
import {
  buildBulkOrdersCsv,
  extractOrderTimestampMs,
  formatMnt,
  formatSizeBreakdownText,
} from '../../utils/storeLogic';
import {
  BULK_ORDER_STATUS_META,
  BULK_PAYMENT_MODE_LABELS,
} from '../OrderTrackingModal';
import { BRAND_ASSETS, BULK_OCCASION_META } from '../../data/defaults';
import type { BulkOrder, BulkOrderStatus, StoreConfig } from '../../types/store';

export function AdminOrdersTab({
  orders,
  storeConfig,
  showToast,
}: {
  orders: BulkOrder[];
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | BulkOrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    orders[0]?.id || null
  );
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [busyAction, setBusyAction] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.organizationName.toLowerCase().includes(q) ||
        o.contactName.toLowerCase().includes(q) ||
        o.contactPhone.includes(q) ||
        o.contactEmail.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || null,
    [orders, filteredOrders, selectedOrderId]
  );

  React.useEffect(() => {
    setNoteDraft(selectedOrder?.adminNote || '');
    setConfirmDeleteId(null);
  }, [selectedOrder?.id, selectedOrder?.adminNote]);

  const handleStatusChange = async (order: BulkOrder, nextStatus: BulkOrderStatus) => {
    setBusyAction(true);
    try {
      await updateBulkOrderStatus(order.id, nextStatus, noteDraft, order.orderNumber);
      showToast(
        `${order.orderNumber} захиалгын төлөв "${BULK_ORDER_STATUS_META[nextStatus].label}" боллоо.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Төлөв шинэчлэхэд алдаа гарлаа.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveNote = async () => {
    if (!selectedOrder) return;
    setBusyAction(true);
    try {
      await updateBulkOrderAdminNote(selectedOrder.id, noteDraft, selectedOrder.orderNumber);
      showToast('Студийн тэмдэглэлийг хадгаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Тэмдэглэл хадгалахад алдаа гарлаа.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteOrder = async (orderId: string, orderNumber?: string) => {
    setBusyAction(true);
    try {
      await deleteBulkOrderById(orderId, orderNumber);
      setConfirmDeleteId(null);
      setSelectedOrderId(null);
      showToast('Бөөний захиалгыг устгалаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildBulkOrdersCsv(filteredOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arvisque-bulk-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cur = storeConfig.currency;

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | BulkOrderStatus, number> = {
      all: orders.length,
      quote_requested: 0,
      design_approved: 0,
      in_production: 0,
      ready_for_delivery: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="bg-[#111319]/90 backdrop-blur-md border border-[#272A34] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'Бүгд'],
              ['quote_requested', 'Шинэ хүсэлт'],
              ['design_approved', 'Загвар баталсан'],
              ['in_production', 'Үйлдвэрлэлд'],
              ['ready_for_delivery', 'Бэлэн болсон'],
              ['cancelled', 'Цуцлагдсан'],
            ] as const
          ).map(([status, label]) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold'
                    : 'bg-[#090A0E] text-[#A1A6B3] border-[#272A34] hover:border-[#38BDF8]/50 hover:text-[#F3F4F6]'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-white/85' : 'text-[#A1A6B3]/70'
                  }`}
                >
                  {statusCounts[status]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#A1A6B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Байгууллага, анги, дугаар, утас..."
              className="w-full bg-[#090A0E] border border-[#272A34] pl-9 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#2E90FA]"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#090A0E] hover:border-[#2E90FA] border border-[#272A34] text-xs text-[#F3F4F6] whitespace-nowrap transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>CSV татах ({filteredOrders.length})</span>
          </button>
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 no-print items-start">
        {/* Left Bulk Orders List */}
        <div className="lg:col-span-5 bg-[#111319]/90 border border-[#272A34] divide-y divide-[#272A34] lg:max-h-[760px] overflow-y-auto">
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#A1A6B3]">
              Шүүлтүүрт тохирох бөөний захиалга олдсонгүй.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const meta = BULK_ORDER_STATUS_META[order.status] || BULK_ORDER_STATUS_META.quote_requested;
              const active = selectedOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrderId(order.id)}
                  className={`w-full text-left px-5 py-4 transition-colors cursor-pointer border-l-2 ${
                    active
                      ? 'bg-[#090A0E] border-l-[#2E90FA]'
                      : 'border-l-transparent hover:bg-[#090A0E]/55'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F3F4F6] truncate">
                        {order.organizationName}
                      </p>
                      <p className="font-mono text-[11px] text-[#A1A6B3] mt-0.5">
                        {order.orderNumber} · {BULK_OCCASION_META[order.occasion]?.shortLabel}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums">
                        {formatMnt(order.totalAmount, cur)}
                      </p>
                      <p className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                        {order.totalPieces} ш
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-2 text-xs">
                    <span className="text-[#A1A6B3] truncate">
                      {order.contactName} · {order.contactPhone}
                    </span>
                    <span className={`font-medium shrink-0 text-[11px] ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6">
          {!selectedOrder ? (
            <div className="py-20 text-center space-y-2">
              <p className="text-sm text-[#A1A6B3]">
                Дэлгэрэнгүй харах бөөний захиалгаа зүүн талаас сонгоно уу.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Top Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#272A34]">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F3F4F6]">
                    {selectedOrder.organizationName}
                  </h3>
                  <p className="text-xs font-mono text-[#A1A6B3] mt-1">
                    {selectedOrder.orderNumber} · {BULK_OCCASION_META[selectedOrder.occasion]?.shortLabel} ·{' '}
                    <span className={`font-semibold ${BULK_ORDER_STATUS_META[selectedOrder.status].colorClass}`}>
                      {BULK_ORDER_STATUS_META[selectedOrder.status].label}
                    </span>
                  </p>
                  <p className="text-xs font-mono text-[#38BDF8] mt-1 tabular-nums">
                    Нийт {selectedOrder.totalPieces} ширхэг
                    {selectedOrder.volumeDiscountPercent > 0 && ` (-${selectedOrder.volumeDiscountPercent}%)`}
                    {selectedOrder.targetDate && ` · Хэрэгтэй өдөр: ${selectedOrder.targetDate}`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#272A34] bg-[#090A0E] hover:border-[#2E90FA] text-xs text-[#F3F4F6] transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Үйлдвэрлэлийн хуудас хэвлэх</span>
                </button>
              </div>

              {/* Production Pipeline Status Buttons */}
              <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-2.5">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#A1A6B3]">
                  Үйлдвэрлэлийн үе шат шинэчлэх
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      'quote_requested',
                      'design_approved',
                      'in_production',
                      'ready_for_delivery',
                      'cancelled',
                    ] as BulkOrderStatus[]
                  ).map((st) => {
                    const active = selectedOrder.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={busyAction || active}
                        onClick={() => handleStatusChange(selectedOrder, st)}
                        className={`py-2 px-2 text-[11px] font-semibold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          active
                            ? 'bg-[#2E90FA]/20 text-white border-[#38BDF8]'
                            : 'bg-[#111319] text-[#A1A6B3] border-[#272A34] hover:border-[#38BDF8]/50 hover:text-[#F3F4F6]'
                        }`}
                      >
                        {BULK_ORDER_STATUS_META[st].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contact, Delivery & Payment Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-2">
                  <p className="font-mono uppercase text-[#38BDF8] text-[11px] pb-1.5 border-b border-[#272A34]">
                    Хариуцах хүн & Хүлээн авах хаяг
                  </p>
                  <div className="space-y-1">
                    <p className="text-[#F3F4F6] font-semibold text-sm">
                      {selectedOrder.contactName}
                    </p>
                    <p className="font-mono text-[#A1A6B3] tabular-nums">
                      {selectedOrder.contactPhone}
                    </p>
                    {selectedOrder.contactEmail && (
                      <p className="text-[#A1A6B3]">{selectedOrder.contactEmail}</p>
                    )}
                  </div>
                  <p className="text-[#F3F4F6] pt-2 border-t border-[#272A34]/70 leading-relaxed">
                    {selectedOrder.address.city}, {selectedOrder.address.district},{' '}
                    {selectedOrder.address.khoroo}, {selectedOrder.address.building},{' '}
                    {selectedOrder.address.apartment}
                  </p>
                  {selectedOrder.address.extraNote && (
                    <p className="text-amber-300 bg-amber-950/25 border border-amber-500/25 px-2.5 py-1.5">
                      Нэмэлт: {selectedOrder.address.extraNote}
                    </p>
                  )}
                </div>

                <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-2">
                  <p className="font-mono uppercase text-[#38BDF8] text-[11px] pb-1.5 border-b border-[#272A34]">
                    Төлбөр & Дизайн материал
                  </p>
                  <div className="space-y-1.5">
                    <p className="text-[#F3F4F6] font-medium">
                      {BULK_PAYMENT_MODE_LABELS[selectedOrder.paymentMode]}
                    </p>
                    {selectedOrder.senderBank && (
                      <p className="text-[#A1A6B3]">
                        Банк: <span className="text-[#F3F4F6]">{selectedOrder.senderBank}</span> (
                        {selectedOrder.senderAccountName})
                      </p>
                    )}
                    {selectedOrder.transferMemo && (
                      <p className="font-mono text-[#A1A6B3]">
                        Утга: <span className="text-[#F3F4F6]">{selectedOrder.transferMemo}</span>
                      </p>
                    )}
                    {selectedOrder.designNotes && (
                      <p className="text-[#F3F4F6] pt-2 border-t border-[#272A34]/70 leading-relaxed">
                        <span className="text-[#A1A6B3]">Дизайн хүсэлт: </span>
                        {selectedOrder.designNotes}
                      </p>
                    )}
                    {selectedOrder.designLink &&
                      (/^https?:\/\//i.test(selectedOrder.designLink.trim()) ? (
                        <a
                          href={selectedOrder.designLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#38BDF8] hover:underline pt-1 break-all"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>Лого / Файлын холбоос нээх</span>
                        </a>
                      ) : (
                        <p className="text-[#F3F4F6] pt-1">
                          <span className="text-[#A1A6B3]">Чат / IG нэр: </span>
                          <span className="font-mono text-[#38BDF8]">{selectedOrder.designLink}</span>
                        </p>
                      ))}
                  </div>
                </div>
              </div>

              {/* Batches & Size Breakdown Snapshot */}
              <div className="space-y-2 text-xs">
                <p className="font-mono uppercase text-[11px] text-[#A1A6B3]">
                  Үйлдвэрлэлийн багц ба Хэмжээний задаргаа
                </p>
                <div className="border border-[#272A34] divide-y divide-[#272A34] bg-[#090A0E]/50">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={`${item.sku}-${idx}`} className="px-4 py-3 space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[#F3F4F6] font-semibold">
                            {item.name}{' '}
                            <span className="font-mono text-[11px] text-[#A1A6B3]">({item.sku})</span>
                          </p>
                          <p className="text-[#A1A6B3] mt-0.5">
                            Өнгө: <strong className="text-[#F3F4F6]">{item.color}</strong> · Хийц:{' '}
                            <strong className="text-[#F3F4F6]">{item.customization}</strong>
                          </p>
                        </div>
                        <span className="font-mono text-[#F3F4F6] tabular-nums shrink-0 font-semibold">
                          {formatMnt(item.lineTotal, cur)}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                        {formatSizeBreakdownText(item.sizeBreakdown)} = {item.totalQty} ш (нэгж{' '}
                        {formatMnt(item.unitPrice, cur)})
                      </p>
                      {item.customNote && (
                        <p className="text-[11px] text-amber-300">
                          Загварын тэмдэглэл: {item.customNote}
                        </p>
                      )}
                    </div>
                  ))}
                  <div className="px-4 py-3.5 bg-[#090A0E] space-y-1.5">
                    <div className="flex justify-between text-[#A1A6B3]">
                      <span>Суурь дүн ({selectedOrder.totalPieces} ш)</span>
                      <span className="font-mono tabular-nums">
                        {formatMnt(selectedOrder.subtotal, cur)}
                      </span>
                    </div>
                    {selectedOrder.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>
                          Нийт хөнгөлөлт (-{selectedOrder.volumeDiscountPercent}%
                          {selectedOrder.promoCode ? ` + ${selectedOrder.promoCode}` : ''})
                        </span>
                        <span className="font-mono tabular-nums">
                          -{formatMnt(selectedOrder.discountAmount, cur)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-bold text-[#F3F4F6] pt-2 border-t border-[#272A34]">
                      <span>Нийт дүн</span>
                      <span className="font-mono tabular-nums">
                        {formatMnt(selectedOrder.totalAmount, cur)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-[#38BDF8]">
                      <span>Урьдчилгаа (50%)</span>
                      <span className="font-mono tabular-nums">
                        {formatMnt(selectedOrder.depositAmount, cur)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Editable Studio Admin Note */}
              <div className="space-y-2 pt-1">
                <label htmlFor="admin-order-note" className="block text-xs text-[#A1A6B3]">
                  Студийн тэмдэглэл (Захиалагчийн "Захиалга хянах" хэсэгт харагдана)
                </label>
                <div className="flex gap-2">
                  <input
                    id="admin-order-note"
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Жишээ: Instagram чатаар загвар баталсан. Хатгамлын цех рүү орлоо..."
                    className="flex-1 bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
                  />
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleSaveNote}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Хадгалах</span>
                  </button>
                </div>
              </div>

              {/* Delete with Confirmation */}
              <div className="pt-4 border-t border-[#272A34] flex items-center justify-end gap-2">
                {confirmDeleteId === selectedOrder.id ? (
                  <>
                    <span className="text-xs text-red-300">Энэ бөөний захиалгыг бүрмөсөн устгах уу?</span>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleDeleteOrder(selectedOrder.id, selectedOrder.orderNumber)}
                      className="px-3.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Тийм, устгах
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3.5 py-1.5 border border-[#272A34] text-[#A1A6B3] text-xs cursor-pointer"
                    >
                      Болих
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedOrder.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-red-400 hover:text-red-300 border border-red-500/25 hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Захиалга устгах</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Printable Production Spec Sheet & Quote Invoice */}
      {selectedOrder && (
        <div className="hidden print-only p-8 bg-white text-black space-y-6">
          <div className="flex items-center justify-between border-b-2 border-black pb-4">
            <img src={BRAND_ASSETS.wordmark} alt="ARVISQUE" className="h-9 w-auto invert" />
            <div className="text-right">
              <p className="text-xs uppercase font-mono">Үйлдвэрлэлийн хуудас / Production Spec Sheet</p>
              <p className="font-mono text-xl font-bold">{selectedOrder.orderNumber}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="font-bold uppercase text-xs mb-1">Захиалагч байгууллага / Анги</p>
              <p className="font-semibold">{selectedOrder.organizationName}</p>
              <p>
                {selectedOrder.contactName} · <span className="font-mono">{selectedOrder.contactPhone}</span>
              </p>
              {selectedOrder.contactEmail && <p>{selectedOrder.contactEmail}</p>}
              <p>
                {selectedOrder.address.city}, {selectedOrder.address.district},{' '}
                {selectedOrder.address.khoroo}, {selectedOrder.address.building},{' '}
                {selectedOrder.address.apartment}
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold uppercase text-xs mb-1">Үйлдвэрлэл & Төлбөр</p>
              <p>Зориулалт: {BULK_OCCASION_META[selectedOrder.occasion]?.shortLabel}</p>
              <p>Хэрэгтэй өдөр: {selectedOrder.targetDate || 'Тохиролцоно'}</p>
              <p>Нийт ширхэг: {selectedOrder.totalPieces} ш</p>
              <p className="font-mono font-bold text-base mt-1">
                Нийт: {formatMnt(selectedOrder.totalAmount, cur)}
              </p>
              <p className="font-mono text-xs">
                Урьдчилгаа: {formatMnt(selectedOrder.depositAmount, cur)}
              </p>
            </div>
          </div>
          {selectedOrder.designNotes && (
            <div className="border border-zinc-400 p-3 text-sm">
              <p className="font-bold text-xs uppercase mb-1">Дизайн ба Логоны заавар</p>
              <p>{selectedOrder.designNotes}</p>
              {selectedOrder.designLink && <p className="font-mono text-xs mt-1">{selectedOrder.designLink}</p>}
            </div>
          )}
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-black">
                <th className="py-2">Загвар</th>
                <th className="py-2">Өнгө / Хийц</th>
                <th className="py-2">Хэмжээний задаргаа</th>
                <th className="py-2 text-right">Тоо</th>
                <th className="py-2 text-right">Дүн</th>
              </tr>
            </thead>
            <tbody>
              {selectedOrder.items.map((it, i) => (
                <tr key={i} className="border-b border-zinc-300">
                  <td className="py-2">{it.name}</td>
                  <td className="py-2">
                    {it.color} / {it.customization}
                  </td>
                  <td className="py-2 font-mono text-xs">{formatSizeBreakdownText(it.sizeBreakdown)}</td>
                  <td className="py-2 text-right font-mono">{it.totalQty}</td>
                  <td className="py-2 text-right font-mono">{formatMnt(it.lineTotal, cur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-zinc-600 font-mono">
            Огноо: {new Date(extractOrderTimestampMs(selectedOrder) || Date.now()).toLocaleDateString('mn-MN')}
          </p>
        </div>
      )}
    </div>
  );
}
