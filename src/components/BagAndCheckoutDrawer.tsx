import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BULK_OCCASION_META, DEFAULT_BULK_TIERS } from '../data/defaults';
import {
  MONGOLIA_LOCATIONS,
  MONGOLIAN_BANKS,
  OTHER_BANK_OPTION,
} from '../data/mongoliaLocations';
import { submitBulkOrder } from '../lib/firestoreService';
import {
  buildTransferMemo,
  computeEffectiveProductUnitPrice,
  formatMnt,
  generateOrderNumber,
  isNoSizeKey,
  isValidEmail,
  isValidMongolianPhone,
  sanitizePhoneInput,
} from '../utils/storeLogic';
import type { BulkOccasion, BulkOrder, BulkPaymentMode } from '../types/store';

type DrawerStep = 'sheet' | 'submit' | 'receipt';

const OCCASION_OPTIONS: BulkOccasion[] = [
  'graduation',
  'corporate',
  'club_team',
  'event',
  'hospitality',
  'other',
];

const PAYMENT_MODES: { id: BulkPaymentMode; title: string; subtitle: string }[] = [
  {
    id: 'quote_first',
    title: 'Үнийн санал & Дижитал жишиг авах',
    subtitle: 'Одоо төлбөр төлөхгүй. 24 цагийн дотор загвар, үнийн саналаа баталгаажуулна.',
  },
  {
    id: 'corporate_invoice',
    title: 'Байгууллагын нэхэмжлэх & НӨАТ авах',
    subtitle: 'Компани, сургуулийн албан ёсны нэхэмжлэхээр данснаас шилжүүлнэ.',
  },
  {
    id: 'deposit_transfer',
    title: '50% урьдчилгаа дансаар шилжүүлэх',
    subtitle: 'Урьдчилгаа шилжүүлснээр шууд үйлдвэрлэлийн дараалалд орно.',
  },
];

