import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsDelegatedAdmin,
  saveStoreConfig,
  subscribePastWorks,
  subscribeProducts,
  subscribeStoreConfig,
} from '../lib/firestoreService';
import {
  BOOTSTRAP_ADMIN_EMAILS,
  DEFAULT_BULK_TIERS,
  DEFAULT_STORE_CONFIG,
} from '../data/defaults';
import {
  calculateBulkQuoteTotals,
  consumeSingleDeletedText,
  isAuthorizedBootstrapEmail,
  isValidSizeSheetId,
  recordSingleDeletedText,
  sumSizeBreakdown,
  validateAndCalculatePromo,
  type AlignmentGuideLine,
  type BulkQuoteTotals,
  type PromoValidationResult,
} from '../utils/storeLogic';
import type {
  BulkOccasion,
  BulkOrder,
  BulkQuoteItem,
  CustomTextBlock,
  FontStyleKey,
  LastDeletedTextMemory,
  PastWork,
  Product,
  PromoCode,
  StoreConfig,
  StorefrontView,
  VisualStyleOverride,
} from '../types/store';

export type EditSelection =
  | { kind: 'copy'; key: string }
  | { kind: 'customBlock'; id: string }
  | null;

interface StoreContextValue {
  // Navigation
  view: StorefrontView;
  navigate: (next: StorefrontView) => void;
  adminTabPreset: string | null;
  openAdminTab: (tab: 'analytics' | 'orders' | 'inventory' | 'works' | 'content' | 'settings' | 'access') => void;
  clearAdminTabPreset: () => void;

  // Auth & Admin
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  switchAccount: () => Promise<void>;
  signOutUser: () => Promise<void>;

  // Data
  products: Product[];
  firestoreProducts: Product[];
  productsLoading: boolean;
  pastWorks: PastWork[];
  firestorePastWorks: PastWork[];
  pastWorksLoading: boolean;
  isUsingPreviewPastWorks: boolean;
  storeConfig: StoreConfig;
  configLoading: boolean;
  isUsingPreviewCatalog: boolean;
  brandName: string;

  // Customer Sizing State (synced across Sizing Page & Bulk Configurator Modal)
  customerHeight: number;
  customerWeight: number;
  setCustomerHeight: (h: number) => void;
  setCustomerWeight: (w: number) => void;

  // Bulk Order Sheet & Volume Pricing
  selectedOccasion: BulkOccasion;
  setSelectedOccasion: (occ: BulkOccasion) => void;
  startBulkQuoteForOccasion: (occ: BulkOccasion) => void;
  bulkQuoteItems: BulkQuoteItem[];
  bulkTotalPieces: number;
  appliedPromo: PromoCode | null;
  bulkTotals: BulkQuoteTotals;
  addBulkQuoteItem: (item: Omit<BulkQuoteItem, 'id'>) => { ok: boolean; message: string };
  updateBulkQuoteItemBreakdown: (itemId: string, nextBreakdown: Record<string, number>) => void;
  removeBulkQuoteItem: (itemId: string) => void;
  clearBulkQuote: () => void;
  applyPromoCode: (rawCode: string) => PromoValidationResult;
  removePromoCode: () => void;

  // Overlays / Modals
  selectedProduct: Product | null;
  setSelectedProduct: (p: Product | null) => void;
  selectedPastWork: PastWork | null;
  setSelectedPastWork: (w: PastWork | null) => void;
  selectedInitialQty: number | null;
  openProductWithQty: (p: Product, qty?: number | null) => void;
  isBagOpen: boolean;
  setIsBagOpen: (open: boolean) => void;
  isTrackingOpen: boolean;
  setIsTrackingOpen: (open: boolean) => void;
  trackingLookupSeed: string | null;
  clearTrackingLookupSeed: () => void;
  openTrackingWithPhone: (phone: string) => void;
  sizeSheetOpen: boolean;
  activeSizeSheetId: string | null;
  sizeSheetPreset: { product?: Product; color?: string } | null;
  openSizeSheet: (opts?: { sheetId?: string; product?: Product; color?: string }) => void;
  closeSizeSheet: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Guest session bulk orders
  sessionBulkOrders: BulkOrder[];
  recordSessionBulkOrder: (order: BulkOrder) => void;

