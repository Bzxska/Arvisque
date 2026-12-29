import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronRight,
  ClipboardList,
  Command,
  Copy,
  Eye,
  FileEdit,
  Images,
  LogIn,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BOOTSTRAP_ADMIN_EMAILS } from '../../data/defaults';
import {
  subscribeAdminEmails,
  subscribeAdmins,
  subscribeAllBulkOrdersAdmin,
} from '../../lib/firestoreService';
import { formatMnt } from '../../utils/storeLogic';
import { BULK_ORDER_STATUS_META } from '../OrderTrackingModal';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminInventoryTab } from './AdminInventoryTab';
import { AdminPastWorksTab } from './AdminPastWorksTab';
import { AdminContentAndChartsTab } from './AdminContentAndChartsTab';
import { AdminAccessTab, AdminSettingsTab } from './AdminSettingsAndAccessTabs';
import type {
  AdminEmailInvite,
  AdminUser,
  BulkOrder,
  BulkOrderStatus,
} from '../../types/store';

type AdminTab =
  | 'analytics'
  | 'orders'
  | 'inventory'
  | 'works'
  | 'content'
  | 'settings'
  | 'access';

interface NavGroup {
  title: string;
  items: {
    id: AdminTab;
    label: string;
    description: string;
    icon: React.ReactNode;
    count?: number;
    alertCount?: number;
  }[];
}