export function BagAndCheckoutDrawer() {
  const {
    isBagOpen,
    setIsBagOpen,
    bulkQuoteItems,
    bulkTotals,
    selectedOccasion,
    setSelectedOccasion,
    storeConfig,
    appliedPromo,
    updateBulkQuoteItemBreakdown,
    removeBulkQuoteItem,
    clearBulkQuote,
    applyPromoCode,
    removePromoCode,
    user,
    recordSessionBulkOrder,
    setIsTrackingOpen,
    showToast,
  } = useStore();

  const [step, setStep] = useState<DrawerStep>('sheet');

  // Promo input state (sheet view)
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Bulk Order Submission Form State
  const [organizationName, setOrganizationName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [designNotes, setDesignNotes] = useState('');
  const [designLink, setDesignLink] = useState('');

  const [city, setCity] = useState(MONGOLIA_LOCATIONS[0].name);
  const [district, setDistrict] = useState('');
  const [khoroo, setKhoroo] = useState('');
  const [building, setBuilding] = useState('');
  const [apartment, setApartment] = useState('');
  const [extraNote, setExtraNote] = useState('');

  const [paymentMode, setPaymentMode] = useState<BulkPaymentMode>('quote_first');
  const [senderBank, setSenderBank] = useState<string>(MONGOLIAN_BANKS[0]);
  const [customBankName, setCustomBankName] = useState('');
  const [senderAccountName, setSenderAccountName] = useState('');
  const [memoConfirmed, setMemoConfirmed] = useState(false);
  const [policyExpanded, setPolicyExpanded] = useState(false);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<BulkOrder | null>(null);

  const selectedCityObj = useMemo(
    () => MONGOLIA_LOCATIONS.find((c) => c.name === city) || MONGOLIA_LOCATIONS[0],
    [city]
  );

  const selectedDistrictObj = useMemo(
    () => selectedCityObj.districts.find((d) => d.name === district) || null,
    [selectedCityObj, district]
  );

  const suggestedMemo = useMemo(
    () => buildTransferMemo(organizationName || contactName, contactPhone),
    [organizationName, contactName, contactPhone]
  );

  const minMoq = storeConfig.defaultMoq ?? 15;
  const depositPct = storeConfig.depositPercent ?? 50;
  const tiers =
    storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
      ? storeConfig.bulkDiscountTiers
      : DEFAULT_BULK_TIERS;
  const maxDiscountPct = Math.max(0, ...tiers.map((t) => t.discountPercent));

  if (!isBagOpen) return null;

  const closeDrawer = () => {
    setIsBagOpen(false);
    if (step === 'receipt') {
      setStep('sheet');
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
    if (res.valid) setPromoInput('');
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

  const handleSubmitBulkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (bulkQuoteItems.length === 0 || bulkTotals.totalPieces < minMoq) {
      setFormError(`Бөөний захиалга дор хаяж ${minMoq} ширхэгээс эхэлнэ.`);
      return;
    }
    if (!organizationName.trim()) {
      setFormError('Байгууллага, сургууль эсвэл ангийн нэрээ оруулна уу.');
      return;
    }
    if (!contactName.trim()) {
      setFormError('Хариуцах хүний овог нэрийг оруулна уу.');
      return;
    }
    if (!isValidMongolianPhone(contactPhone)) {
      setFormError('Утасны дугаар яг 8 оронтой тоо байх ёстой.');
      return;
    }
    if (!isValidEmail(contactEmail)) {
      setFormError('Хүчинтэй и-мэйл хаяг оруулна уу.');
      return;
    }
    if (!city || !district || !khoroo) {
      setFormError('Хот/Аймаг, Дүүрэг/Сум болон Хороо/Багаа бүрэн сонгоно уу.');
      return;
    }
    if (!building.trim() || !apartment.trim()) {
      setFormError('Хүлээн авах байр болон тоот/оффисын дугаараа оруулна уу.');
      return;
    }

    let finalBank = '';
    let finalAccountName = '';
    let finalMemo = '';

    if (paymentMode === 'deposit_transfer') {
      finalBank = senderBank === OTHER_BANK_OPTION ? customBankName.trim() : senderBank;
      if (!finalBank) {
        setFormError('Шилжүүлсэн банк эсвэл цахим хэтэвчний нэрийг оруулна уу.');
        return;
      }
      if (!senderAccountName.trim()) {
        setFormError('Шилжүүлэгчийн данс эзэмшигчийн нэрийг оруулна уу.');
        return;
      }
      if (!memoConfirmed) {
        setFormError('Гүйлгээний утга дээр байгууллага/нэр болон утасны дугаараа бичсэнээ баталгаажуулна уу.');
        return;
      }
      finalAccountName = senderAccountName.trim();
      finalMemo = suggestedMemo;
    }

    setSubmitting(true);
    try {
      const orderNumber = generateOrderNumber(new Date(), 'ARV');
      const verifiedUid = user && user.emailVerified ? user.uid : '';
      const discountPct = bulkTotals.volumeDiscountPercent;

      const created = await submitBulkOrder({
        orderNumber,
        userId: verifiedUid,
        occasion: selectedOccasion,
        organizationName: organizationName.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone,
        targetDate: targetDate.trim(),
        designNotes: designNotes.trim(),
        designLink: designLink.trim(),
        address: {
          city,
          district,
          khoroo,
          building: building.trim(),
          apartment: apartment.trim(),
          extraNote: extraNote.trim(),
        },
        paymentMode,
        senderBank: finalBank,
        senderAccountName: finalAccountName,
        transferMemo: finalMemo,
        items: bulkQuoteItems.map((item) => {
          const effective = computeEffectiveProductUnitPrice(
            item.baseUnitPrice,
            bulkTotals.totalPieces,
            item.priceTiers,
            tiers
          );
          return {
            productId: item.productId,
            sku: item.sku,
            name: item.name,
            category: item.category,
            color: item.color,
            customization: item.customization,
            customNote: item.customNote,
            sizeBreakdown: item.sizeBreakdown,
            totalQty: item.totalQty,
            baseUnitPrice: item.baseUnitPrice,
            unitPrice: effective.unitPrice,
            lineTotal: effective.unitPrice * item.totalQty,
          };
        }),
        totalPieces: bulkTotals.totalPieces,
        volumeDiscountPercent: discountPct,
        subtotal: bulkTotals.rawSubtotal,
        discountAmount: bulkTotals.volumeSavings + bulkTotals.promoDiscountAmount,
        promoCode: appliedPromo?.code || '',
        totalAmount: bulkTotals.total,
        depositAmount: bulkTotals.depositAmount,
      });

      recordSessionBulkOrder(created);
      clearBulkQuote();
      setCompletedOrder(created);
      setStep('receipt');
      showToast(`Бөөний захиалга ${created.orderNumber} амжилттай бүртгэгдлээ!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Захиалга илгээхэд алдаа гарлаа.';
      setFormError(`Захиалга хадгалахад алдаа гарлаа: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Бөөний захиалгын жагсаалт"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={closeDrawer}
    >
      <div
        className="w-full max-w-xl bg-[#090A0E] border-l border-[#272A34] h-full flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#272A34] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            {step === 'submit' && (
              <button
                type="button"
                aria-label="Жагсаалт руу буцах"
                onClick={() => {
                  setStep('sheet');
                  setFormError(null);
                }}
                className="p-1.5 text-[#A1A6B3] hover:text-[#F3F4F6] border border-[#272A34] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">
              {step === 'sheet'
                ? 'Захиалгын жагсаалт'
                : step === 'submit'
                ? 'Байгууллага / Бүлгийн захиалга'
                : 'Захиалгын баталгаажуулалт'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Цонх хаах"
            onClick={closeDrawer}
            className="p-2 text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP 1: BULK ORDER SHEET */}
        {step === 'sheet' && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {bulkQuoteItems.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <ClipboardList className="w-10 h-10 text-[#A1A6B3]/50 mx-auto" />
                  <p className="text-base font-medium text-[#F3F4F6]">
                    Захиалгын жагсаалт хоосон байна
                  </p>
                  <p className="text-sm text-[#A1A6B3] max-w-xs mx-auto">
                    Суурь загваруудаас сонгоод өнгө, хатгамал болон хэмжээний задаргаагаа нэмээрэй ({minMoq}+ ширхэгээс эхэлнэ).
                  </p>
                </div>
              ) : (
                <>
                  {/* Volume Tier Progress Banner */}
                  <div className="bg-[#111319] border border-[#272A34] p-3.5 text-xs space-y-1">
                    {bulkTotals.totalPieces < minMoq ? (
                      <p className="text-amber-400">
                        Бөөний захиалгын доод тоо ({minMoq} ш) хүрэхэд{' '}
                        <strong className="font-mono tabular-nums">
                          {minMoq - bulkTotals.totalPieces} ш
                        </strong>{' '}
                        дутуу байна.
                      </p>
                    ) : bulkTotals.nextTier ? (
                      <p className="text-[#A1A6B3]">
                        Одоогийн хөнгөлөлт:{' '}
                        <strong className="font-mono text-[#38BDF8] tabular-nums">
                          -{bulkTotals.volumeDiscountPercent}%
                        </strong>{' '}
                        · Дараагийн{' '}
                        <strong className="font-mono text-[#F3F4F6] tabular-nums">
                          -{bulkTotals.nextTier.discountPercent}%
                        </strong>{' '}
                        шатлалд{' '}
                        <strong className="font-mono text-[#F3F4F6] tabular-nums">
                          {bulkTotals.piecesToNextTier} ш
                        </strong>{' '}
                        дутуу байна.
                      </p>
                    ) : (
                      <p className="text-emerald-400 font-medium">
                        Хамгийн дээд бөөний хөнгөлөлтийн шатлал (-{maxDiscountPct}%) идэвхжлээ.
                      </p>
                    )}
                  </div>

                  {/* Configured Garment Batches */}
                  <div className="space-y-4">
                    {bulkQuoteItems.map((item) => {
                      const tieredUnit = computeEffectiveProductUnitPrice(
                        item.baseUnitPrice,
                        bulkTotals.totalPieces,
                        item.priceTiers,
                        tiers
                      ).unitPrice;
                      const sizeEntries = Object.entries(item.sizeBreakdown).filter(
                        ([, qty]) => qty > 0
                      );
                      return (
                        <div
                          key={item.id}
                          className="bg-[#111319] border border-[#272A34] p-4 space-y-3"
                        >
                          <div className="flex gap-3.5">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-16 h-20 object-cover bg-[#090A0E] border border-[#272A34] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium text-[#F3F4F6] leading-snug">
                                  {item.name}
                                </p>
                                <button
                                  type="button"
                                  aria-label={`${item.name} устгах`}
                                  onClick={() => removeBulkQuoteItem(item.id)}
                                  className="text-[#A1A6B3] hover:text-red-400 p-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <p className="text-xs text-[#A1A6B3] mt-0.5">
                                {item.color} · {item.customization}
                              </p>
                              {item.customNote && (
                                <p className="text-[11px] text-[#38BDF8] mt-1">
                                  Тэмдэглэл: {item.customNote}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Editable Size Breakdown Chips */}
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#272A34]">
                            {sizeEntries.map(([sz, qty]) => (
                              <div
                                key={sz}
                                className="inline-flex items-center gap-1 bg-[#090A0E] border border-[#272A34] px-2 py-1 text-xs font-mono tabular-nums"
                              >
                                <span className="text-[#A1A6B3]">
                                  {isNoSizeKey(sz) ? 'Тоо' : sz}:
                                </span>
                                <button
                                  type="button"
                                  aria-label={`${sz} хасах`}
                                  onClick={() =>
                                    updateBulkQuoteItemBreakdown(item.id, {
                                      ...item.sizeBreakdown,
                                      [sz]: Math.max(0, qty - 1),
                                    })
                                  }
                                  className="text-[#A1A6B3] hover:text-white cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-[#F3F4F6] px-0.5">{qty}</span>
                                <button
                                  type="button"
                                  aria-label={`${sz} нэмэх`}
                                  onClick={() =>
                                    updateBulkQuoteItemBreakdown(item.id, {
                                      ...item.sizeBreakdown,
                                      [sz]: qty + 1,
                                    })
                                  }
                                  className="text-[#A1A6B3] hover:text-white cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between text-xs pt-1">
                            <span className="font-mono text-[#A1A6B3] tabular-nums">
                              {item.totalQty} ш × {formatMnt(tieredUnit, storeConfig.currency)}
                            </span>
                            <span className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums">
                              {formatMnt(tieredUnit * item.totalQty, storeConfig.currency)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Partner / Promo Code */}
                  <div className="pt-4 border-t border-[#272A34] space-y-2.5">
                    <label
                      htmlFor="bulk-promo-input"
                      className="flex items-center gap-1.5 text-xs font-medium text-[#A1A6B3]"
                    >
                      <Tag className="w-3.5 h-3.5 text-[#A1A6B3]" />
                      <span>Түнш байгууллага / Сургуулийн нэмэлт код</span>
                    </label>

                    {appliedPromo ? (
                      <div className="flex items-center justify-between bg-emerald-950/30 border border-emerald-500/30 px-3.5 py-2.5 text-xs">
                        <div>
                          <span className="font-mono font-semibold text-emerald-300">
                            {appliedPromo.code}
                          </span>
                          <span className="text-[#A1A6B3] ml-2">
                            (-{formatMnt(bulkTotals.promoDiscountAmount, storeConfig.currency)})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removePromoCode();
                            setPromoFeedback(null);
                          }}
                          className="text-[#A1A6B3] hover:text-[#F3F4F6] underline cursor-pointer"
                        >
                          Арилгах
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyPromo} className="flex gap-2">
                        <input
                          id="bulk-promo-input"
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                          placeholder="Жишээ: GRAD2026 эсвэл CORP10"
                          className="flex-1 bg-[#111319] border border-[#272A34] px-3 py-2 text-xs font-mono text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#38BDF8]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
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

            {bulkQuoteItems.length > 0 && (
              <div className="p-6 border-t border-[#272A34] bg-[#111319] space-y-4 shrink-0">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-[#A1A6B3]">
                    <span>Нийт тоо ширхэг</span>
                    <span className="font-mono font-semibold tabular-nums text-[#F3F4F6]">
                      {bulkTotals.totalPieces} ширхэг
                    </span>
                  </div>
                  <div className="flex justify-between text-[#A1A6B3]">
                    <span>Суурь дүн</span>
                    <span className="font-mono tabular-nums text-[#F3F4F6]">
                      {formatMnt(bulkTotals.rawSubtotal, storeConfig.currency)}
                    </span>
                  </div>
                  {bulkTotals.volumeSavings > 0 && (
                    <div className="flex justify-between text-[#38BDF8]">
                      <span>Бөөний хөнгөлөлт (-{bulkTotals.volumeDiscountPercent}%)</span>
                      <span className="font-mono tabular-nums">
                        -{formatMnt(bulkTotals.volumeSavings, storeConfig.currency)}
                      </span>
                    </div>
                  )}
                  {bulkTotals.promoDiscountAmount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Нэмэлт код ({appliedPromo?.code})</span>
                      <span className="font-mono tabular-nums">
                        -{formatMnt(bulkTotals.promoDiscountAmount, storeConfig.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold text-[#F3F4F6] pt-2 border-t border-[#272A34]">
                    <span>Нийт тооцоот дүн</span>
                    <span className="font-mono tabular-nums">
                      {formatMnt(bulkTotals.total, storeConfig.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#A1A6B3]">
                    <span>Үйлдвэрлэл эхлүүлэх урьдчилгаа ({depositPct}%)</span>
                    <span className="font-mono tabular-nums text-[#F3F4F6]">
                      {formatMnt(bulkTotals.depositAmount, storeConfig.currency)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={bulkTotals.totalPieces < minMoq}
                  onClick={() => {
                    setFormError(null);
                    setStep('submit');
                  }}
                  className="w-full py-3.5 bg-[#F3F4F6] hover:bg-white disabled:bg-[#272A34] disabled:text-[#A1A6B3] disabled:cursor-not-allowed text-[#090A0E] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {bulkTotals.totalPieces < minMoq
                    ? `Доод тоо ${minMoq} ширхэг хүрэх шаардлагатай`
                    : 'Үнийн санал & Захиалга илгээх'}
                </button>
              </div>
            )}
          </>
        )}

        {/* STEP 2: ORGANIZATION / GROUP BULK ORDER FORM */}
        {step === 'submit' && (
          <form
            onSubmit={handleSubmitBulkOrder}
            className="flex-1 overflow-y-auto px-6 py-5 space-y-6"
          >
            {/* Summary Pill Strip */}
            <div className="bg-[#111319] border border-[#272A34] p-4 flex items-center justify-between gap-4 text-xs">
              <div>
                <p className="text-[#A1A6B3]">Нийт тоо ширхэг · Хөнгөлөлт</p>
                <p className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums mt-0.5">
                  {bulkTotals.totalPieces} ш
                  {bulkTotals.volumeDiscountPercent > 0 && ` · -${bulkTotals.volumeDiscountPercent}%`}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[#A1A6B3]">Тооцоот дүн</p>
                <p className="font-mono text-sm font-semibold text-[#38BDF8] tabular-nums mt-0.5">
                  {formatMnt(bulkTotals.total, storeConfig.currency)}
                </p>
              </div>
            </div>

            {user?.emailVerified && (
              <p className="text-xs text-emerald-400 bg-emerald-950/30 border border-emerald-500/20 px-3 py-2">
                {user.email} хаягаар нэвтэрсэн тул энэ захиалга таны бүртгэлд холбогдоно.
              </p>
            )}

            {/* 1. Organization & Contact Details */}
            <div className="space-y-3.5">
              <h3 className="text-xs font-mono text-[#38BDF8]">
                1. Байгууллага, анги болон холбоо барих мэдээлэл
              </h3>

              <div>
                <label htmlFor="bulk-occasion" className="block text-xs text-[#A1A6B3] mb-1">
                  Захиалгын зориулалт *
                </label>
                <select
                  id="bulk-occasion"
                  value={selectedOccasion}
                  onChange={(e) => setSelectedOccasion(e.target.value as BulkOccasion)}
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                >
                  {OCCASION_OPTIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {BULK_OCCASION_META[occ].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bulk-org" className="block text-xs text-[#A1A6B3] mb-1">
                  Байгууллага / Сургууль / Ангийн нэр *
                </label>
                <input
                  id="bulk-org"
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder={BULK_OCCASION_META[selectedOccasion].examplePlaceholder}
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bulk-contact" className="block text-xs text-[#A1A6B3] mb-1">
                    Хариуцах хүний нэр *
                  </label>
                  <input
                    id="bulk-contact"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Жишээ: Б.Тэмүүлэн"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <label htmlFor="bulk-phone" className="block text-xs text-[#A1A6B3] mb-1">
                    Утасны дугаар (8 орон) *
                  </label>
                  <input
                    id="bulk-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(sanitizePhoneInput(e.target.value))}
                    placeholder="88114090"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm font-mono tabular-nums text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bulk-email" className="block text-xs text-[#A1A6B3] mb-1">
                    И-мэйл хаяг (Дижитал жишиг & нэхэмжлэх авах) *
                  </label>
                  <input
                    id="bulk-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="coordinator@company.mn"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <label htmlFor="bulk-date" className="block text-xs text-[#A1A6B3] mb-1">
                    Бэлэн болсон байх шаардлагатай өдөр
                  </label>
                  <input
                    id="bulk-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm font-mono text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Chat-First Design Handoff (Optional) */}
            <div className="space-y-3.5 pt-3 border-t border-[#272A34]">
              <h3 className="text-xs font-mono text-[#38BDF8]">
                2. Чатаар дизайнаа тохирох мэдээлэл (Заавал биш)
              </h3>
              <p className="text-xs text-[#A1A6B3] leading-relaxed">
                Лого, хатгамал, хэвлэлтийн бүх нарийн ширийнээ чатаар тохирно. Хурдан холбогдохын тулд Instagram/FB нэр эсвэл товч санаагаа үлдээж болно.
              </p>

              <div>
                <label htmlFor="bulk-design-link" className="block text-xs text-[#A1A6B3] mb-1">
                  Таны Instagram / Facebook чатын нэр
                </label>
                <input
                  id="bulk-design-link"
                  type="text"
                  value={designLink}
                  onChange={(e) => setDesignLink(e.target.value)}
                  placeholder="Жишээ: @class2026_mn эсвэл Facebook нэр"
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div>
                <label htmlFor="bulk-design-notes" className="block text-xs text-[#A1A6B3] mb-1">
                  Товч тэмдэглэл (Заавал биш)
                </label>
                <textarea
                  id="bulk-design-notes"
                  rows={2}
                  value={designNotes}
                  onChange={(e) => setDesignNotes(e.target.value)}
                  placeholder="Жишээ: Ангийн лого болон нурууны бичиглэлийг чатаар илгээнэ."
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            {/* 3. Delivery Address */}
            <div className="space-y-3.5 pt-3 border-t border-[#272A34]">
              <h3 className="text-xs font-mono text-[#38BDF8]">
                3. Хүлээн авах хаяг (Монгол Улс)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="co-city" className="block text-xs text-[#A1A6B3] mb-1">
                    Хот / Аймаг *
                  </label>
                  <select
                    id="co-city"
                    required
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full bg-[#111319] border border-[#272A34] px-2.5 py-2.5 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                  >
                    {MONGOLIA_LOCATIONS.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="co-district" className="block text-xs text-[#A1A6B3] mb-1">
                    Дүүрэг / Сум *
                  </label>
                  <select
                    id="co-district"
                    required
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="w-full bg-[#111319] border border-[#272A34] px-2.5 py-2.5 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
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
                  <label htmlFor="co-khoroo" className="block text-xs text-[#A1A6B3] mb-1">
                    Хороо / Баг *
                  </label>
                  <select
                    id="co-khoroo"
                    required
                    disabled={!selectedDistrictObj}
                    value={khoroo}
                    onChange={(e) => setKhoroo(e.target.value)}
                    className="w-full bg-[#111319] border border-[#272A34] px-2.5 py-2.5 text-xs text-[#F3F4F6] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus:border-[#38BDF8]"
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
                  <label htmlFor="co-building" className="block text-xs text-[#A1A6B3] mb-1">
                    Сургууль / Оффис / Байр *
                  </label>
                  <input
                    id="co-building"
                    type="text"
                    required
                    value={building}
                    onChange={(e) => setBuilding(e.target.value)}
                    placeholder="Жишээ: Central Tower / МУИС 2-р байр"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <label htmlFor="co-apt" className="block text-xs text-[#A1A6B3] mb-1">
                    Давхар / Тоот / Анги *
                  </label>
                  <input
                    id="co-apt"
                    type="text"
                    required
                    value={apartment}
                    onChange={(e) => setApartment(e.target.value)}
                    placeholder="Жишээ: 804 тоот / 302 анги"
                    className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="co-extra" className="block text-xs text-[#A1A6B3] mb-1">
                  Хүргэлтийн нэмэлт тэмдэглэл (Заавал биш)
                </label>
                <input
                  id="co-extra"
                  type="text"
                  value={extraNote}
                  onChange={(e) => setExtraNote(e.target.value)}
                  placeholder="Жишээ: Ажлын цагаар ресепшнд хүлээлгэж өгнө"
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2.5 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            {/* 4. Payment & Quote Mode */}
            <div className="space-y-3.5 pt-3 border-t border-[#272A34]">
              <h3 className="text-xs font-mono text-[#38BDF8]">
                4. Баталгаажуулалт ба Төлбөрийн хэлбэр
              </h3>

              <div className="space-y-2">
                {PAYMENT_MODES.map((m) => {
                  const active = paymentMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMode(m.id)}
                      className={`w-full text-left p-3.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2E90FA]/12 border-[#38BDF8]'
                          : 'bg-[#111319] border-[#272A34] hover:border-[#38BDF8]/50'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#F3F4F6]">{m.title}</p>
                      <p className="text-[11px] text-[#A1A6B3] mt-0.5 leading-relaxed">
                        {m.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {paymentMode === 'deposit_transfer' && (
                <div className="bg-[#111319] border border-[#272A34] p-4 space-y-4">
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[#A1A6B3]">
                        {storeConfig.bankName} · {depositPct}% урьдчилгаа
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#38BDF8] tabular-nums">
                        {formatMnt(bulkTotals.depositAmount, storeConfig.currency)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#272A34]">
                      <span className="text-[#A1A6B3]">
                        Данс:{' '}
                        <strong className="font-mono text-[#F3F4F6] tabular-nums">
                          {storeConfig.bankAccountNumber}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('bankAcc', storeConfig.bankAccountNumber)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#272A34] hover:border-[#F3F4F6] text-[#F3F4F6] cursor-pointer"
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
                      <span className="text-[#A1A6B3]">
                        Хүлээн авагч:{' '}
                        <strong className="text-[#F3F4F6]">{storeConfig.bankAccountHolder}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('holder', storeConfig.bankAccountHolder)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#272A34] hover:border-[#F3F4F6] text-[#F3F4F6] cursor-pointer"
                      >
                        {copiedKey === 'holder' ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedKey === 'holder' ? 'Хуулсан' : 'Хуулах'}</span>
                      </button>
                    </div>
                    <div className="bg-[#090A0E] border border-[#272A34] p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#A1A6B3]">Гүйлгээний утга</p>
                        <p className="font-mono text-xs text-[#F3F4F6] truncate">{suggestedMemo}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText('memo', suggestedMemo)}
                        className="px-2.5 py-1 bg-[#F3F4F6] text-[#090A0E] text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        {copiedKey === 'memo' ? 'Хуулсан' : 'Хуулах'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-[#272A34]">
                    <div>
                      <label htmlFor="co-bank" className="block text-xs text-[#A1A6B3] mb-1">
                        Шилжүүлсэн банк *
                      </label>
                      <select
                        id="co-bank"
                        value={senderBank}
                        onChange={(e) => setSenderBank(e.target.value)}
                        className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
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
                        <label htmlFor="co-custom-bank" className="block text-xs text-[#A1A6B3] mb-1">
                          Банк / Цахим хэтэвчний нэр *
                        </label>
                        <input
                          id="co-custom-bank"
                          type="text"
                          required
                          value={customBankName}
                          onChange={(e) => setCustomBankName(e.target.value)}
                          placeholder="Жишээ: SocialPay, MonPay"
                          className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                        />
                      </div>
                    )}

                    <div>
                      <label htmlFor="co-sender-name" className="block text-xs text-[#A1A6B3] mb-1">
                        Шилжүүлэгчийн данс эзэмшигч *
                      </label>
                      <input
                        id="co-sender-name"
                        type="text"
                        required
                        value={senderAccountName}
                        onChange={(e) => setSenderAccountName(e.target.value)}
                        placeholder="Урьдчилгаа шилжүүлсэн хүний эсвэл байгууллагын нэр"
                        className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-[#A1A6B3] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={memoConfirmed}
                        onChange={(e) => setMemoConfirmed(e.target.checked)}
                        className="mt-0.5 accent-[#38BDF8] w-4 h-4 shrink-0"
                      />
                      <span className="leading-relaxed">
                        Гүйлгээний утга дээр <strong className="text-[#F3F4F6]">{suggestedMemo}</strong>{' '}
                        гэж бичиж {depositPct}% урьдчилгаагаа шилжүүлснээ баталгаажуулж байна. *
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Expandable Production Guarantee */}
            <div className="border border-[#272A34] bg-[#111319]">
              <button
                type="button"
                aria-expanded={policyExpanded}
                onClick={() => setPolicyExpanded((p) => !p)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
              >
                <span>Үйлдвэрлэлийн баталгаа ба нөхцөл харах</span>
                {policyExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {policyExpanded && (
                <p className="px-3.5 pb-3 text-xs text-[#A1A6B3] leading-relaxed border-t border-[#272A34] pt-2.5">
                  {storeConfig.copy.policy_body}
                </p>
              )}
            </div>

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
              className="w-full py-3.5 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-sm font-semibold transition-colors cursor-pointer"
            >
              {submitting
                ? 'Захиалга илгээж байна...'
                : paymentMode === 'quote_first'
                ? `Үнийн санал ба загвар захиалах (${bulkTotals.totalPieces} ш)`
                : paymentMode === 'corporate_invoice'
                ? `Нэхэмжлэх авах хүсэлт илгээх (${bulkTotals.totalPieces} ш)`
                : `Бөөний захиалга баталгаажуулах (${formatMnt(bulkTotals.depositAmount, storeConfig.currency)} урьдчилгаа)`}
            </button>
          </form>
        )}

        {/* STEP 3: BULK ORDER CONFIRMATION RECEIPT */}
        {step === 'receipt' && completedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
            <div className="bg-emerald-950/30 border border-emerald-500/30 p-5 space-y-3">
              <p className="text-xs font-mono text-emerald-400">
                Захиалга бүртгэгдлээ · Хянах код бэлэн
              </p>
              <div className="flex items-center justify-between gap-3">
                <p
                  data-testid="receipt-order-number"
                  className="font-mono text-2xl font-bold text-[#F3F4F6] tracking-wide"
                >
                  {completedOrder.orderNumber}
                </p>
                <button
                  type="button"
                  onClick={() => copyText('orderCode', completedOrder.orderNumber)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-xs font-medium text-[#F3F4F6] cursor-pointer shrink-0"
                >
                  {copiedKey === 'orderCode' ? (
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
              </div>
              <p className="text-xs text-[#A1A6B3] leading-relaxed">
                Энэ кодоо хадгалж аваарай — ямар ч утас, компьютерээс захиалгын явцаа шалгах болон манай багтай чатаар дизайнаа тохироход ашиглана.
              </p>
            </div>

            <div className="bg-[#111319] border border-[#272A34] p-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A6B3]">Байгууллага / Анги</span>
                <span className="text-[#F3F4F6] font-medium text-right">
                  {completedOrder.organizationName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A6B3]">Зориулалт</span>
                <span className="text-[#F3F4F6]">
                  {BULK_OCCASION_META[completedOrder.occasion]?.shortLabel}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A6B3]">Хариуцах хүн · Утас</span>
                <span className="font-mono text-[#F3F4F6] tabular-nums">
                  {completedOrder.contactName} · {completedOrder.contactPhone}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A6B3]">Нийт тоо ширхэг</span>
                <span className="font-mono text-[#F3F4F6] tabular-nums">
                  {completedOrder.totalPieces} ш
                  {completedOrder.volumeDiscountPercent > 0 &&
                    ` (-${completedOrder.volumeDiscountPercent}%)`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#272A34] text-sm font-semibold">
                <span className="text-[#F3F4F6]">Нийт тооцоот дүн</span>
                <span className="font-mono text-[#F3F4F6] tabular-nums">
                  {formatMnt(completedOrder.totalAmount, storeConfig.currency)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#A1A6B3]">Урьдчилгаа ({depositPct}%)</span>
                <span className="font-mono text-[#38BDF8] tabular-nums">
                  {formatMnt(completedOrder.depositAmount, storeConfig.currency)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {storeConfig.instagramUrl && (
                <a
                  href={storeConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#2E90FA] hover:bg-[#38BDF8] text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Instagram чатаар дизайнаа тохирох</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  setIsTrackingOpen(true);
                }}
                className="w-full py-3 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-sm font-semibold transition-colors cursor-pointer"
              >
                Захиалгын явц хянах
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                className="w-full py-2.5 border border-[#272A34] hover:border-[#F3F4F6] text-[#F3F4F6] text-sm font-medium transition-colors cursor-pointer"
              >
                Студи рүү буцах
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
