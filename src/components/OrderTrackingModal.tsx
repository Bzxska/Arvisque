import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Layers, LogIn, MessageCircle, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BULK_OCCASION_META } from '../data/defaults';
import { fetchUserBulkOrders, lookupOrderStatusByCode } from '../lib/firestoreService';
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
    sessionBulkOrders,
    user,
    signInWithGoogle,
    storeConfig,
  } = useStore();

  const [codeInput, setCodeInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<OrderTrackingSnapshot | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [queryFilter, setQueryFilter] = useState('');
  const [accountOrders, setAccountOrders] = useState<BulkOrder[]>([]);
  const [loadingAccount, setLoadingAccount] = useState(false);

  useEffect(() => {
    if (!isTrackingOpen) return;
    if (!user || !user.emailVerified) {
      setAccountOrders([]);
      return;
    }
    let active = true;
    setLoadingAccount(true);
    fetchUserBulkOrders(user.uid)
      .then((list) => {
        if (active) setAccountOrders(list);
      })
      .catch(() => {
        if (active) setAccountOrders([]);
      })
      .finally(() => {
        if (active) setLoadingAccount(false);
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
      const codeMatch = o.orderNumber.toLowerCase().includes(q);
      const orgMatch = o.organizationName.toLowerCase().includes(q);
      return Boolean(phoneMatch || codeMatch || orgMatch);
    });
  }, [combinedOrders, queryFilter]);

  if (!isTrackingOpen) return null;

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleLookupOrderCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = codeInput.trim().toUpperCase();
    if (!clean) {
      setLookupError('Захиалгын кодоо оруулна уу (Жишээ: ARV-261222-X4K9).');
      setLookupResult(null);
      return;
    }
    setLookupLoading(true);
    setLookupError(null);
    try {
      const found = await lookupOrderStatusByCode(clean);
      if (!found) {
        setLookupResult(null);
        setLookupError(`"${clean}" кодтой захиалга олдсонгүй. Кодоо зөв бичсэн эсэхээ шалгана уу.`);
      } else {
        setLookupResult(found);
      }
    } catch {
      setLookupResult(null);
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
        className="w-full max-w-2xl bg-[#111319] border border-[#272A34] max-h-[90vh] flex flex-col"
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
            className="p-1.5 text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Primary Cross-Device Order Code Lookup */}
          <div className="bg-[#090A0E] border border-[#272A34] p-4 sm:p-5 space-y-3.5">
            <div className="space-y-1">
              <p className="text-xs font-mono uppercase tracking-wider text-[#38BDF8]">
                Захиалгын кодоор шууд шалгах
              </p>
              <p className="text-xs text-[#A1A6B3]">
                Ямар ч утас, компьютерээс өөрийн захиалгын дугаараа (жишээ: ARV-261222-X4K9) оруулж үйлдвэрлэлийн явцаа харна уу.
              </p>
            </div>

            <form onSubmit={handleLookupOrderCode} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A1A6B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="ARV-261222-XXXX"
                  aria-label="Захиалгын код оруулах"
                  className="w-full bg-[#111319] border border-[#272A34] pl-9 pr-3 py-2.5 text-sm font-mono uppercase text-[#F3F4F6] placeholder:text-[#A1A6B3]/55 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-5 py-2.5 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {lookupLoading ? 'Шалгаж байна...' : 'Шалгах'}
              </button>
            </form>

            {lookupError && (
              <p className="text-xs text-amber-400">{lookupError}</p>
            )}

            {lookupResult && (() => {
              const statusInfo =
                BULK_ORDER_STATUS_META[lookupResult.status] || BULK_ORDER_STATUS_META.quote_requested;
              return (
                <div className="bg-[#111319] border border-[#2E90FA]/60 p-4 space-y-3.5 mt-2">
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#272A34]">
                    <div>
                      <p className="text-sm font-semibold text-[#F3F4F6]">
                        {lookupResult.organizationName}
                      </p>
                      <p className="text-xs font-mono text-[#A1A6B3] mt-0.5">
                        {lookupResult.orderNumber} · {BULK_OCCASION_META[lookupResult.occasion]?.shortLabel} ·{' '}
                        <span className={`font-semibold ${statusInfo.colorClass}`}>
                          {statusInfo.label}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums">
                        {formatMnt(lookupResult.totalAmount, storeConfig.currency)}
                      </p>
                      <p className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                        {lookupResult.totalPieces} ширхэг
                      </p>
                    </div>
                  </div>

                  {renderPipelineBar(lookupResult.status)}

                  <div className="text-xs text-[#A1A6B3] space-y-1">
                    {lookupResult.itemsSummary.map((line, i) => (
                      <p key={i} className="text-[#F3F4F6]">
                        · {line}
                      </p>
                    ))}
                    {lookupResult.targetDate && (
                      <p className="font-mono text-[11px] text-[#A1A6B3] pt-1 tabular-nums">
                        Хэрэгтэй хугацаа: {lookupResult.targetDate}
                      </p>
                    )}
                  </div>

                  {lookupResult.adminNote && (
                    <div className="bg-[#090A0E] border border-[#272A34] p-2.5 text-xs">
                      <span className="text-[#38BDF8] font-medium">Студийн тэмдэглэл: </span>
                      <span className="text-[#F3F4F6]">{lookupResult.adminNote}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(lookupResult.orderNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-xs text-[#F3F4F6] cursor-pointer"
                    >
                      {copiedCode === lookupResult.orderNumber ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Хуулсан</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>Код хуулах</span>
                        </>
                      )}
                    </button>
                    {storeConfig.instagramUrl && (
                      <a
                        href={storeConfig.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2E90FA] hover:bg-[#38BDF8] text-white text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Чатаар холбогдох</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Local Session & Google Account History */}
          <div className="space-y-3 pt-2 border-t border-[#272A34]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-xs font-mono uppercase tracking-wider text-[#A1A6B3]">
                Таны захиалгын түүх
              </p>

              {!user && (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6] text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Google-ээр нэвтрэх (Түүх)</span>
                </button>
              )}
            </div>

            {user && (
              <p className="text-xs text-[#A1A6B3]">
                Нэвтэрсэн бүртгэл: <span className="text-[#F3F4F6]">{user.email}</span>
                {loadingAccount && ' — Ачаалж байна...'}
              </p>
            )}

            {combinedOrders.length > 1 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#A1A6B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={queryFilter}
                  onChange={(e) => setQueryFilter(e.target.value)}
                  placeholder="Түүх дотроос утас, код эсвэл байгууллагаар шүүх..."
                  aria-label="Түүх шүүх"
                  className="w-full bg-[#090A0E] border border-[#272A34] pl-9 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            )}

            {filteredOrders.length === 0 ? (
              <div className="py-8 text-center bg-[#090A0E] border border-[#272A34] p-5 space-y-1.5">
                <p className="text-xs font-medium text-[#F3F4F6]">
                  Энэ хөтөч дээр хадгалагдсан захиалга алга
                </p>
                <p className="text-xs text-[#A1A6B3] max-w-md mx-auto">
                  Дээрх хэсэгт захиалгын кодоо (ARV-...) оруулан ямар ч төхөөрөмжөөс шалгах боломжтой.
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
                      className="bg-[#090A0E] border border-[#272A34] p-4 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#272A34]">
                        <div>
                          <p className="text-sm font-semibold text-[#F3F4F6]">
                            {order.organizationName}
                          </p>
                          <p className="text-xs font-mono text-[#A1A6B3] mt-0.5">
                            {order.orderNumber} · {BULK_OCCASION_META[order.occasion]?.shortLabel} ·{' '}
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
                        <div className="bg-[#111319] border border-[#272A34] p-2.5 text-xs">
                          <span className="text-[#38BDF8] font-medium">Студийн тэмдэглэл: </span>
                          <span className="text-[#F3F4F6]">{order.adminNote}</span>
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
    </div>
  );
}
