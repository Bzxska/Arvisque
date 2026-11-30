import React, { useEffect, useRef, useState } from 'react';
import { Check, Eraser, Eye, Pipette, RotateCcw, X } from 'lucide-react';
import {
  computeBackgroundRemovedImageData,
  encodeTransparentCanvasCompact,
  loadImageOntoCanvas,
} from '../../utils/imageProcessing';

interface BackgroundRemoverModalProps {
  imageSrc: string;
  title?: string;
  onApply: (cutoutDataUrl: string) => void;
  onClose: () => void;
}

export function BackgroundRemoverModal({
  imageSrc,
  title = 'Дэвсгэр арилгагч студи',
  onApply,
  onClose,
}: BackgroundRemoverModalProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sourceData, setSourceData] = useState<ImageData | null>(null);
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tolerance, setTolerance] = useState(42);
  const [feather, setFeather] = useState(14);
  const [removeInteriorHoles, setRemoveInteriorHoles] = useState(false);
  const [samplePoints, setSamplePoints] = useState<{ x: number; y: number }[]>([]);
  const [showOriginal, setShowOriginal] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadImageOntoCanvas(imageSrc, 760)
      .then(({ originalData }) => {
        if (!active) return;
        setSourceData(originalData);
        setDimensions({ w: originalData.width, h: originalData.height });
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Зургийг боловсруулах боломжгүй байна.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [imageSrc]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !sourceData) return;
    canvas.width = sourceData.width;
    canvas.height = sourceData.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (showOriginal) {
      ctx.putImageData(sourceData, 0, 0);
      return;
    }

    const processed = computeBackgroundRemovedImageData(sourceData, {
      tolerance,
      feather,
      removeInteriorHoles,
      samplePoints,
    });
    ctx.putImageData(processed, 0, 0);
  }, [sourceData, tolerance, feather, removeInteriorHoles, samplePoints, showOriginal]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!previewCanvasRef.current || !sourceData || showOriginal) return;
    const rect = previewCanvasRef.current.getBoundingClientRect();
    const scaleX = sourceData.width / Math.max(1, rect.width);
    const scaleY = sourceData.height / Math.max(1, rect.height);
    const x = Math.round((e.clientX - rect.left) * scaleX);
    const y = Math.round((e.clientY - rect.top) * scaleY);
    setSamplePoints((prev) => [...prev.slice(-7), { x, y }]);
  };

  const handleApply = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !sourceData) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = sourceData.width;
    exportCanvas.height = sourceData.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;
    const processed = computeBackgroundRemovedImageData(sourceData, {
      tolerance,
      feather,
      removeInteriorHoles,
      samplePoints,
    });
    ctx.putImageData(processed, 0, 0);
    const dataUrl = encodeTransparentCanvasCompact(exportCanvas);
    onApply(dataUrl);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-[#111319] border border-[#272A34] p-5 sm:p-6 space-y-5 text-xs"
      >
        <div className="flex items-center justify-between border-b border-[#272A34] pb-3.5">
          <div className="flex items-center gap-2.5">
            <Eraser className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h3 className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6]">
                {title}
              </h3>
              <p className="text-[11px] text-[#A1A6B3]">
                Зургийн дэвсгэр дээр дарж устгах өнгөө нэмэлтээр сонгох боломжтой
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Хаах"
            onClick={onClose}
            className="p-1.5 text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-[#A1A6B3] font-mono">
            Зургийг ачаалж байна...
          </div>
        ) : error ? (
          <div className="p-4 bg-red-950/50 border border-red-500/40 text-red-200 space-y-2">
            <p>{error}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Checkerboard Live Canvas Preview */}
            <div className="md:col-span-7 space-y-2">
              <div
                className="relative border border-[#272A34] overflow-hidden flex items-center justify-center min-h-[280px] max-h-[420px]"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #1b1e28 25%, transparent 25%), linear-gradient(-45deg, #1b1e28 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1e28 75%), linear-gradient(-45deg, transparent 75%, #1b1e28 75%)',
                  backgroundSize: '18px 18px',
                  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
                  backgroundColor: '#111319',
                }}
              >
                <canvas
                  ref={previewCanvasRef}
                  onClick={handleCanvasClick}
                  title="Дэвсгэр өнгө сонгохын тулд дарна уу"
                  className="max-w-full max-h-[400px] w-auto h-auto object-contain cursor-crosshair"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#A1A6B3] font-mono">
                <span>
                  {dimensions.w}×{dimensions.h} px · Сонгосон цэг: {samplePoints.length}
                </span>
                <button
                  type="button"
                  onClick={() => setShowOriginal((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#272A34] bg-[#090A0E] hover:border-[#38BDF8] text-[#F3F4F6] font-sans cursor-pointer"
                >
                  <Eye className="w-3 h-3 text-[#38BDF8]" />
                  <span>{showOriginal ? 'Арилгасан хувилбар харах' : 'Эх зурагтай харьцуулах'}</span>
                </button>
              </div>
            </div>

            {/* Precision Controls */}
            <div className="md:col-span-5 bg-[#090A0E] border border-[#272A34] p-4 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="bg-tol" className="text-[#F3F4F6] font-medium">
                    Өнгөний мэдрэг чанар (Tolerance)
                  </label>
                  <span className="font-mono text-[#38BDF8] tabular-nums">{tolerance}</span>
                </div>
                <input
                  id="bg-tol"
                  type="range"
                  min={8}
                  max={120}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                  className="w-full accent-[#2E90FA] cursor-pointer"
                />
                <p className="text-[11px] text-[#A1A6B3]">
                  Ихэсгэх тусам ижил төстэй сүүдэр болон саарал дэвсгэрийг хамт арилгана.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="bg-feather" className="text-[#F3F4F6] font-medium">
                    Ирмэг зөөлрүүлэх (Feather)
                  </label>
                  <span className="font-mono text-[#38BDF8] tabular-nums">{feather}</span>
                </div>
                <input
                  id="bg-feather"
                  type="range"
                  min={0}
                  max={36}
                  value={feather}
                  onChange={(e) => setFeather(Number(e.target.value))}
                  className="w-full accent-[#2E90FA] cursor-pointer"
                />
              </div>

              <label className="flex items-start gap-2.5 text-[#F3F4F6] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={removeInteriorHoles}
                  onChange={(e) => setRemoveInteriorHoles(e.target.checked)}
                  className="mt-0.5 accent-[#2E90FA]"
                />
                <span className="leading-snug">
                  Дотор талын хаалттай цоорхой арилгах{' '}
                  <span className="block text-[11px] text-[#A1A6B3]">
                    (Чихэвч, цүнхний оосор, хүрээний доторх цагаан зайг устгана)
                  </span>
                </span>
              </label>

              <div className="pt-2 border-t border-[#272A34] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#A1A6B3]">
                  <span className="inline-flex items-center gap-1">
                    <Pipette className="w-3 h-3 text-[#38BDF8]" />
                    <span>Дэвсгэр дээр дарж өнгө сонгох</span>
                  </span>
                  {samplePoints.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSamplePoints([])}
                      className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Цэг арилгах</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#272A34] flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2 border border-[#272A34] text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
                >
                  Болих
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] font-semibold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Хадгалах</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
