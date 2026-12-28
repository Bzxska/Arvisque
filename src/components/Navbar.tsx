import React from 'react';
import { ClipboardList, Home, Images, Layers, MessageCircle, PackageSearch, Ruler } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_ASSETS } from '../data/defaults';
import { EditableText } from './EditableText';
import type { StorefrontView } from '../types/store';

export function Navbar() {
  const {
    view,
    navigate,
    products,
    storeConfig,
    brandName,
    bulkTotalPieces,
    setIsBagOpen,
    setIsTrackingOpen,
    visualEditMode,
  } = useStore();

  const hasActiveProducts = products.some((p) => p.active);

  const go = (target: StorefrontView) => {
    navigate(target);
  };

  const navItems: {
    copyKey: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      copyKey: 'nav_home',
      mobileLabel: 'Нүүр',
      icon: Home,
      active: view === 'home',
      onClick: () => go('home'),
    },
    ...(hasActiveProducts
      ? [
          {
            copyKey: 'nav_collection',
            mobileLabel: 'Загвар',
            icon: Layers,
            active: view === 'collection',
            onClick: () => go('collection'),
          },
        ]
      : []),
    {
      copyKey: 'nav_made',
      mobileLabel: 'Бүтээл',
      icon: Images,
      active: view === 'made',
      onClick: () => go('made'),
    },
    {
      copyKey: 'nav_sizing',
      mobileLabel: 'Хэмжээ',
      icon: Ruler,
      active: view === 'sizing',
      onClick: () => go('sizing'),
    },
    {
      copyKey: 'nav_tracking',
      mobileLabel: 'Хянах',
      icon: PackageSearch,
      active: false,
      onClick: () => setIsTrackingOpen(true),
    },
  ];

  const mobileGridColsClass = navItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4';

  return (
    <>
      <header
        className={`sticky z-40 editorial-glass border-b border-[#272A34] no-print ${
          visualEditMode ? 'top-[49px]' : 'top-0'
        }`}
      >
        <div
          aria-hidden="true"
          className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#2E90FA]/85 to-transparent"
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-2 sm:py-3 grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-2">
          {/* Top-Left Emblem */}
          <button
            type="button"
            onClick={() => !visualEditMode && go('home')}
            aria-label={`${brandName} лого — Нүүр хуудас`}
            className="col-start-1 row-start-1 sm:row-span-2 justify-self-start self-center h-10 sm:h-20 w-auto flex items-center justify-center shrink-0 cursor-pointer transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] rounded-xl"
          >
            <img
              src={BRAND_ASSETS.topLeftLogo}
              alt={`${brandName} эмблем`}
              className="h-full w-auto object-contain select-none pointer-events-none"
            />
          </button>

          {/* Dead-Center Brand Wordmark */}
          <button
            type="button"
            onClick={() => !visualEditMode && go('home')}
            aria-label={`${brandName} Нүүр хуудас`}
            className="col-start-2 row-start-1 justify-self-center flex items-center justify-center h-8 sm:h-11 w-auto whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] rounded-lg"
          >
            <img
              src={BRAND_ASSETS.wordmark}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="h-full w-auto object-contain select-none"
            />
          </button>

          {/* Far-Right Action */}
          {hasActiveProducts || bulkTotalPieces > 0 ? (
            <button
              type="button"
              onClick={() => !visualEditMode && setIsBagOpen(true)}
              aria-label={`Захиалгын жагсаалт нээх (${bulkTotalPieces} ширхэг)`}
              className={`col-start-3 row-start-1 sm:row-span-2 justify-self-end self-center inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] ${
                bulkTotalPieces > 0
                  ? 'bg-[#2E90FA]/15 border-[#2E90FA] text-[#F3F4F6] hover:bg-[#2E90FA]/25'
                  : 'bg-[#111319]/80 border-[#272A34] text-[#D4D7DF] hover:border-[#38BDF8]/70 hover:text-white'
              }`}
            >
              <ClipboardList className="w-4 h-4 stroke-[1.7] text-[#38BDF8]" />
              <EditableText copyKey="nav_bag_label" as="span" className="hidden sm:inline" />
              <span
                data-testid="navbar-bulk-count"
                className="font-mono text-[11px] font-semibold tabular-nums text-white"
              >
                {bulkTotalPieces} ш
              </span>
            </button>
          ) : (
            storeConfig.instagramUrl && (
              <a
                href={storeConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => visualEditMode && e.preventDefault()}
                className="col-start-3 row-start-1 sm:row-span-2 justify-self-end self-center inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold bg-[#111319]/85 border border-[#272A34] hover:border-[#38BDF8]/70 text-[#F3F4F6] hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8]"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#38BDF8]" />
                <EditableText copyKey="nav_instagram_label" as="span" className="hidden sm:inline" />
              </a>
            )
          )}

          {/* Desktop Centered Navigation Links Row Directly Beneath Brand Wordmark */}
          <nav
            aria-label="Үндсэн цэс"
            className="hidden sm:flex col-start-2 row-start-2 justify-self-center items-center justify-center gap-7"
          >
            {navItems.map((item) =>
              visualEditMode ? (
                <div
                  key={item.copyKey}
                  className={`text-xs font-medium tracking-wide whitespace-nowrap shrink-0 pb-1.5 border-b-2 ${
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
                  className={`text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-1.5 border-b-2 ${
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

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Гар утасны үндсэн цэс"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 editorial-glass border-t border-[#272A34] pb-[env(safe-area-inset-bottom)] no-print"
      >
        <div className={`grid ${mobileGridColsClass} items-stretch h-14`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.copyKey}
                type="button"
                onClick={() => !visualEditMode && item.onClick()}
                aria-current={item.active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] px-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#38BDF8] ${
                  item.active
                    ? 'text-[#38BDF8]'
                    : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
                }`}
              >
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[#38BDF8]"
                  />
                )}
                <Icon className="w-[18px] h-[18px] stroke-[1.8]" />
                <span className="text-[10px] font-medium tracking-tight leading-none whitespace-nowrap truncate max-w-[68px]">
                  <EditableText copyKey={item.copyKey} as="span" />
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
