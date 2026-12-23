import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  GraduationCap,
  Layers,
  Mail,
  MessageCircle,
  Phone,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_ASSETS, DEFAULT_BULK_TIERS } from '../data/defaults';
import { EditableActionButton, EditableText, useHasAnyCopy, useHasCopy } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { MadeWorksCard } from './MadeWorksPage';
import { ProductCard } from './ProductCard';
import {
  Y2KGlobeTrio,
  Y2KInterlockingRings,
  Y2KOrbitalStarSigil,
  Y2KSectionDivider,
  Y2KStarGlyph,
} from './SpaceY2KBackdrop';
import type { BulkOccasion } from '../types/store';

const OCCASION_QUICK_ACTIONS: {
  id: BulkOccasion;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'graduation', label: 'Төгсөлт', icon: GraduationCap },
  { id: 'corporate', label: 'Байгууллага', icon: Building2 },
  { id: 'club_team', label: 'Клуб · Баг', icon: Trophy },
  { id: 'event', label: 'Арга хэмжээ', icon: Sparkles },
];

export function HomePage() {
  const {
    products,
    pastWorks,
    storeConfig,
    navigate,
    openProductWithQty,
    setSelectedPastWork,
    setIsTrackingOpen,
    startBulkQuoteForOccasion,
    visualEditMode,
    setSelectedEdit,
  } = useStore();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedTierIdx, setSelectedTierIdx] = useState(1);

  const activeProducts = products.filter((p) => p.active);
  const featuredProducts = activeProducts.filter((p) => p.featured);
  const showcaseProducts = (
    featuredProducts.length > 0 ? featuredProducts : activeProducts
  ).slice(0, 4);

  const activeWorks = pastWorks
    .filter((w) => w.active)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  const featuredWorks = activeWorks.filter((w) => w.featured);
  const showcaseWorks = (featuredWorks.length > 0 ? featuredWorks : activeWorks).slice(0, 4);
  const hasPrimaryCta = useHasCopy('hero_cta_primary');

  const tiers =
    storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
      ? [...storeConfig.bulkDiscountTiers].sort((a, b) => a.minQty - b.minQty)
      : DEFAULT_BULK_TIERS;
  const safeTierIdx = Math.min(selectedTierIdx, Math.max(0, tiers.length - 1));
  const activeTier = tiers[safeTierIdx] || tiers[0];

  const copyValue = async (label: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const hasSpec1 = useHasAnyCopy(['spec_1_value', 'spec_1_label']);
  const hasSpec2 = useHasAnyCopy(['spec_2_value', 'spec_2_label']);
  const hasSpec3 = useHasAnyCopy(['spec_3_value', 'spec_3_label']);
  const hasSpec4 = useHasAnyCopy(['spec_4_value', 'spec_4_label']);
  const hasAnySpec = hasSpec1 || hasSpec2 || hasSpec3 || hasSpec4;

  const hasStep1 = useHasAnyCopy(['guide_step_1_title', 'guide_step_1_desc']);
  const hasStep2 = useHasAnyCopy(['guide_step_2_title', 'guide_step_2_desc']);
  const hasStep3 = useHasAnyCopy(['guide_step_3_title', 'guide_step_3_desc']);
  const hasRuralNotice = useHasCopy('rural_delivery_notice');
  const hasPolicy = useHasAnyCopy(['policy_heading', 'policy_body']);
  const hasContact = useHasAnyCopy(['contact_heading', 'contact_hours']);

  return (
    <div className="relative bg-transparent">
      <CustomTextBlocksLayer currentView="home" />

      {/* 1. CLEAN STUDIO HERO */}
      <section className="relative w-full min-h-[58vh] sm:min-h-[66vh] flex flex-col justify-between overflow-hidden border-b border-[#272A34]">
        {/* Atmospheric Silver-Mist to Matte-Carbon Backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 72% 62% at 50% 34%, rgba(226, 232, 240, 0.2) 0%, rgba(113, 120, 134, 0.12) 38%, #090A0E 84%)',
          }}
        />

        {/* Editorial Multi-Garment Visual Framed Center-Back */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <img
            src={BRAND_ASSETS.editorialPoster}
            alt=""
            referrerPolicy="no-referrer"
            style={{
              maskImage:
                'radial-gradient(ellipse 70% 64% at 50% 48%, rgba(0,0,0,0.96) 28%, rgba(0,0,0,0.56) 58%, transparent 78%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 70% 64% at 50% 48%, rgba(0,0,0,0.96) 28%, rgba(0,0,0,0.56) 58%, transparent 78%)',
            }}
            className="w-full max-w-[960px] h-full object-cover object-center opacity-85 contrast-[1.08] select-none"
          />
        </div>

        {/* Contrast Scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#090A0E]/82 via-[#090A0E]/42 to-[#090A0E]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 50% 42% at 50% 50%, rgba(9, 10, 14, 0.72) 0%, rgba(9, 10, 14, 0.3) 68%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 y2k-stipple-grain opacity-[0.08] mix-blend-screen"
        />

        {/* Y2K Editorial Frame Anchors (Desktop only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 max-w-6xl mx-auto px-8 py-8"
        >
          <div className="absolute top-8 left-8 flex flex-col items-start gap-2">
            <EditableText
              copyKey="hero_eyebrow"
              as="p"
              className="pointer-events-auto font-mono text-[11px] tracking-[0.2em] text-[#D4D7DF]/75"
            />
          </div>

          <div className="absolute top-8 right-8 flex flex-col items-end gap-2">
            <EditableText
              copyKey="hero_est_badge"
              as="span"
              className="pointer-events-auto font-mono text-[11px] tracking-[0.2em] text-[#D4D7DF]/75 tabular-nums"
            />
            <Y2KInterlockingRings stroke="#D4D7DF" className="opacity-60" />
          </div>

          <div className="hidden lg:flex absolute bottom-20 left-8 items-center gap-3">
            <EditableText
              copyKey="hero_index_label"
              as="span"
              className="pointer-events-auto font-mono text-[11px] text-[#A1A6B3] tabular-nums"
            />
            <Y2KGlobeTrio stroke="#D4D7DF" className="opacity-55" />
          </div>

          <div className="hidden lg:flex absolute bottom-20 right-8 flex-col items-end gap-1.5">
            <div className="pointer-events-auto font-mono text-xs leading-tight text-[#D4D7DF]/75 tabular-nums text-right">
              <EditableText copyKey="hero_year_top" as="div" />
              <EditableText copyKey="hero_year_bottom" as="div" />
            </div>
          </div>
        </div>

        {/* Centered Focal Editorial Stack */}
        <div className="relative z-10 max-w-3xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-10 sm:pb-14 flex flex-col items-center text-center gap-4 sm:gap-5">
          <Y2KOrbitalStarSigil
            width={58}
            height={34}
            className="drop-shadow-[0_0_16px_rgba(56,189,248,0.5)]"
          />

          <EditableText
            copyKey="hero_title"
            as="h1"
            className="font-display text-3xl sm:text-5xl lg:text-[54px] font-semibold tracking-[-0.03em] leading-[1.08] y2k-chrome-text text-center drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
          />

          <EditableText
            copyKey="hero_subtitle"
            as="p"
            className="text-sm sm:text-base text-[#E5E7EB] max-w-xl mx-auto leading-relaxed text-center drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]"
          />

          {/* Primary + Tracking Actions */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
            {hasPrimaryCta && (
              <button
                type="button"
                onClick={(e) => {
                  if (visualEditMode) {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedEdit({ kind: 'copy', key: 'hero_cta_primary' });
                    return;
                  }
                  navigate('collection');
                }}
                className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 sm:px-7 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-semibold tracking-wide transition-colors whitespace-nowrap cursor-pointer shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
              >
                <EditableText copyKey="hero_cta_primary" as="span" />
                <ArrowRight className="w-4 h-4 text-[#090A0E]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsTrackingOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 sm:px-6 bg-[#111319]/90 backdrop-blur-md border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6] hover:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[#38BDF8]" />
              <span>Захиалга хянах (Код)</span>
            </button>
          </div>

          {/* Quick Occasion Shortcuts (Non-Ecommerce Group Entry) */}
          <div className="pt-3 flex flex-wrap items-center justify-center gap-2">
            {OCCASION_QUICK_ACTIONS.map((occ) => {
              const Icon = occ.icon;
              return (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => startBulkQuoteForOccasion(occ.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090A0E]/75 border border-[#272A34] hover:border-[#38BDF8]/75 text-[11px] font-medium text-[#D4D7DF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{occ.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Bottom Spec Hairline Strip */}
        {hasAnySpec && (
          <div className="relative z-10 border-t border-[#272A34]/80 bg-[#090A0E]/82 backdrop-blur-sm">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 py-4 sm:py-5 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 text-center">
              {hasSpec1 && (
                <div className="space-y-0.5">
                  <EditableText
                    copyKey="spec_1_value"
                    as="p"
                    className="font-mono text-xs sm:text-sm font-semibold text-[#F3F4F6] tabular-nums"
                  />
                  <EditableText copyKey="spec_1_label" as="p" className="text-[11px] text-[#A1A6B3]" />
                </div>
              )}
              {hasSpec2 && (
                <div className="space-y-0.5">
                  <EditableText
                    copyKey="spec_2_value"
                    as="p"
                    className="font-mono text-xs sm:text-sm font-semibold text-[#F3F4F6] tabular-nums"
                  />
                  <EditableText copyKey="spec_2_label" as="p" className="text-[11px] text-[#A1A6B3]" />
                </div>
              )}
              {hasSpec3 && (
                <div className="space-y-0.5">
                  <EditableText
                    copyKey="spec_3_value"
                    as="p"
                    className="font-mono text-xs sm:text-sm font-semibold text-[#F3F4F6] tabular-nums"
                  />
                  <EditableText copyKey="spec_3_label" as="p" className="text-[11px] text-[#A1A6B3]" />
                </div>
              )}
              {hasSpec4 && (
                <div className="space-y-0.5">
                  <EditableText
                    copyKey="spec_4_value"
                    as="p"
                    className="font-mono text-xs sm:text-sm font-semibold text-[#F3F4F6] tabular-nums"
                  />
                  <EditableText copyKey="spec_4_label" as="p" className="text-[11px] text-[#A1A6B3]" />
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2. STUDIO BLANK SILHOUETTES & QUANTITY PRICE TIERS (UNIFIED) */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-8 sm:space-y-10">
        <div className="max-w-xl mx-auto text-center space-y-2.5">
          <EditableText
            copyKey="featured_heading"
            as="h2"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F3F4F6] text-center"
          />
          <EditableText
            copyKey="featured_subtitle"
            as="p"
            className="text-xs sm:text-sm text-[#A1A6B3] text-center leading-relaxed"
          />
        </div>

        {/* Live Quantity Tier Switcher (Updates unit prices on cards directly) */}
        <div className="max-w-2xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {tiers.map((tier, idx) => {
            const isSelected = idx === safeTierIdx;
            return (
              <button
                key={`${tier.minQty}-${idx}`}
                type="button"
                onClick={() => setSelectedTierIdx(idx)}
                className={`px-3 py-2.5 border text-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#2E90FA]/16 border-[#38BDF8] text-white'
                    : 'bg-[#111319]/85 border-[#272A34] text-[#A1A6B3] hover:border-[#38BDF8]/55 hover:text-[#F3F4F6]'
                }`}
              >
                <p className="font-mono text-xs font-semibold tabular-nums">
                  {tier.label || `${tier.minQty}+ ш`}
                </p>
                <p
                  className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                    isSelected ? 'text-[#38BDF8]' : 'text-[#A1A6B3]'
                  }`}
                >
                  {tier.discountPercent > 0 ? `-${tier.discountPercent}% хямдрал` : 'Суурь үнэ'}
                </p>
              </button>
            );
          })}
        </div>

        {/* 4 Base Garments Showing Selected Tier Price */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {showcaseProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              selectedTierIdx={safeTierIdx}
              onSelect={(p) => openProductWithQty(p, activeTier?.minQty ?? 15)}
            />
          ))}
        </div>

        <div className="text-center pt-1">
          <EditableActionButton
            type="button"
            copyKey="featured_link_label"
            onClick={() => navigate('collection')}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#111319]/85 border border-[#272A34] hover:border-[#38BDF8] text-xs font-medium text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5 text-[#38BDF8]" />
          </EditableActionButton>
        </div>
      </section>

      {/* 3. MADE WORKS SHOWCASE (REAL CLIENT PRODUCTION ARCHIVE) */}
      {showcaseWorks.length > 0 && (
        <>
          <Y2KSectionDivider />
          <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-8 sm:space-y-10">
            <div className="max-w-xl mx-auto text-center space-y-2.5">
              <div className="flex items-center justify-center gap-2">
                <Y2KStarGlyph size={10} color="#38BDF8" />
                <span className="h-px w-8 bg-[#272A34]" />
                <Y2KStarGlyph size={10} color="#F3F4F6" />
              </div>
              <EditableText
                copyKey="made_home_heading"
                as="h2"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F3F4F6] text-center"
              />
              <EditableText
                copyKey="made_home_subtitle"
                as="p"
                className="text-xs sm:text-sm text-[#A1A6B3] text-center leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7">
              {showcaseWorks.map((work) => (
                <MadeWorksCard
                  key={work.id}
                  work={work}
                  onOpen={setSelectedPastWork}
                />
              ))}
            </div>

            <div className="text-center pt-1">
              <EditableActionButton
                type="button"
                copyKey="made_home_link_label"
                onClick={() => navigate('made')}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#111319]/85 border border-[#272A34] hover:border-[#38BDF8] text-xs font-medium text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5 text-[#38BDF8]" />
              </EditableActionButton>
            </div>
          </section>
        </>
      )}

      <Y2KSectionDivider />

      {/* 4. SIMPLE 3-STEP WORKFLOW + CHAT DESIGN & BANK DETAILS */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-10 sm:space-y-12">
        <div className="max-w-xl mx-auto text-center space-y-2">
          <EditableText
            copyKey="guide_heading"
            as="h2"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F3F4F6] text-center"
          />
          {hasRuralNotice && (
            <EditableText
              copyKey="rural_delivery_notice"
              as="p"
              className="text-xs sm:text-sm text-[#A1A6B3] leading-relaxed text-center"
            />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {hasStep1 && (
            <div className="bg-[#111319]/85 border border-[#272A34] p-5 sm:p-6 space-y-2">
              <EditableText
                copyKey="guide_step_1_num"
                as="span"
                className="font-mono text-xs text-[#38BDF8] tabular-nums"
              />
              <EditableText
                copyKey="guide_step_1_title"
                as="h3"
                className="text-sm sm:text-base font-medium text-[#F3F4F6]"
              />
              <EditableText
                copyKey="guide_step_1_desc"
                as="p"
                className="text-xs sm:text-sm text-[#A1A6B3] leading-relaxed"
              />
            </div>
          )}

          {hasStep2 && (
            <div className="bg-[#111319]/85 border border-[#272A34] p-5 sm:p-6 space-y-2">
              <EditableText
                copyKey="guide_step_2_num"
                as="span"
                className="font-mono text-xs text-[#38BDF8] tabular-nums"
              />
              <EditableText
                copyKey="guide_step_2_title"
                as="h3"
                className="text-sm sm:text-base font-medium text-[#F3F4F6]"
              />
              <EditableText
                copyKey="guide_step_2_desc"
                as="p"
                className="text-xs sm:text-sm text-[#A1A6B3] leading-relaxed"
              />
            </div>
          )}

          {hasStep3 && (
            <div className="bg-[#111319]/85 border border-[#272A34] p-5 sm:p-6 space-y-2">
              <EditableText
                copyKey="guide_step_3_num"
                as="span"
                className="font-mono text-xs text-[#38BDF8] tabular-nums"
              />
              <EditableText
                copyKey="guide_step_3_title"
                as="h3"
                className="text-sm sm:text-base font-medium text-[#F3F4F6]"
              />
              <EditableText
                copyKey="guide_step_3_desc"
                as="p"
                className="text-xs sm:text-sm text-[#A1A6B3] leading-relaxed"
              />
            </div>
          )}
        </div>

        {/* Compact 2-Column Studio Chat / Contact & Deposit Bank Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Left: Direct Chat & Contact */}
          {(hasContact || hasPolicy) && (
            <div className="bg-[#111319]/85 border border-[#272A34] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                {hasContact && (
                  <div className="space-y-1.5">
                    <EditableText
                      copyKey="contact_heading"
                      as="h3"
                      className="font-display text-lg font-semibold text-[#F3F4F6]"
                    />
                    <EditableText
                      copyKey="contact_hours"
                      as="p"
                      className="text-xs text-[#A1A6B3]"
                    />
                  </div>
                )}

                {hasPolicy && (
                  <div className="pt-3 border-t border-[#272A34] space-y-1">
                    <EditableText
                      copyKey="policy_heading"
                      as="p"
                      className="text-xs font-medium text-[#D4D7DF]"
                    />
                    <EditableText
                      copyKey="policy_body"
                      as="p"
                      className="text-xs text-[#A1A6B3] leading-relaxed"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#272A34]">
                {storeConfig.instagramUrl && (
                  <a
                    href={storeConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Чатаар дизайнаа тохирох</span>
                  </a>
                )}
                {storeConfig.contactPhone && (
                  <a
                    href={`tel:${storeConfig.contactPhone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#272A34] hover:border-[#38BDF8] text-xs text-[#F3F4F6] font-mono tabular-nums transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>{storeConfig.contactPhone}</span>
                  </a>
                )}
                {storeConfig.contactEmail && (
                  <a
                    href={`mailto:${storeConfig.contactEmail}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#272A34] hover:border-[#38BDF8] text-xs text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>{storeConfig.contactEmail}</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Right: Compact Deposit & Invoice Bank Info */}
          <div className="relative bg-[#111319]/90 border border-[#272A34] p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-[#272A34] pb-3">
              <div>
                <EditableText copyKey="bank_card_kicker" as="p" className="text-[11px] text-[#A1A6B3]" />
                <h3 className="font-display text-lg font-semibold text-[#F3F4F6] mt-0.5">
                  {storeConfig.bankName}
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                {storeConfig.depositPercent ?? 50}% урьдчилгаа · {storeConfig.leadTimeText || '7–14 хоног'}
              </span>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <EditableText copyKey="bank_acc_label" as="p" className="text-[11px] text-[#A1A6B3]" />
                  <p className="font-mono text-sm sm:text-base font-medium text-[#F3F4F6] tabular-nums">
                    {storeConfig.bankAccountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('acc', storeConfig.bankAccountNumber)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#272A34] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer shrink-0"
                >
                  {copiedField === 'acc' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Хуулсан</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Хуулах</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#272A34]">
                <div>
                  <EditableText copyKey="bank_holder_label" as="p" className="text-[11px] text-[#A1A6B3]" />
                  <p className="font-medium text-[#F3F4F6] text-xs sm:text-sm">
                    {storeConfig.bankAccountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('holder', storeConfig.bankAccountHolder)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#272A34] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer shrink-0"
                >
                  {copiedField === 'holder' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Хуулсан</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Хуулах</span>
                    </>
                  )}
                </button>
              </div>

              <div className="pt-2.5 border-t border-[#272A34] flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A6B3]">
                <div className="flex items-center gap-2">
                  <EditableText copyKey="bank_memo_label" as="span" />:
                  <EditableText copyKey="bank_memo_example" as="span" className="font-mono text-[#F3F4F6]" />
                </div>
              </div>
              <p className="text-xs text-[#A1A6B3] leading-relaxed">
                {storeConfig.transferInstructions}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