export function AdminDashboard() {
  const {
    user,
    authReady,
    isAdmin,
    authError,
    signInWithGoogle,
    switchAccount,
    signOutUser,
    navigate,
    adminTabPreset,
    clearAdminTabPreset,
    enterVisualEditMode,
    products,
    firestoreProducts,
    firestorePastWorks,
    storeConfig,
    brandName,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [bulkOrders, setBulkOrders] = useState<BulkOrder[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [adminEmails, setAdminEmails] = useState<AdminEmailInvite[]>([]);
  const [copiedUid, setCopiedUid] = useState(false);

  // Mobile sidebar drawer + Global Quick Search (Cmd/Ctrl+K)
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const quickSearchInputRef = useRef<HTMLInputElement | null>(null);

  // Cross-tab deep-link state (e.g. jump from Analytics or Quick Search into specific order/filter)
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  const [ordersFilterPreset, setOrdersFilterPreset] = useState<'all' | BulkOrderStatus>('all');
  const [inventorySearchPreset, setInventorySearchPreset] = useState<string>('');

  useEffect(() => {
    if (!adminTabPreset) return;
    const valid: AdminTab[] = ['analytics', 'orders', 'inventory', 'works', 'content', 'settings', 'access'];
    if (valid.includes(adminTabPreset as AdminTab)) {
      setActiveTab(adminTabPreset as AdminTab);
    }
    clearAdminTabPreset();
  }, [adminTabPreset, clearAdminTabPreset]);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setBulkOrders([]);
      setAdmins([]);
      setAdminEmails([]);
      return;
    }
    const unsubOrders = subscribeAllBulkOrdersAdmin(
      (list) => setBulkOrders(list),
      (err) => showToast(`Бөөний захиалга ачаалах алдаа: ${err.message}`)
    );
    const unsubAdmins = subscribeAdmins(
      (list) => setAdmins(list),
      () => {
        // ignore if empty
      }
    );
    const unsubAdminEmails = subscribeAdminEmails(
      (list) => setAdminEmails(list),
      () => {
        // ignore if empty
      }
    );
    return () => {
      unsubOrders();
      unsubAdmins();
      unsubAdminEmails();
    };
  }, [authReady, isAdmin, showToast]);

  // Global keyboard shortcut (Cmd/Ctrl+K) for Quick Search
  useEffect(() => {
    if (!isAdmin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setQuickSearchOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdmin]);

  useEffect(() => {
    if (quickSearchOpen) {
      window.setTimeout(() => quickSearchInputRef.current?.focus(), 40);
    } else {
      setQuickSearchQuery('');
    }
  }, [quickSearchOpen]);

  const newQuotesCount = useMemo(
    () => bulkOrders.filter((o) => o.status === 'quote_requested').length,
    [bulkOrders]
  );

  const inProductionCount = useMemo(
    () => bulkOrders.filter((o) => o.status === 'in_production').length,
    [bulkOrders]
  );

  const activePipelinePieces = useMemo(
    () =>
      bulkOrders
        .filter((o) => o.status !== 'cancelled' && o.status !== 'ready_for_delivery')
        .reduce((sum, o) => sum + (o.totalPieces || 0), 0),
    [bulkOrders]
  );

  const jumpToOrders = (status: 'all' | BulkOrderStatus = 'all', orderId: string | null = null) => {
    setOrdersFilterPreset(status);
    setFocusedOrderId(orderId);
    setActiveTab('orders');
    setMobileNavOpen(false);
    setQuickSearchOpen(false);
  };

  const jumpToInventory = (searchTerm = '') => {
    setInventorySearchPreset(searchTerm);
    setActiveTab('inventory');
    setMobileNavOpen(false);
    setQuickSearchOpen(false);
  };

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        title: 'Үйл ажиллагаа',
        items: [
          {
            id: 'orders',
            label: 'Бөөний захиалга',
            description: 'Үнийн санал, үйлдвэрлэлийн явц ба төлөв',
            icon: <ClipboardList className="w-4 h-4" />,
            count: bulkOrders.length,
            alertCount: newQuotesCount,
          },
          {
            id: 'analytics',
            label: 'Тойм & Аналитик',
            description: 'Борлуулалт, хэмжээний эрэлт ба гүйцэтгэл',
            icon: <BarChart3 className="w-4 h-4" />,
          },
        ],
      },
      {
        title: 'Каталог & Бүтээл',
        items: [
          {
            id: 'inventory',
            label: 'Загварын сан',
            description: 'Суурь загвар, үлдэгдэл ба ангилал',
            icon: <Package className="w-4 h-4" />,
            count: firestoreProducts.length,
          },
          {
            id: 'works',
            label: 'Бүтээсэн ажлууд',
            description: 'Өмнөх захиалгын портфолио галерей',
            icon: <Images className="w-4 h-4" />,
            count: firestorePastWorks.length,
          },
        ],
      },
      {
        title: 'Сайт & Систем',
        items: [
          {
            id: 'content',
            label: 'Текст ба Хэмжээ',
            description: 'Сайтын бичвэр ба хэмжээний хүснэгт',
            icon: <FileEdit className="w-4 h-4" />,
          },
          {
            id: 'settings',
            label: 'Үнэ ба Тохиргоо',
            description: 'Шатлал, данс, холбоо барих ба промо код',
            icon: <Settings className="w-4 h-4" />,
          },
          {
            id: 'access',
            label: 'Админ эрх',
            description: 'Хандах эрхтэй Google бүртгэлүүд',
            icon: <Shield className="w-4 h-4" />,
            count: admins.length + adminEmails.length + BOOTSTRAP_ADMIN_EMAILS.length,
          },
        ],
      },
    ],
    [
      bulkOrders.length,
      newQuotesCount,
      firestoreProducts.length,
      firestorePastWorks.length,
      admins.length,
      adminEmails.length,
    ]
  );

  const allNavItems = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);
  const activeTabMeta = useMemo(
    () => allNavItems.find((i) => i.id === activeTab) || allNavItems[0],
    [allNavItems, activeTab]
  );

  // Command palette search matches
  const quickSearchResults = useMemo(() => {
    const q = quickSearchQuery.trim().toLowerCase();
    const matchedTabs = allNavItems.filter(
      (t) =>
        !q ||
        t.label.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
    const matchedOrders = q
      ? bulkOrders
          .filter(
            (o) =>
              o.orderNumber.toLowerCase().includes(q) ||
              o.organizationName.toLowerCase().includes(q) ||
              o.contactName.toLowerCase().includes(q) ||
              o.contactPhone.includes(q)
          )
          .slice(0, 5)
      : bulkOrders.slice(0, 4);
    const matchedProducts = q
      ? firestoreProducts
          .filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.sku.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q)
          )
          .slice(0, 4)
      : [];
    return { matchedTabs, matchedOrders, matchedProducts };
  }, [quickSearchQuery, allNavItems, bulkOrders, firestoreProducts]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 text-center">
        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-[#111319]/90 border border-[#272A34] text-xs font-mono text-[#A1A6B3]">
          <span>Хэрэглэгчийн эрх шалгаж байна...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-5 py-20 sm:py-28">
        <div className="relative rounded-2xl bg-[#111319]/95 backdrop-blur-md border border-[#272A34] p-8 sm:p-10 space-y-6 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#090A0E] border border-[#272A34] flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#38BDF8] stroke-[1.6]" />
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-mono tracking-[0.16em] text-[#38BDF8]">
              {brandName} · Бөөний удирдлага
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#F3F4F6]">
              Админ удирдлагын самбар
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A6B3] leading-relaxed">
              Бөөний захиалга, үйлдвэрлэлийн явц, суурь загварын сан болон шаталсан үнийн тохиргоог удирдахын тулд эрх бүхий Google бүртгэлээрээ нэвтэрнэ үү.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-lg bg-red-950/40 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 text-left leading-relaxed"
            >
              {authError}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full rounded-lg inline-flex items-center justify-center gap-2 py-3 px-6 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Google бүртгэлээр нэвтрэх</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full rounded-lg inline-flex items-center justify-center gap-1.5 py-2.5 px-4 border border-[#272A34] hover:border-[#38BDF8]/50 text-xs text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Нүүр хуудас руу буцах</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 sm:py-28">
        <div className="relative rounded-2xl bg-[#111319]/95 backdrop-blur-md border border-[#272A34] p-8 sm:p-10 space-y-6 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#090A0E] border border-red-500/30 flex items-center justify-center">
            <Shield className="w-5 h-5 text-red-400 stroke-[1.6]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#F3F4F6]">
              Админ эрхгүй бүртгэл байна
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A6B3] leading-relaxed">
              <strong className="text-[#F3F4F6]">{user.email}</strong> хаяг одоогоор админ жагсаалтад
              бүртгэгдээгүй байна. Эрх олгохын тулд доорх Firebase UID дугаараа студийн эзэмшигчид
              илгээнэ үү.
            </p>
          </div>

          <div className="rounded-lg bg-[#090A0E] border border-[#272A34] p-3 flex items-center justify-between gap-2 text-left">
            <span className="font-mono text-xs text-[#F3F4F6] truncate">{user.uid}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(user.uid);
                setCopiedUid(true);
                window.setTimeout(() => setCopiedUid(false), 1600);
              }}
              className="rounded-md inline-flex items-center gap-1 px-3 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#2E90FA] text-xs text-[#F3F4F6] shrink-0 cursor-pointer"
            >
              {copiedUid ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedUid ? 'Хуулсан' : 'UID хуулах'}</span>
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-lg bg-red-950/40 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 text-left leading-relaxed"
            >
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="rounded-lg inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#272A34] hover:border-[#38BDF8]/50 text-xs text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Нүүр рүү буцах</span>
            </button>
            <button
              type="button"
              onClick={switchAccount}
              className="rounded-lg inline-flex items-center gap-2 px-5 py-2.5 bg-[#F3F4F6] hover:bg-white text-xs font-semibold text-[#090A0E] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Өөр хаягаар нэвтрэх</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const userInitial = (user.email || 'A').charAt(0).toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Sidebar Brand & Live Production Pulse */}
      <div className="p-4 border-b border-[#272A34] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono text-[#38BDF8] tracking-wide">
              {brandName}
            </p>
            <p className="font-display text-sm font-bold text-[#F3F4F6]">
              Админ самбар
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Цэс хаах"
            className="lg:hidden p-1.5 rounded-lg text-[#A1A6B3] hover:text-[#F3F4F6] hover:bg-[#090A0E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clickable Live Pipeline Snapshot */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => jumpToOrders('quote_requested')}
            className="rounded-lg bg-[#090A0E] border border-[#272A34] hover:border-amber-400/50 p-2.5 text-left transition-colors cursor-pointer"
          >
            <span className="block text-[10px] text-[#A1A6B3]">Шинэ хүсэлт</span>
            <span
              className={`block font-mono text-base font-bold tabular-nums mt-0.5 ${
                newQuotesCount > 0 ? 'text-amber-300' : 'text-[#F3F4F6]'
              }`}
            >
              {newQuotesCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => jumpToOrders('in_production')}
            className="rounded-lg bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8]/50 p-2.5 text-left transition-colors cursor-pointer"
          >
            <span className="block text-[10px] text-[#A1A6B3]">Үйлдвэрлэлд</span>
            <span className="block font-mono text-base font-bold text-[#38BDF8] tabular-nums mt-0.5">
              {inProductionCount}
            </span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] px-1 text-[#A1A6B3]">
          <span>Идэвхтэй үйлдвэрлэл</span>
          <span className="font-mono font-semibold text-[#F3F4F6] tabular-nums">
            {activePipelinePieces.toLocaleString('en-US')} ш
          </span>
        </div>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Админ цэс" className="flex-1 overflow-y-auto p-3 space-y-5">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-medium text-[#A1A6B3]/75">
              {group.title}
            </p>
            {group.items.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full rounded-lg flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2E90FA]/18 text-[#F3F4F6] border border-[#2E90FA]/50 font-semibold'
                      : 'text-[#A1A6B3] border border-transparent hover:text-[#F3F4F6] hover:bg-[#090A0E]/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={active ? 'text-[#38BDF8]' : 'text-[#A1A6B3]'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>

                  <span className="flex items-center gap-1.5 shrink-0">
                    {item.alertCount !== undefined && item.alertCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 font-mono text-[10px] font-bold tabular-nums">
                        +{item.alertCount}
                      </span>
                    )}
                    {item.count !== undefined && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'text-[#38BDF8]' : 'text-[#A1A6B3]/75'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-[#272A34] bg-[#090A0E]/55 space-y-2.5">
        <div className="flex items-center gap-2.5 px-1.5">
          <div className="w-8 h-8 rounded-lg bg-[#2E90FA]/20 border border-[#38BDF8]/40 flex items-center justify-center font-mono text-xs font-bold text-[#38BDF8] shrink-0">
            {userInitial}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#F3F4F6] truncate">{user.email}</p>
            <p className="text-[10px] font-mono text-[#A1A6B3]">Админ эрхтэй</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={switchAccount}
            className="rounded-lg inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#38BDF8]/60 text-[11px] text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-3 h-3" />
            <span>Хаяг солих</span>
          </button>
          <button
            type="button"
            onClick={signOutUser}
            className="rounded-lg inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 border border-[#272A34] bg-[#111319] hover:border-red-500/40 hover:text-red-300 text-[11px] text-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3 h-3" />
            <span>Гарах</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-7">
      <div className="flex items-start gap-6">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-20 rounded-2xl bg-[#111319]/92 backdrop-blur-md border border-[#272A34] overflow-hidden max-h-[calc(100vh-6.5rem)] no-print">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Slide-Over Sidebar Drawer */}
        {mobileNavOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Админ цэс"
            className="fixed inset-0 z-50 lg:hidden flex bg-[#090A0E]/80 backdrop-blur-sm no-print"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[85vw] h-full bg-[#111319] border-r border-[#272A34]"
            >
              {renderSidebarContent()}
            </div>
          </div>
        )}

        {/* Main Workspace Column */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Top Contextual Workspace Bar */}
          <header className="rounded-2xl bg-[#111319]/92 backdrop-blur-md border border-[#272A34] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Цэс нээх"
                className="lg:hidden p-2 rounded-lg bg-[#090A0E] border border-[#272A34] text-[#F3F4F6] cursor-pointer shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] text-[#A1A6B3]">
                  <span>Админ самбар</span>
                  <ChevronRight className="w-3 h-3 text-[#A1A6B3]/60 shrink-0" />
                  <span className="text-[#38BDF8] font-medium truncate">
                    {activeTabMeta.label}
                  </span>
                </div>
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#F3F4F6] truncate mt-0.5">
                  {activeTabMeta.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Quick Jump Command Search Button */}
              <button
                type="button"
                onClick={() => setQuickSearchOpen(true)}
                className="rounded-lg inline-flex items-center gap-2 px-3 py-2 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8]/60 text-xs text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span className="hidden sm:inline">Шуурхай хайлт...</span>
                <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#111319] border border-[#272A34] font-mono text-[10px] text-[#A1A6B3]">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => enterVisualEditMode('home')}
                className="rounded-lg inline-flex items-center gap-1.5 px-3 py-2 bg-[#2E90FA] hover:bg-[#38BDF8] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Шууд засах</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('home')}
                className="rounded-lg inline-flex items-center gap-1.5 px-3 py-2 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8]/60 text-xs text-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#A1A6B3]" />
                <span className="hidden sm:inline">Сайт үзэх</span>
              </button>
            </div>
          </header>

          {/* Mobile Quick Horizontal Tab Strip for One-Tap Switching */}
          <div
            role="tablist"
            aria-label="Хурдан шилжих"
            className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 no-print"
          >
            {allNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(item.id)}
                  className={`rounded-lg inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold'
                      : 'bg-[#111319] text-[#A1A6B3] border-[#272A34]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.alertCount !== undefined && item.alertCount > 0 && (
                    <span className="font-mono text-[10px] text-amber-200">
                      ({item.alertCount})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Workspace Viewport */}
          <div className="min-w-0">
            {activeTab === 'analytics' && (
              <AdminAnalyticsTab
                orders={bulkOrders}
                storeConfig={storeConfig}
                onNavigateToOrders={jumpToOrders}
              />
            )}
            {activeTab === 'orders' && (
              <AdminOrdersTab
                orders={bulkOrders}
                storeConfig={storeConfig}
                showToast={showToast}
                externalStatusFilter={ordersFilterPreset}
                externalSelectedOrderId={focusedOrderId}
              />
            )}
            {activeTab === 'inventory' && (
              <AdminInventoryTab
                firestoreProducts={firestoreProducts}
                storeConfig={storeConfig}
                showToast={showToast}
                externalSearch={inventorySearchPreset}
              />
            )}
            {activeTab === 'works' && (
              <AdminPastWorksTab
                firestorePastWorks={firestorePastWorks}
                products={products}
                showToast={showToast}
              />
            )}
            {activeTab === 'content' && (
              <AdminContentAndChartsTab storeConfig={storeConfig} showToast={showToast} />
            )}
            {activeTab === 'settings' && (
              <AdminSettingsTab storeConfig={storeConfig} showToast={showToast} />
            )}
            {activeTab === 'access' && (
              <AdminAccessTab
                admins={admins}
                adminEmails={adminEmails}
                currentUserEmail={user.email || ''}
                currentUserUid={user.uid}
                onSwitchAccount={switchAccount}
                showToast={showToast}
              />
            )}
          </div>
        </div>
      </div>

      {/* Global Quick Search Command Modal (Cmd/Ctrl+K) */}
      {quickSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Шуурхай хайлт"
          className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 bg-[#090A0E]/80 backdrop-blur-sm no-print"
          onClick={() => setQuickSearchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-[#111319] border border-[#272A34] overflow-hidden shadow-2xl"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#272A34]">
              <Search className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <input
                ref={quickSearchInputRef}
                type="search"
                value={quickSearchQuery}
                onChange={(e) => setQuickSearchQuery(e.target.value)}
                placeholder="Захиалгын код, байгууллага, утас, загвар эсвэл хэсэг хайх..."
                className="flex-1 bg-transparent text-sm text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQuickSearchOpen(false)}
                className="p-1 rounded text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {/* Matching Orders */}
              {quickSearchResults.matchedOrders.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-[#A1A6B3]">
                    {quickSearchQuery.trim() ? 'Тохирсон захиалгууд' : 'Сүүлийн захиалгууд'}
                  </p>
                  {quickSearchResults.matchedOrders.map((order) => {
                    const meta =
                      BULK_ORDER_STATUS_META[order.status] ||
                      BULK_ORDER_STATUS_META.quote_requested;
                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => jumpToOrders('all', order.id)}
                        className="w-full rounded-lg px-3 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#090A0E] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F3F4F6] truncate">
                            {order.organizationName}
                          </p>
                          <p className="font-mono text-[11px] text-[#A1A6B3] truncate">
                            {order.orderNumber} · {order.contactPhone} ·{' '}
                            <span className={meta.colorClass}>{meta.label}</span>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-xs font-semibold text-[#F3F4F6] tabular-nums">
                            {formatMnt(order.totalAmount, storeConfig.currency)}
                          </p>
                          <p className="font-mono text-[10px] text-[#38BDF8] tabular-nums">
                            {order.totalPieces} ш
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Matching Products */}
              {quickSearchResults.matchedProducts.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-[#A1A6B3]">Загварын сан</p>
                  {quickSearchResults.matchedProducts.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => jumpToInventory(prod.sku || prod.name)}
                      className="w-full rounded-lg px-3 py-2 flex items-center justify-between gap-3 text-left hover:bg-[#090A0E] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F3F4F6] truncate">
                          {prod.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#A1A6B3]">
                          {prod.sku} · {prod.category}
                        </p>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {/* Matching Workspace Sections */}
              {quickSearchResults.matchedTabs.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-medium text-[#A1A6B3]">
                    Самбарын хэсгүүд
                  </p>
                  {quickSearchResults.matchedTabs.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(t.id);
                        setQuickSearchOpen(false);
                      }}
                      className="w-full rounded-lg px-3 py-2 flex items-center justify-between gap-3 text-left hover:bg-[#090A0E] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[#38BDF8]">{t.icon}</span>
                        <span className="min-w-0">
                          <span className="block text-xs font-medium text-[#F3F4F6]">
                            {t.label}
                          </span>
                          <span className="block text-[11px] text-[#A1A6B3] truncate">
                            {t.description}
                          </span>
                        </span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#A1A6B3] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {quickSearchResults.matchedOrders.length === 0 &&
                quickSearchResults.matchedProducts.length === 0 &&
                quickSearchResults.matchedTabs.length === 0 && (
                  <p className="py-8 text-center text-xs text-[#A1A6B3]">
                    Хайлтад тохирох үр дүн олдсонгүй.
                  </p>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
