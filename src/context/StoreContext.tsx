import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsDelegatedAdmin,
  saveStoreConfig,
  subscribeProducts,
  subscribeStoreConfig,
} from '../lib/firestoreService';
import { BOOTSTRAP_ADMIN_EMAILS, DEFAULT_STORE_CONFIG, SAMPLE_PRODUCTS } from '../data/defaults';
import {
  calculateBagTotals,
  consumeSingleDeletedText,
  isAuthorizedBootstrapEmail,
  isNoSizeKey,
  recordSingleDeletedText,
  validateAndCalculatePromo,
  type AlignmentGuideLine,
  type BagTotals,
  type PromoValidationResult,
} from '../utils/storeLogic';
import type {
  CartItem,
  CustomTextBlock,
  FontStyleKey,
  LastDeletedTextMemory,
  Order,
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
  storeConfig: StoreConfig;
  configLoading: boolean;
  isUsingPreviewCatalog: boolean;

  // Customer Sizing State (synced across Sizing Page & Product Modal)
  customerHeight: number;
  customerWeight: number;
  setCustomerHeight: (h: number) => void;
  setCustomerWeight: (w: number) => void;

  // Cart & Promo
  cart: CartItem[];
  cartCount: number;
  appliedPromo: PromoCode | null;
  bagTotals: BagTotals;
  addToCart: (product: Product, size: string, qty?: number) => { ok: boolean; message: string };
  updateCartQuantity: (productId: string, size: string, qty: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;
  applyPromoCode: (rawCode: string) => PromoValidationResult;
  removePromoCode: () => void;

  // Overlays / Modals
  selectedProduct: Product | null;
  setSelectedProduct: (p: Product | null) => void;
  isBagOpen: boolean;
  setIsBagOpen: (open: boolean) => void;
  isTrackingOpen: boolean;
  setIsTrackingOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Guest session orders
  sessionOrders: Order[];
  recordSessionOrder: (order: Order) => void;

  // Live Visual On-Page Text Editor (Admin-Only)
  visualEditMode: boolean;
  enterVisualEditMode: (initialView?: 'home' | 'collection' | 'sizing') => void;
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
  addCustomTextBlock: (targetView: 'home' | 'collection' | 'sizing') => { ok: boolean; message?: string };
  updateCustomTextBlock: (id: string, patch: Partial<CustomTextBlock>) => void;
  deleteCustomTextBlock: (id: string) => void;
  undoLastDeletedText: () => void;
  saveVisualEdits: () => Promise<void>;
  savingVisualEdits: boolean;

  // Shared helper for single-deleted-text memory in Admin Content tab as well
  recordCopyDeletionOutsideVisual: (key: string, text: string, style?: VisualStyleOverride) => void;
  consumeDeletedInAdmin: () => LastDeletedTextMemory | null;

  // Active copy & styles resolver
  activeCopy: Record<string, string>;
  activeVisualStyles: Record<string, VisualStyleOverride>;
  activeCustomBlocks: CustomTextBlock[];
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'vesquex_cart_v1';
const SESSION_ORDERS_KEY = 'vesquex_session_orders_v1';
const SIZING_STORAGE_KEY = 'vesquex_sizing_v1';

function parsePathToView(pathname: string): StorefrontView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/collection') return 'collection';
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

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDelegatedAdmin, setIsDelegatedAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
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

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [sessionOrders, setSessionOrders] = useState<Order[]>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_ORDERS_KEY);
      return raw ? (JSON.parse(raw) as Order[]) : [];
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
    }, 3200);
  }, []);

  const navigate = useCallback((next: StorefrontView) => {
    setView(next);
    const targetPath = viewToPath(next);
    try {
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: next }, '', targetPath);
      }
    } catch {
      // Ignore history restrictions in sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setView(parsePathToView(window.location.pathname));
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

  // Public Firestore listeners (products + storeConfig/main)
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
      unsubConfig();
    };
  }, []);

  // Persist cart & sizing locally
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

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

  const isUsingPreviewCatalog = !productsLoading && firestoreProducts.length === 0;

  const products = useMemo<Product[]>(() => {
    if (firestoreProducts.length > 0) return firestoreProducts;
    return SAMPLE_PRODUCTS as Product[];
  }, [firestoreProducts]);

  // Keep selectedProduct synced with live stock updates
  useEffect(() => {
    if (!selectedProduct) return;
    const updated = products.find((p) => p.id === selectedProduct.id);
    if (updated && updated !== selectedProduct) {
      setSelectedProduct(updated);
    }
  }, [products, selectedProduct]);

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

  const addToCart = useCallback(
    (product: Product, size: string, qty = 1): { ok: boolean; message: string } => {
      const available = Math.max(0, product.sizeStock?.[size] ?? 0);
      const itemLabel = isNoSizeKey(size) ? product.name : `${product.name} (${size})`;
      if (available <= 0) {
        const msg = `${itemLabel} үлдэгдэл дууссан байна.`;
        showToast(msg);
        return { ok: false, message: msg };
      }

      let addedOk = true;
      let feedback = `${itemLabel} сагсанд нэмэгдлээ.`;

      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (i) => i.productId === product.id && i.size === size
        );
        if (existingIdx >= 0) {
          const current = prev[existingIdx];
          const nextQty = current.quantity + qty;
          if (nextQty > available) {
            addedOk = false;
            feedback = isNoSizeKey(size)
              ? `${product.name} барааны хамгийн их боломжит үлдэгдэл ${available} ширхэг байна.`
              : `${size} хэмжээний хамгийн их боломжит үлдэгдэл ${available} ширхэг байна.`;
            const capped = [...prev];
            capped[existingIdx] = { ...current, quantity: available };
            return capped;
          }
          const copy = [...prev];
          copy[existingIdx] = { ...current, quantity: nextQty };
          return copy;
        }
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            category: product.category,
            size,
            unitPrice: product.price,
            quantity: Math.min(qty, available),
            imageUrl: product.imageUrl,
          },
        ];
      });

      showToast(feedback);
      return { ok: addedOk, message: feedback };
    },
    [showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, size: string, qty: number) => {
      const prod = products.find((p) => p.id === productId);
      const maxStock = prod ? Math.max(0, prod.sizeStock?.[size] ?? 0) : 99;
      if (qty <= 0) {
        setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
        return;
      }
      const clamped = Math.min(qty, maxStock);
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && i.size === size ? { ...i, quantity: clamped } : i
        )
      );
    },
    [products]
  );

  const removeFromCart = useCallback((productId: string, size: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
  }, []);

  // Revalidate applied promo if subtotal or storeConfig changes
  const activePromoResolved = useMemo(() => {
    if (!appliedPromo) return null;
    const live = storeConfig.promoCodes.find(
      (p) => p.code.trim().toUpperCase() === appliedPromo.code.trim().toUpperCase()
    );
    if (!live || !live.active) return null;
    const sub = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    if (live.minSubtotal && sub < live.minSubtotal) return null;
    return live;
  }, [appliedPromo, storeConfig.promoCodes, cart]);

  const bagTotals = useMemo(
    () =>
      calculateBagTotals(
        cart,
        storeConfig.shippingFee,
        storeConfig.freeShippingThreshold,
        activePromoResolved
      ),
    [cart, storeConfig.shippingFee, storeConfig.freeShippingThreshold, activePromoResolved]
  );

  const applyPromoCode = useCallback(
    (rawCode: string): PromoValidationResult => {
      const sub = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
      const result = validateAndCalculatePromo(
        rawCode,
        sub,
        storeConfig.promoCodes,
        storeConfig.currency
      );
      if (result.valid && result.promo) {
        setAppliedPromo(result.promo);
      }
      return result;
    },
    [cart, storeConfig.promoCodes, storeConfig.currency]
  );

  const removePromoCode = useCallback(() => {
    setAppliedPromo(null);
  }, []);

  const recordSessionOrder = useCallback((order: Order) => {
    setSessionOrders((prev) => {
      const next = [order, ...prev.filter((o) => o.id !== order.id)];
      try {
        sessionStorage.setItem(SESSION_ORDERS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // --- Live Visual On-Page Text Editor actions ---
  const enterVisualEditMode = useCallback(
    (initialView: 'home' | 'collection' | 'sizing' = 'home') => {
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
        // If user clears input box to empty while it previously had text -> treat as deletion!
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
    (targetView: 'home' | 'collection' | 'sizing'): { ok: boolean; message?: string } => {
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
        // If text cleared to empty -> delete block completely & store in single undo slot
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
      showToast('Дэлгүүрийн текст болон байрлалын өөрчлөлтийг хадгаллаа.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Хадгалах үед алдаа гарлаа.';
      showToast(msg);
    } finally {
      setSavingVisualEdits(false);
    }
  }, [isAdmin, storeConfig, draftCopy, draftVisualStyles, draftCustomBlocks, showToast]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const activeCopy = visualEditMode ? draftCopy : storeConfig.copy;
  const activeVisualStyles = visualEditMode ? draftVisualStyles : storeConfig.visualStyles;
  const activeCustomBlocks = visualEditMode ? draftCustomBlocks : storeConfig.customBlocks;

  const value: StoreContextValue = {
    view,
    navigate,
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
    storeConfig,
    configLoading,
    isUsingPreviewCatalog,
    customerHeight,
    customerWeight,
    setCustomerHeight,
    setCustomerWeight,
    cart,
    cartCount,
    appliedPromo: activePromoResolved,
    bagTotals,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    applyPromoCode,
    removePromoCode,
    selectedProduct,
    setSelectedProduct,
    isBagOpen,
    setIsBagOpen,
    isTrackingOpen,
    setIsTrackingOpen,
    toastMessage,
    showToast,
    sessionOrders,
    recordSessionOrder,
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
