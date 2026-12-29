import React, { useEffect, useRef, useState } from 'react';
import {
  ClipboardList,
  Home,
  Images,
  Layers,
  LogIn,
  LogOut,
  MessageCircle,
  PackageSearch,
  Ruler,
  Shield,
  ShoppingBag,
  UserPlus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_ASSETS } from '../data/defaults';
import { EditableText } from './EditableText';
import type { StorefrontView } from '../types/store';

export function Navbar() {
  const {
    view,
    navigate,
    openAdminTab,
    user,
    isAdmin,
    switchAccount,
    signOutUser,
    products,
    storeConfig,
    brandName,
    bulkTotalPieces,
    setIsBagOpen,
    setIsTrackingOpen,
    visualEditMode,
  } = useStore();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [profileMenuOpen]);

  const adminShortName = (() => {
    const raw = (user?.displayName || '').trim();
    if (raw) return raw.split(/\s+/)[0];
    const emailPrefix = (user?.email || '').split('@')[0] || 'Admin';
    return emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
  })();
  const adminInitial = adminShortName.charAt(0).toUpperCase() || 'A';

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
              src={(storeConfig.logoUrl || '').trim() || BRAND_ASSETS.topLeftLogo}
              alt={`${brandName} эмблем`}
              referrerPolicy="no-referrer"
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
              src={(storeConfig.wordmarkUrl || '').trim() || BRAND_ASSETS.wordmark}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="h-full w-auto object-contain select-none"
            />
          </button>

          {/* Far-Right Action */}
          {user && isAdmin ? (
            <div className="col-start-3 row-start-1 sm:row-span-2 justify-self-end self-center flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => !visualEditMode && go('admin')}
                aria-label="Админ самбар"
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] ${
                  view === 'admin'
                    ? 'bg-[#212442] border-[#60A5FA]/80 text-white shadow-[0_0_14px_rgba(46,144,250,0.22)]'
                    : 'bg-[#17192E]/92 border-[#2C3152] text-[#E5E7F5] hover:border-[#60A5FA]/65 hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-[#93A5FF] stroke-[1.9] shrink-0" />
                <span className="hidden sm:inline">Админ</span>
              </button>

              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label={`${adminShortName} бүртгэл`}
                  className="inline-flex items-center gap-2 rounded-xl pl-1.5 pr-1.5 sm:pr-3 py-1 bg-[#17192E]/92 border border-[#2C3152] hover:border-[#60A5FA]/65 text-xs font-medium text-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8]"
                >
                  {user.photoURL && !avatarFailed ? (
                    <img
                      src={user.photoURL}
                      alt={adminShortName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover ring-1 ring-[#60A5FA]/45 shrink-0"
                    />
                  ) : (
                    <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#2E90FA]/25 ring-1 ring-[#60A5FA]/45 flex items-center justify-center font-mono text-[11px] font-bold text-[#93C5FD] shrink-0">
                      {adminInitial}
                    </span>
                  )}
                  <span className="hidden md:inline max-w-[110px] truncate">
                    {adminShortName}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#111319]/98 backdrop-blur-md border border-[#2C3152] shadow-[0_18px_40px_rgba(0,0,0,0.55)] overflow-hidden z-50"
                  >
                    <div className="px-3.5 py-3 border-b border-[#272A34]">
                      <p className="text-xs font-semibold text-[#F3F4F6] truncate">
                        {user.displayName || adminShortName}
                      </p>
                      <p className="text-[11px] font-mono text-[#A1A6B3] truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>
                    <div className="p-1.5 space-y-0.5 text-xs">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          openAdminTab('access');
                        }}
                        className="w-full rounded-lg flex items-center gap-2.5 px-3 py-2 text-left text-[#F3F4F6] hover:bg-[#1E2238] transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                        <span>Админ нэмэх / хасах</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          go('admin');
                        }}
                        className="w-full rounded-lg flex items-center gap-2.5 px-3 py-2 text-left text-[#F3F4F6] hover:bg-[#1E2238] transition-colors cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#93A5FF] shrink-0" />
                        <span>Админ самбар</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          void switchAccount();
                        }}
                        className="w-full rounded-lg flex items-center gap-2.5 px-3 py-2 text-left text-[#A1A6B3] hover:text-[#F3F4F6] hover:bg-[#1E2238] transition-colors cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5 shrink-0" />
                        <span>Өөр хаягаар нэвтрэх</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          void signOutUser();
                        }}
                        className="w-full rounded-lg flex items-center gap-2.5 px-3 py-2 text-left text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>Гарах</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => !visualEditMode && setIsBagOpen(true)}
                aria-label={`Сагс нээх (${bulkTotalPieces} ширхэг)`}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-[#0B0C14] bg-gradient-to-r from-[#8C8FFF] via-[#9DA2FF] to-[#BEC1FF] hover:brightness-105 transition-all cursor-pointer whitespace-nowrap shadow-[0_0_18px_rgba(140,143,255,0.28)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#93C5FD]"
              >
                <ShoppingBag className="w-3.5 h-3.5 stroke-[2] shrink-0" />
                <span className="hidden sm:inline">Сагс</span>
                <span data-testid="navbar-bulk-count" className="font-mono tabular-nums">
                  ({bulkTotalPieces})
                </span>
              </button>
            </div>
          ) : hasActiveProducts || bulkTotalPieces > 0 ? (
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
