import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_ASSETS } from '../data/defaults';
import { EditableText } from './EditableText';
import type { StorefrontView } from '../types/store';

export function Navbar() {
  const { view, navigate, cartCount, setIsBagOpen, setIsTrackingOpen, visualEditMode } = useStore();

  const go = (target: StorefrontView) => {
    navigate(target);
  };

  const navItems: { copyKey: string; active: boolean; onClick: () => void }[] = [
    { copyKey: 'nav_home', active: view === 'home', onClick: () => go('home') },
    { copyKey: 'nav_collection', active: view === 'collection', onClick: () => go('collection') },
    { copyKey: 'nav_sizing', active: view === 'sizing', onClick: () => go('sizing') },
    {
      copyKey: 'nav_tracking',
      active: false,
      onClick: () => setIsTrackingOpen(true),
    },
  ];

  return (
    <header
      className={`sticky z-40 bg-[#090A0E]/82 backdrop-blur-md border-b border-[#272A34] no-print ${
        visualEditMode ? 'top-[49px]' : 'top-0'
      }`}
    >
      {/* Top Y2K Silver-Cobalt Orbit Hairline */}
      <div
        aria-hidden="true"
        className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#2E90FA]/75 to-transparent"
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-3.5 pb-3 flex flex-col items-center gap-2.5">
        {/* Top Row: Left Spacer | Dead-Center Brand Logo | Far-Right Minimal Cart Icon + Badge */}
        <div className="w-full grid grid-cols-[44px_1fr_44px] items-center">
          <div aria-hidden="true" />

          <button
            type="button"
            onClick={() => !visualEditMode && go('home')}
            aria-label="ARVISQUE Нүүр хуудас"
            className="justify-self-center flex items-center justify-center h-11 sm:h-12 w-auto whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8]"
          >
            <img
              src={BRAND_ASSETS.wordmark}
              alt="ARVISQUE"
              referrerPolicy="no-referrer"
              className="h-full w-auto object-contain select-none"
            />
          </button>

          <button
            type="button"
            onClick={() => setIsBagOpen(true)}
            aria-label={`Сагс нээх (${cartCount} бараа)`}
            className="justify-self-end relative inline-flex items-center justify-center w-10 h-9 text-[#F3F4F6] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8]"
          >
            <ShoppingBag className="w-[18px] h-[18px] stroke-[1.6]" />
            <span
              data-testid="navbar-cart-count"
              className={`absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full font-mono text-[10px] font-semibold flex items-center justify-center tabular-nums transition-colors ${
                cartCount > 0
                  ? 'bg-[#2E90FA] text-white shadow-[0_0_12px_rgba(46,144,250,0.65)]'
                  : 'bg-[#111319] border border-[#272A34] text-[#A1A6B3]'
              }`}
            >
              {cartCount}
            </span>
          </button>
        </div>

        {/* Centered Navigation Links Row Directly Beneath Brand Logo */}
        <nav
          aria-label="Үндсэн цэс"
          className="flex items-center justify-center gap-5 sm:gap-8"
        >
          {navItems.map((item) =>
            visualEditMode ? (
              <div
                key={item.copyKey}
                className={`text-xs font-medium tracking-wide whitespace-nowrap shrink-0 pb-1 border-b ${
                  item.active
                    ? 'text-[#F3F4F6] border-[#2E90FA]'
                    : 'text-[#A1A6B3] border-transparent'
                }`}
              >
                <EditableText copyKey={item.copyKey} as="span" />
              </div>
            ) : (
              <button
                key={item.copyKey}
                type="button"
                onClick={item.onClick}
                className={`text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-1 border-b ${
                  item.active
                    ? 'text-[#F3F4F6] border-[#2E90FA]'
                    : 'text-[#A1A6B3] border-transparent hover:text-[#F3F4F6]'
                }`}
              >
                <EditableText copyKey={item.copyKey} as="span" />
              </button>
            )
          )}
        </nav>
      </div>
    </header>
  );
}