  // Live Visual On-Page Text Editor (Admin-Only)
  visualEditMode: boolean;
  enterVisualEditMode: (initialView?: 'home' | 'collection' | 'made' | 'sizing') => void;
  exitVisualEditMode: () => void;
  draftCopy: Record<string, string>;
  draftVisualStyles: Record<string, VisualStyleOverride>;
  draftCustomBlocks: CustomTextBlock[];
  selectedEdit: EditSelection;
  setSelectedEdit: (sel: EditSelection) => void;
  snapEnabled: boolean;
  setSnapEnabled: (enabled: boolean) => void;
  activeGuides: AlignmentGuideLine[];
  setActiveGuides: (guides: AlignmentGuideLine[]) => void;
  lastDeletedText: LastDeletedTextMemory | null;
  updateDraftCopy: (key: string, nextVal: string) => void;
  deleteDraftCopy: (key: string) => void;
  updateDraftVisualStyle: (key: string, patch: Partial<VisualStyleOverride>) => void;
  addCustomTextBlock: (targetView: 'home' | 'collection' | 'made' | 'sizing') => { ok: boolean; message?: string };
  updateCustomTextBlock: (id: string, patch: Partial<CustomTextBlock>) => void;
  deleteCustomTextBlock: (id: string) => void;
  undoLastDeletedText: () => void;
  saveVisualEdits: () => Promise<void>;
  savingVisualEdits: boolean;

  // Shared helper for single-deleted-text memory in Admin Content tab
  recordCopyDeletionOutsideVisual: (key: string, text: string, style?: VisualStyleOverride) => void;
  consumeDeletedInAdmin: () => LastDeletedTextMemory | null;

  // Active copy & styles resolver
  activeCopy: Record<string, string>;
  activeVisualStyles: Record<string, VisualStyleOverride>;
  activeCustomBlocks: CustomTextBlock[];
}

const StoreContext = createContext<StoreContextValue | null>(null);

const BULK_QUOTE_STORAGE_KEY = 'arvisque_bulk_quote_v1';
const BULK_OCCASION_STORAGE_KEY = 'arvisque_bulk_occasion_v1';
const SESSION_BULK_ORDERS_KEY = 'arvisque_session_bulk_orders_v1';
const SIZING_STORAGE_KEY = 'vesquex_sizing_v1';

function parsePathToView(pathname: string): StorefrontView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/collection') return 'collection';
  if (clean === '/made') return 'made';
  if (clean === '/sizing') return 'sizing';
  if (clean === '/admin') return 'admin';
  return 'home';
}

