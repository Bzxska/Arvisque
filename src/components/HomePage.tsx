import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  MessageCircle,
  Search,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BULK_OCCASION_META, DEFAULT_BULK_TIERS } from '../data/defaults';
import { resolveVolumeTier } from '../utils/storeLogic';
import { EditableActionButton, EditableText, useCopyText } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import {
  Y2KBarcodeObject,
  Y2KChromeBurst,
  Y2KChromeWing,
  Y2KGlobeTrio,
  Y2KInterlockingRings,
  Y2KLuminousHorizonBand,
  Y2KOrbitalLoop,
  Y2KOrbitalStarSigil,
  Y2KStarGlyph,
  Y2KTargetReticle,
  Y2KWireframeGlobe,
} from './SpaceY2KBackdrop';

const HOW_MADE_STEPS = [
  { num: '01', titleKey: 'process_step_1_title', specKey: 'process_step_1_spec' },
  { num: '02', titleKey: 'process_step_2_title', specKey: 'process_step_2_spec' },
  { num: '03', titleKey: 'process_step_3_title', specKey: 'process_step_3_spec' },
  { num: '04', titleKey: 'process_step_4_title', specKey: 'process_step_4_spec' },
] as const;

const HERO_OCCASIONS = [
  { key: 'graduation', num: '01', copyKey: 'hero_occ_1' },
  { key: 'corporate', num: '02', copyKey: 'hero_occ_2' },
  { key: 'club_team', num: '03', copyKey: 'hero_occ_3' },
  { key: 'event', num: '04', copyKey: 'hero_occ_4' },
] as const;

