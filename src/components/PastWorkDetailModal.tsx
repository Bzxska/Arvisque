import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MessageCircle, Ruler, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BULK_OCCASION_META } from '../data/defaults';

export function PastWorkDetailModal() {
  const {
    selectedPastWork,
    setSelectedPastWork,
    products,
    storeConfig,
    setSelectedOccasion,
    openProductWithQty,
    navigate,
  } = useStore();

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const photos = useMemo(() => {
    if (!selectedPastWork) return [];
    return [selectedPastWork.imageUrl, ...(selectedPastWork.galleryImages || [])]
      .filter(Boolean)
      .slice(0, 5);
  }, [selectedPastWork]);

  useEffect(() => {
    if (!selectedPastWork) return;
    setActivePhotoIndex(0);
    setFailedSrcs({});
  }, [selectedPastWork?.id]);

  useEffect(() => {
    if (!selectedPastWork) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPastWork(null);
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setActivePhotoIndex((prev) => (prev + 1) % photos.length);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setActivePhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPastWork, setSelectedPastWork, photos.length]);

  if (!selectedPastWork) return null;

  const occasionMeta = BULK_OCCASION_META[selectedPastWork.occasion] || BULK_OCCASION_META.other;
  const matchedProduct =
    products.find((p) => p.active && p.id === selectedPastWork.baseProductId) ||
    products.find((p) => p.active) ||
    null;

  const activePhoto = photos[activePhotoIndex] || '';
  const showFallback = !activePhoto || failedSrcs[activePhoto];

  const handleStartMatchingOrder = () => {
    if (!matchedProduct) return;
    setSelectedOccasion(selectedPastWork.occasion);
    const qty = Math.max(15, selectedPastWork.quantityProduced || 20);
    setSelectedPastWork(null);
    openProductWithQty(matchedProduct, qty);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pastwork-lightbox-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#090A0E]/88 backdrop-blur-md overflow-y-auto"
      onClick={() => setSelectedPastWork(null)}
    >
      <div
        className="relative w-full max-w-5xl rounded-3xl overflow-hidden bg-[#111319] border border-[#272A34] my-auto max-h-[94vh] overflow-y-auto shadow-[0_28px_80px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Дэлгэрэнгүй цонх хаах"
          onClick={() => setSelectedPastWork(null)}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-[#090A0E]/90 hover:bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Primary Studio Image + Gallery Strip */}
          <div className="lg:col-span-7 bg-[#090A0E] p-5 sm:p-6 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-[#272A34]">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#111319] border border-[#272A34] relative">
              {showFallback ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#161B26] via-[#0E1118] to-[#090A0E] text-[#A1A6B3]">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="opacity-60">
                    <rect x="3" y="4" width="18" height="16" stroke="#38BDF8" strokeWidth="1.2" />
                    <path d="M3 16l5-5 4 4 3-3 6 5" stroke="#A1A6B3" strokeWidth="1.2" />
                  </svg>
                  <span className="font-mono text-xs">{selectedPastWork.clientName}</span>
                </div>
              ) : (
                <img
                  src={activePhoto}
                  alt={selectedPastWork.title}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedSrcs((prev) => ({ ...prev, [activePhoto]: true }))}
                  className="w-full h-full object-cover object-center"
                />
              )}
            </div>

            {photos.length > 1 && (
              <div className="grid grid-cols-5 gap-2.5">
                {photos.map((src, idx) => (
                  <button
                    key={`${src.slice(0, 32)}-${idx}`}
                    type="button"
                    aria-label={`Зураг ${idx + 1} харах`}
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border transition-opacity cursor-pointer bg-[#111319] ${
                      activePhotoIndex === idx
                        ? 'border-[#38BDF8] opacity-100'
                        : 'border-[#272A34] opacity-55 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`${selectedPastWork.title} - зураг ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Production Specs & Chat CTA */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="space-y-2 pr-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#38BDF8] tabular-nums">
                  {occasionMeta.shortLabel} · {selectedPastWork.quantityProduced} ШИРХЭГ ·{' '}
                  {selectedPastWork.yearLabel}
                </p>
                <h2
                  id="pastwork-lightbox-title"
                  className="font-display text-2xl sm:text-3xl font-semibold text-[#F3F4F6] leading-tight tracking-[-0.025em]"
                >
                  {selectedPastWork.title}
                </h2>
                <p className="text-xs font-medium text-[#A1A6B3]">
                  Захиалагч: <span className="text-[#F3F4F6]">{selectedPastWork.clientName}</span>
                </p>
              </div>

              <div className="border-t border-b border-[#272A34] py-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-[#A1A6B3] shrink-0">Загвар ба даавуу</span>
                  <span className="text-[#F3F4F6] text-right font-medium">
                    {selectedPastWork.garmentSummary}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-[#A1A6B3] shrink-0">Хийц ба Хатгамал</span>
                  <span className="text-[#F3F4F6] text-right font-medium">
                    {selectedPastWork.customizationMethod}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span className="text-[#A1A6B3] shrink-0">Нийт үйлдвэрлэл</span>
                  <span className="font-mono text-[#38BDF8] font-semibold tabular-nums">
                    {selectedPastWork.quantityProduced} ширхэг
                  </span>
                </div>
              </div>

              {selectedPastWork.description && (
                <p className="text-sm text-[#A1A6B3] leading-relaxed">
                  {selectedPastWork.description}
                </p>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              {matchedProduct && (
                <button
                  type="button"
                  onClick={handleStartMatchingOrder}
                  className="w-full rounded-full inline-flex items-center justify-center gap-2 py-3.5 px-5 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Ижил загвараар тоо, хэмжээ өгөх</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {storeConfig.instagramUrl && (
                <a
                  href={storeConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full rounded-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    matchedProduct
                      ? 'bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6]'
                      : 'bg-[#F3F4F6] hover:bg-white text-[#090A0E]'
                  }`}
                >
                  <MessageCircle
                    className={`w-4 h-4 ${matchedProduct ? 'text-[#38BDF8]' : 'text-[#090A0E]'}`}
                  />
                  <span>Төстэй дизайн Instagram чатаар асуух</span>
                </a>
              )}

              {!matchedProduct && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPastWork(null);
                    navigate('sizing');
                  }}
                  className="w-full rounded-full inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Ruler className="w-4 h-4 text-[#38BDF8]" />
                  <span>Хэмжээ тооцоолуур шалгах</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