function viewToPath(v: StorefrontView): string {
  if (v === 'home') return '/';
  return `/${v}`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<StorefrontView>(() => parsePathToView(window.location.pathname));
  const [adminTabPreset, setAdminTabPreset] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDelegatedAdmin, setIsDelegatedAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [firestorePastWorks, setFirestorePastWorks] = useState<PastWork[]>([]);
  const [pastWorksLoading, setPastWorksLoading] = useState(true);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);
  const [configLoading, setConfigLoading] = useState(true);

  const [customerHeight, setCustomerHeightState] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SIZING_STORAGE_KEY) || '{}');
      return typeof saved.height === 'number' ? saved.height : 175;
    } catch {
      return 175;
    }
  });
  const [customerWeight, setCustomerWeightState] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SIZING_STORAGE_KEY) || '{}');
      return typeof saved.weight === 'number' ? saved.weight : 70;
    } catch {
      return 70;
    }
  });

  const [selectedOccasion, setSelectedOccasionState] = useState<BulkOccasion>(() => {
    try {
      const saved = localStorage.getItem(BULK_OCCASION_STORAGE_KEY) as BulkOccasion | null;
      if (
        saved &&
        ['graduation', 'corporate', 'club_team', 'event', 'hospitality', 'other'].includes(saved)
      ) {
        return saved;
      }
      return 'graduation';
    } catch {
      return 'graduation';
    }
  });

  const [bulkQuoteItems, setBulkQuoteItems] = useState<BulkQuoteItem[]>(() => {
    try {
      const raw = localStorage.getItem(BULK_QUOTE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as BulkQuoteItem[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);

  const [selectedProduct, setSelectedProductState] = useState<Product | null>(null);
  const [selectedPastWork, setSelectedPastWork] = useState<PastWork | null>(null);
  const [selectedInitialQty, setSelectedInitialQty] = useState<number | null>(null);
  const setSelectedProduct = useCallback((p: Product | null) => {
    setSelectedProductState(p);
    if (!p) setSelectedInitialQty(null);
  }, []);
  const openProductWithQty = useCallback((p: Product, qty?: number | null) => {
    setSelectedInitialQty(typeof qty === 'number' && qty > 0 ? qty : null);
    setSelectedProductState(p);
  }, []);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackingLookupSeed, setTrackingLookupSeed] = useState<string | null>(null);
  const clearTrackingLookupSeed = useCallback(() => setTrackingLookupSeed(null), []);
  const openTrackingWithPhone = useCallback((phone: string) => {
    const digits = phone.replace(/\D/g, '').slice(0, 8);
    setTrackingLookupSeed(digits || null);
    setIsTrackingOpen(true);
  }, []);

  const [sizeSheetOpen, setSizeSheetOpen] = useState(false);
  const [activeSizeSheetId, setActiveSizeSheetId] = useState<string | null>(() => {
    try {
      const sheetParam = new URLSearchParams(window.location.search).get('sheet');
      return sheetParam && isValidSizeSheetId(sheetParam) ? sheetParam.trim() : null;
    } catch {
      return null;
    }
  });
  const [sizeSheetPreset, setSizeSheetPreset] = useState<{
    product?: Product;
    color?: string;
  } | null>(null);

  useEffect(() => {
    try {
      const sheetParam = new URLSearchParams(window.location.search).get('sheet');
      if (sheetParam && isValidSizeSheetId(sheetParam)) {
        setActiveSizeSheetId(sheetParam.trim());
        setSizeSheetOpen(true);
      }
    } catch {
      // ignore URL search read errors
    }
  }, []);

  const syncSheetQueryParam = useCallback((sheetId: string | null) => {
    try {
      const url = new URL(window.location.href);
      if (sheetId) {
        url.searchParams.set('sheet', sheetId);
      } else {
        url.searchParams.delete('sheet');
      }
      window.history.replaceState(window.history.state, '', url.pathname + url.search);
    } catch {
      // ignore history errors in sandboxed iframes
    }
  }, []);

  const openSizeSheet = useCallback(
    (opts?: { sheetId?: string; product?: Product; color?: string }) => {
      if (opts?.sheetId && isValidSizeSheetId(opts.sheetId)) {
        const cleanId = opts.sheetId.trim();
        setActiveSizeSheetId(cleanId);
        setSizeSheetPreset(null);
        syncSheetQueryParam(cleanId);
      } else {
        setActiveSizeSheetId(null);
        setSizeSheetPreset(opts ? { product: opts.product, color: opts.color } : null);
        syncSheetQueryParam(null);
      }
      setSizeSheetOpen(true);
    },
    [syncSheetQueryParam]
  );

  const closeSizeSheet = useCallback(() => {
    setSizeSheetOpen(false);
    setActiveSizeSheetId(null);
    setSizeSheetPreset(null);
    syncSheetQueryParam(null);
  }, [syncSheetQueryParam]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [sessionBulkOrders, setSessionBulkOrders] = useState<BulkOrder[]>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_BULK_ORDERS_KEY);
      return raw ? (JSON.parse(raw) as BulkOrder[]) : [];
    } catch {
      return [];
    }
  });

  // Live Visual On-Page Text Editor state
  const [visualEditMode, setVisualEditMode] = useState(false);
  const [draftCopy, setDraftCopy] = useState<Record<string, string>>(DEFAULT_STORE_CONFIG.copy);
  const [draftVisualStyles, setDraftVisualStyles] = useState<Record<string, VisualStyleOverride>>({});
  const [draftCustomBlocks, setDraftCustomBlocks] = useState<CustomTextBlock[]>([]);
  const [selectedEdit, setSelectedEdit] = useState<EditSelection>(null);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [activeGuides, setActiveGuides] = useState<AlignmentGuideLine[]>([]);
  const [lastDeletedText, setLastDeletedText] = useState<LastDeletedTextMemory | null>(null);
  const [savingVisualEdits, setSavingVisualEdits] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  const navigate = useCallback((next: StorefrontView) => {
    setView(next);
    const targetPath = viewToPath(next);
    try {
      const search = window.location.search || '';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: next }, '', `${targetPath}${search}`);
      }
    } catch {
      // Ignore history restrictions in sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAdminTab = useCallback(
    (tab: 'analytics' | 'orders' | 'inventory' | 'works' | 'content' | 'settings' | 'access') => {
      setAdminTabPreset(tab);
      navigate('admin');
    },
    [navigate]
  );

  const clearAdminTabPreset = useCallback(() => {
    setAdminTabPreset(null);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setView(parsePathToView(window.location.pathname));
      try {
        const sheetParam = new URLSearchParams(window.location.search).get('sheet');
        if (sheetParam && isValidSizeSheetId(sheetParam)) {
          setActiveSizeSheetId(sheetParam.trim());
          setSizeSheetOpen(true);
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) setAuthError(null);
      if (u && u.emailVerified) {
        if (isAuthorizedBootstrapEmail(u.email, BOOTSTRAP_ADMIN_EMAILS)) {
          setIsDelegatedAdmin(true);
        } else {
          const delegated = await checkIsDelegatedAdmin(u.uid, u.email);
          setIsDelegatedAdmin(delegated);
        }
      } else {
        setIsDelegatedAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (isAuthorizedBootstrapEmail(user.email, BOOTSTRAP_ADMIN_EMAILS) || isDelegatedAdmin)
  );

  // Public Firestore listeners (products + pastWorks + storeConfig/main)
  useEffect(() => {
    const unsubProducts = subscribeProducts(
      (list) => {
        setFirestoreProducts(list);
        setProductsLoading(false);
      },
      () => {
        setProductsLoading(false);
      }
    );
    const unsubPastWorks = subscribePastWorks(
      (list) => {
        setFirestorePastWorks(list);
        setPastWorksLoading(false);
      },
      () => {
        setPastWorksLoading(false);
      }
    );
    const unsubConfig = subscribeStoreConfig(
      (cfg) => {
        setStoreConfig(cfg);
        setConfigLoading(false);
      },
      () => {
        setConfigLoading(false);
      }
    );
    return () => {
      unsubProducts();
      unsubPastWorks();
      unsubConfig();
    };
  }, []);

  // Persist bulk quote, occasion & sizing locally
  useEffect(() => {
    try {
      localStorage.setItem(BULK_QUOTE_STORAGE_KEY, JSON.stringify(bulkQuoteItems));
    } catch {
      // ignore storage quota errors
    }
  }, [bulkQuoteItems]);

  useEffect(() => {
    try {
      localStorage.setItem(BULK_OCCASION_STORAGE_KEY, selectedOccasion);
    } catch {
      // ignore
    }
  }, [selectedOccasion]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SIZING_STORAGE_KEY,
        JSON.stringify({ height: customerHeight, weight: customerWeight })
      );
    } catch {
      // ignore
    }
  }, [customerHeight, customerWeight]);

  const setCustomerHeight = useCallback((h: number) => {
    const clamped = Math.max(130, Math.min(220, Math.round(h)));
    setCustomerHeightState(clamped);
  }, []);

  const setCustomerWeight = useCallback((w: number) => {
    const clamped = Math.max(35, Math.min(160, Math.round(w)));
    setCustomerWeightState(clamped);
  }, []);

  const setSelectedOccasion = useCallback((occ: BulkOccasion) => {
    setSelectedOccasionState(occ);
  }, []);

  const startBulkQuoteForOccasion = useCallback(
    (occ: BulkOccasion) => {
      setSelectedOccasionState(occ);
      navigate('collection');
    },
    [navigate]
  );

  const isUsingPreviewCatalog = false;
  const isUsingPreviewPastWorks = false;

  const products = useMemo<Product[]>(() => firestoreProducts, [firestoreProducts]);

  const pastWorks = useMemo<PastWork[]>(() => firestorePastWorks, [firestorePastWorks]);

  // Keep selectedProduct and selectedPastWork synced with live updates
  useEffect(() => {
    if (!selectedProduct) return;
    const updated = products.find((p) => p.id === selectedProduct.id);
    if (updated && updated !== selectedProduct) {
      setSelectedProduct(updated);
    }
  }, [products, selectedProduct, setSelectedProduct]);

  useEffect(() => {
    if (!selectedPastWork) return;
    const updated = pastWorks.find((w) => w.id === selectedPastWork.id);
    if (updated && updated !== selectedPastWork) {
      setSelectedPastWork(updated);
    }
  }, [pastWorks, selectedPastWork]);

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const raw = err instanceof Error ? err.message : 'Нэвтрэх үед алдаа гарлаа.';
    if (code === 'auth/popup-blocked') {
      return 'Хөтчийн pop-up цонх хаагдсан байна. Pop-up зөвшөөрөөд дахин оролдоно уу.';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Google нэвтрэх цонх хаагдлаа. Дахин оролдоно уу.';
    }
    if (code === 'auth/unauthorized-domain') {
      return `Энэ домэйн (${window.location.hostname}) Firebase Auth-д зөвшөөрөгдөөгүй байна.`;
    }
    return raw;
  };

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      showToast(msg);
    }
  }, [showToast]);

  const switchAccount = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      showToast(msg);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setVisualEditMode(false);
    showToast('Системээс гарлаа.');
  }, [showToast]);

  // --- Bulk Order Sheet actions ---
  const addBulkQuoteItem = useCallback(
    (item: Omit<BulkQuoteItem, 'id'>): { ok: boolean; message: string } => {
      const cleanedBreakdown: Record<string, number> = {};
      for (const [k, v] of Object.entries(item.sizeBreakdown)) {
        const q = Math.max(0, Math.floor(Number(v) || 0));
        if (q > 0) cleanedBreakdown[k] = q;
      }
      const totalQty = sumSizeBreakdown(cleanedBreakdown);
      if (totalQty <= 0) {
        const msg = 'Хэмжээний тоо ширхэгээ дор хаяж 1 ширхэг оруулна уу.';
        showToast(msg);
        return { ok: false, message: msg };
      }

      setBulkQuoteItems((prev) => {
        const matchIdx = prev.findIndex(
          (existing) =>
            existing.productId === item.productId &&
            existing.color === item.color &&
            existing.customization === item.customization &&
            existing.customNote.trim() === item.customNote.trim()
        );
        if (matchIdx >= 0) {
          const existing = prev[matchIdx];
          const mergedBreakdown: Record<string, number> = { ...existing.sizeBreakdown };
          for (const [sz, qty] of Object.entries(cleanedBreakdown)) {
            mergedBreakdown[sz] = (mergedBreakdown[sz] || 0) + qty;
          }
          const copy = [...prev];
          copy[matchIdx] = {
            ...existing,
            sizeBreakdown: mergedBreakdown,
            totalQty: sumSizeBreakdown(mergedBreakdown),
          };
          return copy;
        }
        return [
          ...prev,
          {
            ...item,
            id: `bq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sizeBreakdown: cleanedBreakdown,
            totalQty,
          },
        ];
      });

      const msg = `${item.name} (${totalQty} ш · ${item.color}) захиалгын жагсаалтад нэмэгдлээ.`;
      showToast(msg);
      return { ok: true, message: msg };
    },
    [showToast]
  );

  const updateBulkQuoteItemBreakdown = useCallback(
    (itemId: string, nextBreakdown: Record<string, number>) => {
      const cleaned: Record<string, number> = {};
      for (const [k, v] of Object.entries(nextBreakdown)) {
        const q = Math.max(0, Math.floor(Number(v) || 0));
        if (q > 0) cleaned[k] = q;
      }
      const nextQty = sumSizeBreakdown(cleaned);
      if (nextQty <= 0) {
        setBulkQuoteItems((prev) => prev.filter((i) => i.id !== itemId));
        return;
      }
      setBulkQuoteItems((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, sizeBreakdown: cleaned, totalQty: nextQty } : i
        )
      );
    },
    []
  );

  const removeBulkQuoteItem = useCallback((itemId: string) => {
    setBulkQuoteItems((prev) => prev.filter((i) => i.id !== itemId));
  }, []);

  const clearBulkQuote = useCallback(() => {
    setBulkQuoteItems([]);
    setAppliedPromo(null);
  }, []);

  const activeTiers = useMemo(
    () =>
      storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
        ? storeConfig.bulkDiscountTiers
        : DEFAULT_BULK_TIERS,
    [storeConfig.bulkDiscountTiers]
  );

  const depositPercent = storeConfig.depositPercent ?? 50;

  // Compute preliminary volume subtotal for promo validation
  const prelimTotals = useMemo(
    () => calculateBulkQuoteTotals(bulkQuoteItems, activeTiers, null, depositPercent),
    [bulkQuoteItems, activeTiers, depositPercent]
  );

  const activePromoResolved = useMemo(() => {
    if (!appliedPromo) return null;
    const live = storeConfig.promoCodes.find(
      (p) => p.code.trim().toUpperCase() === appliedPromo.code.trim().toUpperCase()
    );
    if (!live || !live.active) return null;
    if (live.minSubtotal && prelimTotals.subtotalAfterVolume < live.minSubtotal) return null;
    return live;
  }, [appliedPromo, storeConfig.promoCodes, prelimTotals.subtotalAfterVolume]);

  const bulkTotals = useMemo(
    () =>
      calculateBulkQuoteTotals(bulkQuoteItems, activeTiers, activePromoResolved, depositPercent),
    [bulkQuoteItems, activeTiers, activePromoResolved, depositPercent]
  );

  const bulkTotalPieces = bulkTotals.totalPieces;

  const applyPromoCode = useCallback(
    (rawCode: string): PromoValidationResult => {
      const result = validateAndCalculatePromo(
        rawCode,
        prelimTotals.subtotalAfterVolume,
        storeConfig.promoCodes,
        storeConfig.currency
      );
      if (result.valid && result.promo) {
        setAppliedPromo(result.promo);
      }
      return result;
    },
    [prelimTotals.subtotalAfterVolume, storeConfig.promoCodes, storeConfig.currency]
  );

  const removePromoCode = useCallback(() => {
    setAppliedPromo(null);
  }, []);

  const recordSessionBulkOrder = useCallback((order: BulkOrder) => {
    setSessionBulkOrders((prev) => {
      const next = [order, ...prev.filter((o) => o.id !== order.id)];
      try {
        sessionStorage.setItem(SESSION_BULK_ORDERS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // --- Live Visual On-Page Text Editor actions ---
  const enterVisualEditMode = useCallback(
    (initialView: 'home' | 'collection' | 'made' | 'sizing' = 'home') => {
      if (!isAdmin) return;
      setDraftCopy({ ...storeConfig.copy });
      setDraftVisualStyles({ ...storeConfig.visualStyles });
      setDraftCustomBlocks([...(storeConfig.customBlocks || [])]);
      setSelectedEdit(null);
      setActiveGuides([]);
      setLastDeletedText(null);
      setVisualEditMode(true);
      navigate(initialView);
    },
    [isAdmin, storeConfig, navigate]
  );

  const exitVisualEditMode = useCallback(() => {
    setVisualEditMode(false);
    setSelectedEdit(null);
    setActiveGuides([]);
    navigate('admin');
  }, [navigate]);

  const updateDraftCopy = useCallback(
    (key: string, nextVal: string) => {
      setDraftCopy((prev) => {
        const oldVal = prev[key] ?? '';
        if (nextVal.trim() === '' && oldVal.trim() !== '') {
          setLastDeletedText(
            recordSingleDeletedText({
              kind: 'copy',
              key,
              text: oldVal,
              style: draftVisualStyles[key],
            })
          );
          if (selectedEdit?.kind === 'copy' && selectedEdit.key === key) {
            setSelectedEdit(null);
          }
        }
        return { ...prev, [key]: nextVal };
      });
    },
    [draftVisualStyles, selectedEdit]
  );

  const deleteDraftCopy = useCallback(
    (key: string) => {
      const oldVal = draftCopy[key] ?? '';
      if (oldVal.trim() !== '') {
        setLastDeletedText(
          recordSingleDeletedText({
            kind: 'copy',
            key,
            text: oldVal,
            style: draftVisualStyles[key],
          })
        );
      }
      setDraftCopy((prev) => ({ ...prev, [key]: '' }));
      setDraftVisualStyles((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setSelectedEdit(null);
    },
    [draftCopy, draftVisualStyles]
  );

  const updateDraftVisualStyle = useCallback(
    (key: string, patch: Partial<VisualStyleOverride>) => {
      setDraftVisualStyles((prev) => ({
        ...prev,
        [key]: { ...(prev[key] || {}), ...patch },
      }));
    },
    []
  );

  const addCustomTextBlock = useCallback(
    (targetView: 'home' | 'collection' | 'made' | 'sizing'): { ok: boolean; message?: string } => {
      const countInView = draftCustomBlocks.filter((b) => b.view === targetView).length;
      if (countInView >= 30) {
        const msg = 'Энэ хуудсанд хамгийн ихдээ 30 нэмэлт текст блок оруулах боломжтой.';
        showToast(msg);
        return { ok: false, message: msg };
      }
      const newBlock: CustomTextBlock = {
        id: `cb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        view: targetView,
        text: 'Шинэ текст блок',
        x: Math.max(40, Math.round(window.innerWidth / 2 - 120)),
        y: Math.max(140, Math.round(window.scrollY + 200)),
        fontFamily: 'display',
        fontSize: 20,
        color: '#FAFAFA',
      };
      setDraftCustomBlocks((prev) => [...prev, newBlock]);
      setSelectedEdit({ kind: 'customBlock', id: newBlock.id });
      return { ok: true };
    },
    [draftCustomBlocks, showToast]
  );

  const updateCustomTextBlock = useCallback(
    (id: string, patch: Partial<CustomTextBlock>) => {
      setDraftCustomBlocks((prev) => {
        const target = prev.find((b) => b.id === id);
        if (!target) return prev;
        if (patch.text !== undefined && patch.text.trim() === '' && target.text.trim() !== '') {
          setLastDeletedText(
            recordSingleDeletedText({
              kind: 'customBlock',
              text: target.text,
              block: { ...target },
            })
          );
          if (selectedEdit?.kind === 'customBlock' && selectedEdit.id === id) {
            setSelectedEdit(null);
          }
          return prev.filter((b) => b.id !== id);
        }
        return prev.map((b) => (b.id === id ? { ...b, ...patch } : b));
      });
    },
    [selectedEdit]
  );

  const deleteCustomTextBlock = useCallback(
    (id: string) => {
      const target = draftCustomBlocks.find((b) => b.id === id);
      if (target) {
        setLastDeletedText(
          recordSingleDeletedText({
            kind: 'customBlock',
            text: target.text,
            block: { ...target },
          })
        );
      }
      setDraftCustomBlocks((prev) => prev.filter((b) => b.id !== id));
      if (selectedEdit?.kind === 'customBlock' && selectedEdit.id === id) {
        setSelectedEdit(null);
      }
    },
    [draftCustomBlocks, selectedEdit]
  );

  const undoLastDeletedText = useCallback(() => {
    const { restored, nextMemory } = consumeSingleDeletedText(lastDeletedText);
    if (!restored) return;
    setLastDeletedText(nextMemory);
    if (restored.kind === 'copy' && restored.key) {
      setDraftCopy((prev) => ({ ...prev, [restored.key!]: restored.text }));
      if (restored.style) {
        setDraftVisualStyles((prev) => ({ ...prev, [restored.key!]: restored.style! }));
      }
      setSelectedEdit({ kind: 'copy', key: restored.key });
      showToast('Сая устгасан текстийг сэргээлээ.');
    } else if (restored.kind === 'customBlock' && restored.block) {
      setDraftCustomBlocks((prev) => [...prev, restored.block!]);
      setSelectedEdit({ kind: 'customBlock', id: restored.block.id });
      showToast('Сая устгасан текст блокийг сэргээлээ.');
    }
  }, [lastDeletedText, showToast]);

  const recordCopyDeletionOutsideVisual = useCallback(
    (key: string, text: string, style?: VisualStyleOverride) => {
      if (text.trim() === '') return;
      setLastDeletedText(recordSingleDeletedText({ kind: 'copy', key, text, style }));
    },
    []
  );

  const consumeDeletedInAdmin = useCallback(() => {
    const { restored, nextMemory } = consumeSingleDeletedText(lastDeletedText);
    setLastDeletedText(nextMemory);
    return restored;
  }, [lastDeletedText]);

  const saveVisualEdits = useCallback(async () => {
    if (!isAdmin) return;
    setSavingVisualEdits(true);
    try {
      await saveStoreConfig({
        ...storeConfig,
        copy: draftCopy,
        visualStyles: draftVisualStyles,
        customBlocks: draftCustomBlocks,
      });
      showToast('Сайтын текст болон байрлалын өөрчлөлтийг хадгаллаа.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Хадгалах үед алдаа гарлаа.';
      showToast(msg);
    } finally {
      setSavingVisualEdits(false);
    }
  }, [isAdmin, storeConfig, draftCopy, draftVisualStyles, draftCustomBlocks, showToast]);

  const activeCopy = visualEditMode ? draftCopy : storeConfig.copy;
  const activeVisualStyles = visualEditMode ? draftVisualStyles : storeConfig.visualStyles;
  const activeCustomBlocks = visualEditMode ? draftCustomBlocks : storeConfig.customBlocks;

  const brandName = useMemo(
    () => (activeCopy.hero_title || '').trim() || 'Arvisque Clothing',
    [activeCopy.hero_title]
  );

  useEffect(() => {
    document.title = brandName;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', brandName);
    const desc = (activeCopy.hero_desc || '').trim();
    if (desc) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', `${brandName} — ${desc}`);
    }
  }, [brandName, activeCopy.hero_desc]);

  useEffect(() => {
    const customFavicon = (storeConfig.faviconUrl || '').trim();
    const links = document.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
    );
    links.forEach((link) => {
      if (!link.dataset.defaultHref) {
        link.dataset.defaultHref = link.getAttribute('href') || '';
      }
      if (customFavicon) {
        link.setAttribute('href', customFavicon);
      } else if (link.dataset.defaultHref) {
        link.setAttribute('href', link.dataset.defaultHref);
      }
    });
  }, [storeConfig.faviconUrl]);

  const value: StoreContextValue = {
    view,
    navigate,
    adminTabPreset,
    openAdminTab,
    clearAdminTabPreset,
    user,
    authReady,
    isAdmin,
    authError,
    signInWithGoogle,
    switchAccount,
    signOutUser,
    products,
    firestoreProducts,
    productsLoading,
    pastWorks,
    firestorePastWorks,
    pastWorksLoading,
    isUsingPreviewPastWorks,
    storeConfig,
    configLoading,
    isUsingPreviewCatalog,
    brandName,
    customerHeight,
    customerWeight,
    setCustomerHeight,
    setCustomerWeight,
    selectedOccasion,
    setSelectedOccasion,
    startBulkQuoteForOccasion,
    bulkQuoteItems,
    bulkTotalPieces,
    appliedPromo: activePromoResolved,
    bulkTotals,
    addBulkQuoteItem,
    updateBulkQuoteItemBreakdown,
    removeBulkQuoteItem,
    clearBulkQuote,
    applyPromoCode,
    removePromoCode,
    selectedProduct,
    setSelectedProduct,
    selectedPastWork,
    setSelectedPastWork,
    selectedInitialQty,
    openProductWithQty,
    isBagOpen,
    setIsBagOpen,
    isTrackingOpen,
    setIsTrackingOpen,
    trackingLookupSeed,
    clearTrackingLookupSeed,
    openTrackingWithPhone,
    sizeSheetOpen,
    activeSizeSheetId,
    sizeSheetPreset,
    openSizeSheet,
    closeSizeSheet,
    toastMessage,
    showToast,
    sessionBulkOrders,
    recordSessionBulkOrder,
    visualEditMode,
    enterVisualEditMode,
    exitVisualEditMode,
    draftCopy,
    draftVisualStyles,
    draftCustomBlocks,
    selectedEdit,
    setSelectedEdit,
    snapEnabled,
    setSnapEnabled,
    activeGuides,
    setActiveGuides,
    lastDeletedText,
    updateDraftCopy,
    deleteDraftCopy,
    updateDraftVisualStyle,
    addCustomTextBlock,
    updateCustomTextBlock,
    deleteCustomTextBlock,
    undoLastDeletedText,
    saveVisualEdits,
    savingVisualEdits,
    recordCopyDeletionOutsideVisual,
    consumeDeletedInAdmin,
    activeCopy,
    activeVisualStyles,
    activeCustomBlocks,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function fontStyleToCss(font?: FontStyleKey): string | undefined {
  if (font === 'display') return 'var(--font-display)';
  if (font === 'mono') return 'var(--font-mono)';
  if (font === 'sans') return 'var(--font-sans)';
  return undefined;
}
