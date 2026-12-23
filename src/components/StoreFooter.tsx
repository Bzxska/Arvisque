import React from 'react';
import { useStore } from '../context/StoreContext';
import { BRAND_ASSETS } from '../data/defaults';
import { EditableText } from './EditableText';
import { Y2KInterlockingRings, Y2KStarGlyph } from './SpaceY2KBackdrop';

export function StoreFooter() {
  const { navigate, setIsTrackingOpen, storeConfig, visualEditMode } = useStore();

  return (
    <footer className="relative z-10 border-t border-[#272A34] bg-[#090A0E]/88 backdrop-blur-md no-print">
      <div
        aria-hidden="true"
        className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#2E90FA]/50 to-transparent"
      />

      <div className="max-w-6xl mx-auto px-6 sm:px-8 py-16 sm:py-20 flex flex-col items-center text-center gap-7">
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center justify-center gap-3">
            <Y2KStarGlyph size={11} color="#38BDF8" />
            <div className="h-9 sm:h-10 w-auto flex items-center justify-center">
              <img
                src={BRAND_ASSETS.wordmark}
                alt="ARVISQUE"
                referrerPolicy="no-referrer"
                className="h-full w-auto object-contain select-none"
              />
            </div>
            <Y2KStarGlyph size={11} color="#38BDF8" />
          </div>
          <EditableText
            copyKey="footer_tagline"
            as="p"
            className="text-xs text-[#A1A6B3] text-center"
          />
          <Y2KInterlockingRings stroke="#525866" className="mt-1 opacity-75" />
        </div>

        <nav
          aria-label="Хөл хэсгийн цэс"
          className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs font-medium text-[#A1A6B3]"
        >
          <button
            type="button"
            onClick={() => !visualEditMode && navigate('home')}
            className="hover:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <EditableText copyKey="footer_nav_home" as="span" />
          </button>
          <button
            type="button"
            onClick={() => !visualEditMode && navigate('collection')}
            className="hover:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <EditableText copyKey="footer_nav_collection" as="span" />
          </button>
          <button
            type="button"
            onClick={() => !visualEditMode && navigate('made')}
            className="hover:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <EditableText copyKey="footer_nav_made" as="span" />
          </button>
          <button
            type="button"
            onClick={() => !visualEditMode && navigate('sizing')}
            className="hover:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <EditableText copyKey="footer_nav_sizing" as="span" />
          </button>
          <button
            type="button"
            onClick={() => !visualEditMode && setIsTrackingOpen(true)}
            className="hover:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <EditableText copyKey="footer_nav_tracking" as="span" />
          </button>
          <button
            type="button"
            onClick={() => !visualEditMode && navigate('admin')}
            className="hover:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <EditableText copyKey="footer_nav_admin" as="span" />
          </button>
          {storeConfig.instagramUrl && (
            <a
              href={storeConfig.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => visualEditMode && e.preventDefault()}
              className="hover:text-[#38BDF8] transition-colors whitespace-nowrap"
            >
              <EditableText copyKey="footer_nav_instagram" as="span" />
            </a>
          )}
        </nav>

        <EditableText
          copyKey="footer_copyright"
          as="p"
          className="text-[11px] text-[#A1A6B3]/70 font-mono tabular-nums"
        />
      </div>
    </footer>
  );
}
