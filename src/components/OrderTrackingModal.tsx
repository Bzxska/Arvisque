import React, { useEffect, useMemo, useState } from 'react';
import { Layers, MessageCircle, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BULK_OCCASION_META } from '../data/defaults';
import { fetchUserBulkOrders, lookupOrdersByPhone } from '../lib/firestoreService';
import { formatMnt, formatSizeBreakdownText, sanitizePhoneInput } from '../utils/storeLogic';
import type {
  BulkOrder,
  BulkOrderStatus,
  BulkPaymentMode,
  OrderTrackingSnapshot,
} from '../types/store';

export const BULK_ORDER_STATUS_META: Record<
  BulkOrderStatus,
  { label: string; colorClass: string; stepIndex: number }
> = {
  quote_requested: {
    label: 'Захиалга бүртгэгдсэн',
    colorClass: 'text-amber-400',
    stepIndex: 0,
  },
  design_approved: {
    label: 'Чатаар дизайн батлагдсан',
    colorClass: 'text-sky-400',
    stepIndex: 1,
  },
  in_production: {
    label: 'Үйлдвэрлэлд орсон',
    colorClass: 'text-indigo-400',
    stepIndex: 2,
  },
  ready_for_delivery: {
    label: 'Хүлээлгэн өгөхөд бэлэн',
    colorClass: 'text-emerald-400',
    stepIndex: 3,
  },
  cancelled: {
    label: 'Цуцлагдсан',
    colorClass: 'text-red-400',
    stepIndex: -1,
  },
};

export const BULK_PAYMENT_MODE_LABELS: Record<BulkPaymentMode, string> = {
  quote_first: 'Үнийн санал & Чатаар дизайн тохирох',
  corporate_invoice: 'Байгууллагын нэхэмжлэх',
  deposit_transfer: '50% урьдчилгаа шилжүүлэг',
};

const PIPELINE_STEPS: { status: BulkOrderStatus; label: string }[] = [
  { status: 'quote_requested', label: '1. Бүртгэгдсэн' },
  { status: 'design_approved', label: '2. Дизайн баталсан' },
  { status: 'in_production', label: '3. Үйлдвэрлэлд' },
  { status: 'ready_for_delivery', label: '4. Бэлэн' },
];

