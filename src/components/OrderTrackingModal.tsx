import React, { useEffect, useMemo, useState } from 'react';
import { LogIn, Package, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { fetchUserOrders } from '../lib/firestoreService';
import { formatMnt, isNoSizeKey, sanitizePhoneInput } from '../utils/storeLogic';
import type { Order, OrderStatus } from '../types/store';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string }
> = {
  pending_verification: {
    label: 'Төлбөр шалгаж байна',
    colorClass: 'text-amber-400',
  },
  verified: {
    label: 'Төлбөр баталгаажсан',
    colorClass: 'text-emerald-400',
  },
  shipped: {
    label: 'Хүргэлтэд гарсан',
    colorClass: 'text-sky-400',
  },
  cancelled: {
    label: 'Цуцлагдсан',
    colorClass: 'text-red-400',
  },
};

export function OrderTrackingModal() {
  const {
    isTrackingOpen,
    setIsTrackingOpen,
    sessionOrders,
    user,
    signInWithGoogle,
    storeConfig,
  } = useStore();

  const [phoneFilter, setPhoneFilter] = useState('');
  const [accountOrders, setAccountOrders] = useState<Order[]>([]);
  const [loadingAccount, setLoadingAccount] = useState(false);

  useEffect(() => {
    if (!isTrackingOpen) return;
    if (!user || !user.emailVerified) {
      setAccountOrders([]);
      return;
    }
    let active = true;
    setLoadingAccount(true);
    fetchUserOrders(user.uid)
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
    const map = new Map<string, Order>();
    for (const o of accountOrders) map.set(o.id, o);
    for (const o of sessionOrders) {
      if (!map.has(o.id)) map.set(o.id, o);
    }
    return Array.from(map.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    );
  }, [accountOrders, sessionOrders]);

  const filteredOrders = useMemo(() => {
    const digits = sanitizePhoneInput(phoneFilter);
    if (!digits) return combinedOrders;
    return combinedOrders.filter((o) =>
      sanitizePhoneInput(o.customerPhone).includes(digits)
    );
  }, [combinedOrders, phoneFilter]);

  if (!isTrackingOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tracking-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={() => setIsTrackingOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-[#111319] border border-[#272A34] max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#272A34] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-[#A1A1AA]" />
            <h2 id="tracking-title" className="font-display text-lg font-semibold text-[#F4F4F6]">
              Захиалга хянах
            </h2>
          </div>
          <button
            type="button"
            aria-label="Захиалга хянах цонх хаах"
            onClick={() => setIsTrackingOpen(false)}
            className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Phone Filter + Optional Google Sign-In */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                value={phoneFilter}
                onChange={(e) => setPhoneFilter(sanitizePhoneInput(e.target.value))}
                placeholder="Утасны дугаараар шүүх (8 орон)..."
                aria-label="Утасны дугаараар захиалга шүүх"
                className="w-full bg-[#090A0E] border border-[#272A34] pl-9 pr-3 py-2 text-sm font-mono text-[#F4F4F6] placeholder:text-[#A1A1AA]/60 focus:outline-none focus:border-[#F4F4F6]"
              />
            </div>

            {!user && (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Google-ээр нэвтрэх (Өмнөх захиалга)</span>
              </button>
            )}
          </div>

          {user && (
            <p className="text-xs text-[#A1A1AA]">
              Нэвтэрсэн бүртгэл: <span className="text-[#F4F4F6]">{user.email}</span>
              {loadingAccount && ' — Ачаалж байна...'}
            </p>
          )}

          {filteredOrders.length === 0 ? (
            <div className="py-12 text-center bg-[#090A0E] border border-[#272A34] p-6 space-y-2">
              <p className="text-sm font-medium text-[#F4F4F6]">Захиалга олдсонгүй</p>
              <p className="text-xs text-[#A1A1AA] max-w-md mx-auto">
                Энэ хөтөч дээр сая хийсэн зочны захиалгууд энд харагдана. Өмнө нь бүртгэлтэйгээр
                захиалсан бол Google хаягаараа нэвтэрч түүхээ шалгана уу.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const statusInfo =
                  ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending_verification;
                const totalUnits = order.items.reduce((s, i) => s + i.quantity, 0);
                return (
                  <div
                    key={order.id}
                    className="bg-[#090A0E] border border-[#272A34] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#272A34]">
                      <div>
                        <span className="font-mono text-sm font-semibold text-[#F4F4F6]">
                          {order.orderNumber}
                        </span>
                        <span className="mx-2 text-[#272A34]">·</span>
                        <span className={`text-xs font-semibold ${statusInfo.colorClass}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#F4F4F6] tabular-nums">
                        {formatMnt(order.totalAmount, storeConfig.currency)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-[#A1A1AA]">
                      <div>
                        <span className="block text-[11px] text-[#A1A1AA]/70">Барааны тоо</span>
                        <span className="text-[#F4F4F6] font-mono tabular-nums">
                          {totalUnits} ширхэг
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#A1A1AA]/70">Утас</span>
                        <span className="text-[#F4F4F6] font-mono tabular-nums">
                          {order.customerPhone}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#A1A1AA]/70">Шилжүүлсэн банк</span>
                        <span className="text-[#F4F4F6]">{order.senderBank}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#A1A1AA]/70">Промо код</span>
                        <span className="text-[#F4F4F6] font-mono">
                          {order.promoCode
                            ? `${order.promoCode} (-${formatMnt(
                                order.discountAmount,
                                storeConfig.currency
                              )})`
                            : '—'}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-[#A1A1AA] space-y-1">
                      {order.items.map((it, idx) => (
                        <div key={`${it.sku}-${idx}`} className="flex justify-between">
                          <span>
                            {isNoSizeKey(it.size)
                              ? `${it.name} × ${it.quantity}`
                              : `${it.name} (${it.size}) × ${it.quantity}`}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatMnt(it.unitPrice * it.quantity, storeConfig.currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.adminNote && (
                      <div className="bg-[#111319] border border-[#272A34] p-2.5 text-xs">
                        <span className="text-[#A1A1AA]">Дэлгүүрийн тэмдэглэл: </span>
                        <span className="text-[#F4F4F6]">{order.adminNote}</span>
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
  );
}
