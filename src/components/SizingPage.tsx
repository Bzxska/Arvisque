import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Ruler, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatMnt,
  isApparelMeasurementEligible,
  recommendSizeForGarment,
} from '../utils/storeLogic';
import { EditableText } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { Y2KSectionDivider, Y2KStarGlyph } from './SpaceY2KBackdrop';
import type { SizeChartMode, SizeChartRow } from '../types/store';

type ChartTabKey = SizeChartMode | 'custom';

export function SizingPage() {
  const {
    products,
    storeConfig,
    customerHeight,
    customerWeight,
    setCustomerHeight,
    setCustomerWeight,
    addToCart,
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

  useEffect(() => {
    if (!selectedProductId && activeProducts.length > 0) {
      setSelectedProductId(activeProducts[0].id);
    }
  }, [activeProducts, selectedProductId]);

  const selectedGarment = useMemo(
    () => activeProducts.find((p) => p.id === selectedProductId) || activeProducts[0] || null,
    [activeProducts, selectedProductId]
  );

  const recommendation = useMemo(
    () =>
      recommendSizeForGarment(
        customerHeight,
        customerWeight,
        selectedGarment,
        storeConfig.sizeCharts
      ),
    [customerHeight, customerWeight, selectedGarment, storeConfig.sizeCharts]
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
  }, [selectedGarment?.id, hasCustomChart, recommendation.chartMode]);

  const recommendedStock =
    selectedGarment && recommendation.recommendedSize
      ? selectedGarment.sizeStock?.[recommendation.recommendedSize] ?? 0
      : 0;

  const canAddRecommended = Boolean(
    selectedGarment && recommendation.recommendedSize && recommendedStock > 0
  );

  const handleAddRecommended = () => {
    if (!selectedGarment || !recommendation.recommendedSize || recommendedStock <= 0) return;
    const res = addToCart(selectedGarment, recommendation.recommendedSize, 1);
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

      <div className="max-w-6xl mx-auto px-6 sm:px-8 py-20 sm:py-28 space-y-16">
        {/* Centered Header */}
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <Y2KStarGlyph size={11} color="#38BDF8" />
            <span className="h-px w-8 bg-[#272A34]" />
            <Y2KStarGlyph size={11} color="#F4F4F6" />
          </div>
          <EditableText
            copyKey="sizing_heading"
            as="h1"
            className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] y2k-chrome-text text-center"
          />
          <EditableText
            copyKey="sizing_subtitle"
            as="p"
            className="text-sm text-[#A1A1AA] max-w-xl mx-auto leading-relaxed text-center"
          />
        </div>

        {/* Calculator Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Inputs */}
          <div className="lg:col-span-6 bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-7 sm:p-8 space-y-7">
            <div className="space-y-2">
              <label
                htmlFor="sizing-garment-select"
                className="block text-xs font-medium text-[#A1A1AA]"
              >
                <EditableText copyKey="sizing_select_label" as="span" />
              </label>
              <select
                id="sizing-garment-select"
                value={selectedGarment?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-3 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]"
              >
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatMnt(p.price, storeConfig.currency)}
                  </option>
                ))}
              </select>
            </div>

            {/* Height Input + Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="height-num" className="text-sm font-medium text-[#F4F4F6]">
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
                    className="w-24 bg-[#090A0E] border border-[#272A34] px-3 py-1.5 text-right font-mono text-sm text-[#F4F4F6] tabular-nums focus:outline-none focus:border-[#F4F4F6]"
                  />
                  <span className="text-xs text-[#A1A1AA]">см</span>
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
              <div className="flex justify-between text-[11px] font-mono text-[#A1A1AA] tabular-nums">
                <span>140 см</span>
                <span>175 см</span>
                <span>210 см</span>
              </div>
            </div>

            {/* Weight Input + Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="weight-num" className="text-sm font-medium text-[#F4F4F6]">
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
                    className="w-24 bg-[#090A0E] border border-[#272A34] px-3 py-1.5 text-right font-mono text-sm text-[#F4F4F6] tabular-nums focus:outline-none focus:border-[#F4F4F6]"
                  />
                  <span className="text-xs text-[#A1A1AA]">кг</span>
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
              <div className="flex justify-between text-[11px] font-mono text-[#A1A1AA] tabular-nums">
                <span>40 кг</span>
                <span>85 кг</span>
                <span>130 кг</span>
              </div>
            </div>
          </div>

          {/* Right Live Recommendation Output */}
          <div className="lg:col-span-6 bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-7 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#272A34] pb-5">
              <div className="space-y-1">
                <EditableText
                  copyKey="sizing_result_kicker"
                  as="p"
                  className="text-xs font-mono text-[#A1A1AA]"
                />
                <p className="text-sm text-[#F4F4F6]">
                  {selectedGarment?.name || 'Сонгосон загвар'}{' '}
                  <span className="text-[#A1A1AA]">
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
                <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-md">
                  {recommendation.fitAdvice}
                </p>
                {storeConfig.instagramUrl && (
                  <a
                    href={storeConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold transition-colors"
                  >
                    <span>Тусгай захиалга өгөх (Instagram)</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-6 text-center">
                <div className="flex flex-col items-center justify-center gap-1.5">
                  <span
                    data-testid="recommended-size-value"
                    className="font-display text-5xl font-semibold text-[#F4F4F6]"
                  >
                    {recommendation.recommendedSize}
                  </span>
                  {recommendation.betweenSizes && (
                    <span className="text-xs font-mono text-amber-400">
                      Зааг хэмжээ: {recommendation.betweenSizes}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-md mx-auto">
                  {recommendation.fitAdvice}
                </p>

                {recommendation.matchedRow && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-center">
                    {recommendation.matchedRow.chest !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A1AA]">Цээж (хагас)</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.chest} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.shoulder !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A1AA]">Мөр</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.shoulder} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.waist !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A1AA]">Бүсэлхий</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.waist} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.thigh !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A1AA]">Гуя</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.thigh} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.length !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A1AA]">Урт</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.length} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.sleeve !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A1AA]">Ханцуй</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.sleeve} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.inseam !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3">
                        <p className="text-[11px] text-[#A1A1AA]">Дотор урт</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.inseam} см
                        </p>
                      </div>
                    )}
                    {recommendation.matchedRow.circumference !== undefined && (
                      <div className="bg-[#090A0E] border border-[#272A34] p-3 col-span-2">
                        <p className="text-[11px] text-[#A1A1AA]">Тойрог</p>
                        <p className="font-mono text-base font-medium text-[#F4F4F6] tabular-nums mt-0.5">
                          {recommendation.matchedRow.circumference} см
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {selectedGarment && (
                  <div className="pt-4 border-t border-[#272A34] flex flex-col items-center gap-3">
                    <span className="text-xs font-mono text-[#A1A1AA] tabular-nums">
                      {recommendation.recommendedSize} хэмжээний үлдэгдэл:{' '}
                      <strong className={recommendedStock > 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {recommendedStock > 0 ? `${recommendedStock} ширхэг` : 'Дууссан'}
                      </strong>
                    </span>
                  <button
                      type="button"
                      disabled={!canAddRecommended}
                      onClick={handleAddRecommended}
                      className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-gradient-to-b from-white via-[#F4F4F6] to-[#D4D4D8] hover:from-white hover:to-white disabled:from-[#272A34] disabled:to-[#272A34] disabled:text-[#A1A1AA] disabled:cursor-not-allowed text-[#090A0E] text-xs sm:text-sm font-semibold transition-all hover:shadow-[0_0_24px_rgba(46,144,250,0.38)] whitespace-nowrap cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4 text-[#2E90FA]" />
                      <span>
                        {canAddRecommended
                          ? `${recommendation.recommendedSize} хэмжээг сагсанд нэмэх`
                          : 'Энэ хэмжээ дууссан'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <Y2KSectionDivider />

        {/* Tabbed Full Measurement Tables */}
        <section className="space-y-8 pt-2">
          <div className="flex flex-col items-center text-center gap-5">
            <EditableText
              copyKey="sizing_table_heading"
              as="h2"
              className="font-display text-2xl font-semibold text-[#F4F4F6] text-center"
            />

            <div
              role="tablist"
              aria-label="Хэмжээний хүснэгтийн төрөл"
              className="flex flex-wrap items-center justify-center gap-2"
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
                    className={`px-4 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer border ${
                      active
                        ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold shadow-[0_0_16px_rgba(46,144,250,0.35)]'
                        : 'bg-[#111319]/85 text-[#A1A1AA] border-[#272A34] hover:border-[#38BDF8]/60 hover:text-[#F4F4F6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto bg-[#111319]/85 backdrop-blur-md border border-[#272A34]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#272A34] text-xs font-mono text-[#A1A1AA]">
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
                          ? 'bg-[#2E90FA]/[0.14] text-[#F4F4F6]'
                          : 'text-[#A1A1AA] hover:bg-[#F4F4F6]/[0.03]'
                      }
                    >
                      <td className="py-4 px-5 font-semibold text-[#F4F4F6]">
                        {row.size}
                        {isMatchedRow && (
                          <span className="ml-2 text-[11px] font-sans text-[#F4F4F6]/80">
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
                          <td className="py-4 px-5 font-sans text-[#A1A1AA]">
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
