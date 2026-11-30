import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatMnt } from '../utils/storeLogic';
import type { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { storeConfig, setSelectedProduct } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="group flex flex-col items-center text-center">
      <button
        type="button"
        onClick={() => setSelectedProduct(product)}
        aria-label={`${product.name} дэлгэрэнгүй үзэх`}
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

        <h3 className="mt-4 text-sm sm:text-[15px] font-medium text-[#F3F4F6] group-hover:text-white leading-snug tracking-[-0.01em]">
          {product.name}
        </h3>

        <p className="mt-1 text-sm text-[#A1A6B3] tabular-nums">
          {formatMnt(product.price, storeConfig.currency)}
        </p>
      </button>
    </article>
  );
}
