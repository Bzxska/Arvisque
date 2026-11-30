import React, { useMemo, useState } from 'react';
import { Download, Printer, Save, Search, Trash2 } from 'lucide-react';
import {
  deleteOrderById,
  updateOrderAdminNote,
  updateOrderStatusTransactional,
} from '../../lib/firestoreService';
import {
  aggregateCustomerHistory,
  buildOrdersCsv,
  extractOrderTimestampMs,
  formatMnt,
  isNoSizeKey,
} from '../../utils/storeLogic';
import { ORDER_STATUS_META } from '../OrderTrackingModal';
import { BRAND_ASSETS } from '../../data/defaults';
import type { Order, OrderStatus, StoreConfig } from '../../types/store';

export function AdminOrdersTab({
  orders,
  storeConfig,
  showToast,
}: {
  orders: Order[];
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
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
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.senderBank.toLowerCase().includes(q) ||
        o.transferMemo.toLowerCase().includes(q)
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

  const customerHistory = useMemo(() => {
    if (!selectedOrder) return null;
    return aggregateCustomerHistory(
      orders,
      selectedOrder.customerPhone,
      selectedOrder.customerEmail
    );
  }, [orders, selectedOrder]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setBusyAction(true);
    try {
      await updateOrderStatusTransactional(order.id, nextStatus, noteDraft);
      showToast(
        `${order.orderNumber} захиалгын төлөв "${ORDER_STATUS_META[nextStatus].label}" боллоо.`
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
      await updateOrderAdminNote(selectedOrder.id, noteDraft);
      showToast('Админ тэмдэглэлийг хадгаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Тэмдэглэл хадгалахад алдаа гарлаа.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setBusyAction(true);
    try {
      await deleteOrderById(orderId);
      setConfirmDeleteId(null);
      setSelectedOrderId(null);
      showToast('Захиалгыг устгалаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildOrdersCsv(filteredOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arvisque-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cur = storeConfig.currency;

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: orders.length,
      pending_verification: 0,
      verified: 0,
      shipped: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  return (
    <div className="space-y-5">
      {/* Unified Filter Toolbar */}
      <div className="bg-[#111319]/90 backdrop-blur-md border border-[#272A34] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'Бүгд'],
              ['pending_verification', 'Шалгаж байна'],
              ['verified', 'Баталгаажсан'],
              ['shipped', 'Хүргэлтэд'],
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
              placeholder="Дугаар, нэр, утас, и-мэйл, банк..."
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
        {/* Left Orders List */}
        <div className="lg:col-span-5 bg-[#111319]/90 border border-[#272A34] divide-y divide-[#272A34] lg:max-h-[720px] overflow-y-auto">
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#A1A6B3]">
              Шүүлтүүрт тохирох захиалга олдсонгүй.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const meta = ORDER_STATUS_META[order.status];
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#F3F4F6]">
                      {order.orderNumber}
                    </span>
                    <span className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums">
                      {formatMnt(order.totalAmount, cur)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1.5 text-xs">
                    <span className="text-[#A1A6B3] truncate">
                      {order.customerName} · {order.customerPhone}
                    </span>
                    <span className={`font-medium shrink-0 text-[11px] ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] text-[#A1A6B3]/70 font-mono">
                    <span>{order.senderBank}</span>
                    <span>
                      {new Date(extractOrderTimestampMs(order) || Date.now()).toLocaleDateString(
                        'mn-MN'
                      )}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Order Detail Panel */}
        <div className="lg:col-span-7 bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6">
          {!selectedOrder ? (
            <div className="py-20 text-center space-y-2">
              <p className="text-sm text-[#A1A6B3]">
                Дэлгэрэнгүй харах захиалгаа зүүн талаас сонгоно уу.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Top Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#272A34]">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-mono text-xl font-bold text-[#F3F4F6]">
                      {selectedOrder.orderNumber}
                    </h3>
                    <span
                      className={`px-2 py-0.5 border border-current/25 bg-[#090A0E] text-[11px] font-semibold ${
                        ORDER_STATUS_META[selectedOrder.status].colorClass
                      }`}
                    >
                      {ORDER_STATUS_META[selectedOrder.status].label}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A6B3] font-mono mt-1.5">
                    Агуулахаас хассан эсэх:{' '}
                    <strong
                      className={
                        selectedOrder.stockDeducted ? 'text-emerald-400' : 'text-[#F3F4F6]'
                      }
                    >
                      {selectedOrder.stockDeducted ? 'Тийм (Хасагдсан)' : 'Үгүй'}
                    </strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#272A34] bg-[#090A0E] hover:border-[#2E90FA] text-xs text-[#F3F4F6] transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Хүргэлтийн хуудас хэвлэх</span>
                </button>
              </div>

              {/* Atomic Status Transition Buttons */}
              <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-2.5">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#A1A6B3]">
                  Төлөв өөрчлөх (Агуулахын үлдэгдэл автоматаар шинэчлэгдэнэ)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      'pending_verification',
                      'verified',
                      'shipped',
                      'cancelled',
                    ] as OrderStatus[]
                  ).map((st) => {
                    const active = selectedOrder.status === st;
                    const activeClasses =
                      st === 'verified'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60'
                        : st === 'shipped'
                        ? 'bg-[#2E90FA]/20 text-[#38BDF8] border-[#2E90FA]/70'
                        : st === 'cancelled'
                        ? 'bg-red-500/20 text-red-300 border-red-500/60'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/60';
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={busyAction || active}
                        onClick={() => handleStatusChange(selectedOrder, st)}
                        className={`py-2 px-2.5 text-xs font-semibold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          active
                            ? activeClasses
                            : 'bg-[#111319] text-[#A1A6B3] border-[#272A34] hover:border-[#38BDF8]/50 hover:text-[#F3F4F6]'
                        }`}
                      >
                        {ORDER_STATUS_META[st].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Customer & Transfer Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-2">
                  <p className="font-mono uppercase text-[#38BDF8] text-[11px] pb-1.5 border-b border-[#272A34]">
                    Хүргэлтийн хаяг ба Захиалагч
                  </p>
                  <div className="space-y-1">
                    <p className="text-[#F3F4F6] font-semibold text-sm">
                      {selectedOrder.customerName}
                    </p>
                    <p className="font-mono text-[#A1A6B3]">{selectedOrder.customerPhone}</p>
                    <p className="text-[#A1A6B3]">{selectedOrder.customerEmail}</p>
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
                    Шилжүүлгийн мэдээлэл
                  </p>
                  <div className="space-y-2 pt-0.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#A1A6B3]">Банк</span>
                      <span className="text-[#F3F4F6] font-medium text-right">
                        {selectedOrder.senderBank}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#A1A6B3]">Данс эзэмшигч</span>
                      <span className="text-[#F3F4F6] font-medium text-right">
                        {selectedOrder.senderAccountName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#A1A6B3]">Гүйлгээний утга</span>
                      <span className="font-mono text-[#F3F4F6] font-semibold text-right">
                        {selectedOrder.transferMemo}
                      </span>
                    </div>
                    {selectedOrder.transferNote && (
                      <div className="pt-1.5 border-t border-[#272A34]/70">
                        <span className="text-[#A1A6B3]">Тайлбар: </span>
                        <span className="text-[#F3F4F6]">{selectedOrder.transferNote}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Customer Order History Summary */}
              {customerHistory && (
                <div className="bg-[#090A0E] border border-[#272A34] px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-mono uppercase text-[11px] text-[#A1A6B3]">
                      Хэрэглэгчийн захиалгын түүх
                    </p>
                    <p className="text-[#A1A6B3] mt-0.5">
                      Давхцсан нийт{' '}
                      <strong className="text-[#F3F4F6] font-mono">
                        {customerHistory.totalOrders}
                      </strong>{' '}
                      захиалга
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[#A1A6B3]">Баталгаажсан нийт дүн</p>
                    <p className="font-mono text-base font-bold text-emerald-400 tabular-nums mt-0.5">
                      {formatMnt(customerHistory.verifiedLifetimeSpend, cur)}
                    </p>
                  </div>
                </div>
              )}

              {/* Line Items Snapshot */}
              <div className="space-y-2 text-xs">
                <p className="font-mono uppercase text-[11px] text-[#A1A6B3]">Захиалсан бараа</p>
                <div className="border border-[#272A34] divide-y divide-[#272A34] bg-[#090A0E]/50">
                  {selectedOrder.items.map((item, idx) => (
                    <div
                      key={`${item.sku}-${idx}`}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-[#F3F4F6] font-medium">{item.name}</p>
                        <p className="text-[#A1A6B3] font-mono text-[11px] mt-0.5">
                          {item.sku} · {item.category}
                          {!isNoSizeKey(item.size) && ` · Хэмжээ: ${item.size}`} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono text-[#F3F4F6] tabular-nums shrink-0">
                        {formatMnt(item.unitPrice * item.quantity, cur)}
                      </span>
                    </div>
                  ))}
                  <div className="px-4 py-3.5 bg-[#090A0E] space-y-1.5">
                    <div className="flex justify-between text-[#A1A6B3]">
                      <span>Барааны дүн</span>
                      <span className="font-mono tabular-nums">
                        {formatMnt(selectedOrder.subtotal, cur)}
                      </span>
                    </div>
                    {selectedOrder.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Промо хөнгөлөлт ({selectedOrder.promoCode})</span>
                        <span className="font-mono tabular-nums">
                          -{formatMnt(selectedOrder.discountAmount, cur)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#A1A6B3]">
                      <span>Хүргэлт</span>
                      <span className="font-mono tabular-nums">
                        {formatMnt(selectedOrder.shippingFee, cur)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-[#F3F4F6] pt-2 border-t border-[#272A34]">
                      <span>Нийт дүн</span>
                      <span className="font-mono tabular-nums">
                        {formatMnt(selectedOrder.totalAmount, cur)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Editable Admin Notes */}
              <div className="space-y-2 pt-1">
                <label htmlFor="admin-order-note" className="block text-xs text-[#A1A6B3]">
                  Админ тэмдэглэл (Хэрэглэгчийн захиалга хянах хэсэгт харагдана)
                </label>
                <div className="flex gap-2">
                  <input
                    id="admin-order-note"
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Жишээ: Хүргэлтийн жолоочийн дугаар 9911-xxxx..."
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

              {/* Delete Order with Confirmation */}
              <div className="pt-4 border-t border-[#272A34] flex items-center justify-end gap-2">
                {confirmDeleteId === selectedOrder.id ? (
                  <>
                    <span className="text-xs text-red-300">Энэ захиалгыг бүрмөсөн устгах уу?</span>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleDeleteOrder(selectedOrder.id)}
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

      {/* Printable Packing Slip (Visible Only When Printing) */}
      {selectedOrder && (
        <div className="hidden print-only p-8 bg-white text-black space-y-6">
          <div className="flex items-center justify-between border-b-2 border-black pb-4">
            <img src={BRAND_ASSETS.wordmark} alt="ARVISQUE" className="h-9 w-auto invert" />
            <div className="text-right">
              <p className="text-xs uppercase font-mono">Хүргэлтийн хуудас / Packing Slip</p>
              <p className="font-mono text-xl font-bold">{selectedOrder.orderNumber}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="font-bold uppercase text-xs mb-1">Хүлээн авагч</p>
              <p>{selectedOrder.customerName}</p>
              <p className="font-mono">{selectedOrder.customerPhone}</p>
              <p>
                {selectedOrder.address.city}, {selectedOrder.address.district},{' '}
                {selectedOrder.address.khoroo}, {selectedOrder.address.building},{' '}
                {selectedOrder.address.apartment}
              </p>
              {selectedOrder.address.extraNote && <p>Нэмэлт: {selectedOrder.address.extraNote}</p>}
            </div>
            <div className="text-right">
              <p className="font-bold uppercase text-xs mb-1">Төлбөр</p>
              <p>Банк: {selectedOrder.senderBank}</p>
              <p>Гүйлгээний утга: {selectedOrder.transferMemo}</p>
              <p className="font-mono font-bold text-base mt-1">
                Нийт: {formatMnt(selectedOrder.totalAmount, cur)}
              </p>
            </div>
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-black">
                <th className="py-2">Бараа</th>
                <th className="py-2">SKU</th>
                <th className="py-2">Хэмжээ</th>
                <th className="py-2 text-right">Тоо</th>
                <th className="py-2 text-right">Дүн</th>
              </tr>
            </thead>
            <tbody>
              {selectedOrder.items.map((it, i) => (
                <tr key={i} className="border-b border-zinc-300">
                  <td className="py-2">{it.name}</td>
                  <td className="py-2 font-mono">{it.sku}</td>
                  <td className="py-2 font-mono">{isNoSizeKey(it.size) ? '—' : it.size}</td>
                  <td className="py-2 text-right font-mono">{it.quantity}</td>
                  <td className="py-2 text-right font-mono">
                    {formatMnt(it.unitPrice * it.quantity, cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
