import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Images,
  MessageCircle,
  Search,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_ASSETS, BULK_OCCASION_META, DEFAULT_BULK_TIERS } from '../data/defaults';
import { resolveVolumeTier, sanitizePhoneInput } from '../utils/storeLogic';
import { EditableActionButton, EditableText } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { Y2KOrbitalStarSigil } from './SpaceY2KBackdrop';

const HOW_MADE_STEPS = [
  { num: '01', title: 'Чатаар дизайн', spec: 'Лого, өнгө, хатгамал' },
  { num: '02', title: 'Загвар нэмнэ', spec: 'Танд тусгайлан нээнэ' },
  { num: '03', title: 'Тоо & Хэмжээ', spec: 'Нийт тоо, S–2XL өгнө' },
  { num: '04', title: 'Оёдол & Хяналт', spec: 'Утасны дугаараар харна' },
];

export function HomePage() {
  const {
    products,
    pastWorks,
    storeConfig,
    navigate,
    setSelectedPastWork,
    openTrackingWithPhone,
    setIsTrackingOpen,
    visualEditMode,
  } = useStore();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [trackPhone, setTrackPhone] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [workImgFailed, setWorkImgFailed] = useState(false);

  const hasActiveProducts = useMemo(() => products.some((p) => p.active), [products]);

  const activeWorks = useMemo(
    () =>
      pastWorks
        .filter((w) => w.active)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    [pastWorks]
  );

  // Show ONLY ONE featured piece from previous collection on the front page
  const spotlightWork = useMemo(
    () => activeWorks.find((w) => w.featured) || activeWorks[0] || null,
    [activeWorks]
  );

  const tiers = useMemo(
    () =>
      storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
        ? [...storeConfig.bulkDiscountTiers].sort((a, b) => a.minQty - b.minQty)
        : DEFAULT_BULK_TIERS,
    [storeConfig.bulkDiscountTiers]
  );

  const minSliderQty = Math.max(1, tiers[0]?.minQty ?? 15);
  const maxSliderQty = Math.max(140, (tiers[tiers.length - 1]?.minQty ?? 100) + 40);
  const [simQty, setSimQty] = useState<number>(() => tiers[1]?.minQty ?? 30);

  const effectiveSimQty = Math.max(minSliderQty, Math.min(maxSliderQty, simQty));
  const tierResolution = useMemo(
    () => resolveVolumeTier(effectiveSimQty, tiers),
    [effectiveSimQty, tiers]
  );

  const maxTierDiscount = Math.max(25, ...tiers.map((t) => t.discountPercent));
  const savingsMeterPct = Math.round((tierResolution.discountPercent / maxTierDiscount) * 100);

  // Compute SVG step-curve coordinates for the number discount chart
  const curveGeometry = useMemo(() => {
    const viewW = 380;
    const viewH = 138;
    const padL = 18;
    const padR = 18;
    const padT = 26;
    const padB = 22;
    const plotW = viewW - padL - padR;
    const plotH = viewH - padT - padB;
    const maxDisc = Math.max(25, ...tiers.map((t) => t.discountPercent));

    const toX = (q: number) => {
      const clamped = Math.max(minSliderQty, Math.min(maxSliderQty, q));
      const ratio = (clamped - minSliderQty) / Math.max(1, maxSliderQty - minSliderQty);
      return padL + ratio * plotW;
    };

    const toY = (discPct: number) => {
      const ratio = Math.max(0, Math.min(1, discPct / maxDisc));
      return padT + plotH * (1 - ratio);
    };

    const segments: string[] = [];
    const nodes: {
      minQty: number;
      discountPercent: number;
      label: string;
      x: number;
      y: number;
      reached: boolean;
    }[] = [];

    tiers.forEach((tier, i) => {
      const x = toX(tier.minQty);
      const y = toY(tier.discountPercent);
      if (i === 0) {
        segments.push(`M ${x.toFixed(1)} ${y.toFixed(1)}`);
      } else {
        const prevY = toY(tiers[i - 1].discountPercent);
        segments.push(`L ${x.toFixed(1)} ${prevY.toFixed(1)}`);
        segments.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      nodes.push({
        minQty: tier.minQty,
        discountPercent: tier.discountPercent,
        label: tier.label || `${tier.minQty}+ ш`,
        x,
        y,
        reached: effectiveSimQty >= tier.minQty,
      });
    });

    const lastY = toY(tiers[tiers.length - 1]?.discountPercent ?? 0);
    const endX = toX(maxSliderQty);
    segments.push(`L ${endX.toFixed(1)} ${lastY.toFixed(1)}`);

    const fullPath = segments.join(' ');
    const areaPath = `${fullPath} L ${endX.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${toX(
      minSliderQty
    ).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const activeX = toX(effectiveSimQty);
    const activeY = toY(tierResolution.discountPercent);
    const midY = padT + plotH * 0.5;
    const clampedCalloutX = Math.max(padL + 38, Math.min(viewW - padR - 38, activeX));

    return {
      viewW,
      viewH,
      padL,
      padR,
      padT,
      plotH,
      midY,
      fullPath,
      areaPath,
      nodes,
      activeX,
      activeY,
      clampedCalloutX,
    };
  }, [tiers, minSliderQty, maxSliderQty, effectiveSimQty, tierResolution.discountPercent]);

  const copyValue = async (label: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openTrackingWithPhone(trackPhone);
  };

  const spotlightOccasion = spotlightWork
    ? BULK_OCCASION_META[spotlightWork.occasion] || BULK_OCCASION_META.other
    : null;

  return (
    <div className="relative bg-transparent">
      <CustomTextBlocksLayer currentView="home" />

      {/* 1. ATMOSPHERIC HERO */}
      <section className="relative w-full min-h-[75vh] lg:min-h-[82vh] flex items-center justify-center overflow-hidden py-16 sm:py-24 bg-transparent">

        {/* Hero Content Layer */}
        <div className="relative z-10 max-w-4xl mx-auto px-6 sm:px-8 text-center space-y-7 flex flex-col items-center">
          <div className="flex items-center justify-center gap-3">
            <Y2KOrbitalStarSigil
              width={48}
              height={26}
              className="drop-shadow-[0_0_16px_rgba(56,189,248,0.55)]"
            />
          </div>

          <div className="space-y-3">
            <EditableText
              copyKey="hero_title"
              as="h1"
              className="font-display text-3xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.035em] leading-[1.1] y2k-chrome-text text-center"
            />

            <p className="text-xs sm:text-sm text-[#A1A6B3] max-w-xl mx-auto leading-relaxed text-center">
              Тоо ширхгээс хамаарсан үнийн сонголтоо харж захиалгаа бүртгүүлээд, дизайнаа манай багтай чатаар тохирч, үйлдвэрлэлийн явцаа энэ вэбээр хянаарай.
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {hasActiveProducts ? (
              <button
                type="button"
                onClick={() => !visualEditMode && navigate('collection')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-lg"
              >
                <span>Үнийн сонголт & Загвар үзэх</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              storeConfig.instagramUrl && (
                <a
                  href={storeConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shadow-lg"
                >
                  <MessageCircle className="w-4 h-4 text-[#2E90FA]" />
                  <span>Instagram чатаар захиалах</span>
                </a>
              )
            )}

            <button
              type="button"
              onClick={() => !visualEditMode && setIsTrackingOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[#090A0E]/85 backdrop-blur-md border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer shadow-lg"
            >
              <Search className="w-4 h-4 text-[#38BDF8]" />
              <span>Захиалга хянах (Код)</span>
            </button>
          </div>

          {/* Occasion Quick Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-6">
            {(
              [
                ['graduation', 'Төгсөлт'],
                ['corporate', 'Байгууллага'],
                ['club_team', 'Клуб - Баг'],
                ['event', 'Арга хэмжээ'],
              ] as const
            ).map(([occKey, label]) => (
              <button
                key={occKey}
                type="button"
                onClick={() => {
                  if (!visualEditMode) {
                    navigate('made');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#111319]/80 backdrop-blur-sm border border-[#272A34] hover:border-[#38BDF8]/60 text-xs text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. SHARP BLUEPRINT 4-STEP HOW IT'S MADE RAIL */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-8 sm:pb-10">
        <div className="relative bg-[#111319]/88 backdrop-blur-md border border-[#272A34]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-px -left-px w-2.5 h-2.5 border-t border-l border-[#38BDF8]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px -right-px w-2.5 h-2.5 border-b border-r border-[#38BDF8]/80"
          />
          <div className="px-5 sm:px-6 py-3 border-b border-[#272A34] flex items-center justify-between gap-3">
            <h2 className="font-display text-sm sm:text-base font-semibold text-[#F3F4F6]">
              Хэрхэн хийгддэг вэ?
            </h2>
            <span className="text-[11px] font-mono text-[#A1A6B3] tabular-nums">
              4 алхамт үйлдвэрлэл
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#272A34]">
            {HOW_MADE_STEPS.map((step) => (
              <div key={step.num} className="px-5 py-4 flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-[#38BDF8] tabular-nums shrink-0 pt-0.5">
                  {step.num}
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-[#F3F4F6] truncate">
                    {step.title}
                  </p>
                  <p className="text-[11px] text-[#A1A6B3] mt-0.5 truncate">{step.spec}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. ASYMMETRIC DUO: ONE SHARP ARCHIVE SPECIMEN + SWEEPING DISCOUNT CURVE */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-8 sm:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: ONLY ONE Example Piece from Previous Collection (Sharp Architectural Specimen) */}
          {spotlightWork && (
            <div className="lg:col-span-5 flex flex-col">
              <div className="flex items-center justify-between gap-3 mb-3 px-0.5">
                <EditableText
                  copyKey="made_home_heading"
                  as="h2"
                  className="font-display text-lg sm:text-xl font-semibold text-[#F3F4F6]"
                />
                <EditableActionButton
                  type="button"
                  copyKey="made_home_link_label"
                  onClick={() => navigate('made')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-white transition-colors whitespace-nowrap cursor-pointer shrink-0"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </EditableActionButton>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPastWork(spotlightWork)}
                className="group relative flex-1 text-left bg-[#111319] border border-[#272A34] hover:border-[#2E90FA]/80 transition-colors overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090A0E] border-b border-[#272A34]">
                  {!spotlightWork.imageUrl || workImgFailed ? (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#161B26] to-[#090A0E] text-xs font-mono text-[#A1A6B3]">
                      {spotlightWork.clientName}
                    </div>
                  ) : (
                    <img
                      src={spotlightWork.imageUrl}
                      alt={spotlightWork.title}
                      referrerPolicy="no-referrer"
                      onError={() => setWorkImgFailed(true)}
                      className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#111319] via-transparent to-transparent"
                  />
                  {/* Contrasting Circular Trigger Inside Sharp Frame */}
                  <span
                    aria-hidden="true"
                    className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-[#090A0E]/85 border border-white/15 flex items-center justify-center text-[#F3F4F6] group-hover:bg-[#2E90FA] group-hover:border-[#38BDF8] transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                      {spotlightOccasion?.shortLabel} · {spotlightWork.quantityProduced} ш · {spotlightWork.yearLabel}
                    </p>
                    <h3 className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6] group-hover:text-white leading-snug">
                      {spotlightWork.title}
                    </h3>
                    <p className="text-xs text-[#A1A6B3] line-clamp-1">
                      {spotlightWork.garmentSummary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#272A34] flex items-center justify-between gap-3 text-xs font-mono text-[#A1A6B3]">
                    <span className="truncate">{spotlightWork.customizationMethod}</span>
                    <span className="text-[#F3F4F6] group-hover:text-[#38BDF8] whitespace-nowrap shrink-0 transition-colors">
                      Дэлгэрэнгүй →
                    </span>
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Right: UNIQUE HYBRID NUMBER DISCOUNTS CURVE (Sharp Architectural + Asymmetric Curved Corner + Precision Ruler) */}
          <div className={spotlightWork ? 'lg:col-span-7 flex flex-col' : 'lg:col-span-12 flex flex-col'}>
            <div className="flex items-center justify-between gap-3 mb-3 px-0.5">
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F3F4F6]">
                Тооны хөнгөлөлтийн муруй
              </h2>
              <span className="font-mono text-xs text-[#A1A6B3] tabular-nums">
                Тоо нэмэгдэх тусам үнэ буурна
              </span>
            </div>

            <div className="flex-1 rounded-none rounded-br-3xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 flex flex-col justify-between gap-5">
              {/* Top Readout + Segmented Savings Meter */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono text-[#A1A6B3] tabular-nums">
                    Захиалгын хэмжээ
                  </p>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="font-display text-3xl sm:text-4xl font-bold text-[#F3F4F6] tabular-nums">
                      {effectiveSimQty}
                    </span>
                    <span className="text-sm font-mono text-[#A1A6B3]">ш</span>
                  </div>
                </div>

                {/* Live Savings Rate Gauge */}
                <div className="flex-1 min-w-[140px] max-w-[200px] hidden sm:block space-y-1.5 pb-1">
                  <div className="flex justify-between font-mono text-[10px] text-[#A1A6B3] tabular-nums">
                    <span>Хэмнэлтийн хүч</span>
                    <span className="text-[#38BDF8]">{savingsMeterPct}%</span>
                  </div>
                  <div className="grid grid-cols-10 gap-1 h-1.5">
                    {Array.from({ length: 10 }).map((_, idx) => {
                      const filled = idx < Math.round(savingsMeterPct / 10);
                      return (
                        <span
                          key={idx}
                          className={`h-full transition-colors ${
                            filled ? 'bg-[#38BDF8]' : 'bg-[#272A34]'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[11px] font-mono text-[#A1A6B3]">Идэвхжих хөнгөлөлт</p>
                  <p
                    className={`font-display text-3xl sm:text-4xl font-bold tabular-nums mt-0.5 ${
                      tierResolution.discountPercent > 0 ? 'text-[#38BDF8]' : 'text-[#D4D7DF]'
                    }`}
                  >
                    {tierResolution.discountPercent > 0
                      ? `-${tierResolution.discountPercent}%`
                      : 'Суурь'}
                  </p>
                </div>
              </div>

              {/* Crisp Sharp SVG Stepped Curve Plot + Tactile Slider */}
              <div className="bg-[#090A0E] border border-[#272A34] p-3.5 sm:p-4">
                <svg
                  viewBox={`0 0 ${curveGeometry.viewW} ${curveGeometry.viewH}`}
                  className="w-full h-32 sm:h-36 overflow-visible select-none"
                  role="img"
                  aria-label="Тоо ширхэг ба хөнгөлөлтийн хувийн муруй"
                >
                  <defs>
                    <linearGradient id="discountCurveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#2E90FA" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Benchmark horizontal hairlines */}
                  <line
                    x1={curveGeometry.padL}
                    y1={curveGeometry.midY}
                    x2={curveGeometry.viewW - curveGeometry.padR}
                    y2={curveGeometry.midY}
                    stroke="#272A34"
                    strokeDasharray="2 4"
                    strokeWidth="1"
                  />
                  <line
                    x1={curveGeometry.padL}
                    y1={curveGeometry.padT + curveGeometry.plotH}
                    x2={curveGeometry.viewW - curveGeometry.padR}
                    y2={curveGeometry.padT + curveGeometry.plotH}
                    stroke="#272A34"
                    strokeWidth="1"
                  />

                  {/* Filled area under step curve */}
                  <path d={curveGeometry.areaPath} fill="url(#discountCurveGrad)" />

                  {/* Stepped curve line */}
                  <path
                    d={curveGeometry.fullPath}
                    fill="none"
                    stroke="#2E90FA"
                    strokeWidth="2.5"
                    strokeLinejoin="miter"
                  />

                  {/* Active quantity crosshair */}
                  <line
                    x1={curveGeometry.activeX}
                    y1={curveGeometry.padT}
                    x2={curveGeometry.activeX}
                    y2={curveGeometry.padT + curveGeometry.plotH}
                    stroke="#38BDF8"
                    strokeDasharray="3 3"
                    strokeWidth="1.2"
                    opacity="0.75"
                  />

                  {/* Interactive Tier Nodes */}
                  {curveGeometry.nodes.map((node) => (
                    <g
                      key={node.minQty}
                      className="cursor-pointer"
                      onClick={() => setSimQty(node.minQty)}
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.reached ? 5.5 : 4.5}
                        fill={node.reached ? '#38BDF8' : '#111319'}
                        stroke={node.reached ? '#F3F4F6' : '#525866'}
                        strokeWidth="1.8"
                      />
                      <text
                        x={node.x}
                        y={curveGeometry.viewH - 4}
                        textAnchor="middle"
                        fill={node.reached ? '#F3F4F6' : '#A1A6B3'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.minQty}+
                      </text>
                      <text
                        x={node.x}
                        y={Math.max(12, node.y - 9)}
                        textAnchor="middle"
                        fill={node.reached ? '#38BDF8' : '#A1A6B3'}
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.discountPercent > 0 ? `-${node.discountPercent}%` : '0%'}
                      </text>
                    </g>
                  ))}

                  {/* Floating Live Scrub Pill Readout */}
                  <g transform={`translate(${curveGeometry.clampedCalloutX}, 8)`}>
                    <rect
                      x="-38"
                      y="-8"
                      width="76"
                      height="17"
                      rx="8.5"
                      fill="#111319"
                      stroke="#38BDF8"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fill="#F3F4F6"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {effectiveSimQty} ш ·{' '}
                      {tierResolution.discountPercent > 0
                        ? `-${tierResolution.discountPercent}%`
                        : '0%'}
                    </text>
                  </g>

                  {/* Live scrub ring */}
                  <circle
                    cx={curveGeometry.activeX}
                    cy={curveGeometry.activeY}
                    r="6"
                    fill="#F3F4F6"
                    stroke="#2E90FA"
                    strokeWidth="2.5"
                  />
                </svg>

                {/* Thin Sharp Track + Rounded Tactile Thumb Slider */}
                <div className="pt-2.5 space-y-2">
                  <input
                    type="range"
                    aria-label="Захиалгын тоо ширхэг сонгох"
                    min={minSliderQty}
                    max={maxSliderQty}
                    value={effectiveSimQty}
                    onChange={(e) => setSimQty(Number(e.target.value))}
                    className="w-full atelier-slider"
                  />
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#A1A6B3] tabular-nums">
                    <span>
                      {tierResolution.nextTier
                        ? `Дараагийн -${tierResolution.nextTier.discountPercent}% шатлалд ${tierResolution.piecesToNextTier} ш дутуу`
                        : 'Хамгийн дээд бөөний хөнгөлөлт идэвхжсэн'}
                    </span>
                    <span className="text-[#38BDF8]">{effectiveSimQty} ш</span>
                  </div>
                </div>
              </div>

              {/* Snap-to-Tier Keys: Sharp Inactive Blocks vs Rounded Highlighted Active Key */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {tiers.map((tier, idx) => {
                  const nextMin = tiers[idx + 1]?.minQty;
                  const isCurrent =
                    effectiveSimQty >= tier.minQty &&
                    (nextMin === undefined || effectiveSimQty < nextMin);
                  return (
                    <button
                      key={`${tier.minQty}-${idx}`}
                      type="button"
                      onClick={() => setSimQty(tier.minQty)}
                      className={`py-2.5 px-3 border text-center transition-all cursor-pointer ${
                        isCurrent
                          ? 'rounded-2xl bg-[#2E90FA]/20 border-[#38BDF8] text-white'
                          : 'rounded-none bg-[#090A0E] border-[#272A34] text-[#A1A6B3] hover:border-[#38BDF8]/60 hover:text-[#F3F4F6]'
                      }`}
                    >
                      <span className="block font-mono text-[11px] font-semibold tabular-nums">
                        {tier.label || `${tier.minQty}+ ш`}
                      </span>
                      <span
                        className={`block font-mono text-xs font-bold tabular-nums mt-0.5 ${
                          isCurrent ? 'text-[#38BDF8]' : 'text-[#D4D7DF]'
                        }`}
                      >
                        {tier.discountPercent > 0 ? `-${tier.discountPercent}%` : 'Суурь'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. COMPACT STUDIO CONTACT & BANK BAR */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-10 sm:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#111319]/88 border border-[#272A34] p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-[#F3F4F6]">Чатаар дизайнаа тохирох</p>
              <p className="font-mono text-[11px] text-[#A1A6B3] tabular-nums">
                Өдөр бүр 10:00 – 20:00
              </p>
            </div>
            {storeConfig.instagramUrl && (
              <a
                href={storeConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Instagram Чат</span>
              </a>
            )}
          </div>

          <div className="rounded-none rounded-tl-2xl bg-[#111319]/90 border border-[#272A34] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#A1A6B3]">
                {storeConfig.bankName} · {storeConfig.depositPercent ?? 50}% урьдчилгаа
              </p>
              <p className="font-mono text-sm font-medium text-[#F3F4F6] tabular-nums">
                {storeConfig.bankAccountNumber} · {storeConfig.bankAccountHolder}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyValue('acc', storeConfig.bankAccountNumber)}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs border border-[#272A34] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer shrink-0"
            >
              {copiedField === 'acc' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Хуулсан</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Данс хуулах</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
