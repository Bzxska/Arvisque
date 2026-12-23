import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  ClipboardList,
  Copy,
  FileEdit,
  Images,
  LogIn,
  LogOut,
  Package,
  Settings,
  Shield,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BOOTSTRAP_ADMIN_EMAILS } from '../../data/defaults';
import {
  subscribeAdminEmails,
  subscribeAdmins,
  subscribeAllBulkOrdersAdmin,
} from '../../lib/firestoreService';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminInventoryTab } from './AdminInventoryTab';
import { AdminPastWorksTab } from './AdminPastWorksTab';
import { AdminContentAndChartsTab } from './AdminContentAndChartsTab';
import { AdminAccessTab, AdminSettingsTab } from './AdminSettingsAndAccessTabs';
import type { AdminEmailInvite, AdminUser, BulkOrder } from '../../types/store';

type AdminTab =
  | 'analytics'
  | 'orders'
  | 'inventory'
  | 'works'
  | 'content'
  | 'settings'
  | 'access';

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
    products,
    firestoreProducts,
    firestorePastWorks,
    storeConfig,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [bulkOrders, setBulkOrders] = useState<BulkOrder[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [adminEmails, setAdminEmails] = useState<AdminEmailInvite[]>([]);
  const [copiedUid, setCopiedUid] = useState(false);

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

  const newQuotesCount = useMemo(
    () => bulkOrders.filter((o) => o.status === 'quote_requested').length,
    [bulkOrders]
  );

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 text-center">
        <div className="inline-flex items-center gap-3 px-5 py-3 bg-[#111319]/90 border border-[#272A34] text-xs font-mono text-[#A1A6B3]">
          <span>Хэрэглэгчийн эрх шалгаж байна...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-5 py-20 sm:py-28">
        <div className="relative bg-[#111319]/95 backdrop-blur-md border border-[#272A34] p-8 sm:p-10 space-y-6 text-center">
          <span aria-hidden="true" className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#F3F4F6]/60" />
          <span aria-hidden="true" className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#38BDF8]/80" />
          <span aria-hidden="true" className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#38BDF8]/80" />
          <span aria-hidden="true" className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#F3F4F6]/60" />

          <div className="w-12 h-12 mx-auto bg-[#090A0E] border border-[#272A34] flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#38BDF8] stroke-[1.6]" />
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#A1A6B3]">
              ARVISQUE · БӨӨНИЙ УДИРДЛАГА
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
              className="bg-red-950/40 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 text-left leading-relaxed"
            >
              {authError}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Google бүртгэлээр нэвтрэх</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 border border-[#272A34] hover:border-[#38BDF8]/50 text-xs text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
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
        <div className="relative bg-[#111319]/95 backdrop-blur-md border border-[#272A34] p-8 sm:p-10 space-y-6 text-center">
          <div className="w-12 h-12 mx-auto bg-[#090A0E] border border-red-500/30 flex items-center justify-center">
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

          <div className="bg-[#090A0E] border border-[#272A34] p-3 flex items-center justify-between gap-2 text-left">
            <span className="font-mono text-xs text-[#F3F4F6] truncate">{user.uid}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(user.uid);
                setCopiedUid(true);
                window.setTimeout(() => setCopiedUid(false), 1600);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#2E90FA] text-xs text-[#F3F4F6] shrink-0 cursor-pointer"
            >
              {copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUid ? 'Хуулсан' : 'UID хуулах'}</span>
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="bg-red-950/40 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 text-left leading-relaxed"
            >
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#272A34] hover:border-[#38BDF8]/50 text-xs text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Нүүр рүү буцах</span>
            </button>
            <button
              type="button"
              onClick={switchAccount}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F3F4F6] hover:bg-white text-xs font-semibold text-[#090A0E] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Өөр хаягаар нэвтрэх</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    { id: 'analytics', label: 'Аналитик', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    {
      id: 'orders',
      label: 'Бөөний захиалга',
      icon: <ClipboardList className="w-3.5 h-3.5" />,
      count: newQuotesCount > 0 ? newQuotesCount : bulkOrders.length,
    },
    {
      id: 'inventory',
      label: 'Загварын сан',
      icon: <Package className="w-3.5 h-3.5" />,
      count: firestoreProducts.length,
    },
    {
      id: 'works',
      label: 'Бүтээсэн ажлууд',
      icon: <Images className="w-3.5 h-3.5" />,
      count: firestorePastWorks.length,
    },
    { id: 'content', label: 'Текст ба Хэмжээ', icon: <FileEdit className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Үнэ ба Тохиргоо', icon: <Settings className="w-3.5 h-3.5" /> },
    {
      id: 'access',
      label: 'Админ эрх',
      icon: <Shield className="w-3.5 h-3.5" />,
      count: admins.length + adminEmails.length + BOOTSTRAP_ADMIN_EMAILS.length,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Admin Workspace Header */}
      <div className="bg-[#111319]/90 backdrop-blur-md border border-[#272A34] no-print">
        <div className="px-5 sm:px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#272A34]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#38BDF8]">
                ARVISQUE · БӨӨНИЙ ҮЙЛДВЭРЛЭЛИЙН СИСТЕМ
              </span>
              {newQuotesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-[11px] font-mono text-amber-300 hover:underline cursor-pointer"
                >
                  {newQuotesCount} шинэ үнийн санал хүлээгдэж байна
                </button>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F3F4F6]">
              Админ самбар
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-3 py-1.5 bg-[#090A0E] border border-[#272A34] font-mono text-[11px] text-[#F3F4F6] truncate max-w-[220px]">
              {user.email}
            </span>

            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#38BDF8]/60 text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Сайт үзэх</span>
            </button>

            <button
              type="button"
              onClick={switchAccount}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#38BDF8]/60 text-[#A1A6B3] hover:text-[#F3F4F6] transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Хаяг солих</span>
            </button>

            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-red-500/40 hover:text-red-300 text-[#F3F4F6] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Гарах</span>
            </button>
          </div>
        </div>

        {/* Architectural Tab Strip */}
        <div
          role="tablist"
          aria-label="Админ самбарын хэсгүүд"
          className="px-3 sm:px-4 py-2 flex items-center gap-1 overflow-x-auto bg-[#090A0E]/55"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#2E90FA]/15 text-[#F3F4F6] border-[#2E90FA]/60 font-semibold'
                    : 'bg-transparent text-[#A1A6B3] border-transparent hover:text-[#F3F4F6] hover:bg-[#111319]/80'
                }`}
              >
                <span className={active ? 'text-[#38BDF8]' : 'text-[#A1A6B3]'}>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="font-mono text-[11px] tabular-nums text-[#A1A6B3]">
                    ({tab.count})
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] bg-[#2E90FA]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === 'analytics' && (
          <AdminAnalyticsTab
            orders={bulkOrders}
            storeConfig={storeConfig}
          />
        )}
        {activeTab === 'orders' && (
          <AdminOrdersTab
            orders={bulkOrders}
            storeConfig={storeConfig}
            showToast={showToast}
          />
        )}
        {activeTab === 'inventory' && (
          <AdminInventoryTab
            firestoreProducts={firestoreProducts}
            storeConfig={storeConfig}
            showToast={showToast}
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
            onSwitchAccount={switchAccount}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
}
