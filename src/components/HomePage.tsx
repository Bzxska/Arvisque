import React, { useState } from 'react';
import { ArrowRight, Check, Copy, Mail, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_ASSETS } from '../data/defaults';
import { EditableActionButton, EditableText, useHasAnyCopy, useHasCopy } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { ProductCard } from './ProductCard';
import {
  Y2KGlobeTrio,
  Y2KInterlockingRings,
  Y2KOrbitalStarSigil,
  Y2KSectionDivider,
  Y2KStarGlyph,
} from './SpaceY2KBackdrop';
import { formatMnt } from '../utils/storeLogic';

export function HomePage() {
  const { products, storeConfig, navigate, visualEditMode, setSelectedEdit } = useStore();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const activeProducts = products.filter((p) => p.active);
  const featuredProducts = activeProducts.filter((p) => p.featured);
  const showcaseProducts =
    featuredProducts.length > 0 ? featuredProducts : activeProducts;
  const hasPrimaryCta = useHasCopy('hero_cta_primary');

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

      {/* 1. EDITORIAL Y2K LOOKBOOK HERO (INSPIRED BY MONOCHROME STIPPLE + COBALT VISOR POSTER) */}
      <section className="relative w-full min-h-[70vh] sm:min-h-[75vh] flex items-center justify-center overflow-hidden border-b border-[#272A34]">
        {/* Atmospheric Silver-Mist to Matte-Carbon Backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 72% 62% at 50% 34%, rgba(226, 232, 240, 0.22) 0%, rgba(113, 120, 134, 0.14) 38%, #090A0E 84%)',
          }}
        />

        {/* Uploaded Editorial Campaign Visual Framed Center-Back with Clean Portrait Mask */}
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
                'radial-gradient(ellipse 56% 56% at 50% 41%, rgba(0,0,0,0.96) 24%, rgba(0,0,0,0.52) 52%, transparent 74%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 56% 56% at 50% 41%, rgba(0,0,0,0.96) 24%, rgba(0,0,0,0.52) 52%, transparent 74%)',
            }}
            className="w-full max-w-[820px] h-full object-cover object-[50%_22%] opacity-88 contrast-[1.1] select-none"
          />
        </div>

        {/* Measured Contrast Scrims (Feathers Edges + Protects Centered Text Legibility) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#090A0E]/80 via-[#090A0E]/30 to-[#090A0E]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#090A0E] via-[#090A0E]/90 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 46% 38% at 50% 54%, rgba(9, 10, 14, 0.68) 0%, rgba(9, 10, 14, 0.24) 68%, transparent 100%)',
          }}
        />
        {/* Electric Cobalt Visor Bloom Accent */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle 280px at 49% 32%, rgba(46, 144, 250, 0.26) 0%, transparent 72%)',
          }}
        />

        {/* Fine Stipple Grain Overlay Over Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 y2k-stipple-grain opacity-[0.09] mix-blend-screen"
        />

        {/* Y2K Editorial Poster Corner Graphics (Desktop Frame Anchors) */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 max-w-6xl mx-auto px-8 py-10"
        >
          {/* Top-Left Crosshair Reticle */}
          <div className="absolute top-10 left-8 flex flex-col items-start gap-3">
            <EditableText
              copyKey="hero_eyebrow"
              as="p"
              className="pointer-events-auto font-mono text-[11px] tracking-[0.2em] text-[#D4D7DF]/80"
            />
            <svg width="36" height="52" viewBox="0 0 36 52" fill="none" className="opacity-65">
              <line x1="18" y1="0" x2="18" y2="52" stroke="#F3F4F6" strokeWidth="0.9" />
              <line x1="0" y1="20" x2="36" y2="20" stroke="#F3F4F6" strokeWidth="0.9" />
            </svg>
          </div>

          {/* Top-Right Three Interlocking Rings */}
          <div className="absolute top-10 right-8 flex flex-col items-end gap-2.5">
            <EditableText
              copyKey="hero_est_badge"
              as="span"
              className="pointer-events-auto font-mono text-[11px] tracking-[0.2em] text-[#D4D7DF]/80 tabular-nums"
            />
            <Y2KInterlockingRings stroke="#D4D7DF" className="opacity-75" />
          </div>

          {/* Bottom-Left Editorial Index + Wireframe Globe Trio */}
          <div className="absolute bottom-10 left-8 flex items-center gap-4">
            <EditableText
              copyKey="hero_index_label"
              as="span"
              className="pointer-events-auto font-mono text-[11px] text-[#A1A6B3] tabular-nums"
            />
            <span className="w-10 h-px bg-[#A1A6B3]/45" />
            <Y2KGlobeTrio stroke="#D4D7DF" className="opacity-70" />
          </div>

          {/* Bottom-Right Stacked Year & Silver Gradient Bar */}
          <div className="absolute bottom-10 right-8 flex flex-col items-end gap-2.5">
            <div className="pointer-events-auto font-mono text-xs leading-tight text-[#D4D7DF]/85 tabular-nums text-right">
              <EditableText copyKey="hero_year_top" as="div" />
              <EditableText copyKey="hero_year_bottom" as="div" />
            </div>
            <div className="w-24 h-1.5 bg-gradient-to-r from-[#090A0E] via-[#2E90FA] to-[#F3F4F6] border border-[#272A34]" />
          </div>
        </div>

        {/* Centered Focal Editorial Stack */}
        <div className="relative z-10 max-w-4xl mx-auto px-6 sm:px-8 py-24 sm:py-28 flex flex-col items-center text-center gap-5">
          {/* Glowing White-Cobalt Y2K Orbital Star Sigil */}
          <div className="flex items-center justify-center gap-3">
            <Y2KStarGlyph size={10} color="#38BDF8" />
            <Y2KOrbitalStarSigil
              width={66}
              height={40}
              className="drop-shadow-[0_0_16px_rgba(56,189,248,0.55)]"
            />
            <Y2KStarGlyph size={10} color="#38BDF8" />
          </div>

          <EditableText
            copyKey="hero_title"
            as="h1"
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.08] y2k-chrome-text text-center drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
          />

          <EditableText
            copyKey="hero_subtitle"
            as="p"
            className="text-sm sm:text-base text-[#E5E7EB] max-w-2xl mx-auto leading-relaxed text-center drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]"
          />

          {hasPrimaryCta && (
            <div className="pt-5 flex items-center justify-center gap-4 sm:gap-6">
              {/* Meridian Lead-In Hairline (Left) */}
              <span
                aria-hidden="true"
                className="hidden sm:block w-10 md:w-14 h-px bg-gradient-to-r from-transparent via-[#272A34] to-[#38BDF8]/65"
              />

              {/* Niche Chamfered Y2K Archive Aperture Trigger */}
              <div className="relative group inline-flex items-center justify-center">
                {/* Expanding Outer Corner Registration Brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1.5 -left-1.5 w-2.5 h-2.5 border-t border-l border-[#F3F4F6]/65 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:border-[#38BDF8]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1.5 -right-1.5 w-2.5 h-2.5 border-t border-r border-[#38BDF8]/75 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:border-white"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 -left-1.5 w-2.5 h-2.5 border-b border-l border-[#38BDF8]/75 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1 group-hover:translate-y-1 group-hover:border-white"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 -right-1.5 w-2.5 h-2.5 border-b border-r border-[#F3F4F6]/65 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 group-hover:translate-y-1 group-hover:border-[#38BDF8]"
                />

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
                  className="arvisque-aperture-frame relative inline-flex p-[1px] bg-gradient-to-br from-[#F3F4F6]/65 via-[#2E90FA]/55 to-[#F3F4F6]/30 transition-all duration-200 group-hover:from-white group-hover:via-[#38BDF8] group-hover:to-[#2E90FA] shadow-[0_12px_36px_rgba(0,0,0,0.65)] group-hover:shadow-[0_0_32px_rgba(46,144,250,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] cursor-pointer"
                >
                  <span className="arvisque-aperture-core relative inline-flex items-stretch min-h-[50px] bg-[#0B0D14]/95 backdrop-blur-md">
                    {/* Left Optical Orbital Chamber */}
                    <span
                      aria-hidden="true"
                      className="w-12 flex items-center justify-center border-r border-[#272A34] group-hover:border-[#2E90FA]/45 bg-[#111319]/65 transition-colors"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-45"
                      >
                        <ellipse
                          cx="12"
                          cy="12"
                          rx="10"
                          ry="4.2"
                          transform="rotate(-24 12 12)"
                          stroke="#38BDF8"
                          strokeWidth="1.15"
                          strokeOpacity="0.85"
                        />
                        <path
                          d="M12 4.2L13.1 10.9L19.8 12L13.1 13.1L12 19.8L10.9 13.1L4.2 12L10.9 10.9L12 4.2Z"
                          fill="#F3F4F6"
                        />
                      </svg>
                    </span>

                    {/* Center Editorial Collection Label + Metallic Light Sweep */}
                    <span className="relative overflow-hidden px-6 sm:px-8 flex items-center justify-center">
                      <span
                        aria-hidden="true"
                        className="arvisque-aperture-sheen pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.13] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      />
                      <EditableText
                        copyKey="hero_cta_primary"
                        as="span"
                        className="relative font-display text-xs sm:text-sm font-semibold tracking-[0.08em] text-[#F3F4F6] group-hover:text-white whitespace-nowrap transition-colors"
                      />
                    </span>

                    {/* Right Archive Count & Precision Directional Vector */}
                    <span className="px-4 border-l border-[#272A34] group-hover:border-[#2E90FA]/45 flex items-center gap-2.5 bg-[#111319]/75 group-hover:bg-[#2E90FA]/15 transition-colors">
                      {activeProducts.length > 0 && (
                        <span className="font-mono text-[11px] font-medium tabular-nums text-[#38BDF8]">
                          {String(activeProducts.length).padStart(2, '0')}
                        </span>
                      )}
                      <ArrowRight
                        aria-hidden="true"
                        className="w-4 h-4 text-[#F3F4F6] group-hover:text-[#38BDF8] group-hover:translate-x-0.5 transition-all duration-200"
                      />
                    </span>
                  </span>
                </button>
              </div>

              {/* Meridian Lead-In Hairline (Right) */}
              <span
                aria-hidden="true"
                className="hidden sm:block w-10 md:w-14 h-px bg-gradient-to-l from-transparent via-[#272A34] to-[#38BDF8]/65"
              />
            </div>
          )}
        </div>
      </section>

      {/* STORE SPECIFICATIONS STRIP */}
      {hasAnySpec && (
        <section className="border-b border-[#272A34] bg-[#090A0E]/75 backdrop-blur-sm">
          <div className="max-w-6xl mx-auto px-6 sm:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 text-center">
            {hasSpec1 && (
              <div className="space-y-1">
                <EditableText
                  copyKey="spec_1_value"
                  as="p"
                  className="font-mono text-base sm:text-lg font-semibold text-[#F3F4F6] tabular-nums"
                />
                <EditableText
                  copyKey="spec_1_label"
                  as="p"
                  className="text-xs text-[#A1A6B3]"
                />
              </div>
            )}
            {hasSpec2 && (
              <div className="space-y-1">
                <EditableText
                  copyKey="spec_2_value"
                  as="p"
                  className="font-mono text-base sm:text-lg font-semibold text-[#F3F4F6] tabular-nums"
                />
                <EditableText
                  copyKey="spec_2_label"
                  as="p"
                  className="text-xs text-[#A1A6B3]"
                />
              </div>
            )}
            {hasSpec3 && (
              <div className="space-y-1">
                <EditableText
                  copyKey="spec_3_value"
                  as="p"
                  className="font-mono text-base sm:text-lg font-semibold text-[#F3F4F6] tabular-nums"
                />
                <EditableText
                  copyKey="spec_3_label"
                  as="p"
                  className="text-xs text-[#A1A6B3]"
                />
              </div>
            )}
            {hasSpec4 && (
              <div className="space-y-1">
                <EditableText
                  copyKey="spec_4_value"
                  as="p"
                  className="font-mono text-base sm:text-lg font-semibold text-[#F3F4F6] tabular-nums"
                />
                <EditableText
                  copyKey="spec_4_label"
                  as="p"
                  className="text-xs text-[#A1A6B3]"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. FEATURED PRODUCTS SHOWCASE */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 py-24 sm:py-32">
        <div className="max-w-xl mx-auto text-center space-y-3 mb-14 sm:mb-16">
          <div className="flex items-center justify-center gap-2">
            <Y2KStarGlyph size={11} color="#38BDF8" />
            <span className="h-px w-8 bg-[#272A34]" />
            <Y2KStarGlyph size={11} color="#F3F4F6" />
          </div>
          <EditableText
            copyKey="featured_heading"
            as="h2"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F3F4F6] text-center"
          />
          <EditableText
            copyKey="featured_subtitle"
            as="p"
            className="text-sm text-[#A1A6B3] text-center"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6 lg:gap-8">
          {showcaseProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-14 text-center">
          <EditableActionButton
            type="button"
            copyKey="featured_link_label"
            onClick={() => navigate('collection')}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#111319]/85 backdrop-blur-sm border border-[#272A34] hover:border-[#2E90FA]/80 hover:shadow-[0_0_20px_rgba(46,144,250,0.24)] text-xs sm:text-sm font-medium text-[#F3F4F6] transition-all whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-[#38BDF8]" />
          </EditableActionButton>
        </div>
      </section>

      <Y2KSectionDivider />

      {/* 3. BANK-TRANSFER ORDERING GUIDE & LIVE ACCOUNT DETAILS */}
      <section>
        <div className="max-w-6xl mx-auto px-6 sm:px-8 py-24 sm:py-32 space-y-16">
          <div className="max-w-xl mx-auto text-center space-y-3">
            <EditableText
              copyKey="guide_heading"
              as="h2"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F3F4F6] text-center"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-center">
            {hasStep1 && (
              <div className="relative bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-8 flex flex-col items-center space-y-3">
                <EditableText
                  copyKey="guide_step_1_num"
                  as="span"
                  className="font-mono text-xs text-[#38BDF8] tabular-nums"
                />
                <EditableText
                  copyKey="guide_step_1_title"
                  as="h3"
                  className="text-base font-medium text-[#F3F4F6] text-center"
                />
                <EditableText
                  copyKey="guide_step_1_desc"
                  as="p"
                  className="text-sm text-[#A1A6B3] leading-relaxed text-center"
                />
              </div>
            )}

            {hasStep2 && (
              <div className="relative bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-8 flex flex-col items-center space-y-3">
                <EditableText
                  copyKey="guide_step_2_num"
                  as="span"
                  className="font-mono text-xs text-[#38BDF8] tabular-nums"
                />
                <EditableText
                  copyKey="guide_step_2_title"
                  as="h3"
                  className="text-base font-medium text-[#F3F4F6] text-center"
                />
                <EditableText
                  copyKey="guide_step_2_desc"
                  as="p"
                  className="text-sm text-[#A1A6B3] leading-relaxed text-center"
                />
              </div>
            )}

            {hasStep3 && (
              <div className="relative bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-8 flex flex-col items-center space-y-3">
                <EditableText
                  copyKey="guide_step_3_num"
                  as="span"
                  className="font-mono text-xs text-[#38BDF8] tabular-nums"
                />
                <EditableText
                  copyKey="guide_step_3_title"
                  as="h3"
                  className="text-base font-medium text-[#F3F4F6] text-center"
                />
                <EditableText
                  copyKey="guide_step_3_desc"
                  as="p"
                  className="text-sm text-[#A1A6B3] leading-relaxed text-center"
                />
              </div>
            )}
          </div>

          {hasRuralNotice && (
            <div className="max-w-2xl mx-auto text-center">
              <EditableText
                copyKey="rural_delivery_notice"
                as="p"
                className="text-sm text-[#A1A6B3] leading-relaxed text-center"
              />
            </div>
          )}

          {/* Centered Live Receiving Bank Account Surface */}
          <div className="relative max-w-xl mx-auto bg-[#111319]/90 backdrop-blur-md border border-[#272A34] p-8 space-y-6">
            {/* Y2K Corner Bracket Ticks */}
            <span aria-hidden="true" className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#F3F4F6]/65" />
            <span aria-hidden="true" className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#38BDF8]/85" />
            <span aria-hidden="true" className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#38BDF8]/85" />
            <span aria-hidden="true" className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#F3F4F6]/65" />

            <div className="text-center space-y-1.5">
              <EditableText
                copyKey="bank_card_kicker"
                as="p"
                className="text-xs text-[#A1A6B3]"
              />
              <h3 className="font-display text-xl font-semibold text-[#F3F4F6]">
                {storeConfig.bankName}
              </h3>
            </div>

            <div className="space-y-4 text-sm border-t border-[#272A34] pt-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <EditableText
                    copyKey="bank_acc_label"
                    as="p"
                    className="text-xs text-[#A1A6B3]"
                  />
                  <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                    {storeConfig.bankAccountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('acc', storeConfig.bankAccountNumber)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs border border-[#272A34] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer"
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

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#272A34]">
                <div>
                  <EditableText
                    copyKey="bank_holder_label"
                    as="p"
                    className="text-xs text-[#A1A6B3]"
                  />
                  <p className="font-medium text-[#F3F4F6] mt-0.5">
                    {storeConfig.bankAccountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('holder', storeConfig.bankAccountHolder)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs border border-[#272A34] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer"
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

              <div className="pt-3 border-t border-[#272A34] text-center space-y-1">
                <EditableText
                  copyKey="bank_memo_label"
                  as="p"
                  className="text-xs text-[#A1A6B3]"
                />
                <EditableText
                  copyKey="bank_memo_example"
                  as="p"
                  className="font-mono text-sm text-[#F3F4F6]"
                />
              </div>

              <p className="text-xs text-[#A1A6B3] leading-relaxed pt-3 border-t border-[#272A34] text-center">
                {storeConfig.transferInstructions}
              </p>

              <p className="text-xs text-[#A1A6B3] text-center font-mono tabular-nums pt-1">
                Хүргэлт: {formatMnt(storeConfig.shippingFee, storeConfig.currency)} ·{' '}
                {formatMnt(storeConfig.freeShippingThreshold, storeConfig.currency)}+ үнэгүй
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. RETURN POLICY & CONTACT SECTION */}
      {(hasPolicy || hasContact) && (
        <>
          <Y2KSectionDivider />
          <section>
            <div className="max-w-4xl mx-auto px-6 sm:px-8 py-24 sm:py-28 grid grid-cols-1 md:grid-cols-2 gap-14 text-center">
              {hasPolicy && (
                <div className="space-y-3 flex flex-col items-center">
                  <EditableText
                    copyKey="policy_heading"
                    as="h2"
                    className="font-display text-xl sm:text-2xl font-semibold text-[#F3F4F6] text-center"
                  />
                  <EditableText
                    copyKey="policy_body"
                    as="p"
                    className="text-sm text-[#A1A6B3] leading-relaxed max-w-md text-center"
                  />
                </div>
              )}

              {hasContact && (
                <div className="space-y-3 flex flex-col items-center">
                  <EditableText
                    copyKey="contact_heading"
                    as="h2"
                    className="font-display text-xl sm:text-2xl font-semibold text-[#F3F4F6] text-center"
                  />
                  <EditableText
                    copyKey="contact_hours"
                    as="p"
                    className="text-sm text-[#A1A6B3] text-center"
                  />

                  <div className="flex flex-col items-center space-y-2.5 pt-2 text-sm">
                    {storeConfig.contactPhone && (
                      <a
                        href={`tel:${storeConfig.contactPhone}`}
                        className="inline-flex items-center justify-center gap-2 text-[#F3F4F6] hover:text-[#38BDF8] transition-colors"
                      >
                        <Phone className="w-4 h-4 text-[#A1A6B3]" />
                        <span className="font-mono tabular-nums">{storeConfig.contactPhone}</span>
                      </a>
                    )}
                    {storeConfig.contactEmail && (
                      <a
                        href={`mailto:${storeConfig.contactEmail}`}
                        className="inline-flex items-center justify-center gap-2 text-[#F3F4F6] hover:text-[#38BDF8] transition-colors"
                      >
                        <Mail className="w-4 h-4 text-[#A1A6B3]" />
                        <span>{storeConfig.contactEmail}</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
