import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteBulkOrderById,
  updateBulkOrderAdminNote,
  updateBulkOrderProgressImages,
  updateBulkOrderStatus,
} from '../../lib/firestoreService';
import { uploadImageAsset } from '../../lib/storageService';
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

const PIPELINE_STEPS: BulkOrderStatus[] = [
  'quote_requested',
  'design_approved',
  'in_production',
  'ready_for_delivery',
];

const QUICK_NOTE_PRESETS = [
  'Instagram чатаар дизайн баталгаажлаа.',
  'Урьдчилгаа төлбөр баталгаажлаа, үйлдвэрлэлд орлоо.',
  'Хатгамал / хэвлэлийн цех дээр явагдаж байна.',
  'Бэлэн боллоо, хүргэлтээр илгээхэд бэлэн.',
];

export function AdminOrdersTab({
  orders,
  storeConfig,
  showToast,
  externalStatusFilter,
  externalSelectedOrderId,
}: {
  orders: BulkOrder[];
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
  externalStatusFilter?: 'all' | BulkOrderStatus;
  externalSelectedOrderId?: string | null;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | BulkOrderStatus>(
    externalStatusFilter || 'all'
  );
  const [sortBy, setSortBy] = useState<'newest' | 'amount' | 'pieces'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    externalSelectedOrderId || orders[0]?.id || null
  );
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [busyAction, setBusyAction] = useState(false);
  const [uploadingProgress, setUploadingProgress] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (externalStatusFilter) {
      setStatusFilter(externalStatusFilter);
    }
  }, [externalStatusFilter]);

  useEffect(() => {
    if (externalSelectedOrderId) {
      setSelectedOrderId(externalSelectedOrderId);
    }
  }, [externalSelectedOrderId]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = orders.filter((o) => {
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

    if (sortBy === 'amount') {
      return [...list].sort((a, b) => (b.totalAmount || 0) - (a.totalAmount || 0));
    }
    if (sortBy === 'pieces') {
      return [...list].sort((a, b) => (b.totalPieces || 0) - (a.totalPieces || 0));
    }
    return list;
  }, [orders, statusFilter, searchQuery, sortBy]);

  const filteredSummary = useMemo(
    () => ({
      count: filteredOrders.length,
      pieces: filteredOrders.reduce((s, o) => s + (o.totalPieces || 0), 0),
      value: filteredOrders.reduce((s, o) => s + (o.totalAmount || 0), 0),
    }),
    [filteredOrders]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || null,
    [orders, filteredOrders, selectedOrderId]
  );

  useEffect(() => {
    setNoteDraft(selectedOrder?.adminNote || '');
    setConfirmDeleteId(null);
  }, [selectedOrder?.id, selectedOrder?.adminNote]);

  const copyField = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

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

  const handleUploadProgressPhotos = async (files: FileList | null) => {
    if (!files || !selectedOrder) return;
    const current = Array.isArray(selectedOrder.progressImages) ? selectedOrder.progressImages : [];
    const remainingSlots = Math.max(0, 6 - current.length);
    if (remainingSlots <= 0) {
      showToast('Хамгийн ихдээ 6 явцын зураг оруулах боломжтой.');
      return;
    }
    const chosen = Array.from(files).slice(0, remainingSlots);
    if (chosen.length === 0) return;

    setUploadingProgress(true);
    try {
      const uploaded: string[] = [];
      for (const file of chosen) {
        const { url } = await uploadImageAsset(file, 'progress', 960);
        uploaded.push(url);
      }
      const nextList = [...current, ...uploaded].slice(0, 6);
      await updateBulkOrderProgressImages(selectedOrder.id, nextList, selectedOrder.orderNumber);
      showToast(`Үйлдвэрлэлийн ${uploaded.length} зураг нэмэгдлээ.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Явцын зураг байршуулахад алдаа гарлаа.');
    } finally {
      setUploadingProgress(false);
    }
  };

  const handleRemoveProgressPhoto = async (indexToRemove: number) => {
    if (!selectedOrder) return;
    const current = Array.isArray(selectedOrder.progressImages) ? selectedOrder.progressImages : [];
    const nextList = current.filter((_, i) => i !== indexToRemove);
    setBusyAction(true);
    try {
      await updateBulkOrderProgressImages(selectedOrder.id, nextList, selectedOrder.orderNumber);
      showToast('Явцын зургийг устгалаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Зураг устгахад алдаа гарлаа.');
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

  const nextPipelineStatus = useMemo<BulkOrderStatus | null>(() => {
    if (!selectedOrder) return null;
    const idx = PIPELINE_STEPS.indexOf(selectedOrder.status);
    if (idx === -1 || idx >= PIPELINE_STEPS.length - 1) return null;
    return PIPELINE_STEPS[idx + 1];
  }, [selectedOrder]);

  const currentStepIndex = selectedOrder ? PIPELINE_STEPS.indexOf(selectedOrder.status) : -1;

  return (
    <div className="space-y-4">
      {/* Filter & Search Command Strip */}
      <div className="rounded-2xl bg-[#111319]/92 backdrop-blur-md border border-[#272A34] p-4 space-y-3.5 no-print">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Status Filter Tabs */}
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
                  className={`rounded-lg inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold'
                      : 'bg-[#090A0E] text-[#A1A6B3] border-[#272A34] hover:border-[#38BDF8]/50 hover:text-[#F3F4F6]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/90' : 'text-[#A1A6B3]/70'
                    }`}
                  >
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Sort & Export */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] sm:w-64 sm:flex-none">
              <Search className="w-4 h-4 text-[#A1A6B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Байгууллага, код, утас хайх..."
                className="w-full rounded-lg bg-[#090A0E] border border-[#272A34] pl-9 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#2E90FA]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'amount' | 'pieces')}
              aria-label="Эрэмбэлэх"
              className="rounded-lg bg-[#090A0E] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            >
              <option value="newest">Шинэ эхэндээ</option>
              <option value="amount">Дүн ихээс</option>
              <option value="pieces">Ширхэг ихээс</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-lg inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#090A0E] hover:border-[#2E90FA] border border-[#272A34] text-xs text-[#F3F4F6] whitespace-nowrap transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>CSV ({filteredOrders.length})</span>
            </button>
          </div>
        </div>

        {/* Live Filtered Totals Strip */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-2.5 border-t border-[#272A34]/70 text-xs text-[#A1A6B3]">
          <span>
            Шүүгдсэн захиалга:{' '}
            <strong className="font-mono text-[#F3F4F6] tabular-nums">{filteredSummary.count}</strong>
          </span>
          <span>
            Нийт ширхэг:{' '}
            <strong className="font-mono text-[#38BDF8] tabular-nums">
              {filteredSummary.pieces.toLocaleString('en-US')} ш
            </strong>
          </span>
          <span>
            Нийт үнийн дүн:{' '}
            <strong className="font-mono text-[#F3F4F6] tabular-nums">
              {formatMnt(filteredSummary.value, cur)}
            </strong>
          </span>
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 no-print items-start">
        {/* Left Bulk Orders List */}
        <div className="lg:col-span-5 rounded-2xl bg-[#111319]/92 border border-[#272A34] overflow-hidden">
          <div className="divide-y divide-[#272A34]/80 lg:max-h-[760px] overflow-y-auto">
            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <p className="text-xs text-[#A1A6B3]">
                  Шүүлтүүрт тохирох бөөний захиалга олдсонгүй.
                </p>
                {(statusFilter !== 'all' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                    className="rounded-lg px-3 py-1.5 text-xs bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6] cursor-pointer"
                  >
                    Шүүлтүүр цэвэрлэх
                  </button>
                )}
              </div>
            ) : (
              filteredOrders.map((order) => {
                const meta =
                  BULK_ORDER_STATUS_META[order.status] ||
                  BULK_ORDER_STATUS_META.quote_requested;
                const active = selectedOrder?.id === order.id;
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2E90FA]/12 ring-1 ring-inset ring-[#2E90FA]/50'
                        : 'hover:bg-[#090A0E]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F3F4F6] truncate">
                          {order.organizationName}
                        </p>
                        <p className="font-mono text-[11px] text-[#A1A6B3] mt-0.5 truncate">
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
                        {order.contactName} · <span className="font-mono">{order.contactPhone}</span>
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
        </div>

        {/* Right Detail Inspector */}
        <div className="lg:col-span-7 rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6">
          {!selectedOrder ? (
            <div className="py-24 text-center space-y-2">
              <p className="text-sm text-[#A1A6B3]">
                Дэлгэрэнгүй харах бөөний захиалгаа зүүн талаас сонгоно уу.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Top Header + Quick Next Stage Action */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#272A34]">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-bold text-[#F3F4F6]">
                      {selectedOrder.organizationName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => copyField('orderNum', selectedOrder.orderNumber)}
                      className="rounded-md inline-flex items-center gap-1 px-2 py-0.5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] font-mono text-[11px] text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
                      title="Захиалгын код хуулах"
                    >
                      <span>{selectedOrder.orderNumber}</span>
                      {copiedKey === 'orderNum' ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <p className="text-xs font-mono text-[#A1A6B3]">
                    {BULK_OCCASION_META[selectedOrder.occasion]?.shortLabel} ·{' '}
                    <span
                      className={`font-semibold ${BULK_ORDER_STATUS_META[selectedOrder.status].colorClass}`}
                    >
                      {BULK_ORDER_STATUS_META[selectedOrder.status].label}
                    </span>
                    {selectedOrder.targetDate && (
                      <span className="text-[#38BDF8]"> · Хугацаа: {selectedOrder.targetDate}</span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {nextPipelineStatus && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleStatusChange(selectedOrder, nextPipelineStatus)}
                      className="rounded-lg inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2E90FA] hover:bg-[#38BDF8] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{BULK_ORDER_STATUS_META[nextPipelineStatus].label} болгох</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-lg inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#272A34] bg-[#090A0E] hover:border-[#38BDF8] text-xs text-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>Хэвлэх</span>
                  </button>
                </div>
              </div>

              {/* Visual 4-Step Production Pipeline + Cancel */}
              <div className="rounded-xl bg-[#090A0E] border border-[#272A34] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#A1A6B3]">Үйлдвэрлэлийн үе шат</p>
                  {selectedOrder.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleStatusChange(selectedOrder, 'cancelled')}
                      className="text-[11px] text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      Цуцлах
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PIPELINE_STEPS.map((st, idx) => {
                    const active = selectedOrder.status === st;
                    const completed = currentStepIndex > idx;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={busyAction || active}
                        onClick={() => handleStatusChange(selectedOrder, st)}
                        className={`rounded-lg py-2 px-2.5 text-left border transition-colors cursor-pointer disabled:cursor-default ${
                          active
                            ? 'bg-[#2E90FA]/20 text-white border-[#38BDF8]'
                            : completed
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/35 hover:border-emerald-400'
                            : 'bg-[#111319] text-[#A1A6B3] border-[#272A34] hover:border-[#38BDF8]/50 hover:text-[#F3F4F6]'
                        }`}
                      >
                        <span className="block font-mono text-[10px] opacity-75">
                          0{idx + 1}
                        </span>
                        <span className="block text-[11px] font-semibold mt-0.5 truncate">
                          {BULK_ORDER_STATUS_META[st].label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contact, Delivery & Payment Details with One-Click Copy */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-[#090A0E] border border-[#272A34] p-4 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-[#272A34]">
                    <p className="font-medium text-[#38BDF8]">Хариуцах хүн & Хаяг</p>
                    <button
                      type="button"
                      onClick={() => copyField('phone', selectedOrder.contactPhone)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
                    >
                      {copiedKey === 'phone' ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>Утас хуулах</span>
                    </button>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[#F3F4F6] font-semibold text-sm">
                      {selectedOrder.contactName}
                    </p>
                    <p className="font-mono text-[#F3F4F6] tabular-nums">
                      {selectedOrder.contactPhone}
                    </p>
                    {selectedOrder.contactEmail && (
                      <p className="text-[#A1A6B3]">{selectedOrder.contactEmail}</p>
                    )}
                  </div>
                  <p className="text-[#A1A6B3] pt-2 border-t border-[#272A34]/70 leading-relaxed">
                    {selectedOrder.address.city}, {selectedOrder.address.district},{' '}
                    {selectedOrder.address.khoroo}, {selectedOrder.address.building},{' '}
                    {selectedOrder.address.apartment}
                  </p>
                  {selectedOrder.address.extraNote && (
                    <p className="rounded-lg text-amber-300 bg-amber-950/25 border border-amber-500/25 px-2.5 py-1.5">
                      Нэмэлт: {selectedOrder.address.extraNote}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-[#090A0E] border border-[#272A34] p-4 space-y-2.5">
                  <p className="font-medium text-[#38BDF8] pb-2 border-b border-[#272A34]">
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
                          <span className="font-mono text-[#38BDF8]">
                            {selectedOrder.designLink}
                          </span>
                        </p>
                      ))}
                  </div>
                </div>
              </div>

              {/* Batches & Size Breakdown Snapshot */}
              <div className="space-y-2 text-xs">
                <p className="font-medium text-[#A1A6B3]">
                  Үйлдвэрлэлийн багц ба Хэмжээний задаргаа
                </p>
                <div className="rounded-xl overflow-hidden border border-[#272A34] divide-y divide-[#272A34] bg-[#090A0E]/55">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={`${item.sku}-${idx}`} className="px-4 py-3 space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[#F3F4F6] font-semibold">
                            {item.name}{' '}
                            <span className="font-mono text-[11px] text-[#A1A6B3]">
                              ({item.sku})
                            </span>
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

              {/* Editable Studio Admin Note + Quick Presets */}
              <div className="space-y-2.5 pt-1">
                <label htmlFor="admin-order-note" className="block text-xs text-[#A1A6B3]">
                  Студийн тэмдэглэл (Захиалагчийн &ldquo;Захиалга хянах&rdquo; хэсэгт харагдана)
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_NOTE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNoteDraft(preset)}
                      className="rounded-md px-2.5 py-1 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8]/60 text-[11px] text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    id="admin-order-note"
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Жишээ: Instagram чатаар загвар баталсан. Хатгамлын цех рүү орлоо..."
                    className="flex-1 rounded-lg bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
                  />
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleSaveNote}
                    className="rounded-lg inline-flex items-center gap-1.5 px-4 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Хадгалах</span>
                  </button>
                </div>
              </div>

              {/* Production Progress Photos */}
              <div className="space-y-2.5 pt-2 border-t border-[#272A34]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#F3F4F6]">
                      Үйлдвэрлэлийн явцын зураг ({(selectedOrder.progressImages || []).length}/6)
                    </p>
                    <p className="text-[11px] text-[#A1A6B3]">
                      Энд нэмсэн зураг хэрэглэгчийн &ldquo;Захиалга хянах&rdquo; цонхонд шууд харагдана.
                    </p>
                  </div>
                  {(selectedOrder.progressImages || []).length < 6 && (
                    <label className="rounded-lg inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-xs text-[#F3F4F6] cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{uploadingProgress ? 'Байршуулж байна...' : 'Явцын зураг нэмэх'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploadingProgress || busyAction}
                        onChange={(e) => {
                          const fl = e.target.files;
                          e.target.value = '';
                          void handleUploadProgressPhotos(fl);
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {(selectedOrder.progressImages || []).length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {(selectedOrder.progressImages || []).map((imgSrc, idx) => (
                      <div
                        key={`${imgSrc.slice(0, 24)}-${idx}`}
                        className="relative group aspect-square rounded-xl overflow-hidden bg-[#090A0E] border border-[#272A34]"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto(imgSrc)}
                          className="w-full h-full cursor-pointer"
                          aria-label={`Явцын зураг ${idx + 1} томруулж харах`}
                        >
                          <img
                            src={imgSrc}
                            alt={`Явцын зураг ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => void handleRemoveProgressPhoto(idx)}
                          aria-label="Зураг устгах"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-red-300 hover:text-white flex items-center justify-center opacity-85 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Delete with Confirmation */}
              <div className="pt-4 border-t border-[#272A34] flex items-center justify-end gap-2">
                {confirmDeleteId === selectedOrder.id ? (
                  <>
                    <span className="text-xs text-red-300">
                      Энэ бөөний захиалгыг бүрмөсөн устгах уу?
                    </span>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleDeleteOrder(selectedOrder.id, selectedOrder.orderNumber)}
                      className="rounded-lg px-3.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Тийм, устгах
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg px-3.5 py-1.5 border border-[#272A34] text-[#A1A6B3] text-xs cursor-pointer"
                    >
                      Болих
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedOrder.id)}
                    className="rounded-lg inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-red-400 hover:text-red-300 border border-red-500/25 hover:bg-red-950/30 cursor-pointer"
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
            <img
              src={(storeConfig.wordmarkUrl || '').trim() || BRAND_ASSETS.wordmark}
              alt="ARVISQUE"
              referrerPolicy="no-referrer"
              className="h-9 w-auto invert"
            />
            <div className="text-right">
              <p className="text-xs uppercase font-mono">
                Үйлдвэрлэлийн хуудас / Production Spec Sheet
              </p>
              <p className="font-mono text-xl font-bold">{selectedOrder.orderNumber}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="font-bold uppercase text-xs mb-1">Захиалагч байгууллага / Анги</p>
              <p className="font-semibold">{selectedOrder.organizationName}</p>
              <p>
                {selectedOrder.contactName} ·{' '}
                <span className="font-mono">{selectedOrder.contactPhone}</span>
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
              {selectedOrder.designLink && (
                <p className="font-mono text-xs mt-1">{selectedOrder.designLink}</p>
              )}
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
                  <td className="py-2 font-mono text-xs">
                    {formatSizeBreakdownText(it.sizeBreakdown)}
                  </td>
                  <td className="py-2 text-right font-mono">{it.totalQty}</td>
                  <td className="py-2 text-right font-mono">{formatMnt(it.lineTotal, cur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-zinc-600 font-mono">
            Огноо:{' '}
            {new Date(extractOrderTimestampMs(selectedOrder) || Date.now()).toLocaleDateString(
              'mn-MN'
            )}
          </p>
        </div>
      )}

      {previewPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 no-print"
        >
          <div className="relative max-w-3xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              aria-label="Хаах"
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#111319] border border-[#272A34] text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewPhoto}
              alt="Үйлдвэрлэлийн явц"
              referrerPolicy="no-referrer"
              className="max-h-[85vh] max-w-full rounded-2xl border border-[#272A34] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
