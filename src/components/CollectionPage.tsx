import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { EditableText } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { ProductCard } from './ProductCard';
import { Y2KStarGlyph } from './SpaceY2KBackdrop';

export function CollectionPage() {
  const { products, storeConfig } = useStore();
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

      <div className="max-w-6xl mx-auto px-6 sm:px-8 py-20 sm:py-28 space-y-12">
        {/* Centered Header */}
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <Y2KStarGlyph size={11} color="#38BDF8" />
            <span className="h-px w-8 bg-[#272A34]" />
            <Y2KStarGlyph size={11} color="#F4F4F6" />
          </div>
          <EditableText
            copyKey="collection_heading"
            as="h1"
            className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] y2k-chrome-text text-center"
          />
          <EditableText
            copyKey="collection_subtitle"
            as="p"
            className="text-sm text-[#A1A1AA] max-w-lg mx-auto text-center"
          />
        </div>

        {/* Centered Category Filters & Live Search */}
        <div className="flex flex-col items-center justify-center gap-6">
          <div
            role="tablist"
            aria-label="Бүтээгдэхүүний ангилал"
            className="flex items-center justify-center flex-wrap gap-2"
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
                  className={`px-4 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer border ${
                    active
                      ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold shadow-[0_0_16px_rgba(46,144,250,0.35)]'
                      : 'bg-[#111319]/85 backdrop-blur-sm text-[#A1A1AA] border-[#272A34] hover:border-[#38BDF8]/60 hover:text-[#F4F4F6]'
                  }`}
                >
                  {cat === 'Бүгд' ? <EditableText copyKey="collection_all_label" as="span" /> : cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full max-w-md mx-auto">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Загварын нэр, код, ангиллаар хайх..."
              aria-label="Цуглуулгаас хайх"
              className="w-full bg-[#111319]/85 backdrop-blur-sm border border-[#272A34] pl-10 pr-9 py-2.5 text-sm text-[#F4F4F6] placeholder:text-[#A1A1AA]/70 focus:outline-none focus:border-[#38BDF8]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Хайлт арилгах"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-xs font-mono text-[#A1A1AA] tabular-nums text-center">
            Нийт {filteredProducts.length} загвар
          </p>
        </div>

        {/* Symmetrical 3-Column Desktop / 2-Column Mobile Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-14 text-center space-y-4">
            <EditableText
              copyKey="collection_empty_title"
              as="p"
              className="text-base font-medium text-[#F4F4F6]"
            />
            <EditableText
              copyKey="collection_empty_desc"
              as="p"
              className="text-sm text-[#A1A1AA]"
            />
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Бүгд');
                setSearchQuery('');
              }}
              className="px-6 py-2.5 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold cursor-pointer"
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
      </div>
    </div>
  );
}
