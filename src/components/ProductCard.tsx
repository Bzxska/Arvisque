import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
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
    <article className="group flex flex-col items-center text-center transition-transform duration-300 ease-out hover:-translate-y-0.5">
      <button
        type="button"
        onClick={() => (onSelect ? onSelect(product) : setSelectedProduct(product))}
        aria-label={`${product.name} үнийн сонголт ба захиалга нээх`}
        className="w-full text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded-2xl"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[#111319] border border-[#272A34] group-hover:border-[#2E90FA]/70 shadow-[0_12px_32px_rgba(0,0,0,0.4)] transition-colors duration-300">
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

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#090A0E]/75 via-[#090A0E]/20 to-transparent"
          />

          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 w-8 h-8 rounded-full bg-[#090A0E]/75 backdrop-blur-sm border border-white/15 flex items-center justify-center text-[#F3F4F6] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {!activeTier && (
          <p className="mt-3 text-[11px] font-mono text-[#A1A6B3] tabular-nums">
            {moq}+ ш · {product.category}
          </p>
        )}

        <h3
          className={`${
            activeTier ? 'mt-3' : 'mt-1'
          } text-sm sm:text-[15px] font-medium text-[#F3F4F6] group-hover:text-white leading-snug tracking-[-0.01em]`}
        >
          {product.name}
        </h3>

        <div className="mt-1 font-mono tabular-nums">
          {activeTier ? (
            <p className="text-sm text-[#38BDF8] font-semibold">
              {formatMnt(activeTier.unitPrice, storeConfig.currency)} / ш
            </p>
          ) : (
            <p className="text-sm text-[#38BDF8] font-semibold">
              {formatMnt(lowestPrice, storeConfig.currency)} – {formatMnt(entryPrice, storeConfig.currency)}
            </p>
          )}
        </div>
      </button>
    </article>
  );
}
