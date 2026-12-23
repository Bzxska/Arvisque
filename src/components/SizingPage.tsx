import React, { useEffect, useMemo, useState } from 'react';
import { Check, ClipboardPlus, Copy, ExternalLink, Ruler, SlidersHorizontal, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  DEFAULT_BULK_TIERS,
  DEFAULT_CUSTOMIZATION_OPTIONS,
  DEFAULT_GARMENT_COLORS,
} from '../data/defaults';
import {
  computeBulkUnitPrice,
  distributeGroupSizes,
  formatMnt,
  formatSizeBreakdownText,
  isApparelMeasurementEligible,
  recommendSizeForGarment,
  resolveVolumeTier,
} from '../utils/storeLogic';
import { EditableText } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { Y2KSectionDivider, Y2KStarGlyph } from './SpaceY2KBackdrop';
import type { SizeChartMode, SizeChartRow } from '../types/store';

type ChartTabKey = SizeChartMode | 'custom';
type GroupProfile = 'unisex' | 'mens_heavy' | 'womens_heavy';

export function SizingPage() {
  const {
    products,
    storeConfig,
    customerHeight,
    customerWeight,
    setCustomerHeight,
    setCustomerWeight,
    setSelectedProduct,
    addBulkQuoteItem,
    setIsBagOpen,
  } = useStore();

  const activeProducts = useMemo(() => {
    const active = products.filter((p) => p.active);
    const eligible = active.filter((p) => isApparelMeasurementEligible(p));
    return eligible.length > 0 ? eligible : active;
  }, [products]);

  const [selectedProductId, setSelectedProductId] = useState<string>(
    activeProducts[0]?.id || ''
  );
  const [fallbackCategory, setFallbackCategory] = useState<'tops' | 'tees' | 'bottoms'>('tops');

  // Group Size Distribution Planner state
  const [groupHeadcount, setGroupHeadcount] = useState<number>(35);
  const [groupProfile, setGroupProfile] = useState<GroupProfile>('unisex');
  const [copiedGroup, setCopiedGroup] = useState(false);

  useEffect(() => {
    if (!selectedProductId && activeProducts.length > 0) {
      setSelectedProductId(activeProducts[0].id);
    }
  }, [activeProducts, selectedProductId]);

  const selectedGarment = useMemo(
    () => activeProducts.find((p) => p.id === selectedProductId) || activeProducts[0] || null,
    [activeProducts, selectedProductId]
  );

  const syntheticGarment = useMemo(() => {
    if (selectedGarment) return selectedGarment;
    const categoryLabel =
      fallbackCategory === 'tees'
        ? 'Футболк'
        : fallbackCategory === 'bottoms'
        ? 'Өмд'
        : 'Малгайтай цамц';
    return { category: categoryLabel, customSizeChart: null } as unknown as NonNullable<
      typeof selectedGarment
    >;
  }, [selectedGarment, fallbackCategory]);

  const recommendation = useMemo(
    () =>
      recommendSizeForGarment(
        customerHeight,
        customerWeight,
        syntheticGarment,
        storeConfig.sizeCharts
      ),
    [customerHeight, customerWeight, syntheticGarment, storeConfig.sizeCharts]
  );

  const hasCustomChart = Boolean(
    selectedGarment?.customSizeChart && selectedGarment.customSizeChart.rows.length > 0
  );

  const [activeChartTab, setActiveChartTab] = useState<ChartTabKey>(
    hasCustomChart ? 'custom' : recommendation.chartMode
  );

  useEffect(() => {
    if (hasCustomChart) {
      setActiveChartTab('custom');
    } else {
      setActiveChartTab(recommendation.chartMode);
    }
  }, [selectedGarment?.id, fallbackCategory, hasCustomChart, recommendation.chartMode]);

  const tiers = useMemo(
    () =>
      storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
        ? storeConfig.bulkDiscountTiers
        : DEFAULT_BULK_TIERS,
    [storeConfig.bulkDiscountTiers]
  );

  const groupSizes = useMemo(() => {
    const sizes = selectedGarment?.sizes?.length
      ? selectedGarment.sizes
      : fallbackCategory === 'bottoms'
      ? ['S', 'M', 'L', 'XL']
      : ['XS', 'S', 'M', 'L', 'XL', '2XL'];
    return distributeGroupSizes(groupHeadcount, groupProfile, sizes);
  }, [groupHeadcount, groupProfile, selectedGarment, fallbackCategory]);

  const groupTier = useMemo(
    () => resolveVolumeTier(groupHeadcount, tiers),
    [groupHeadcount, tiers]
  );

  const groupUnitPrice = selectedGarment
    ? computeBulkUnitPrice(selectedGarment.price, groupTier.discountPercent)
    : 0;
  const groupEstimatedTotal = groupUnitPrice * groupHeadcount;

  const handleCopyGroupPlan = async () => {
    const garmentLabel =
      selectedGarment?.name ||
      (fallbackCategory === 'tees'
        ? 'Футболк'
        : fallbackCategory === 'bottoms'
        ? 'Өмд'
        : 'Малгайтай цамц / Хүрэм');
    const summary = `${garmentLabel} (${groupHeadcount} ш): ${formatSizeBreakdownText(groupSizes)}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedGroup(true);
      window.setTimeout(() => setCopiedGroup(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleAddGroupPlanToOrder = () => {
    if (!selectedGarment) return;
    const res = addBulkQuoteItem({
      productId: selectedGarment.id,
      sku: selectedGarment.sku,
      name: selectedGarment.name,
      category: selectedGarment.category,
      imageUrl: selectedGarment.imageUrl,
      baseUnitPrice: selectedGarment.price,
      minOrderQty: selectedGarment.minOrderQty ?? storeConfig.defaultMoq ?? 15,
      color: selectedGarment.availableColors?.[0] || DEFAULT_GARMENT_COLORS[0],
      customization:
        selectedGarment.customizationOptions?.[0] || DEFAULT_CUSTOMIZATION_OPTIONS[0],
      customNote: '',
      sizeBreakdown: groupSizes,
      totalQty: groupHeadcount,
    });
    if (res.ok) setIsBagOpen(true);
  };

  const displayedChartRows: SizeChartRow[] = useMemo(() => {
    if (activeChartTab === 'custom' && selectedGarment?.customSizeChart) {
      return selectedGarment.customSizeChart.rows;
    }
    if (activeChartTab !== 'custom') {
      return storeConfig.sizeCharts[activeChartTab] || [];
    }
    return storeConfig.sizeCharts.tops || [];
  }, [activeChartTab, selectedGarment, storeConfig.sizeCharts]);

  const displayedMode: SizeChartMode =
    activeChartTab === 'custom'
      ? selectedGarment?.customSizeChart?.mode || 'tops'
      : activeChartTab;

  const tabOptions: { key: ChartTabKey; label: string }[] = [
    ...(hasCustomChart
      ? [{ key: 'custom' as const, label: 'Загварын тусгай хүснэгт' }]
      : []),
    { key: 'tops', label: 'Дээд хувцас' },
    { key: 'tees', label: 'Футболк' },
    { key: 'bottoms', label: 'Өмд' },
    { key: 'accessories', label: 'Нэмэлт хэрэгсэл' },
  ];

  return (
    <div className="relative bg-transparent">
      <CustomTextBlocksLayer currentView="sizing" />

      <div className="max-w-6xl mx-auto px-6 sm:px-8 py-20 sm:py-24 space-y-16">
        {/* Centered Header */}
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <Y2KStarGlyph size={11} color="#38BDF8" />
            <span className="h-px w-8 bg-[#272A34]" />
            <Y2KStarGlyph size={11} color="#F3F4F6" />
          </div>
          <EditableText
            copyKey="sizing_heading"
            as="h1"
            className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] y2k-chrome-text text-center"
          />
          <EditableText
            copyKey="sizing_subtitle"
            as="p"
            className="text-sm text-[#A1A6B3] max-w-xl mx-auto leading-relaxed text-center"
          />
        </div>

        {/* 1. INDIVIDUAL HEIGHT & WEIGHT CALCULATOR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Inputs */}
          <div className="lg:col-span-6 rounded-3xl bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-7 sm:p-8 space-y-7">
            <div className="space-y-2">
              <label
                htmlFor={activeProducts.length > 0 ? 'sizing-garment-select' : undefined}
                className="block text-xs font-medium text-[#A1A6B3]"
              >
                <EditableText copyKey="sizing_select_label" as="span" />
              </label>
              {activeProducts.length > 0 ? (
                <select
                  id="sizing-garment-select"
                  value={selectedGarment?.id || ''}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full rounded-xl bg-[#090A0E] border border-[#272A34] px-3.5 py-3 text-sm text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                >
                  {activeProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — Суурь {formatMnt(p.price, storeConfig.currency)}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['tops', 'Цамц / Хүрэм'],
                      ['tees', 'Футболк'],
                      ['bottoms', 'Өмд'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFallbackCategory(key)}
                      className={`rounded-xl px-3 py-2.5 text-xs border transition-colors cursor-pointer ${
                        fallbackCategory === key
                          ? 'bg-[#2E90FA] border-[#38BDF8] text-white font-semibold'
                          : 'bg-[#090A0E] border-[#272A34] text-[#A1A6B3] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Height Input + Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="height-num" className="text-sm font-medium text-[#F3F4F6]">
                  <EditableText copyKey="sizing_height_label" as="span" />
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="height-num"
                    type="number"
                    min={130}
                    max={220}
                    value={customerHeight}
                    onChange={(e) => setCustomerHeight(Number(e.target.value) || 170)}
                    className="w-24 rounded-xl bg-[#090A0E] border border-[#272A34] px-3 py-1.5 text-right font-mono text-sm text-[#F3F4F6] tabular-nums focus:outline-none focus:border-[#38BDF8]"
                  />
                  <span className="text-xs text-[#A1A6B3]">см</span>
                </div>
              </div>
              <input
                type="range"
                aria-label="Өндөр сонгох гулсуур"
                min={140}
                max={210}
                value={Math.max(140, Math.min(210, customerHeight))}
                onChange={(e) => setCustomerHeight(Number(e.target.value))}
                className="w-full accent-[#38BDF8] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-[#A1A6B3] tabular-nums">
                <span>140 см</span>
                <span>175 см</span>
                <span>210 см</span>
              </div>
            </div>

            {/* Weight Input + Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="weight-num" className="text-sm font-medium text-[#F3F4F6]">
                  <EditableText copyKey="sizing_weight_label" as="span" />
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="weight-num"
                    type="number"
                    min={35}
                    max={160}
                    value={customerWeight}
                    onChange={(e) => setCustomerWeight(Number(e.target.value) || 70)}
                    className="w-24 rounded-xl bg-[#090A0E] border border-[#272A34] px-3 py-1.5 text-right font-mono text-sm text-[#F3F4F6] tabular-nums focus:outline-none focus:border-[#38BDF8]"
                  />
                  <span className="text-xs text-[#A1A6B3]">кг</span>
                </div>
              </div>
              <input
                type="range"
                aria-label="Жин сонгох гулсуур"
                min={40}
                max={130}
                value={Math.max(40, Math.min(130, customerWeight))}
                onChange={(e) => setCustomerWeight(Number(e.target.value))}
                className="w-full accent-[#38BDF8] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-[#A1A6B3] tabular-nums">
                <span>40 кг</span>
                <span>85 кг</span>
                <span>130 кг</span>
              </div>
            </div>
          </div>

          {/* Right Live Recommendation Output */}
          <div className="lg:col-span-6 rounded-3xl bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-7 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#272A34] pb-5">
              <div className="space-y-1">
                <EditableText
                  copyKey="sizing_result_kicker"
                  as="p"
                  className="text-xs font-mono text-[#A1A6B3]"
                />
                <p className="text-sm text-[#F3F4F6]">
                  {selectedGarment?.name ||
                    (fallbackCategory === 'tees'
                      ? 'Футболк'
                      : fallbackCategory === 'bottoms'
                      ? 'Өмд'
                      : 'Дээд хувцас (Худи / Хүрэм)')}{' '}
                  <span className="text-[#A1A6B3]">
                    · {recommendation.isCustomChart ? 'Тусгай хүснэгт' : 'Ангиллын хүснэгт'}
                  </span>
                </p>
              </div>
              <Ruler className="w-5 h-5 text-[#38BDF8] shrink-0" />
            </div>

            {recommendation.outOfRange ? (
              <div className="space-y-4 text-center flex flex-col items-center py-4">
                <p className="font-display text-2xl font-semibold text-amber-400">
                  Стандарт хязгаараас хэтэрсэн
                </p>
                <p className="text-sm text-[#A1A6B3] leading-relaxed max-w-md">
                  {recommendation.fitAdvice}
                </p>
                {storeConfig.instagramUrl && (
                  <a
                    href={storeConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold transition-colors"
                  >
                    <span>Тусгай хэмжээгээр зөвлөлдөх</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-6 text-center">
                <div className="flex flex-col items-center justify-center gap-1.5">
                  <span
                    data-testid="recommended-size-value"
                    className="font-display text-5xl font-semibold text-[#F3F4F6]"
                  >
                    {recommendation.recommendedSize}
                  </span>
                  {recommendation.betweenSizes && (
                    <span className="text-xs font-mono text-amber-400">
                      Зааг хэмжээ: {recommendation.betweenSizes}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#A1A6B3] leading-relaxed max-w-md mx-auto">
                  {recommendation.fitAdvice}
                </p>

                {recommendation.matchedRow && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-center">
                    {recommendation.matchedRow.chest !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A6B3]">Цээж (хагас)</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.chest} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.shoulder !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A6B3]">Мөр</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.shoulder} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.waist !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A6B3]">Бүсэлхий</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.waist} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.thigh !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A6B3]">Гуя</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.thigh} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.length !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A6B3]">Урт</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.length} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.sleeve !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A6B3]">Ханцуй</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.sleeve} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.inseam !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A6B3]">Дотор урт</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.inseam} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.circumference !== undefined && (
                      <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-3 col-span-2">
                        <p className="text-[11px] text-[#A1A6B3]">Тойрог</p>
                        <p className="font-mono text-base font-medium text-[#F3F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.circumference} см
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {selectedGarment && (
                  <div className="pt-4 border-t border-[#272A34] flex flex-col items-center gap-3">
                    <span className="text-xs font-mono text-[#A1A6B3]">
                      Захиалгаар үйлдвэрлэнэ · Бүх хэмжээ боломжтой
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(selectedGarment)}
                      className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-[#2E90FA]" />
                      <span>Энэ загварын бөөний тохиргоо нээх</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 2. GROUP SIZE DISTRIBUTION PLANNER FOR COORDINATORS */}
        <section className="rounded-3xl bg-[#111319]/90 border border-[#272A34] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#272A34] pb-5">
            <div className="space-y-1">
              <p className="font-mono text-[11px] text-[#38BDF8] uppercase tracking-wider flex items-center gap-2">
                <Users className="w-3.5 h-3.5" />
                Зохион байгуулагчдад зориулсан хэрэгсэл
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F3F4F6]">
                Бүлгийн хэмжээ хуваарилах тооцоолуур
              </h2>
              <p className="text-xs sm:text-sm text-[#A1A6B3]">
                Гишүүн бүрийн хэмжээг цуглуулж амжаагүй бол нийт хүний тооноос урьдчилсан XS–2XL хуваарилалт болон хөнгөлөлтийн шатлалаа харна уу.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-2">
                <label htmlFor="group-headcount" className="block text-xs font-medium text-[#F3F4F6]">
                  Анги / Байгууллагын нийт хүний тоо (ширхэг)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="group-headcount"
                    type="number"
                    min={15}
                    max={1000}
                    value={groupHeadcount}
                    onChange={(e) =>
                      setGroupHeadcount(Math.max(15, Math.min(1000, Number(e.target.value) || 15)))
                    }
                    className="w-28 rounded-xl bg-[#090A0E] border border-[#272A34] px-3 py-2 font-mono text-base text-[#F3F4F6] tabular-nums focus:outline-none focus:border-[#38BDF8]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[20, 35, 50, 100].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGroupHeadcount(n)}
                        className={`rounded-full px-3 py-1.5 text-xs font-mono border cursor-pointer transition-colors ${
                          groupHeadcount === n
                            ? 'bg-[#2E90FA] border-[#38BDF8] text-white font-semibold'
                            : 'bg-[#090A0E] border-[#272A34] text-[#A1A6B3] hover:text-[#F3F4F6]'
                        }`}
                      >
                        {n} ш
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#F3F4F6]">Бүлгийн бүтэц</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['unisex', 'Холимог (Унисекс)'],
                      ['mens_heavy', 'Эрэгтэй давамгай'],
                      ['womens_heavy', 'Эмэгтэй давамгай'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setGroupProfile(key)}
                      className={`rounded-xl px-2.5 py-2 text-xs border transition-colors cursor-pointer ${
                        groupProfile === key
                          ? 'bg-[#F3F4F6] text-[#090A0E] border-[#F3F4F6] font-semibold'
                          : 'bg-[#090A0E] text-[#A1A6B3] border-[#272A34] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-[#090A0E] border border-[#272A34] p-5 space-y-5">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {Object.entries(groupSizes).map(([sz, qty]) => (
                  <div
                    key={sz}
                    className="rounded-xl bg-[#111319] border border-[#272A34] p-3 text-center"
                  >
                    <p className="font-mono text-xs text-[#A1A6B3]">{sz}</p>
                    <p className="font-mono text-xl font-semibold text-[#F3F4F6] tabular-nums mt-0.5">
                      {qty}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#272A34]">
                <div className="text-xs font-mono tabular-nums space-y-0.5">
                  {selectedGarment ? (
                    <>
                      <p className="text-[#A1A6B3]">
                        {selectedGarment.name} · Нэгж:{' '}
                        <span className="text-[#38BDF8]">
                          {formatMnt(groupUnitPrice, storeConfig.currency)}
                        </span>
                        {groupTier.discountPercent > 0 && ` (-${groupTier.discountPercent}%)`}
                      </p>
                      <p className="text-sm font-semibold text-[#F3F4F6]">
                        Урьдчилсан төсөв: {formatMnt(groupEstimatedTotal, storeConfig.currency)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-[#A1A6B3]">
                        Нийт {groupHeadcount} ширхэг
                        {groupTier.discountPercent > 0 && (
                          <span className="text-[#38BDF8]"> · -{groupTier.discountPercent}% хөнгөлөлт</span>
                        )}
                      </p>
                      <p className="text-xs text-[#A1A6B3] font-sans">
                        Хуваарилалтаа хуулж Instagram чатаар илгээнэ үү
                      </p>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyGroupPlan}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 border border-[#272A34] hover:border-[#38BDF8] text-xs text-[#F3F4F6] transition-colors cursor-pointer"
                  >
                    {copiedGroup ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Хуулсан</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Хуваарилалт хуулах</span>
                      </>
                    )}
                  </button>

                  {selectedGarment && (
                    <button
                      type="button"
                      onClick={handleAddGroupPlanToOrder}
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 bg-[#2E90FA] hover:bg-[#1E7AE0] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <ClipboardPlus className="w-3.5 h-3.5" />
                      <span>Жагсаалтад нэмэх ({groupHeadcount} ш)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <Y2KSectionDivider />

        {/* 3. TABBED FULL MEASUREMENT TABLES */}
        <section className="space-y-8 pt-2">
          <div className="flex flex-col items-center text-center gap-5">
            <EditableText
              copyKey="sizing_table_heading"
              as="h2"
              className="font-display text-2xl font-semibold text-[#F3F4F6] text-center"
            />

            <div
              role="tablist"
              aria-label="Хэмжээний хүснэгтийн төрөл"
              className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl bg-[#111319]/90 border border-[#272A34]"
            >
              {tabOptions.map((tab) => {
                const active = activeChartTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveChartTab(tab.key)}
                    className={`rounded-xl px-4 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#2E90FA] text-white font-semibold shadow-[0_0_14px_rgba(46,144,250,0.3)]'
                        : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto rounded-3xl bg-[#111319]/85 backdrop-blur-md border border-[#272A34]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#272A34] text-xs font-mono text-[#A1A6B3]">
                  <th className="py-4 px-5">Хэмжээ</th>
                  <th className="py-4 px-5">Өндөр (см)</th>
                  <th className="py-4 px-5">Жин (кг)</th>
                  {displayedMode === 'bottoms' ? (
                    <>
                      <th className="py-4 px-5">Бүсэлхий</th>
                      <th className="py-4 px-5">Гуя</th>
                      <th className="py-4 px-5">Урт</th>
                      <th className="py-4 px-5">Дотор урт</th>
                    </>
                  ) : displayedMode === 'accessories' ? (
                    <>
                      <th className="py-4 px-5">Тойрог</th>
                      <th className="py-4 px-5">Тайлбар</th>
                    </>
                  ) : (
                    <>
                      <th className="py-4 px-5">Цээж</th>
                      <th className="py-4 px-5">Мөр</th>
                      <th className="py-4 px-5">Урт</th>
                      <th className="py-4 px-5">Ханцуй</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
                {displayedChartRows.map((row) => {
                  const isMatchedRow =
                    !recommendation.outOfRange &&
                    recommendation.recommendedSize === row.size &&
                    ((activeChartTab === 'custom' && recommendation.isCustomChart) ||
                      (activeChartTab !== 'custom' &&
                        !recommendation.isCustomChart &&
                        activeChartTab === recommendation.chartMode));
                  return (
                    <tr
                      key={row.size}
                      className={
                        isMatchedRow
                          ? 'bg-[#2E90FA]/[0.14] text-[#F3F4F6]'
                          : 'text-[#A1A6B3] hover:bg-[#F3F4F6]/[0.03]'
                      }
                    >
                      <td className="py-4 px-5 font-semibold text-[#F3F4F6]">
                        {row.size}
                        {isMatchedRow && (
                          <span className="ml-2 text-[11px] font-sans text-[#38BDF8]">
                            (Танд тохирно)
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        {row.minHeight}–{row.maxHeight}
                      </td>
                      <td className="py-4 px-5">
                        {row.minWeight}–{row.maxWeight}
                      </td>
                      {displayedMode === 'bottoms' ? (
                        <>
                          <td className="py-4 px-5">{row.waist ?? '—'}</td>
                          <td className="py-4 px-5">{row.thigh ?? '—'}</td>
                          <td className="py-4 px-5">{row.length ?? '—'}</td>
                          <td className="py-4 px-5">{row.inseam ?? '—'}</td>
                        </>
                      ) : displayedMode === 'accessories' ? (
                        <>
                          <td className="py-4 px-5">{row.circumference ?? '—'}</td>
                          <td className="py-4 px-5 font-sans text-[#A1A6B3]">
                            {row.notes || '—'}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-4 px-5">{row.chest ?? '—'}</td>
                          <td className="py-4 px-5">{row.shoulder ?? '—'}</td>
                          <td className="py-4 px-5">{row.length ?? '—'}</td>
                          <td className="py-4 px-5">{row.sleeve ?? '—'}</td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
