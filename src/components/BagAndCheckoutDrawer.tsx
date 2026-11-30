import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  MONGOLIA_LOCATIONS,
  MONGOLIAN_BANKS,
  OTHER_BANK_OPTION,
} from '../data/mongoliaLocations';
import { submitBankTransferOrder } from '../lib/firestoreService';
import {
  buildTransferMemo,
  formatMnt,
  generateOrderNumber,
  isNoSizeKey,
  isValidEmail,
  isValidMongolianPhone,
  sanitizePhoneInput,
} from '../utils/storeLogic';
import type { Order } from '../types/store';

type DrawerStep = 'bag' | 'checkout' | 'receipt';

export function BagAndCheckoutDrawer() {
  const {
    isBagOpen,
    setIsBagOpen,
    cart,
    products,
    storeConfig,
    appliedPromo,
    bagTotals,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    applyPromoCode,
    removePromoCode,
    user,
    recordSessionOrder,
    setIsTrackingOpen,
    showToast,
  } = useStore();

  const [step, setStep] = useState<DrawerStep>('bag');

  // Bag-only promo input state
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Checkout form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState(MONGOLIA_LOCATIONS[0].name);
  const [district, setDistrict] = useState('');
  const [khoroo, setKhoroo] = useState('');
  const [building, setBuilding] = useState('');
  const [apartment, setApartment] = useState('');
  const [extraNote, setExtraNote] = useState('');
  const [senderBank, setSenderBank] = useState<string>(MONGOLIAN_BANKS[0]);
  const [customBankName, setCustomBankName] = useState('');
  const [senderAccountName, setSenderAccountName] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [memoConfirmed, setMemoConfirmed] = useState(false);
  const [policyExpanded, setPolicyExpanded] = useState(false);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const selectedCityObj = useMemo(
    () => MONGOLIA_LOCATIONS.find((c) => c.name === city) || MONGOLIA_LOCATIONS[0],
    [city]
  );

  const selectedDistrictObj = useMemo(
    () => selectedCityObj.districts.find((d) => d.name === district) || null,
    [selectedCityObj, district]
  );

  const suggestedMemo = useMemo(() => buildTransferMemo(fullName, phone), [fullName, phone]);

  if (!isBagOpen) return null;

  const closeDrawer = () => {
    setIsBagOpen(false);
    if (step === 'receipt') {
      setStep('bag');
      setCompletedOrder(null);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback({ ok: res.valid, msg: res.message });
    if (res.valid) {
      setPromoInput('');
    }
  };

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    setDistrict('');
    setKhoroo('');
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    setKhoroo('');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError('Таны сагс хоосон байна.');
      return;
    }
    if (!fullName.trim()) {
      setFormError('Овог нэрээ заавал оруулна уу.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Хүчинтэй и-мэйл хаяг оруулна уу.');
      return;
    }
    if (!isValidMongolianPhone(phone)) {
      setFormError('Утасны дугаар яг 8 оронтой тоо байх ёстой.');
      return;
    }
    if (!city || !district || !khoroo) {
      setFormError('Хот/Аймаг, Дүүрэг/Сум болон Хороо/Багаа бүрэн сонгоно уу.');
      return;
    }
    if (!building.trim() || !apartment.trim()) {
      setFormError('Байр болон тоотоо заавал оруулна уу.');
      return;
    }
    const finalBank =
      senderBank === OTHER_BANK_OPTION ? customBankName.trim() : senderBank;
    if (!finalBank) {
      setFormError('Шилжүүлсэн банк эсвэл цахим хэтэвчний нэрийг оруулна уу.');
      return;
    }
    if (!senderAccountName.trim()) {
      setFormError('Шилжүүлэгчийн данс эзэмшигчийн нэрийг оруулна уу.');
      return;
    }
    if (!memoConfirmed) {
      setFormError(
        'Гүйлгээний утга дээр нэр болон утасны дугаараа бичсэнээ баталгаажуулна уу.'
      );
      return;
    }

    for (const item of cart) {
      const liveProd = products.find((p) => p.id === item.productId);
      if (liveProd) {
        const available = liveProd.sizeStock?.[item.size] ?? 0;
        if (item.quantity > available) {
          const label = isNoSizeKey(item.size) ? item.name : `${item.name} (${item.size})`;
          setFormError(
            `${label} барааны үлдэгдэл ${available} ширхэг болсон байна. Сагсаа шалгана уу.`
          );
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const orderNumber = generateOrderNumber();
      const verifiedUid = user && user.emailVerified ? user.uid : '';
      const created = await submitBankTransferOrder({
        orderNumber,
        userId: verifiedUid,
        customerName: fullName.trim(),
        customerEmail: email.trim(),
        customerPhone: phone,
        address: {
          city,
          district,
          khoroo,
          building: building.trim(),
          apartment: apartment.trim(),
          extraNote: extraNote.trim(),
        },
        senderBank: finalBank,
        senderAccountName: senderAccountName.trim(),
        transferMemo: suggestedMemo,
        transferNote: transferNote.trim(),
        items: cart.map((c) => ({
          productId: c.productId,
          sku: c.sku,
          name: c.name,
          category: c.category,
          size: c.size,
          unitPrice: c.unitPrice,
          quantity: c.quantity,
        })),
        subtotal: bagTotals.subtotal,
        shippingFee: bagTotals.shippingFee,
        discountAmount: bagTotals.discountAmount,
        promoCode: appliedPromo?.code || '',
        totalAmount: bagTotals.total,
      });

      recordSessionOrder(created);
      clearCart();
      setCompletedOrder(created);
      setStep('receipt');
      showToast(`Захиалга ${created.orderNumber} амжилттай бүртгэгдлээ!`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Захиалга илгээхэд алдаа гарлаа.';
      setFormError(`Захиалга хадгалахад алдаа гарлаа: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сагс ба Захиалга"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={closeDrawer}
    >
      <div
        className="w-full max-w-lg bg-[#090A0E] border-l border-[#272A34] h-full flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#272A34] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                aria-label="Сагс руу буцах"
                onClick={() => {
                  setStep('bag');
                  setFormError(null);
                }}
                className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] border border-[#272A34] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">
              {step === 'bag'
                ? 'Таны сагс'
                : step === 'checkout'
                ? 'Дансаар захиалга өгөх'
                : 'Захиалгын баримт'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Сагс хаах"
            onClick={closeDrawer}
            className="p-2 text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP 1: BAG VIEW (Includes Promo Code Entry STRICTLY Here) */}
        {step === 'bag' && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <ShoppingBag className="w-10 h-10 text-[#A1A1AA]/50 mx-auto" />
                  <p className="text-base font-medium text-[#F4F4F6]">Таны сагс хоосон байна</p>
                  <p className="text-sm text-[#A1A1AA]">
                    Цуглуулгаас таалагдсан загвараа сонгоод нэмээрэй.
                  </p>
                </div>
              ) : (
                <>
                  {/* Free shipping threshold indicator */}
                  <div className="bg-[#111319] border border-[#272A34] p-3.5 text-xs">
                    {bagTotals.remainingForFreeShipping > 0 ? (
                      <p className="text-[#A1A1AA]">
                        Үнэгүй хүргэлт авахад{' '}
                        <span className="font-mono font-semibold text-[#F4F4F6] tabular-nums">
                          {formatMnt(
                            bagTotals.remainingForFreeShipping,
                            storeConfig.currency
                          )}
                        </span>{' '}
                        дутуу байна.
                      </p>
                    ) : (
                      <p className="text-emerald-400 font-medium">
                        Таны захиалга үнэгүй хүргэлтийн болзлыг хангалаа.
                      </p>
                    )}
                  </div>

                  {/* Line Items */}
                  <div className="divide-y divide-[#272A34]">
                    {cart.map((item) => {
                      const liveProd = products.find((p) => p.id === item.productId);
                      const maxStock = liveProd?.sizeStock?.[item.size] ?? 99;
                      return (
                        <div
                          key={`${item.productId}-${item.size}`}
                          className="py-4 flex gap-4"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-20 h-24 object-cover bg-[#111319] border border-[#272A34] shrink-0"
                          />
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium text-[#F4F4F6] leading-snug">
                                  {item.name}
                                </p>
                                <button
                                  type="button"
                                  aria-label={
                                    isNoSizeKey(item.size)
                                      ? `${item.name} сагснаас устгах`
                                      : `${item.name} (${item.size}) сагснаас устгах`
                                  }
                                  onClick={() => removeFromCart(item.productId, item.size)}
                                  className="text-[#A1A1AA] hover:text-red-400 p-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <p className="text-xs text-[#A1A1AA] font-mono mt-1 tabular-nums">
                                {isNoSizeKey(item.size)
                                  ? `Үлдэгдэл: ${maxStock} ш`
                                  : `Хэмжээ: ${item.size} · Үлдэгдэл: ${maxStock} ш`}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-2">
                              <div className="inline-flex items-center border border-[#272A34] bg-[#111319]">
                                <button
                                  type="button"
                                  aria-label="Тоо ширхэг хасах"
                                  onClick={() =>
                                    updateCartQuantity(
                                      item.productId,
                                      item.size,
                                      item.quantity - 1
                                    )
                                  }
                                  className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-3 text-xs font-mono tabular-nums text-[#F4F4F6]">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Тоо ширхэг нэмэх"
                                  disabled={item.quantity >= maxStock}
                                  onClick={() =>
                                    updateCartQuantity(
                                      item.productId,
                                      item.size,
                                      item.quantity + 1
                                    )
                                  }
                                  className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] disabled:text-[#A1A1AA]/35 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <span className="font-mono text-sm font-medium text-[#F4F4F6] tabular-nums">
                                {formatMnt(
                                  item.unitPrice * item.quantity,
                                  storeConfig.currency
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Promo Code Controls (STRICTLY BAG VIEW ONLY) */}
                  <div className="pt-4 border-t border-[#272A34] space-y-2.5">
                    <label
                      htmlFor="bag-promo-input"
                      className="flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]"
                    >
                      <Tag className="w-3.5 h-3.5 text-[#A1A1AA]" />
                      <span>Промо код (Хөнгөлөлтийн код)</span>
                    </label>

                    {appliedPromo ? (
                      <div className="flex items-center justify-between bg-emerald-950/30 border border-emerald-500/30 px-3.5 py-2.5 text-xs">
                        <div>
                          <span className="font-mono font-semibold text-emerald-300">
                            {appliedPromo.code}
                          </span>
                          <span className="text-[#A1A1AA] ml-2">
                            (-{formatMnt(bagTotals.discountAmount, storeConfig.currency)})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removePromoCode();
                            setPromoFeedback(null);
                          }}
                          className="text-[#A1A1AA] hover:text-[#F4F4F6] underline cursor-pointer"
                        >
                          Арилгах
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyPromo} className="flex gap-2">
                        <input
                          id="bag-promo-input"
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          placeholder="Жишээ: ARVISQUE10"
                          className="flex-1 bg-[#111319] border border-[#272A34] px-3 py-2 text-xs font-mono text-[#F4F4F6] placeholder:text-[#A1A1AA]/60 focus:outline-none focus:border-[#F4F4F6]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          Хэрэглэх
                        </button>
                      </form>
                    )}

                    {promoFeedback && (
                      <p
                        className={`text-xs ${
                          promoFeedback.ok ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {promoFeedback.msg}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#272A34] bg-[#111319] space-y-4 shrink-0">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-[#A1A1AA]">
                    <span>Барааны дүн</span>
                    <span className="font-mono tabular-nums text-[#F4F4F6]">
                      {formatMnt(bagTotals.subtotal, storeConfig.currency)}
                    </span>
                  </div>
                  {bagTotals.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Хөнгөлөлт ({appliedPromo?.code})</span>
                      <span className="font-mono tabular-nums">
                        -{formatMnt(bagTotals.discountAmount, storeConfig.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#A1A1AA]">
                    <span>Хүргэлт</span>
                    <span className="font-mono tabular-nums text-[#F4F4F6]">
                      {bagTotals.shippingFee === 0
                        ? 'Үнэгүй'
                        : formatMnt(bagTotals.shippingFee, storeConfig.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#F4F4F6] pt-2 border-t border-[#272A34]">
                    <span>Нийт төлөх</span>
                    <span className="font-mono tabular-nums">
                      {formatMnt(bagTotals.total, storeConfig.currency)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setStep('checkout');
                  }}
                  className="w-full py-3.5 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Захиалга баталгаажуулах (Нэвтрэхгүйгээр)
                </button>
              </div>
            )}
          </>
        )}

        {/* STEP 2: GUEST BANK-TRANSFER CHECKOUT (NO PROMO CODE INPUT HERE) */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitOrder} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Live Receiving Bank Info Card */}
            <div className="bg-[#111319] border border-[#272A34] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[#A1A1AA]">
                  Шилжүүлэх данс · {storeConfig.bankName}
                </span>
                <span className="font-mono text-sm font-semibold text-[#F4F4F6] tabular-nums">
                  {formatMnt(bagTotals.total, storeConfig.currency)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#272A34]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A1A1AA]">
                    Данс:{' '}
                    <strong className="font-mono text-[#F4F4F6] tabular-nums">
                      {storeConfig.bankAccountNumber}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('bankAcc', storeConfig.bankAccountNumber)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#272A34] hover:border-[#F4F4F6] text-[#F4F4F6] cursor-pointer"
                  >
                    {copiedKey === 'bankAcc' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === 'bankAcc' ? 'Хуулсан' : 'Хуулах'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A1A1AA]">
                    Хүлээн авагч:{' '}
                    <strong className="text-[#F4F4F6]">{storeConfig.bankAccountHolder}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('holder', storeConfig.bankAccountHolder)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#272A34] hover:border-[#F4F4F6] text-[#F4F4F6] cursor-pointer"
                  >
                    {copiedKey === 'holder' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === 'holder' ? 'Хуулсан' : 'Хуулах'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A1A1AA]">
                    Төлөх дүн:{' '}
                    <strong className="font-mono text-[#F4F4F6] tabular-nums">
                      {bagTotals.total}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('amt', String(bagTotals.total))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#272A34] hover:border-[#F4F4F6] text-[#F4F4F6] cursor-pointer"
                  >
                    {copiedKey === 'amt' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === 'amt' ? 'Хуулсан' : 'Хуулах'}</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Mandatory Transfer Memo */}
              <div className="bg-[#090A0E] border border-[#272A34] p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#A1A1AA]">Гүйлгээний утга (Заавал бичнэ)</p>
                  <p
                    data-testid="suggested-transfer-memo"
                    className="font-mono text-xs font-semibold text-[#F4F4F6] truncate mt-0.5"
                  >
                    {suggestedMemo}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText('memo', suggestedMemo)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#F4F4F6] hover:bg-white text-[#090A0E] font-semibold shrink-0 cursor-pointer"
                >
                  {copiedKey === 'memo' ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedKey === 'memo' ? 'Хуулсан' : 'Утга хуулах'}</span>
                </button>
              </div>

              <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                {storeConfig.transferInstructions}
              </p>
            </div>

            {user?.emailVerified && (
              <p className="text-xs text-emerald-400 bg-emerald-950/30 border border-emerald-500/20 px-3 py-2">
                {user.email} хаягаар нэвтэрсэн тул захиалга таны бүртгэлд автоматаар холбогдоно.
              </p>
            )}

            {/* Customer Contact Fields */}
            <div className="space-y-3.5">
              <h3 className="text-xs font-mono text-[#A1A1AA]">1. Захиалагчийн мэдээлэл</h3>

              <div>
                <label htmlFor="co-name" className="block text-xs text-[#A1A1AA] mb-1">
                  Овог нэр *
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Жишээ: Бат-Эрдэнэ Болд"
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="co-phone" className="block text-xs text-[#A1A1AA] mb-1">
                    Утасны дугаар (8 орон) *
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                    placeholder="88114090"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm font-mono tabular-nums text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                  />
                </div>

                <div>
                  <label htmlFor="co-email" className="block text-xs text-[#A1A1AA] mb-1">
                    И-мэйл хаяг *
                  </label>
                  <input
                    id="co-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                  />
                </div>
              </div>
            </div>

            {/* Structured Mongolia Delivery Address */}
            <div className="space-y-3.5 pt-3 border-t border-[#272A34]">
              <h3 className="text-xs font-mono text-[#A1A1AA]">
                2. Хүргэлтийн хаяг (Монгол Улс)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="co-city" className="block text-xs text-[#A1A1AA] mb-1">
                    Хот / Аймаг *
                  </label>
                  <select
                    id="co-city"
                    required
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full bg-[#111319] border border-[#272A34] px-2.5 py-2.5 text-xs text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                  >
                    {MONGOLIA_LOCATIONS.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="co-district" className="block text-xs text-[#A1A1AA] mb-1">
                    Дүүрэг / Сум *
                  </label>
                  <select
                    id="co-district"
                    required
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="w-full bg-[#111319] border border-[#272A34] px-2.5 py-2.5 text-xs text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                  >
                    <option value="">Сонгох...</option>
                    {selectedCityObj.districts.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="co-khoroo" className="block text-xs text-[#A1A1AA] mb-1">
                    Хороо / Баг *
                  </label>
                  <select
                    id="co-khoroo"
                    required
                    disabled={!selectedDistrictObj}
                    value={khoroo}
                    onChange={(e) => setKhoroo(e.target.value)}
                    className="w-full bg-[#111319] border border-[#272A34] px-2.5 py-2.5 text-xs text-[#F4F4F6] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus:border-[#F4F4F6]"
                  >
                    <option value="">Сонгох...</option>
                    {(selectedDistrictObj?.subUnits || []).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="co-building" className="block text-xs text-[#A1A1AA] mb-1">
                    Байр *
                  </label>
                  <input
                    id="co-building"
                    type="text"
                    required
                    value={building}
                    onChange={(e) => setBuilding(e.target.value)}
                    placeholder="Жишээ: 15-р байр / Хотхон"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                  />
                </div>
                <div>
                  <label htmlFor="co-apt" className="block text-xs text-[#A1A1AA] mb-1">
                    Тоот *
                  </label>
                  <input
                    id="co-apt"
                    type="text"
                    required
                    value={apartment}
                    onChange={(e) => setApartment(e.target.value)}
                    placeholder="Жишээ: 402 тоот / Орцны код"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="co-extra" className="block text-xs text-[#A1A1AA] mb-1">
                  Нэмэлт мэдээлэл (Заавал биш)
                </label>
                <input
                  id="co-extra"
                  type="text"
                  value={extraNote}
                  onChange={(e) => setExtraNote(e.target.value)}
                  placeholder="Жишээ: 18:00 цагаас хойш хүргүүлнэ, эсвэл аймгийн унааны нэр"
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                />
              </div>
            </div>

            {/* Sender Bank Details */}
            <div className="space-y-3.5 pt-3 border-t border-[#272A34]">
              <h3 className="text-xs font-mono text-[#A1A1AA]">3. Шилжүүлгийн мэдээлэл</h3>

              <div>
                <label htmlFor="co-bank" className="block text-xs text-[#A1A1AA] mb-1">
                  Шилжүүлсэн банк *
                </label>
                <select
                  id="co-bank"
                  value={senderBank}
                  onChange={(e) => setSenderBank(e.target.value)}
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                >
                  {MONGOLIAN_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>

              {senderBank === OTHER_BANK_OPTION && (
                <div>
                  <label htmlFor="co-custom-bank" className="block text-xs text-[#A1A1AA] mb-1">
                    Бусад банк / Цахим хэтэвчний нэр *
                  </label>
                  <input
                    id="co-custom-bank"
                    type="text"
                    required
                    value={customBankName}
                    onChange={(e) => setCustomBankName(e.target.value)}
                    placeholder="Жишээ: SocialPay, MonPay, QPay"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="co-sender-name" className="block text-xs text-[#A1A1AA] mb-1">
                  Шилжүүлэгчийн данс эзэмшигчийн нэр *
                </label>
                <input
                  id="co-sender-name"
                  type="text"
                  required
                  value={senderAccountName}
                  onChange={(e) => setSenderAccountName(e.target.value)}
                  placeholder="Төлбөр шилжүүлсэн дансны эзэмшигч"
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                />
              </div>

              <div>
                <label htmlFor="co-transfer-note" className="block text-xs text-[#A1A1AA] mb-1">
                  Гүйлгээний нэмэлт тайлбар (Заавал биш)
                </label>
                <input
                  id="co-transfer-note"
                  type="text"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Нэмэлт тэмдэглэл..."
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
                />
              </div>
            </div>

            {/* Expandable Return Policy Summary */}
            <div className="border border-[#272A34] bg-[#111319]">
              <button
                type="button"
                aria-expanded={policyExpanded}
                onClick={() => setPolicyExpanded((p) => !p)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
              >
                <span>Буцаалт болон солилцооны нөхцөл харах</span>
                {policyExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {policyExpanded && (
                <p className="px-3.5 pb-3 text-xs text-[#A1A1AA] leading-relaxed border-t border-[#272A34] pt-2.5">
                  {storeConfig.copy.policy_body ||
                    'Хүлээн авснаас хойш 72 цагийн дотор шошго бүрэн бүтэн, өмсөж хэрэглээгүй нөхцөлд хэмжээ солиулах боломжтой.'}
                </p>
              )}
            </div>

            {/* Mandatory Transfer Memo Checkbox */}
            <label className="flex items-start gap-3 text-xs text-[#A1A1AA] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={memoConfirmed}
                onChange={(e) => setMemoConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#F4F4F6] w-4 h-4 shrink-0"
              />
              <span className="leading-relaxed">
                Би гүйлгээний утга дээр өөрийн{' '}
                <strong className="text-[#F4F4F6]">нэр болон 8 оронтой утасны дугаараа</strong> (
                <span className="font-mono text-[#F4F4F6]">{suggestedMemo}</span>) бичиж
                шилжүүлснээ баталгаажуулж байна. *
              </span>
            </label>

            {formError && (
              <div
                role="alert"
                className="p-3 bg-red-950/60 border border-red-500/40 text-xs text-red-200"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-[#F4F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-sm font-semibold transition-colors cursor-pointer"
            >
              {submitting
                ? 'Захиалга илгээж байна...'
                : `Захиалга илгээх (${formatMnt(bagTotals.total, storeConfig.currency)})`}
            </button>
          </form>
        )}

        {/* STEP 3: ORDER RECEIPT */}
        {step === 'receipt' && completedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
            <div className="bg-emerald-950/30 border border-emerald-500/30 p-5 space-y-2">
              <p className="text-xs font-mono text-emerald-400">Захиалга амжилттай бүртгэгдлээ</p>
              <p
                data-testid="receipt-order-number"
                className="font-mono text-2xl font-bold text-[#F4F4F6]"
              >
                {completedOrder.orderNumber}
              </p>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Манай баг таны шилжүүлгийг шалгаад баталгаажуулангуут хүргэлтэд гаргах болно.
              </p>
            </div>

            <div className="bg-[#111319] border border-[#272A34] p-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Захиалагч</span>
                <span className="text-[#F4F4F6] font-medium">{completedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Утас</span>
                <span className="font-mono text-[#F4F4F6] tabular-nums">
                  {completedOrder.customerPhone}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Шилжүүлсэн банк</span>
                <span className="text-[#F4F4F6]">{completedOrder.senderBank}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Гүйлгээний утга</span>
                <span className="font-mono text-[#F4F4F6]">{completedOrder.transferMemo}</span>
              </div>
              {completedOrder.promoCode && (
                <div className="flex justify-between text-emerald-400">
                  <span>Промо код ({completedOrder.promoCode})</span>
                  <span className="font-mono tabular-nums">
                    -{formatMnt(completedOrder.discountAmount, storeConfig.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#272A34] text-sm font-semibold">
                <span className="text-[#F4F4F6]">Нийт дүн</span>
                <span className="font-mono text-[#F4F4F6] tabular-nums">
                  {formatMnt(completedOrder.totalAmount, storeConfig.currency)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  setIsTrackingOpen(true);
                }}
                className="w-full py-3 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-sm font-semibold transition-colors cursor-pointer"
              >
                Захиалга хянах руу орох
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                className="w-full py-2.5 border border-[#272A34] hover:border-[#F4F4F6] text-[#F4F4F6] text-sm font-medium transition-colors cursor-pointer"
              >
                Дэлгүүр рүү буцах
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
