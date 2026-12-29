import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardPlus, MessageCircle, Minus, Plus, Ruler, Users, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DEFAULT_BULK_TIERS, DEFAULT_GARMENT_COLORS } from '../data/defaults';
import {
  computeEffectiveProductUnitPrice,
  distributeGroupSizes,
  formatMnt,
  getEffectiveSizeChart,
  isApparelMeasurementEligible,
  isNoSizeProduct,
  NO_SIZE_KEY,
  resolveProductPriceTiers,
  sumSizeBreakdown,
} from '../utils/storeLogic';

export function ProductDetailModal() {
  const {
    selectedProduct,
    setSelectedProduct,
    selectedInitialQty,
    storeConfig,
    bulkTotalPieces,
    addBulkQuoteItem,
    setIsBagOpen,
    openSizeSheet,
    navigate,
  } = useStore();

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [sizeBreakdown, setSizeBreakdown] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const photos = useMemo(() => {
    if (!selectedProduct) return [];
    return [selectedProduct.imageUrl, ...(selectedProduct.galleryImages || [])]
      .filter(Boolean)
      .slice(0, 5);
  }, [selectedProduct]);

  const effectiveChart = useMemo(() => {
    if (!selectedProduct) return null;
    return getEffectiveSizeChart(selectedProduct, storeConfig.sizeCharts);
  }, [selectedProduct, storeConfig.sizeCharts]);

  const globalTiers = useMemo(
    () =>
      storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
        ? [...storeConfig.bulkDiscountTiers].sort((a, b) => a.minQty - b.minQty)
        : DEFAULT_BULK_TIERS,
    [storeConfig.bulkDiscountTiers]
  );

  const resolvedTiers = useMemo(() => {
    if (!selectedProduct) return [];
    return resolveProductPriceTiers(selectedProduct.price, selectedProduct.priceTiers, globalTiers);
  }, [selectedProduct, globalTiers]);

  const availableColors = useMemo(() => {
    if (!selectedProduct) return DEFAULT_GARMENT_COLORS;
    return selectedProduct.availableColors && selectedProduct.availableColors.length > 0
      ? selectedProduct.availableColors
      : DEFAULT_GARMENT_COLORS;
  }, [selectedProduct]);

  useEffect(() => {
    if (!selectedProduct) return;
    setActivePhotoIndex(0);
    setFeedback(null);
    setSelectedColor(selectedProduct.availableColors?.[0] || DEFAULT_GARMENT_COLORS[0]);

    const targetStartQty = selectedInitialQty && selectedInitialQty >= 1 ? selectedInitialQty : 1;
    if (isNoSizeProduct(selectedProduct)) {
      const key = selectedProduct.sizes[0] || NO_SIZE_KEY;
      setSizeBreakdown({ [key]: targetStartQty });
    } else {
      setSizeBreakdown(distributeGroupSizes(targetStartQty, 'unisex', selectedProduct.sizes));
    }
  }, [selectedProduct?.id, selectedInitialQty]);

  useEffect(() => {
    if (!selectedProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProduct, setSelectedProduct]);

  if (!selectedProduct) return null;

  const noSize = isNoSizeProduct(selectedProduct);
  const apparelEligible = isApparelMeasurementEligible(selectedProduct);
  const moq = 1;
  const batchQty = sumSizeBreakdown(sizeBreakdown);
  const combinedQty = bulkTotalPieces + batchQty;

  const pricing = computeEffectiveProductUnitPrice(
    selectedProduct.price,
    combinedQty,
    selectedProduct.priceTiers,
    globalTiers
  );
  const unitPrice = pricing.unitPrice;
  const lineTotal = unitPrice * batchQty;
  const lineSavings = Math.max(0, (selectedProduct.price - unitPrice) * batchQty);

  const setQtyForSize = (size: string, nextVal: number) => {
    const safe = Math.max(0, Math.min(5000, Math.floor(Number(nextVal) || 0)));
    setSizeBreakdown((prev) => ({ ...prev, [size]: safe }));
    setFeedback(null);
  };

  const applyPreset = (headcount: number) => {
    if (noSize) {
      const key = selectedProduct.sizes[0] || NO_SIZE_KEY;
      setSizeBreakdown({ [key]: headcount });
    } else {
      setSizeBreakdown(distributeGroupSizes(headcount, 'unisex', selectedProduct.sizes));
    }
    setFeedback(null);
  };

  const clearBreakdown = () => {
    const zeroed: Record<string, number> = {};
    for (const sz of selectedProduct.sizes) zeroed[sz] = 0;
    setSizeBreakdown(zeroed);
  };

  const handleAddBatch = () => {
    if (batchQty <= 0) {
      setFeedback('Хэмжээний тоо ширхэгээ дор хаяж 1 ширхэг оруулна уу.');
      return;
    }
    const res = addBulkQuoteItem({
      productId: selectedProduct.id,
      sku: selectedProduct.sku,
      name: selectedProduct.name,
      category: selectedProduct.category,
      imageUrl: selectedProduct.imageUrl,
      baseUnitPrice: selectedProduct.price,
      priceTiers: selectedProduct.priceTiers,
      minOrderQty: moq,
      color: selectedColor || availableColors[0],
      customization: 'Чатаар тохирно',
      customNote: '',
      sizeBreakdown,
      totalQty: batchQty,
    });
    setFeedback(res.message);
    if (res.ok) {
      setSelectedProduct(null);
      setIsBagOpen(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto"
      onClick={() => setSelectedProduct(null)}
    >
      <div
        className="relative w-full max-w-5xl rounded-3xl overflow-hidden bg-[#111319] border border-[#272A34] my-auto max-h-[94vh] overflow-y-auto shadow-[0_28px_80px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Загварын тохиргоо хаах"
          onClick={() => setSelectedProduct(null)}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-[#090A0E]/85 hover:bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Studio Visuals & Specs */}
          <div className="lg:col-span-5 bg-[#090A0E] p-5 sm:p-6 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-[#272A34]">
            <div className="aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[#111319] border border-[#272A34]">
              {photos[activePhotoIndex] ? (
                <img
                  src={photos[activePhotoIndex]}
                  alt={selectedProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#A1A6B3] text-sm">
                  Зураггүй
                </div>
              )}
            </div>

            {photos.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {photos.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    aria-label={`Зураг ${idx + 1} харах`}
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`aspect-square rounded-xl overflow-hidden border transition-opacity cursor-pointer ${
                      activePhotoIndex === idx
                        ? 'border-[#38BDF8] opacity-100'
                        : 'border-[#272A34] opacity-55 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`${selectedProduct.name} - зураг ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-[#272A34] text-left">
              <p className="text-xs text-[#A1A6B3] leading-relaxed">
                {selectedProduct.description}
              </p>
              {selectedProduct.fabricSpec && (
                <p className="text-[11px] font-mono text-[#38BDF8]">
                  {selectedProduct.fabricSpec}
                </p>
              )}
            </div>

            {apparelEligible && effectiveChart && (
              <div className="rounded-2xl bg-[#111319] border border-[#272A34] p-3.5 flex items-center justify-between gap-3">
                <div className="text-left">
                  <p className="text-xs font-medium text-[#F3F4F6]">Хэмжээний хүснэгт & Тооцоолуур</p>
                  <p className="text-[11px] text-[#A1A6B3]">
                    Анги, багийнхаа өндөр/жингээр хэмжээ шалгах
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProduct(null);
                    navigate('sizing');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-[#F3F4F6] border border-[#272A34] hover:border-[#38BDF8] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Харах</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Quantity Price Options & Size Breakdown */}
          <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Header */}
              <div className="space-y-1.5 pr-8">
                <p className="text-xs font-mono text-[#A1A6B3] tabular-nums">
                  {selectedProduct.category} · {selectedProduct.sku}
                </p>
                <h2
                  id="pdp-title"
                  className="font-display text-2xl sm:text-3xl font-semibold text-[#F3F4F6] leading-tight tracking-[-0.025em]"
                >
                  {selectedProduct.name}
                </h2>
              </div>

              {/* Step 1: Clickable Quantity Price Options */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#F3F4F6]">
                    1. Тоо ширхгийн үнэ
                  </label>
                  <span className="text-[11px] font-mono text-[#A1A6B3]">1 ш үнэ</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {resolvedTiers.map((tier, idx) => {
                    const isActiveTier =
                      pricing.activeTier?.minQty === tier.minQty && combinedQty >= tier.minQty;
                    return (
                      <button
                        key={`${tier.minQty}-${idx}`}
                        type="button"
                        onClick={() => applyPreset(tier.minQty)}
                        className={`rounded-2xl p-3 border text-center transition-colors cursor-pointer ${
                          isActiveTier
                            ? 'bg-[#2E90FA]/18 border-[#38BDF8]'
                            : 'bg-[#090A0E] border-[#272A34] hover:border-[#38BDF8]/65'
                        }`}
                      >
                        <p className="font-mono text-[11px] text-[#A1A6B3] tabular-nums">
                          {tier.label}
                        </p>
                        <p className="font-mono text-sm sm:text-base font-semibold text-[#F3F4F6] tabular-nums mt-0.5">
                          {formatMnt(tier.unitPrice, storeConfig.currency)}
                        </p>
                        <p className="font-mono text-[10px] text-[#38BDF8] mt-0.5">
                          {tier.discountPercent > 0 ? `-${tier.discountPercent}%` : 'Суурь'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Basic Garment Color */}
              <div className="space-y-2 pt-2 border-t border-[#272A34]">
                <label className="block text-xs font-medium text-[#F3F4F6]">
                  2. Өнгө
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((col) => {
                    const active = selectedColor === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setSelectedColor(col)}
                        className={`rounded-full px-3.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F3F4F6] text-[#090A0E] border-[#F3F4F6] font-semibold'
                            : 'bg-[#090A0E] text-[#D4D7DF] border-[#272A34] hover:border-[#38BDF8]/70'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Multi-Size Quantity Breakdown */}
              <div className="space-y-3 pt-2 border-t border-[#272A34]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#F3F4F6]">
                    3. Нийт тоо ба Хэмжээ
                  </label>
                  <button
                    type="button"
                    onClick={clearBreakdown}
                    className="px-2 py-1 text-[11px] text-[#A1A6B3] hover:text-red-400 cursor-pointer"
                  >
                    Тэглэх
                  </button>
                </div>

                {noSize ? (
                  <div className="flex items-center gap-3 rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                    <span className="text-xs text-[#A1A6B3] flex-1">
                      Нийт ширхэг:
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-[#272A34] bg-[#111319]">
                      <button
                        type="button"
                        aria-label="Тоо хасах"
                        onClick={() => {
                          const k = selectedProduct.sizes[0] || NO_SIZE_KEY;
                          setQtyForSize(k, (sizeBreakdown[k] || 0) - 5);
                        }}
                        className="p-2 text-[#A1A6B3] hover:text-white cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        value={sizeBreakdown[selectedProduct.sizes[0] || NO_SIZE_KEY] || 0}
                        onChange={(e) =>
                          setQtyForSize(
                            selectedProduct.sizes[0] || NO_SIZE_KEY,
                            Number(e.target.value)
                          )
                        }
                        className="w-16 text-center bg-transparent text-sm font-mono tabular-nums text-[#F3F4F6] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Тоо нэмэх"
                        onClick={() => {
                          const k = selectedProduct.sizes[0] || NO_SIZE_KEY;
                          setQtyForSize(k, (sizeBreakdown[k] || 0) + 5);
                        }}
                        className="p-2 text-[#A1A6B3] hover:text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {selectedProduct.sizes.map((size) => {
                      const val = sizeBreakdown[size] ?? 0;
                      return (
                        <div
                          key={size}
                          className={`rounded-xl border p-2 flex flex-col items-center gap-1.5 ${
                            val > 0
                              ? 'bg-[#090A0E] border-[#2E90FA]/60'
                              : 'bg-[#090A0E]/70 border-[#272A34]'
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold text-[#F3F4F6]">
                            {size}
                          </span>
                          <div className="flex items-center justify-between w-full gap-1">
                            <button
                              type="button"
                              aria-label={`${size} хасах`}
                              onClick={() => setQtyForSize(size, val - 1)}
                              className="p-1 text-[#A1A6B3] hover:text-white cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={2000}
                              aria-label={`${size} хэмжээний тоо ширхэг`}
                              value={val}
                              onChange={(e) => setQtyForSize(size, Number(e.target.value))}
                              className="w-10 text-center bg-transparent text-xs font-mono tabular-nums text-[#F3F4F6] focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-label={`${size} нэмэх`}
                              onClick={() => setQtyForSize(size, val + 1)}
                              className="p-1 text-[#A1A6B3] hover:text-white cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Chat-First Design Callout */}
              <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#38BDF8] shrink-0" />
                <p className="text-xs text-[#A1A6B3]">
                  Дизайнаа чатаар баталсны дараа оёдол, хэвлэлд орно.
                </p>
              </div>
            </div>

            {/* Live Pricing Summary & CTA */}
            <div className="pt-4 border-t border-[#272A34] space-y-3">
              <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs text-[#A1A6B3] font-mono tabular-nums">
                    Энэ багц: <strong className="text-[#F3F4F6]">{batchQty} ш</strong>
                    {bulkTotalPieces > 0 && ` (Нийт жагсаалттайгаа: ${combinedQty} ш)`}
                  </p>
                  <p className="text-[11px] text-[#A1A6B3] font-mono tabular-nums">
                    Нэгж үнэ: <span className="text-[#38BDF8]">{formatMnt(unitPrice, storeConfig.currency)}</span>
                    {pricing.discountPercent > 0 && (
                      <span className="text-emerald-400 ml-1.5">
                        (-{pricing.discountPercent}% · {formatMnt(lineSavings, storeConfig.currency)} хэмнэлт)
                      </span>
                    )}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[11px] text-[#A1A6B3]">Багцын тооцоот дүн</p>
                  <p className="font-mono text-lg font-semibold text-[#F3F4F6] tabular-nums">
                    {formatMnt(lineTotal, storeConfig.currency)}
                  </p>
                </div>
              </div>


              {feedback && <p className="text-xs text-amber-400">{feedback}</p>}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={batchQty <= 0}
                  onClick={handleAddBatch}
                  className="w-full rounded-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#F3F4F6] hover:bg-white disabled:bg-[#272A34] disabled:text-[#A1A6B3] disabled:cursor-not-allowed text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ClipboardPlus className="w-4 h-4" />
                  <span>Захиалгын жагсаалтад нэмэх ({batchQty} ш)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const chosenProd = selectedProduct;
                    const chosenCol = selectedColor;
                    setSelectedProduct(null);
                    openSizeSheet({ product: chosenProd, color: chosenCol });
                  }}
                  className="w-full rounded-full inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#D4D7DF] hover:text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Анги, багаас хэмжээ цуглуулах линк үүсгэх</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