export function OrderTrackingModal() {
  const {
    isTrackingOpen,
    setIsTrackingOpen,
    trackingLookupSeed,
    clearTrackingLookupSeed,
    sessionBulkOrders,
    user,
    storeConfig,
  } = useStore();

  const [phoneInput, setPhoneInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResults, setLookupResults] = useState<OrderTrackingSnapshot[]>([]);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [queryFilter, setQueryFilter] = useState('');
  const [accountOrders, setAccountOrders] = useState<BulkOrder[]>([]);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!isTrackingOpen || !trackingLookupSeed) return;
    const digits = sanitizePhoneInput(trackingLookupSeed);
    clearTrackingLookupSeed();
    if (!digits) return;
    setPhoneInput(digits);
    if (digits.length !== 8) {
      setLookupResults([]);
      setLookupError('8 оронтой утасны дугаараа оруулна уу (ж: 88114090).');
      return;
    }
    setLookupLoading(true);
    setLookupError(null);
    lookupOrdersByPhone(digits)
      .then((found) => {
        setLookupResults(found);
        if (found.length === 0) {
          setLookupError(`${digits} дугаарт бүртгэгдсэн захиалга олдсонгүй.`);
        }
      })
      .catch(() => {
        setLookupResults([]);
        setLookupError('Захиалга шалгахад алдаа гарлаа.');
      })
      .finally(() => {
        setLookupLoading(false);
      });
  }, [isTrackingOpen, trackingLookupSeed, clearTrackingLookupSeed]);

  useEffect(() => {
    if (!isTrackingOpen) return;
    if (!user || !user.emailVerified) {
      setAccountOrders([]);
      return;
    }
    let active = true;
    fetchUserBulkOrders(user.uid)
      .then((list) => {
        if (active) setAccountOrders(list);
      })
      .catch(() => {
        if (active) setAccountOrders([]);
      });
    return () => {
      active = false;
    };
  }, [isTrackingOpen, user]);

  const combinedOrders = useMemo(() => {
    const map = new Map<string, BulkOrder>();
    for (const o of accountOrders) map.set(o.id, o);
    for (const o of sessionBulkOrders) {
      if (!map.has(o.id)) map.set(o.id, o);
    }
    return Array.from(map.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    );
  }, [accountOrders, sessionBulkOrders]);

  const filteredOrders = useMemo(() => {
    const q = queryFilter.trim().toLowerCase();
    if (!q) return combinedOrders;
    const digits = sanitizePhoneInput(q);
    return combinedOrders.filter((o) => {
      const phoneMatch = digits && sanitizePhoneInput(o.contactPhone).includes(digits);
      const orgMatch = o.organizationName.toLowerCase().includes(q);
      return Boolean(phoneMatch || orgMatch);
    });
  }, [combinedOrders, queryFilter]);

  if (!isTrackingOpen) return null;

  const handleLookupByPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = sanitizePhoneInput(phoneInput);
    setPhoneInput(digits);
    if (digits.length !== 8) {
      setLookupError('8 оронтой утасны дугаараа оруулна уу (ж: 88114090).');
      setLookupResults([]);
      return;
    }
    setLookupLoading(true);
    setLookupError(null);
    try {
      const found = await lookupOrdersByPhone(digits);
      setLookupResults(found);
      if (found.length === 0) {
        setLookupError(`${digits} дугаарт бүртгэгдсэн захиалга олдсонгүй.`);
      }
    } catch {
      setLookupResults([]);
      setLookupError('Захиалга шалгахад алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.');
    } finally {
      setLookupLoading(false);
    }
  };

  const renderPipelineBar = (status: BulkOrderStatus) => {
    if (status === 'cancelled') return null;
    const statusInfo = BULK_ORDER_STATUS_META[status] || BULK_ORDER_STATUS_META.quote_requested;
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {PIPELINE_STEPS.map((st, idx) => {
          const reached = idx <= statusInfo.stepIndex;
          return (
            <div key={st.status} className="space-y-1">
              <div className={`h-1 w-full ${reached ? 'bg-[#2E90FA]' : 'bg-[#272A34]'}`} />
              <p
                className={`text-[10px] font-mono ${
                  reached ? 'text-[#F3F4F6]' : 'text-[#A1A6B3]/60'
                }`}
              >
                {st.label}
              </p>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracking-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={() => setIsTrackingOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-3xl overflow-hidden bg-[#111319] border border-[#272A34] max-h-[90vh] flex flex-col shadow-[0_28px_80px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#272A34] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-[#38BDF8]" />
            <h2 id="tracking-title" className="font-display text-lg font-semibold text-[#F3F4F6]">
              Захиалга хянах & Үйлдвэрлэлийн явц
            </h2>
          </div>
          <button
            type="button"
            aria-label="Захиалга хянах цонх хаах"
            onClick={() => setIsTrackingOpen(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#A1A6B3] hover:text-[#F3F4F6] hover:bg-[#090A0E] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Cross-Device Phone Number Lookup */}
          <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-4 sm:p-5 space-y-3.5">
            <div className="space-y-1">
              <p className="text-xs font-mono uppercase tracking-wider text-[#38BDF8]">
                Утасны дугаараар захиалга харах
              </p>
              <p className="text-xs text-[#A1A6B3]">
                Захиалга өгсөн 8 оронтой утасны дугаараа оруулж захиалгын явц, тоо хэмжээ болон төлөвөө харна уу.
              </p>
            </div>

            <form onSubmit={handleLookupByPhone} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A1A6B3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(sanitizePhoneInput(e.target.value))}
                  placeholder="88114090"
                  aria-label="Утасны дугаар оруулах"
                  className="w-full rounded-xl bg-[#111319] border border-[#272A34] pl-10 pr-3 py-2.5 text-sm font-mono tabular-nums text-[#F3F4F6] placeholder:text-[#A1A6B3]/55 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="rounded-full px-5 py-2.5 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                {lookupLoading ? 'Шалгаж байна...' : 'Шалгах'}
              </button>
            </form>

            {lookupError && (
              <p className="text-xs text-amber-400">{lookupError}</p>
            )}

            {lookupResults.length > 0 && (
              <div className="space-y-3 pt-1">
                {lookupResults.map((item, idx) => {
                  const statusInfo =
                    BULK_ORDER_STATUS_META[item.status] || BULK_ORDER_STATUS_META.quote_requested;
                  return (
                    <div
                      key={`${item.orderNumber}-${idx}`}
                      className="rounded-2xl bg-[#111319] border border-[#2E90FA]/60 p-4 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#272A34]">
                        <div>
                          <p className="text-sm font-semibold text-[#F3F4F6]">
                            {item.organizationName}
                          </p>
                          <p className="text-xs font-mono text-[#A1A6B3] mt-0.5">
                            {BULK_OCCASION_META[item.occasion]?.shortLabel} ·{' '}
                            <span className={`font-semibold ${statusInfo.colorClass}`}>
                              {statusInfo.label}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums">
                            {formatMnt(item.totalAmount, storeConfig.currency)}
                          </p>
                          <p className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                            {item.totalPieces} ширхэг
                          </p>
                        </div>
                      </div>

                      {renderPipelineBar(item.status)}

                      <div className="text-xs text-[#A1A6B3] space-y-1">
                        {item.itemsSummary.map((line, i) => (
                          <p key={i} className="text-[#F3F4F6]">
                            · {line}
                          </p>
                        ))}
                        {item.targetDate && (
                          <p className="font-mono text-[11px] text-[#A1A6B3] pt-1 tabular-nums">
                            Хэрэгтэй хугацаа: {item.targetDate}
                          </p>
                        )}
                      </div>

                      {item.adminNote && (
                        <div className="rounded-xl bg-[#090A0E] border border-[#272A34] p-2.5 text-xs">
                          <span className="text-[#38BDF8] font-medium">Студийн тэмдэглэл: </span>
                          <span className="text-[#F3F4F6]">{item.adminNote}</span>
                        </div>
                      )}

                      {Array.isArray(item.progressImages) && item.progressImages.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-mono text-[#38BDF8]">
                            Үйлдвэрлэлийн явцын зураг ({item.progressImages.length})
                          </p>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                            {item.progressImages.map((src, pIdx) => (
                              <button
                                key={`${src.slice(0, 20)}-${pIdx}`}
                                type="button"
                                onClick={() => setLightboxSrc(src)}
                                className="aspect-square rounded-xl overflow-hidden bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] transition-colors cursor-pointer"
                                aria-label={`Явцын зураг ${pIdx + 1} томруулж харах`}
                              >
                                <img
                                  src={src}
                                  alt={`Явцын зураг ${pIdx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {storeConfig.instagramUrl && (
                        <div className="pt-1">
                          <a
                            href={storeConfig.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 bg-[#2E90FA] hover:bg-[#38BDF8] text-white text-xs font-semibold transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Instagram чатаар холбогдох</span>
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Local Browser Session Orders */}
          <div className="space-y-3 pt-2 border-t border-[#272A34]">
            <p className="text-xs font-mono uppercase tracking-wider text-[#A1A6B3]">
              Энэ төхөөрөмж дээрх сүүлийн захиалгууд
            </p>

            {combinedOrders.length > 1 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#A1A6B3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={queryFilter}
                  onChange={(e) => setQueryFilter(e.target.value)}
                  placeholder="Утас эсвэл байгууллагаар шүүх..."
                  aria-label="Захиалга шүүх"
                  className="w-full rounded-full bg-[#090A0E] border border-[#272A34] pl-10 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            )}

            {filteredOrders.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[#090A0E] border border-[#272A34] p-5 space-y-1.5">
                <p className="text-xs font-medium text-[#F3F4F6]">
                  Энэ хөтөч дээр хадгалагдсан захиалга алга
                </p>
                <p className="text-xs text-[#A1A6B3] max-w-md mx-auto">
                  Дээрх хэсэгт 8 оронтой утасны дугаараа оруулан ямар ч төхөөрөмжөөс захиалгаа харах боломжтой.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const statusInfo =
                    BULK_ORDER_STATUS_META[order.status] || BULK_ORDER_STATUS_META.quote_requested;
                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-4 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#272A34]">
                        <div>
                          <p className="text-sm font-semibold text-[#F3F4F6]">
                            {order.organizationName}
                          </p>
                          <p className="text-xs font-mono text-[#A1A6B3] mt-0.5">
                            {BULK_OCCASION_META[order.occasion]?.shortLabel} ·{' '}
                            <span className={`font-semibold ${statusInfo.colorClass}`}>
                              {statusInfo.label}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums">
                            {formatMnt(order.totalAmount, storeConfig.currency)}
                          </p>
                          <p className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                            {order.totalPieces} ширхэг
                          </p>
                        </div>
                      </div>

                      {renderPipelineBar(order.status)}

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-[#A1A6B3]">
                        <div>
                          <span className="block text-[11px] text-[#A1A6B3]/70">Хариуцах хүн · Утас</span>
                          <span className="text-[#F3F4F6] font-mono tabular-nums">
                            {order.contactName} ({order.contactPhone})
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[#A1A6B3]/70">Төлбөрийн хэлбэр</span>
                          <span className="text-[#F3F4F6]">
                            {BULK_PAYMENT_MODE_LABELS[order.paymentMode] || order.paymentMode}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[#A1A6B3]/70">Хэрэгтэй хугацаа</span>
                          <span className="text-[#F3F4F6] font-mono tabular-nums">
                            {order.targetDate || 'Тохиролцоно'}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-[#A1A6B3] space-y-1.5 pt-2 border-t border-[#272A34]">
                        {order.items.map((it, idx) => (
                          <div key={`${it.sku}-${idx}`} className="flex flex-wrap justify-between gap-2">
                            <div>
                              <span className="text-[#F3F4F6] font-medium">{it.name}</span>
                              <span className="text-[#A1A6B3]">
                                {' '}
                                ({it.color} · {it.customization})
                              </span>
                              <p className="font-mono text-[11px] text-[#A1A6B3] tabular-nums">
                                {formatSizeBreakdownText(it.sizeBreakdown)} = {it.totalQty} ш
                              </p>
                            </div>
                            <span className="font-mono text-[#F3F4F6] tabular-nums">
                              {formatMnt(it.lineTotal, storeConfig.currency)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.adminNote && (
                        <div className="rounded-xl bg-[#111319] border border-[#272A34] p-2.5 text-xs">
                          <span className="text-[#38BDF8] font-medium">Студийн тэмдэглэл: </span>
                          <span className="text-[#F3F4F6]">{order.adminNote}</span>
                        </div>
                      )}

                      {Array.isArray(order.progressImages) && order.progressImages.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-mono text-[#38BDF8]">
                            Үйлдвэрлэлийн явцын зураг ({order.progressImages.length})
                          </p>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                            {order.progressImages.map((src, pIdx) => (
                              <button
                                key={`${src.slice(0, 20)}-${pIdx}`}
                                type="button"
                                onClick={() => setLightboxSrc(src)}
                                className="aspect-square rounded-xl overflow-hidden bg-[#111319] border border-[#272A34] hover:border-[#38BDF8] transition-colors cursor-pointer"
                                aria-label={`Явцын зураг ${pIdx + 1} томруулж харах`}
                              >
                                <img
                                  src={src}
                                  alt={`Явцын зураг ${pIdx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxSrc(null);
          }}
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="relative max-w-3xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxSrc(null)}
              aria-label="Зураг хаах"
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#111319] border border-[#272A34] text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxSrc}
              alt="Үйлдвэрлэлийн явцын томруулсан зураг"
              referrerPolicy="no-referrer"
              className="max-h-[85vh] max-w-full rounded-2xl border border-[#272A34] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