export function HomePage() {
  const {
    products,
    pastWorks,
    storeConfig,
    navigate,
    setSelectedPastWork,
    setIsTrackingOpen,
    visualEditMode,
  } = useStore();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [workImgFailed, setWorkImgFailed] = useState(false);
  const curveBaseLabel = useCopyText('curve_base_label') || 'Суурь';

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
    const viewH = 142;
    const padL = 18;
    const padR = 18;
    const padT = 28;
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
    const clampedCalloutX = Math.max(padL + 42, Math.min(viewW - padR - 42, activeX));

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

  const spotlightOccasion = spotlightWork
    ? BULK_OCCASION_META[spotlightWork.occasion] || BULK_OCCASION_META.other
    : null;

  return (
    <div className="relative bg-transparent">
      <CustomTextBlocksLayer currentView="home" />

      {/* 1. CENTERED OPEN-CANVAS Y2K HERO WITH VECTOR OBJECTS FRAMING THE TEXT */}
      <section className="max-w-5xl mx-auto px-5 sm:px-8 pt-14 sm:pt-24 pb-16 sm:pb-24 text-center flex flex-col items-center">
        {/* Top Centered Y2K Object Crown */}
        <div className="flex items-center justify-center gap-4 sm:gap-6 mb-8">
          <Y2KChromeWing stroke="#F3F4F6" accent="#2E90FA" className="w-16 sm:w-24 h-auto shrink-0" />
          <Y2KWireframeGlobe
            size={62}
            stroke="#F3F4F6"
            accent="#38BDF8"
            className="shrink-0"
          />
          <Y2KChromeWing flip stroke="#F3F4F6" accent="#2E90FA" className="w-16 sm:w-24 h-auto shrink-0" />
        </div>

        {/* Center Headline Framed Directly By Floating Y2K Objects & Subtle Orbital Light Rim */}
        <div className="relative w-full max-w-4xl mx-auto py-5 sm:py-6">
          {/* Subtle Open-Sided Corner Light Brackets Framing Only The Title Zone */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1 sm:left-4 lg:left-8 w-5 sm:w-8 h-5 sm:h-8 border-t border-l border-[#F3F4F6]/65"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-1 sm:right-4 lg:right-8 w-5 sm:w-8 h-5 sm:h-8 border-t border-r border-[#38BDF8]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1 sm:left-4 lg:left-8 w-5 sm:w-8 h-5 sm:h-8 border-b border-l border-[#38BDF8]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-1 sm:right-4 lg:right-8 w-5 sm:w-8 h-5 sm:h-8 border-b border-r border-[#F3F4F6]/65"
          />

          {/* Wide Sweeping Tilted Light-Orbit Passing Behind The Headline */}
          <svg
            aria-hidden="true"
            viewBox="0 0 820 220"
            fill="none"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-auto opacity-65"
          >
            <defs>
              <linearGradient id="heroTitleOrbitGrad" x1="40" y1="140" x2="780" y2="80" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2E90FA" stopOpacity="0.1" />
                <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.55" />
                <stop offset="65%" stopColor="#F3F4F6" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#2E90FA" stopOpacity="0.08" />
              </linearGradient>
            </defs>
            <ellipse
              cx="410"
              cy="110"
              rx="380"
              ry="46"
              transform="rotate(-5 410 110)"
              stroke="url(#heroTitleOrbitGrad)"
              strokeWidth="1.1"
            />
          </svg>

          {/* Left Floating Y2K Starburst + Light Line (Scaled Cleanly On Mobile) */}
          <div
            aria-hidden="true"
            className="flex flex-col items-center gap-2 md:gap-4 absolute -left-1 sm:left-0 md:-left-4 lg:-left-10 top-3 md:top-1/2 md:-translate-y-1/2 origin-top-left scale-[0.55] sm:scale-[0.72] md:scale-100 opacity-85 md:opacity-100 pointer-events-none"
          >
            <Y2KChromeBurst size={44} color="#F3F4F6" accent="#38BDF8" />
            <span className="hidden md:block w-px h-10 bg-gradient-to-b from-[#38BDF8]/70 to-transparent" />
            <Y2KStarGlyph size={14} color="#38BDF8" className="hidden md:block" />
          </div>

          {/* Right Floating Y2K Target Reticle + Light Line (Scaled Cleanly On Mobile) */}
          <div
            aria-hidden="true"
            className="flex flex-col items-center gap-2 md:gap-4 absolute -right-1 sm:right-0 md:-right-4 lg:-right-10 bottom-3 md:bottom-auto md:top-1/2 md:-translate-y-1/2 origin-bottom-right scale-[0.55] sm:scale-[0.72] md:scale-100 opacity-85 md:opacity-100 pointer-events-none"
          >
            <Y2KStarGlyph size={14} color="#F3F4F6" className="hidden md:block" />
            <span className="hidden md:block w-px h-10 bg-gradient-to-b from-transparent to-[#38BDF8]/70" />
            <Y2KTargetReticle size={52} stroke="#A1A6B3" accent="#38BDF8" />
          </div>

          <div className="relative z-10 max-w-3xl mx-auto space-y-6 px-2 sm:px-10">
            <EditableText
              copyKey="hero_title"
              as="h1"
              className="font-display text-4xl sm:text-5xl lg:text-[3.85rem] font-extrabold tracking-[-0.035em] leading-[1.06] y2k-chrome-text text-center"
            />

            {/* Inline Y2K Orbital Divider Between Title & Copy */}
            <div className="flex items-center justify-center gap-4">
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#38BDF8]/70" />
              <Y2KOrbitalLoop className="w-28 sm:w-32 h-auto opacity-90 shrink-0" />
              <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#38BDF8]/70" />
            </div>

            <EditableText
              copyKey="hero_desc"
              as="p"
              className="text-sm sm:text-[15px] text-[#A1A6B3] max-w-xl mx-auto leading-relaxed font-sans text-center"
            />
          </div>
        </div>

        {/* Centered Primary & Unique Chamfer-Bordered Secondary Actions */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-9">
          {hasActiveProducts ? (
            <EditableActionButton
              type="button"
              copyKey="hero_btn_catalog"
              onClick={() => navigate('collection')}
              className="y2k-btn-cut inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-bold tracking-wide transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </EditableActionButton>
          ) : (
            storeConfig.instagramUrl && (
              <a
                href={storeConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => visualEditMode && e.preventDefault()}
                className="y2k-btn-cut inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-bold tracking-wide transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#2E90FA]" />
                <EditableText copyKey="hero_btn_instagram" as="span" />
              </a>
            )
          )}

          {/* Unique Machined Chamfer-Blade Bordered Secondary CTA */}
          <button
            type="button"
            onClick={() => !visualEditMode && setIsTrackingOpen(true)}
            className="group y2k-chamfer-frame p-[1px] bg-gradient-to-r from-[#272A34] via-[#38BDF8]/70 to-[#272A34] hover:from-[#38BDF8] hover:via-[#F3F4F6] hover:to-[#2E90FA] transition-colors cursor-pointer"
          >
            <span className="y2k-chamfer-core inline-flex items-center justify-center gap-2.5 px-7 py-3 bg-[#090A0E] text-[#F3F4F6] group-hover:text-white text-xs sm:text-sm font-semibold whitespace-nowrap">
              <Search className="w-4 h-4 text-[#38BDF8]" />
              <EditableText copyKey="hero_btn_track" as="span" />
            </span>
          </button>
        </div>

        {/* Centered Unboxed Occasion Navigation Row + Y2K Graphic Accents */}
        <div className="w-full max-w-3xl mx-auto mt-14 pt-8 border-t border-[#272A34] space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            {HERO_OCCASIONS.map((occ) => (
              <button
                key={occ.key}
                type="button"
                onClick={() => {
                  if (!visualEditMode) {
                    navigate('made');
                  }
                }}
                className="group inline-flex items-center gap-2 text-center transition-colors cursor-pointer"
              >
                <span className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                  {occ.num}
                </span>
                <EditableText
                  copyKey={occ.copyKey}
                  as="span"
                  className="font-display text-sm sm:text-base font-semibold text-[#F3F4F6] group-hover:text-[#38BDF8] transition-colors whitespace-nowrap"
                />
                <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A6B3] group-hover:text-[#38BDF8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-center gap-5 pt-2">
            <Y2KGlobeTrio stroke="#A1A6B3" className="opacity-75" />
            <Y2KStarGlyph size={11} color="#38BDF8" />
            <Y2KBarcodeObject className="opacity-80" />
          </div>
        </div>
      </section>

      {/* LUMINOUS ECLIPSE HORIZON LIGHT-SEAM DIVIDER */}
      <Y2KLuminousHorizonBand />

      {/* 2. CENTERED FEATURED WORK INSIDE A UNIQUE CHAMFERED SPACE-VIEWPORT BORDER */}
      {spotlightWork && (
        <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16 text-center">
          <div className="flex flex-col items-center gap-3 mb-9">
            <div className="flex items-center justify-center gap-3">
              <Y2KStarGlyph size={12} color="#38BDF8" />
              <EditableText
                copyKey="made_home_heading"
                as="h2"
                className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6] text-center"
              />
              <Y2KStarGlyph size={12} color="#38BDF8" />
            </div>

            <EditableActionButton
              type="button"
              copyKey="made_home_link_label"
              onClick={() => navigate('made')}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#38BDF8] hover:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </EditableActionButton>
          </div>

          <button
            type="button"
            onClick={() => !visualEditMode && setSelectedPastWork(spotlightWork)}
            className="group w-full flex flex-col items-center text-center gap-7 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
          >
            {/* Unique Diagonal-Cut Chamfered Viewport Frame Border Around Photo */}
            <div className="relative w-full p-2.5 sm:p-3">
              {/* Outer Offset Technical Corner Brackets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-[#38BDF8]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 w-7 h-7 border-t border-r border-[#A1A6B3]/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 w-7 h-7 border-b border-l border-[#A1A6B3]/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-[#F3F4F6]"
              />
              {/* Top & Bottom Center Star Anchors on Frame */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 bg-[#090A0E] px-2"
              >
                <Y2KStarGlyph size={11} color="#38BDF8" />
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 bg-[#090A0E] px-2"
              >
                <Y2KStarGlyph size={11} color="#F3F4F6" />
              </span>

              {/* Chamfered Bevel Inner Photo Aperture */}
              <div className="y2k-panel-cut p-[1px] bg-gradient-to-br from-[#38BDF8]/80 via-[#272A34] to-[#F3F4F6]/60 group-hover:from-[#38BDF8] group-hover:to-[#2E90FA] transition-colors">
                <div className="y2k-panel-cut relative aspect-[16/9] w-full overflow-hidden bg-[#111319]">
                  {!spotlightWork.imageUrl || workImgFailed ? (
                    <div className="w-full h-full flex items-center justify-center bg-[#111319] text-xs font-mono text-[#A1A6B3]">
                      {spotlightWork.clientName}
                    </div>
                  ) : (
                    <img
                      src={spotlightWork.imageUrl}
                      alt={spotlightWork.title}
                      referrerPolicy="no-referrer"
                      onError={() => setWorkImgFailed(true)}
                      className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                    />
                  )}

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0E]/55 via-transparent to-transparent"
                  />

                  <span
                    aria-hidden="true"
                    className="y2k-btn-cut absolute top-4 right-5 w-10 h-10 bg-[#090A0E]/90 group-hover:bg-[#2E90FA] flex items-center justify-center text-[#F3F4F6] transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </div>

            {/* Open-Canvas Centered Specimen Copy */}
            <div className="max-w-2xl mx-auto space-y-3.5">
              <p className="font-mono text-xs text-[#38BDF8] tabular-nums">
                {spotlightOccasion?.shortLabel} / {spotlightWork.quantityProduced} ш / {spotlightWork.yearLabel}
              </p>

              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6] group-hover:text-white leading-tight">
                {spotlightWork.title}
              </h3>

              <p className="text-sm text-[#A1A6B3] leading-relaxed">
                {spotlightWork.garmentSummary}
              </p>

              <div className="pt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-mono text-[#A1A6B3]">
                <span>{spotlightWork.customizationMethod}</span>
                <Y2KInterlockingRings stroke="#A1A6B3" className="opacity-70" />
                <EditableText
                  copyKey="made_home_detail_cta"
                  as="span"
                  className="text-[#F3F4F6] group-hover:text-[#38BDF8] font-semibold transition-colors"
                />
              </div>
            </div>
          </button>
        </section>
      )}

      {/* 3. CENTERED OPEN 4-STEP PROCESS WITH UNIQUE DIAMOND-BORDERED INDEX NODES */}
      <section className="max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-20 border-t border-[#272A34] text-center">
        <div className="flex flex-col items-center gap-2.5 mb-12">
          <Y2KOrbitalStarSigil width={62} height={36} />
          <EditableText
            copyKey="process_heading"
            as="h2"
            className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6]"
          />
          <EditableText
            copyKey="process_subtitle"
            as="p"
            className="font-mono text-xs text-[#A1A6B3] tabular-nums"
          />
        </div>

        <div className="relative">
          {/* Connecting Orbital Hairline Behind Step Diamonds On Desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-6 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-[#272A34] via-[#38BDF8]/65 to-[#272A34]"
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
            {HOW_MADE_STEPS.map((step) => (
              <div
                key={step.num}
                className="relative flex flex-col items-center text-center gap-3.5"
              >
                {/* Unique Rotated Double-Border Diamond Node */}
                <div className="relative w-12 h-12 flex items-center justify-center bg-[#090A0E]">
                  <span
                    aria-hidden="true"
                    className="absolute inset-1 rotate-45 border border-[#38BDF8]/80 bg-[#090A0E]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rotate-45 border border-[#272A34]"
                  />
                  <span className="relative z-10 font-mono text-xs font-bold text-[#F3F4F6] tabular-nums">
                    {step.num}
                  </span>
                </div>

                <div className="space-y-1">
                  <EditableText
                    copyKey={step.titleKey}
                    as="p"
                    className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6]"
                  />
                  <EditableText
                    copyKey={step.specKey}
                    as="p"
                    className="text-xs sm:text-sm text-[#A1A6B3] leading-relaxed"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LUMINOUS ECLIPSE HORIZON LIGHT-SEAM DIVIDER */}
      <Y2KLuminousHorizonBand />

      {/* 4. CENTERED DISCOUNT CURVE IN A UNIQUE OPEN-SIDED ASYMMETRIC ORBITAL BRACKET BORDER */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <div className="flex flex-col items-center text-center gap-2 mb-10">
          <div className="flex items-center justify-center gap-3">
            <Y2KStarGlyph size={12} color="#F3F4F6" />
            <EditableText
              copyKey="curve_heading"
              as="h2"
              className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6]"
            />
            <Y2KStarGlyph size={12} color="#F3F4F6" />
          </div>
          <EditableText
            copyKey="curve_subtitle"
            as="p"
            className="font-mono text-xs text-[#A1A6B3] tabular-nums"
          />
        </div>

        {/* Unique Open-Sided Sculptural Bracket Border (Top-Left + Bottom-Right Arms, Open Opposite Sides) */}
        <div className="relative max-w-3xl mx-auto px-5 sm:px-9 py-8 sm:py-10">
          {/* Top-Left Architectural L-Bracket with Double Notch */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-24 sm:w-36 h-16 border-t border-l border-[#38BDF8]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 w-8 h-8 border-t border-l border-[#272A34]"
          />
          {/* Bottom-Right Architectural L-Bracket with Double Notch */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-24 sm:w-36 h-16 border-b border-r border-[#F3F4F6]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 w-8 h-8 border-b border-r border-[#272A34]"
          />
          {/* Opposite Subtle Corner Crosshairs */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 font-mono text-xs text-[#A1A6B3]/70 leading-none"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 font-mono text-xs text-[#38BDF8]/80 leading-none"
          >
            +
          </span>

          <div className="space-y-8">
            {/* Symmetrical Centered Readouts + Flat Savings Meter */}
            <div className="grid grid-cols-2 sm:grid-cols-3 items-end gap-6 text-center">
              <div>
                <EditableText
                  copyKey="curve_qty_label"
                  as="p"
                  className="text-xs font-mono text-[#A1A6B3] tabular-nums"
                />
                <div className="flex items-baseline justify-center gap-2 mt-1">
                  <span className="font-display text-4xl sm:text-5xl font-extrabold text-[#F3F4F6] tabular-nums">
                    {effectiveSimQty}
                  </span>
                  <span className="text-sm font-mono text-[#38BDF8]">ш</span>
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 order-3 sm:order-none space-y-2 pb-1 sm:pb-2 max-w-xs sm:max-w-none w-full mx-auto">
                <div className="flex justify-between font-mono text-[11px] text-[#A1A6B3] tabular-nums">
                  <EditableText copyKey="curve_power_label" as="span" />
                  <span className="text-[#38BDF8] font-semibold">{savingsMeterPct}%</span>
                </div>
                <div className="grid grid-cols-10 gap-1 h-2">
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

              <div>
                <EditableText
                  copyKey="curve_discount_label"
                  as="p"
                  className="text-xs font-mono text-[#A1A6B3]"
                />
                <p
                  className={`font-display text-4xl sm:text-5xl font-extrabold tabular-nums mt-1 ${
                    tierResolution.discountPercent > 0 ? 'text-[#38BDF8]' : 'text-[#F3F4F6]'
                  }`}
                >
                  {tierResolution.discountPercent > 0
                    ? `-${tierResolution.discountPercent}%`
                    : curveBaseLabel}
                </p>
              </div>
            </div>

            {/* Free-Floating SVG Stepped Curve Plot */}
            <div className="py-2 space-y-4">
              <svg
                viewBox={`0 0 ${curveGeometry.viewW} ${curveGeometry.viewH}`}
                className="w-full h-36 sm:h-44 overflow-visible select-none"
                role="img"
                aria-label="Тоо ширхэг ба хөнгөлөлтийн хувийн муруй"
              >
                <defs>
                  <linearGradient id="discountCurveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2E90FA" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#2E90FA" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                <line
                  x1={curveGeometry.padL}
                  y1={curveGeometry.midY}
                  x2={curveGeometry.viewW - curveGeometry.padR}
                  y2={curveGeometry.midY}
                  stroke="#272A34"
                  strokeDasharray="3 4"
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

                <path d={curveGeometry.areaPath} fill="url(#discountCurveGrad)" />

                <path
                  d={curveGeometry.fullPath}
                  fill="none"
                  stroke="#2E90FA"
                  strokeWidth="2.25"
                  strokeLinejoin="miter"
                />

                <line
                  x1={curveGeometry.activeX}
                  y1={curveGeometry.padT}
                  x2={curveGeometry.activeX}
                  y2={curveGeometry.padT + curveGeometry.plotH}
                  stroke="#38BDF8"
                  strokeDasharray="3 3"
                  strokeWidth="1.2"
                />

                {/* Sharp Diamond Tier Nodes (No Circular Dots) */}
                {curveGeometry.nodes.map((node) => (
                  <g
                    key={node.minQty}
                    className="cursor-pointer"
                    onClick={() => setSimQty(node.minQty)}
                  >
                    <rect
                      x={node.x - 4.5}
                      y={node.y - 4.5}
                      width="9"
                      height="9"
                      transform={`rotate(45 ${node.x} ${node.y})`}
                      fill={node.reached ? '#38BDF8' : '#090A0E'}
                      stroke={node.reached ? '#F3F4F6' : '#A1A6B3'}
                      strokeWidth="1.5"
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
                      y={Math.max(12, node.y - 11)}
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

                {/* Clean Floating Readout Callout */}
                <g transform={`translate(${curveGeometry.clampedCalloutX}, 8)`}>
                  <rect
                    x="-42"
                    y="-9"
                    width="84"
                    height="18"
                    rx="0"
                    fill="#090A0E"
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
                    {effectiveSimQty} ш /{' '}
                    {tierResolution.discountPercent > 0
                      ? `-${tierResolution.discountPercent}%`
                      : '0%'}
                  </text>
                </g>

                {/* Live Scrub Diamond Marker */}
                <rect
                  x={curveGeometry.activeX - 5.5}
                  y={curveGeometry.activeY - 5.5}
                  width="11"
                  height="11"
                  transform={`rotate(45 ${curveGeometry.activeX} ${curveGeometry.activeY})`}
                  fill="#F3F4F6"
                  stroke="#2E90FA"
                  strokeWidth="2"
                />
              </svg>

              {/* Thin Sharp Track + Diamond Thumb Slider */}
              <div className="pt-2 space-y-2.5">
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
                    {tierResolution.nextTier ? (
                      `Дараагийн -${tierResolution.nextTier.discountPercent}% шатлалд ${tierResolution.piecesToNextTier} ш дутуу`
                    ) : (
                      <EditableText copyKey="curve_max_tier_note" as="span" />
                    )}
                  </span>
                  <span className="text-[#38BDF8] font-semibold">{effectiveSimQty} ш</span>
                </div>
              </div>
            </div>

            {/* Centered Unboxed Snap-to-Tier Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[#272A34] pt-4">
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
                    className={`pb-3 pt-1 text-center border-b-2 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#38BDF8] text-white'
                        : 'border-transparent text-[#A1A6B3] hover:border-[#272A34] hover:text-[#F3F4F6]'
                    }`}
                  >
                    <span className="block font-mono text-[11px] font-semibold tabular-nums">
                      {tier.label || `${tier.minQty}+ ш`}
                    </span>
                    <span
                      className={`block font-mono text-base font-bold tabular-nums mt-0.5 ${
                        isCurrent ? 'text-[#38BDF8]' : 'text-[#F3F4F6]'
                      }`}
                    >
                      {tier.discountPercent > 0 ? `-${tier.discountPercent}%` : curveBaseLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 5. CENTERED STUDIO CONTACT & BANK BAND WITH UNIQUE NOTCHED TOP/BOTTOM BORDER */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 pb-16 sm:pb-20 pt-4 text-center">
        <div className="relative py-10 px-6 border-y border-[#272A34]">
          {/* Unique Architectural Corner Ticks on Open-Sided Top/Bottom Band */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-px left-0 w-10 h-2.5 border-t-2 border-l border-[#38BDF8]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-px right-0 w-10 h-2.5 border-t-2 border-r border-[#F3F4F6]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px left-0 w-10 h-2.5 border-b-2 border-l border-[#F3F4F6]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px right-0 w-10 h-2.5 border-b-2 border-r border-[#38BDF8]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 items-center">
            <div className="flex flex-col items-center gap-3.5">
              <div className="space-y-1">
                <EditableText
                  copyKey="home_contact_heading"
                  as="p"
                  className="text-sm font-semibold text-[#F3F4F6]"
                />
                <EditableText
                  copyKey="home_contact_hours"
                  as="p"
                  className="font-mono text-xs text-[#A1A6B3] tabular-nums"
                />
              </div>
              {storeConfig.instagramUrl && (
                <a
                  href={storeConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => visualEditMode && e.preventDefault()}
                  className="y2k-btn-cut inline-flex items-center gap-2 px-6 py-2.5 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#2E90FA]" />
                  <EditableText copyKey="home_contact_btn" as="span" />
                </a>
              )}
            </div>

            <div className="flex flex-col items-center gap-3.5 sm:border-l sm:border-[#272A34] sm:pl-10">
              <div className="space-y-1">
                <p className="text-xs text-[#A1A6B3]">
                  {storeConfig.bankName} / {storeConfig.depositPercent ?? 50}% урьдчилгаа
                </p>
                <p className="font-mono text-sm font-semibold text-[#F3F4F6] tabular-nums">
                  {storeConfig.bankAccountNumber} / {storeConfig.bankAccountHolder}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !visualEditMode && copyValue('acc', storeConfig.bankAccountNumber)}
                className="y2k-chamfer-frame p-[1px] bg-[#272A34] hover:bg-[#38BDF8] transition-colors cursor-pointer"
              >
                <span className="y2k-chamfer-core inline-flex items-center gap-2 px-5 py-2 text-xs font-mono bg-[#090A0E] text-[#F3F4F6]">
                  {copiedField === 'acc' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Хуулсан</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <EditableText copyKey="home_bank_copy_btn" as="span" />
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
