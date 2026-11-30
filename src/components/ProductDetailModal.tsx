import React, { useEffect, useMemo, useState } from 'react';
import { Ruler, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatMnt,
  getEffectiveSizeChart,
  getFirstInStockSize,
  isApparelMeasurementEligible,
  isNoSizeProduct,
  NO_SIZE_KEY,
  recommendSizeForGarment,
} from '../utils/storeLogic';

export function ProductDetailModal() {
  const {
    selectedProduct,
    setSelectedProduct,
    storeConfig,
    customerHeight,
    customerWeight,
    addToCart,
    setIsBagOpen,
    navigate,
  } = useStore();

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const photos = useMemo(() => {
    if (!selectedProduct) return [];
    return [selectedProduct.imageUrl, ...(selectedProduct.galleryImages || [])]
      .filter(Boolean)
      .slice(0, 5);
  }, [selectedProduct]);

  const recommendation = useMemo(() => {
    if (!selectedProduct) return null;
    return recommendSizeForGarment(
      customerHeight,
      customerWeight,
      selectedProduct,
      storeConfig.sizeCharts
    );
  }, [selectedProduct, customerHeight, customerWeight, storeConfig.sizeCharts]);

  const effectiveChart = useMemo(() => {
    if (!selectedProduct) return null;
    return getEffectiveSizeChart(selectedProduct, storeConfig.sizeCharts);
  }, [selectedProduct, storeConfig.sizeCharts]);

  useEffect(() => {
    if (!selectedProduct) return;
    setActivePhotoIndex(0);
    setFeedback(null);
    const recSize = recommendation?.recommendedSize;
    if (recSize && (selectedProduct.sizeStock?.[recSize] ?? 0) > 0) {
      setSelectedSize(recSize);
    } else {
      setSelectedSize(getFirstInStockSize(selectedProduct) || selectedProduct.sizes[0] || '');
    }
  }, [selectedProduct?.id]);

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
  const effectiveSize = noSize ? (selectedProduct.sizes[0] || NO_SIZE_KEY) : selectedSize;
  const selectedSizeRow =
    apparelEligible && effectiveChart ? effectiveChart.rows.find((r) => r.size === effectiveSize) || null : null;
  const selectedSizeStock = selectedProduct.sizeStock?.[effectiveSize] ?? 0;

  const handleAddToBag = () => {
    if (!effectiveSize || selectedSizeStock <= 0) return;
    const res = addToCart(selectedProduct, effectiveSize, 1);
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/80 backdrop-blur-sm overflow-y-auto"
      onClick={() => setSelectedProduct(null)}
    >
      <div
        className="relative w-full max-w-4xl bg-[#111319] border border-[#272A34] my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Бүтээгдэхүүний цонх хаах"
          onClick={() => setSelectedProduct(null)}
          className="absolute top-4 right-4 z-10 p-2 bg-[#090A0E]/80 hover:bg-[#090A0E] border border-[#272A34] text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Image Gallery */}
          <div className="md:col-span-6 bg-[#090A0E] p-5 sm:p-7 flex flex-col gap-3 border-b md:border-b-0 md:border-r border-[#272A34]">
            <div className="aspect-[4/5] w-full overflow-hidden bg-[#111319]">
              {photos[activePhotoIndex] ? (
                <img
                  src={photos[activePhotoIndex]}
                  alt={selectedProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#A1A1AA] text-sm">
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
                    className={`aspect-square overflow-hidden border transition-opacity cursor-pointer ${
                      activePhotoIndex === idx
                        ? 'border-[#F4F4F6] opacity-100'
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
          </div>

          {/* Right Centered Purchase Module */}
          <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-4 text-center">
            <div className="space-y-4">
              {/* Centered Metadata, Title & Price */}
              <div className="space-y-1.5 flex flex-col items-center">
                <div className="flex items-center justify-center flex-wrap gap-2 text-xs text-[#A1A1AA]">
                  <span>{selectedProduct.category}</span>
                  {selectedProduct.dropTag && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{selectedProduct.dropTag}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{selectedProduct.sku}</span>
                </div>

                <h2
                  id="pdp-title"
                  className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F4F6] leading-tight tracking-[-0.025em]"
                >
                  {selectedProduct.name}
                </h2>

                <p className="font-mono text-lg sm:text-xl font-medium text-[#F4F4F6] tabular-nums">
                  {formatMnt(selectedProduct.price, storeConfig.currency)}
                </p>

                <p className="text-xs font-mono text-[#A1A1AA] tabular-nums">
                  Нийт үлдэгдэл: {selectedProduct.totalStock} ш
                </p>
              </div>

              {/* Description & Fabric Spec */}
              <div className="space-y-1.5 text-sm border-t border-[#272A34] pt-3.5">
                <p className="text-[#A1A1AA] leading-relaxed">{selectedProduct.description}</p>
                {selectedProduct.fabricSpec && (
                  <p className="text-xs text-[#A1A1AA]/80 font-mono">
                    {selectedProduct.fabricSpec}
                  </p>
                )}
              </div>

              {/* Center-Aligned Size / Variant Pills (Hidden for No-Size Products like Earphones/Accessories) */}
              {!noSize && (
                <div className="space-y-2.5 border-t border-[#272A34] pt-3.5">
                  <div className="flex flex-col items-center gap-0.5 text-xs">
                    <span className="font-medium text-[#F4F4F6]">Хэмжээ сонгох</span>
                    <span className="font-mono text-[#A1A1AA] tabular-nums">
                      {selectedSize
                        ? `${selectedSize} · ${selectedSizeStock} ширхэг бэлэн`
                        : 'Хэмжээ сонгоно уу'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {selectedProduct.sizes.map((size) => {
                      const qty = selectedProduct.sizeStock?.[size] ?? 0;
                      const soldOut = qty <= 0;
                      const active = selectedSize === size;
                      const isRecommended = apparelEligible && recommendation?.recommendedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={soldOut}
                          onClick={() => {
                            setSelectedSize(size);
                            setFeedback(null);
                          }}
                          className={`px-3.5 py-1.5 rounded-full border text-xs font-mono transition-all cursor-pointer disabled:cursor-not-allowed ${
                            soldOut
                              ? 'bg-[#090A0E] border-[#272A34] text-[#A1A1AA]/40 line-through'
                              : active
                              ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold shadow-[0_0_16px_rgba(46,144,250,0.38)]'
                              : 'bg-[#090A0E] text-[#F4F4F6] border-[#272A34] hover:border-[#38BDF8]/60'
                          }`}
                        >
                          <span>{size}</span>
                          <span
                            className={`ml-1.5 text-[10px] tabular-nums ${
                              active ? 'text-white/80' : 'text-[#A1A1AA]'
                            }`}
                          >
                            {soldOut ? '0' : `${qty}ш${isRecommended ? ' ★' : ''}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Synced Personalized Size Recommendation (Apparel Only) */}
              {apparelEligible && (
                <div className="bg-[#090A0E] border border-[#272A34] p-3 flex flex-col items-center gap-2 text-center">
                  <p className="text-xs text-[#A1A1AA] font-mono tabular-nums">
                    Таны хэмжилт ({customerHeight} см · {customerWeight} кг)
                  </p>
                  <p className="text-xs font-medium text-[#F4F4F6]">
                    {recommendation?.outOfRange
                      ? 'Тусгай захиалга шаардлагатай'
                      : recommendation?.recommendedSize
                      ? `Танд санал болгох хэмжээ: ${recommendation.recommendedSize}`
                      : 'Хэмжээгээ тооцоолоорой'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(null);
                      navigate('sizing');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs text-[#F4F4F6] border border-[#272A34] hover:border-[#F4F4F6] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5 text-[#A1A1AA]" />
                    <span>Хэмжээ тооцоолуур</span>
                  </button>
                </div>
              )}

              {/* Exact Measurements for Currently Selected Size */}
              {selectedSizeRow && (
                <div className="bg-[#090A0E] border border-[#272A34] p-3 space-y-1.5 text-center">
                  <p className="text-[11px] font-mono text-[#A1A1AA]">
                    {selectedSize} хэмжээний бодит хэмжилт (
                    {effectiveChart?.isCustom ? 'Загварын тусгай хүснэгт' : 'Ангиллын хүснэгт'})
                  </p>
                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-mono text-[#F4F4F6] tabular-nums">
                    {selectedSizeRow.chest !== undefined && (
                      <span>Цээж: {selectedSizeRow.chest} см</span>
                    )}
                    {selectedSizeRow.shoulder !== undefined && (
                      <span>Мөр: {selectedSizeRow.shoulder} см</span>
                    )}
                    {selectedSizeRow.waist !== undefined && (
                      <span>Бүсэлхий: {selectedSizeRow.waist} см</span>
                    )}
                    {selectedSizeRow.thigh !== undefined && (
                      <span>Гуя: {selectedSizeRow.thigh} см</span>
                    )}
                    {selectedSizeRow.length !== undefined && (
                      <span>Урт: {selectedSizeRow.length} см</span>
                    )}
                    {selectedSizeRow.sleeve !== undefined && (
                      <span>Ханцуй: {selectedSizeRow.sleeve} см</span>
                    )}
                    {selectedSizeRow.inseam !== undefined && (
                      <span>Дотор урт: {selectedSizeRow.inseam} см</span>
                    )}
                    {selectedSizeRow.circumference !== undefined && (
                      <span>Тойрог: {selectedSizeRow.circumference} см</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Centered Primary Add to Cart CTA */}
            <div className="space-y-2 pt-3 border-t border-[#272A34] flex flex-col items-center">
              {feedback && <p className="text-xs text-amber-400">{feedback}</p>}
              <button
                type="button"
                disabled={!effectiveSize || selectedSizeStock <= 0}
                onClick={handleAddToBag}
                className="w-full max-w-xs inline-flex items-center justify-center gap-2 py-3 px-7 bg-[#F4F4F6] hover:bg-white disabled:bg-[#272A34] disabled:text-[#A1A1AA] disabled:cursor-not-allowed text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {selectedSizeStock > 0
                    ? noSize
                      ? 'Сагсанд нэмэх'
                      : `Сагсанд нэмэх — ${selectedSize}`
                    : noSize
                    ? 'Бараа дууссан'
                    : 'Сонгосон хэмжээ дууссан'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
