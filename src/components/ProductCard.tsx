import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { DEFAULT_BULK_TIERS } from '../data/defaults';
import { formatMnt, resolveProductPriceTiers } from '../utils/storeLogic';
import type { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
  selectedTierIdx?: number;
  onSelect?: (product: Product) => void;
}

export function ProductCard({ product, selectedTierIdx, onSelect }: ProductCardProps) {
  const { storeConfig, setSelectedProduct } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  const globalTiers =
    storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
      ? storeConfig.bulkDiscountTiers
      : DEFAULT_BULK_TIERS;
  const resolvedTiers = resolveProductPriceTiers(product.price, product.priceTiers, globalTiers);
  const entryTier = resolvedTiers[0];
  const bestTier = resolvedTiers[resolvedTiers.length - 1];
  const activeTier =
    selectedTierIdx !== undefined
      ? resolvedTiers[Math.min(selectedTierIdx, Math.max(0, resolvedTiers.length - 1))] ||
        entryTier
      : undefined;
  const moq = product.minOrderQty ?? entryTier?.minQty ?? storeConfig.defaultMoq ?? 15;
  const lowestPrice = bestTier ? bestTier.unitPrice : product.price;
  const entryPrice = entryTier ? entryTier.unitPrice : product.price;

  return (
    <article className="group flex flex-col items-center text-center">
      <button
        type="button"
        onClick={() => (onSelect ? onSelect(product) : setSelectedProduct(product))}
        aria-label={`${product.name} үнийн сонголт ба захиалга нээх`}
        className="w-full text-center cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8]"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#111319] border border-[#272A34] group-hover:border-[#2E90FA]/70 transition-colors duration-300">
          {product.imageUrl && !imgFailed ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#111319] text-center">
              <span className="font-display text-lg tracking-widest text-[#A1A6B3] uppercase">
                ARVISQUE
              </span>
              <span className="text-xs text-[#A1A6B3] mt-2">{product.name}</span>
            </div>
          )}

          {/* Subtle Y2K Technical Corner Brackets on Hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-2.5 w-2.5 h-2.5 border-t border-l border-[#F3F4F6]/0 group-hover:border-[#F3F4F6]/75 transition-colors duration-300"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 w-2.5 h-2.5 border-t border-r border-[#38BDF8]/0 group-hover:border-[#38BDF8]/90 transition-colors duration-300"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 left-2.5 w-2.5 h-2.5 border-b border-l border-[#38BDF8]/0 group-hover:border-[#38BDF8]/90 transition-colors duration-300"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 right-2.5 w-2.5 h-2.5 border-b border-r border-[#F3F4F6]/0 group-hover:border-[#F3F4F6]/75 transition-colors duration-300"
          />
        </div>

        <p className="mt-3 text-[11px] font-mono text-[#A1A6B3] tabular-nums">
          {moq}+ ш доод тоо · {product.category}
        </p>

        <h3 className="mt-1 text-sm sm:text-[15px] font-medium text-[#F3F4F6] group-hover:text-white leading-snug tracking-[-0.01em]">
          {product.name}
        </h3>

        <div className="mt-1.5 space-y-0.5 font-mono tabular-nums">
          {activeTier ? (
            <>
              <p className="text-sm text-[#38BDF8] font-semibold">
                {formatMnt(activeTier.unitPrice, storeConfig.currency)} / ш
              </p>
              <p className="text-[11px] text-[#A1A6B3]">
                {activeTier.label || `${activeTier.minQty}+ ш`} багц
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-[#38BDF8] font-semibold">
                {formatMnt(lowestPrice, storeConfig.currency)} – {formatMnt(entryPrice, storeConfig.currency)}
              </p>
              <p className="text-[11px] text-[#A1A6B3]">
                {bestTier ? `${bestTier.minQty}+ ш` : '100+ ш'} · {resolvedTiers.length} үнийн сонголт
              </p>
            </>
          )}
        </div>
      </button>
    </article>
  );
}
