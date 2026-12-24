import React, { useMemo, useState } from 'react';
import { ArrowRight, ClipboardList, MessageCircle, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { EditableText } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { ProductCard } from './ProductCard';
import { Y2KStarGlyph } from './SpaceY2KBackdrop';

export function CollectionPage() {
  const {
    products,
    storeConfig,
    bulkTotalPieces,
    bulkTotals,
    setIsBagOpen,
    navigate,
    visualEditMode,
  } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('Бүгд');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const categories = useMemo(() => {
    const base = storeConfig.categories.length ? storeConfig.categories : [];
    return ['Бүгд', ...base];
  }, [storeConfig.categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const catOk = selectedCategory === 'Бүгд' || p.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.dropTag || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [activeProducts, selectedCategory, searchQuery]);

  return (
    <div className="relative min-h-[75vh] bg-transparent">
      <CustomTextBlocksLayer currentView="collection" />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-10">
        {/* Centered Header */}
        <div className="max-w-xl mx-auto text-center space-y-2.5">
          <div className="flex items-center justify-center gap-2">
            <Y2KStarGlyph size={10} color="#38BDF8" />
            <span className="h-px w-8 bg-[#272A34]" />
            <Y2KStarGlyph size={10} color="#F4F4F6" />
          </div>
          <EditableText
            copyKey="collection_heading"
            as="h1"
            className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] y2k-chrome-text text-center"
          />
          <EditableText
            copyKey="collection_subtitle"
            as="p"
            className="text-xs sm:text-sm text-[#A1A6B3] max-w-lg mx-auto text-center"
          />
          {bulkTotalPieces > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsBagOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 bg-[#2E90FA] hover:bg-[#1E7AE0] text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>
                  Захиалгын жагсаалт ({bulkTotalPieces} ш
                  {bulkTotals.volumeDiscountPercent > 0
                    ? ` · -${bulkTotals.volumeDiscountPercent}%`
                    : ''}
                  )
                </span>
              </button>
            </div>
          )}
        </div>

        {/* If Studio Has Not Posted Specific Custom Products Yet */}
        {activeProducts.length === 0 ? (
          <div className="max-w-2xl mx-auto rounded-3xl editorial-glass brutalist-glow p-8 sm:p-12 text-center space-y-5">
            <EditableText
              copyKey="collection_no_products_title"
              as="h2"
              className="font-display text-xl sm:text-2xl font-semibold text-[#F3F4F6]"
            />
            <EditableText
              copyKey="collection_no_products_desc"
              as="p"
              className="text-sm text-[#A1A6B3] leading-relaxed max-w-lg mx-auto"
            />
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {storeConfig.instagramUrl && (
                <a
                  href={storeConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => visualEditMode && e.preventDefault()}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <EditableText copyKey="collection_no_products_ig_btn" as="span" />
                </a>
              )}
              <button
                type="button"
                onClick={() => !visualEditMode && navigate('made')}
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6] text-xs font-medium transition-colors cursor-pointer"
              >
                <EditableText copyKey="collection_no_products_made_btn" as="span" />
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Centered Category Filters & Live Search */}
            <div className="flex flex-col items-center justify-center gap-5">
              <div
                role="tablist"
                aria-label="Загварын ангилал"
                className="inline-flex items-center justify-center flex-wrap gap-1.5 p-2 rounded-2xl editorial-glass"
              >
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-xl px-4 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#2E90FA] text-white font-semibold shadow-[0_0_14px_rgba(46,144,250,0.3)]'
                          : 'text-[#A1A6B3] hover:text-[#F4F4F6]'
                      }`}
                    >
                      {cat === 'Бүгд' ? <EditableText copyKey="collection_all_label" as="span" /> : cat}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full max-w-md mx-auto">
                <Search className="w-4 h-4 text-[#A1A6B3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Загвар, код, даавууны төрлөөр хайх..."
                  aria-label="Загвараас хайх"
                  className="w-full rounded-full bg-[#111319]/85 backdrop-blur-sm border border-[#272A34] pl-11 pr-10 py-3 text-sm text-[#F4F4F6] placeholder:text-[#A1A6B3]/70 focus:outline-none focus:border-[#38BDF8]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Хайлт арилгах"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A1A6B3] hover:text-[#F4F4F6] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-xs font-mono text-[#A1A6B3] tabular-nums text-center">
                Нийт {filteredProducts.length} загвар · Дарж тоо ширхэг ба хэмжээгээ оруулна уу
              </p>
            </div>

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-3xl bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-14 text-center space-y-4">
                <EditableText
                  copyKey="collection_empty_title"
                  as="p"
                  className="text-base font-medium text-[#F4F4F6]"
                />
                <EditableText
                  copyKey="collection_empty_desc"
                  as="p"
                  className="text-sm text-[#A1A6B3]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Бүгд');
                    setSearchQuery('');
                  }}
                  className="rounded-full px-6 py-2.5 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <EditableText copyKey="collection_clear_btn" as="span" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 lg:gap-10">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
