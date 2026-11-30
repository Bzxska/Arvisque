import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  FileEdit,
  LogIn,
  LogOut,
  Package,
  Settings,
  Shield,
  ShoppingCart,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { subscribeAdmins, subscribeAllOrdersAdmin } from '../../lib/firestoreService';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminInventoryTab } from './AdminInventoryTab';
import { AdminContentAndChartsTab } from './AdminContentAndChartsTab';
import { AdminAccessTab, AdminSettingsTab } from './AdminSettingsAndAccessTabs';
import type { AdminUser, Order } from '../../types/store';

type AdminTab =
  | 'analytics'
  | 'orders'
  | 'inventory'
  | 'content'
  | 'settings'
  | 'access';

export function AdminDashboard() {
  const {
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    firestoreProducts,
    storeConfig,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [orders, setOrders] = useState<Order[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setOrders([]);
      setAdmins([]);
      return;
    }
    const unsubOrders = subscribeAllOrdersAdmin(
      (list) => setOrders(list),
      (err) => showToast(`Захиалга ачаалах алдаа: ${err.message}`)
    );
    const unsubAdmins = subscribeAdmins(
      (list) => setAdmins(list),
      () => {
        // ignore if empty
      }
    );
    return () => {
      unsubOrders();
      unsubAdmins();
    };
  }, [authReady, isAdmin, showToast]);

  if (!authReady) {
    return (
      <div className="max-w-6xl mx-auto px-6 sm:px-8 py-28 text-center text-sm text-[#A1A1AA]">
        Хэрэглэгчийн эрх шалгаж байна...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-28">
        <div className="bg-[#111319] border border-[#272A34] p-10 space-y-7 text-center">
          <Shield className="w-9 h-9 text-[#F4F4F6] mx-auto stroke-[1.5]" />
          <div className="space-y-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#F4F4F6]">
              Админ удирдлагын самбар
            </h1>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Бүтээгдэхүүн, захиалга, дансны тохиргоо болон аналитикийг удирдахын тулд эрх бүхий
              Google бүртгэлээрээ нэвтэрнэ үү.
            </p>
          </div>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Google бүртгэлээр нэвтрэх</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-28">
        <div className="bg-[#111319] border border-[#272A34] p-10 space-y-6 text-center">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#F4F4F6]">
            Админ эрхгүй бүртгэл байна
          </h1>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            <strong className="text-[#F4F4F6]">{user.email}</strong> хаяг одоогоор админ жагсаалтад
            бүртгэгдээгүй байна. Хэрэв танд эрх олгох шаардлагатай бол доорх Firebase UID дугаараа
            дэлгүүрийн эзэмшигчид илгээнэ үү.
          </p>
          <div className="bg-[#090A0E] border border-[#272A34] p-3.5 flex items-center justify-between gap-2 text-left">
            <span className="font-mono text-xs text-[#F4F4F6] truncate">{user.uid}</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(user.uid);
                setCopiedUid(true);
                window.setTimeout(() => setCopiedUid(false), 1600);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#F4F4F6]/40 text-xs text-[#F4F4F6] shrink-0 cursor-pointer"
            >
              {copiedUid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUid ? 'Хуулсан' : 'UID хуулах'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#272A34] hover:border-[#F4F4F6]/40 text-xs text-[#F4F4F6] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Өөр хаягаар нэвтрэх</span>
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'analytics', label: 'Аналитик', icon: <BarChart3 className="w-4 h-4" /> },
    {
      id: 'orders',
      label: `Захиалга (${orders.length})`,
      icon: <ShoppingCart className="w-4 h-4" />,
    },
    {
      id: 'inventory',
      label: `Агуулах (${firestoreProducts.length})`,
      icon: <Package className="w-4 h-4" />,
    },
    { id: 'content', label: 'Текст ба Хэмжээ', icon: <FileEdit className="w-4 h-4" /> },
    { id: 'settings', label: 'Банк ба Промо', icon: <Settings className="w-4 h-4" /> },
    { id: 'access', label: 'Админ эрх', icon: <Shield className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 sm:px-8 py-14 sm:py-16 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-[#272A34] no-print">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#A1A1AA]">
            ARVISQUE Удирдлагын систем
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.025em] text-[#F4F4F6] mt-1.5">
            Админ самбар
          </h1>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-[#A1A1AA]">{user.email}</span>
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#272A34] hover:border-[#F4F4F6]/40 text-[#F4F4F6] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Гарах</span>
          </button>
        </div>
      </div>

      {/* 6-Tab Navigation */}
      <div
        role="tablist"
        aria-label="Админ самбарын хэсгүүд"
        className="flex flex-wrap gap-2 border-b border-[#272A34] pb-6 no-print"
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
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                active
                  ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold shadow-[0_0_16px_rgba(46,144,250,0.35)]'
                  : 'bg-[#111319]/90 text-[#A1A6B3] border-[#272A34] hover:border-[#38BDF8]/50 hover:text-[#F3F4F6]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === 'analytics' && (
          <AdminAnalyticsTab
            orders={orders}
            products={firestoreProducts}
            storeConfig={storeConfig}
          />
        )}
        {activeTab === 'orders' && (
          <AdminOrdersTab
            orders={orders}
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
        {activeTab === 'content' && (
          <AdminContentAndChartsTab storeConfig={storeConfig} showToast={showToast} />
        )}
        {activeTab === 'settings' && (
          <AdminSettingsTab storeConfig={storeConfig} showToast={showToast} />
        )}
        {activeTab === 'access' && (
          <AdminAccessTab
            admins={admins}
            currentUserEmail={user.email || ''}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
}
