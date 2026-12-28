import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BULK_OCCASION_META } from '../data/defaults';
import { EditableText } from './EditableText';
import { CustomTextBlocksLayer } from './LiveVisualEditorOverlay';
import { Y2KStarGlyph } from './SpaceY2KBackdrop';
import type { BulkOccasion, PastWork } from '../types/store';

const OCCASION_FILTERS: { key: 'all' | BulkOccasion; label: string }[] = [
  { key: 'all', label: 'Бүгд' },
  { key: 'graduation', label: BULK_OCCASION_META.graduation.shortLabel },
  { key: 'corporate', label: BULK_OCCASION_META.corporate.shortLabel },
  { key: 'club_team', label: BULK_OCCASION_META.club_team.shortLabel },
  { key: 'event', label: BULK_OCCASION_META.event.shortLabel },
  { key: 'hospitality', label: BULK_OCCASION_META.hospitality.shortLabel },
];

export function MadeWorksCard({
  work,
  onOpen,
  featuredSpan = false,
}: {
  work: PastWork;
  onOpen: (w: PastWork) => void;
  featuredSpan?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const occasionMeta = BULK_OCCASION_META[work.occasion] || BULK_OCCASION_META.other;

  return (
    <button
      type="button"
      onClick={() => onOpen(work)}
      className={`group relative text-left rounded-2xl bg-[#111319] border border-[#272A34] hover:border-[#2E90FA]/75 transition-all duration-300 hover:-translate-y-0.5 overflow-hidden flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
        featuredSpan ? 'md:col-span-2 rounded-3xl' : ''
      }`}
    >
      <div
        className={`relative w-full overflow-hidden bg-[#090A0E] border-b border-[#272A34] ${
          featuredSpan ? 'aspect-[16/9] md:aspect-[2/1]' : 'aspect-[4/3]'
        }`}
      >
        {!work.imageUrl || imgFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#161B26] via-[#0E1118] to-[#090A0E] text-[#A1A6B3]">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="opacity-55">
              <rect x="3" y="4" width="18" height="16" stroke="#38BDF8" strokeWidth="1.2" />
              <path d="M3 16l5-5 4 4 3-3 6 5" stroke="#A1A6B3" strokeWidth="1.2" />
            </svg>
            <span className="font-mono text-[11px]">{work.clientName}</span>
          </div>
        ) : (
          <img
            src={work.imageUrl}
            alt={work.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090A0E]/85 via-[#090A0E]/15 to-transparent"
        />

        <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#38BDF8] tabular-nums drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
            {occasionMeta.shortLabel} · {work.quantityProduced} Ш
          </span>
          <span className="font-mono text-[11px] text-[#D4D7DF]/90 tabular-nums drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
            {work.yearLabel}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-sm sm:text-base font-semibold text-[#F3F4F6] group-hover:text-white leading-snug">
            {work.title}
          </h3>
          <p className="text-xs text-[#A1A6B3] line-clamp-1">{work.clientName}</p>
        </div>

        <div className="pt-2.5 border-t border-[#272A34] flex items-center justify-between gap-3 text-[11px] font-mono text-[#A1A6B3]">
          <span className="truncate">{work.customizationMethod}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#F3F4F6] group-hover:text-[#38BDF8] transition-colors shrink-0" />
        </div>
      </div>
    </button>
  );
}

export function MadeWorksPage() {
  const { pastWorks, setSelectedPastWork, navigate, storeConfig, visualEditMode } = useStore();
  const [selectedOccasion, setSelectedOccasion] = useState<'all' | BulkOccasion>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeWorks = useMemo(
    () =>
      pastWorks
        .filter((w) => w.active)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    [pastWorks]
  );

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeWorks.filter((w) => {
      if (selectedOccasion !== 'all' && w.occasion !== selectedOccasion) return false;
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        w.clientName.toLowerCase().includes(q) ||
        w.garmentSummary.toLowerCase().includes(q) ||
        w.customizationMethod.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
      );
    });
  }, [activeWorks, selectedOccasion, searchQuery]);

  const totalPiecesShowcased = useMemo(
    () => activeWorks.reduce((sum, w) => sum + (Number(w.quantityProduced) || 0), 0),
    [activeWorks]
  );

  return (
    <div className="relative min-h-[75vh] bg-transparent">
      <CustomTextBlocksLayer currentView="made" />

      <div className="max-w-6xl mx-auto px-6 sm:px-8 py-16 sm:py-20 space-y-12">
        {/* Centered Header */}
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <Y2KStarGlyph size={11} color="#38BDF8" />
            <span className="h-px w-8 bg-[#272A34]" />
            <Y2KStarGlyph size={11} color="#F4F4F6" />
          </div>
          <EditableText
            copyKey="made_page_heading"
            as="h1"
            className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] y2k-chrome-text text-center"
          />
          <EditableText
            copyKey="made_page_subtitle"
            as="p"
            className="text-sm text-[#A1A6B3] max-w-xl mx-auto text-center"
          />
          <p className="font-mono text-xs text-[#A1A6B3] tabular-nums pt-1">
            {activeWorks.length} баталгаажсан төсөл · Нийт {totalPiecesShowcased.toLocaleString('en-US')}+ үйлдвэрлэсэн ширхэг
          </p>
        </div>

        {/* Occasion Filter Tabs & Live Search */}
        <div className="flex flex-col items-center justify-center gap-5">
          <div
            role="tablist"
            aria-label="Төслийн төрөл"
            className="inline-flex items-center justify-center flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#111319]/90 border border-[#272A34]"
          >
            {OCCASION_FILTERS.map((f) => {
              const active = selectedOccasion === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedOccasion(f.key)}
                  className={`rounded-xl px-4 py-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#2E90FA] text-white font-semibold shadow-[0_0_14px_rgba(46,144,250,0.3)]'
                      : 'text-[#A1A6B3] hover:text-[#F4F4F6]'
                  }`}
                >
                  {f.label}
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
              placeholder="Сургууль, байгууллага, хатгамал, хэвлэлээр хайх..."
              aria-label="Бүтээсэн ажлуудаас хайх"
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
        </div>

        {/* Portfolio Grid */}
        {activeWorks.length === 0 ? (
          <div className="rounded-3xl bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-14 text-center space-y-3">
            <p className="text-base font-medium text-[#F4F4F6]">
              Одоогоор нийтлэгдсэн бүтээл алга байна.
            </p>
            <p className="text-sm text-[#A1A6B3]">
              Админ самбараас бүтээсэн ажлуудаа нэмэхэд энд шууд шинэчлэгдэн харагдана.
            </p>
          </div>
        ) : filteredWorks.length === 0 ? (
          <div className="rounded-3xl bg-[#111319]/85 backdrop-blur-md border border-[#272A34] p-14 text-center space-y-4">
            <p className="text-base font-medium text-[#F4F4F6]">
              Таны шүүлтүүрт тохирох бүтээл олдсонгүй.
            </p>
            <p className="text-sm text-[#A1A6B3]">
              Өөр ангилал сонгох эсвэл хайлтын үгээ цэвэрлэж бүх төслүүдийг харна уу.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedOccasion('all');
                setSearchQuery('');
              }}
              className="rounded-full px-6 py-2.5 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold transition-colors cursor-pointer"
            >
              Шүүлтүүр цэвэрлэх
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredWorks.map((work, idx) => (
              <MadeWorksCard
                key={work.id}
                work={work}
                onOpen={setSelectedPastWork}
                featuredSpan={idx === 0 && filteredWorks.length >= 4 && selectedOccasion === 'all' && !searchQuery}
              />
            ))}
          </div>
        )}

        {/* Bottom Custom Order Prompt */}
        <div className="rounded-3xl bg-[#111319]/90 border border-[#272A34] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <EditableText
              copyKey="made_cta_kicker"
              as="p"
              className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#38BDF8]"
            />
            <EditableText
              copyKey="made_cta_heading"
              as="h2"
              className="font-display text-xl sm:text-2xl font-semibold text-[#F3F4F6]"
            />
            <EditableText
              copyKey="made_cta_desc"
              as="p"
              className="text-sm text-[#A1A6B3]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {storeConfig.instagramUrl && (
              <a
                href={storeConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => visualEditMode && e.preventDefault()}
                className="inline-flex items-center gap-2 rounded-full px-5 py-3 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold whitespace-nowrap transition-colors"
              >
                <EditableText copyKey="made_cta_ig_btn" as="span" />
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => !visualEditMode && navigate('sizing')}
              className="inline-flex items-center gap-2 rounded-full px-5 py-3 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#F3F4F6] text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
            >
              <EditableText copyKey="made_cta_sizing_btn" as="span" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
