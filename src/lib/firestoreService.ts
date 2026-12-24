import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_BULK_TIERS,
  DEFAULT_CUSTOMIZATION_OPTIONS,
  DEFAULT_GARMENT_COLORS,
  DEFAULT_STORE_CONFIG,
  SAMPLE_PAST_WORKS,
  SAMPLE_PRODUCTS,
} from '../data/defaults';
import {
  applyStockDeltaToProduct,
  computeStockTransition,
  computeTotalStock,
  emailToAdminDocId,
  extractOrderTimestampMs,
  formatSizeBreakdownText,
  NO_SIZE_KEY,
  replaceLegacyBrandText,
} from '../utils/storeLogic';
import type {
  AdminEmailInvite,
  AdminUser,
  BulkOrder,
  BulkOrderStatus,
  Order,
  OrderStatus,
  OrderTrackingSnapshot,
  PastWork,
  Product,
  StoreConfig,
} from '../types/store';

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'products'), orderBy('displayOrder', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: Product[] = snap.docs.map((d) => {
        const raw = d.data() as Omit<Product, 'id'>;
        return {
          ...raw,
          id: d.id,
          name: replaceLegacyBrandText(raw.name || ''),
          description: replaceLegacyBrandText(raw.description || ''),
          fabricSpec: replaceLegacyBrandText(raw.fabricSpec || ''),
          dropTag: replaceLegacyBrandText(raw.dropTag || ''),
          minOrderQty: typeof raw.minOrderQty === 'number' && raw.minOrderQty >= 1 ? raw.minOrderQty : 1,
          availableColors:
            Array.isArray(raw.availableColors) && raw.availableColors.length > 0
              ? raw.availableColors
              : DEFAULT_GARMENT_COLORS,
          customizationOptions:
            Array.isArray(raw.customizationOptions) && raw.customizationOptions.length > 0
              ? raw.customizationOptions
              : DEFAULT_CUSTOMIZATION_OPTIONS,
          priceTiers:
            Array.isArray(raw.priceTiers) && raw.priceTiers.length > 0
              ? raw.priceTiers
              : undefined,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'products');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribeStoreConfig(
  onData: (config: StoreConfig) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, 'storeConfig', 'main');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const raw = snap.data() as Partial<StoreConfig>;
        // If legacy retail config has not migrated to bulk studio yet, prefer new bulk studio copy defaults
        const isBulkMigrated = Array.isArray(raw.bulkDiscountTiers) && raw.bulkDiscountTiers.length > 0;
        const mergedCopy = isBulkMigrated && raw.copy
          ? { ...DEFAULT_STORE_CONFIG.copy, ...raw.copy }
          : { ...DEFAULT_STORE_CONFIG.copy };
        const normalizedCopy: Record<string, string> = {};
        for (const [k, v] of Object.entries(mergedCopy)) {
          normalizedCopy[k] = typeof v === 'string' ? replaceLegacyBrandText(v) : v;
        }
        if (
          normalizedCopy.hero_title === 'Захиалгат Хувцас & Явц Хянах' ||
          normalizedCopy.hero_title === 'Хувцас Захиалга' ||
          normalizedCopy.hero_title === 'Zyvesque Mongolia'
        ) {
          normalizedCopy.hero_title = DEFAULT_STORE_CONFIG.copy.hero_title;
        }
        if (
          normalizedCopy.hero_desc ===
          'Тоо ширхгээс хамаарсан үнийн сонголтоо харж захиалгаа бүртгүүлээд, дизайнаа манай багтай чатаар тохирч, үйлдвэрлэлийн явцаа энэ вэбээр хянаарай.'
        ) {
          normalizedCopy.hero_desc = DEFAULT_STORE_CONFIG.copy.hero_desc;
        }
        const normalizedPromos = (
          Array.isArray(raw.promoCodes) ? raw.promoCodes : DEFAULT_STORE_CONFIG.promoCodes
        ).map((p) => ({
          ...p,
          code: replaceLegacyBrandText(p.code || ''),
        }));
        const normalizedBlocks = (Array.isArray(raw.customBlocks) ? raw.customBlocks : []).map(
          (b) => ({
            ...b,
            text: replaceLegacyBrandText(b.text || ''),
          })
        );
        const rawAccountCompact = String(raw.bankAccountNumber || '').replace(/\s+/g, '');
        const isLegacyPlaceholderBank = rawAccountCompact === '' || rawAccountCompact === '5021489210';
        onData({
          ...DEFAULT_STORE_CONFIG,
          ...raw,
          bankName: isLegacyPlaceholderBank
            ? DEFAULT_STORE_CONFIG.bankName
            : raw.bankName || DEFAULT_STORE_CONFIG.bankName,
          bankAccountNumber: isLegacyPlaceholderBank
            ? DEFAULT_STORE_CONFIG.bankAccountNumber
            : raw.bankAccountNumber || DEFAULT_STORE_CONFIG.bankAccountNumber,
          bankAccountHolder: replaceLegacyBrandText(
            raw.bankAccountHolder ?? DEFAULT_STORE_CONFIG.bankAccountHolder
          ),
          transferInstructions: isBulkMigrated
            ? replaceLegacyBrandText(
                raw.transferInstructions ?? DEFAULT_STORE_CONFIG.transferInstructions
              )
            : DEFAULT_STORE_CONFIG.transferInstructions,
          instagramUrl: replaceLegacyBrandText(
            raw.instagramUrl ?? DEFAULT_STORE_CONFIG.instagramUrl
          ),
          contactEmail: replaceLegacyBrandText(
            raw.contactEmail ?? DEFAULT_STORE_CONFIG.contactEmail
          ),
          copy: normalizedCopy,
          visualStyles: raw.visualStyles ?? {},
          customBlocks: normalizedBlocks,
          categories: Array.isArray(raw.categories) ? raw.categories : DEFAULT_STORE_CONFIG.categories,
          promoCodes: normalizedPromos,
          sizeCharts: {
            ...DEFAULT_STORE_CONFIG.sizeCharts,
            ...(raw.sizeCharts || {}),
          },
          bulkDiscountTiers:
            Array.isArray(raw.bulkDiscountTiers) && raw.bulkDiscountTiers.length > 0
              ? raw.bulkDiscountTiers.map((t, idx) =>
                  idx === 0 && t.minQty === 15 && t.discountPercent === 0 && t.label === '15–29 ш'
                    ? { ...t, minQty: 1, label: '1–29 ш' }
                    : t
                )
              : DEFAULT_BULK_TIERS,
          depositPercent:
            typeof raw.depositPercent === 'number'
              ? raw.depositPercent
              : DEFAULT_STORE_CONFIG.depositPercent,
          defaultMoq:
            typeof raw.defaultMoq === 'number' && raw.defaultMoq !== 15
              ? raw.defaultMoq
              : DEFAULT_STORE_CONFIG.defaultMoq,
          leadTimeText: raw.leadTimeText || DEFAULT_STORE_CONFIG.leadTimeText,
        });
      } else {
        onData(DEFAULT_STORE_CONFIG);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'storeConfig/main');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function saveStoreConfig(config: StoreConfig): Promise<void> {
  const ref = doc(db, 'storeConfig', 'main');
  const payload = {
    bankName: String(config.bankName || '').slice(0, 120),
    bankAccountHolder: String(config.bankAccountHolder || '').slice(0, 120),
    bankAccountNumber: String(config.bankAccountNumber || '').slice(0, 80),
    transferInstructions: String(config.transferInstructions || '').slice(0, 600),
    currency: String(config.currency || '₮').slice(0, 16),
    shippingFee: Math.max(0, Number(config.shippingFee) || 0),
    freeShippingThreshold: Math.max(0, Number(config.freeShippingThreshold) || 0),
    instagramUrl: String(config.instagramUrl || '').slice(0, 300),
    contactPhone: String(config.contactPhone || '').slice(0, 40),
    contactEmail: String(config.contactEmail || '').slice(0, 160),
    categories: (config.categories || []).slice(0, 30),
    promoCodes: (config.promoCodes || []).slice(0, 50),
    sizeCharts: config.sizeCharts,
    copy: config.copy,
    visualStyles: config.visualStyles || {},
    customBlocks: (config.customBlocks || []).slice(0, 90),
    bulkDiscountTiers: (config.bulkDiscountTiers || DEFAULT_BULK_TIERS).slice(0, 10),
    depositPercent: Math.max(0, Math.min(100, Number(config.depositPercent ?? 50))),
    defaultMoq: Math.max(1, Math.min(1000, Number(config.defaultMoq ?? 1))),
    leadTimeText: String(config.leadTimeText || '7–14 ажлын өдөр').slice(0, 120),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storeConfig/main');
  }
}

export async function createOrUpdateProduct(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const safeId = product.id.replace(/[^a-zA-Z0-9_-]/g, '') || `arv-${Date.now()}`;
  const ref = doc(db, 'products', safeId);
  const sizes = product.sizes.length ? product.sizes.slice(0, 12) : [NO_SIZE_KEY];
  const cleanSizeStock: Record<string, number> = {};
  for (const s of sizes) {
    cleanSizeStock[s] = Math.max(0, Math.floor(Number(product.sizeStock[s] ?? 500)));
  }
  const totalStock = computeTotalStock(sizes, cleanSizeStock);

  const basePayload = {
    sku: String(product.sku || 'ARV-001').slice(0, 64),
    name: String(product.name || '').slice(0, 160),
    category: String(product.category || 'Бусад').slice(0, 80),
    price: Math.max(0, Math.round(Number(product.price) || 0)),
    featured: Boolean(product.featured),
    displayOrder: Number(product.displayOrder) || 0,
    active: Boolean(product.active),
    dropTag: String(product.dropTag || '').slice(0, 60),
    fabricSpec: String(product.fabricSpec || '').slice(0, 240),
    description: String(product.description || '').slice(0, 2000),
    sizes,
    sizeStock: cleanSizeStock,
    totalStock,
    imageUrl: String(product.imageUrl || '').slice(0, 600000),
    galleryImages: (product.galleryImages || []).filter(Boolean).slice(0, 4),
    customSizeChart: product.customSizeChart ?? null,
    minOrderQty: Math.max(1, Math.min(10000, Math.floor(Number(product.minOrderQty ?? 1)))),
    availableColors: (product.availableColors || DEFAULT_GARMENT_COLORS)
      .map((c) => String(c).trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 20),
    customizationOptions: (product.customizationOptions || DEFAULT_CUSTOMIZATION_OPTIONS)
      .map((c) => String(c).trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 12),
    priceTiers: Array.isArray(product.priceTiers)
      ? product.priceTiers
          .map((t) => ({
            minQty: Math.max(1, Math.min(10000, Math.floor(Number(t.minQty) || 1))),
            unitPrice: Math.max(0, Math.round(Number(t.unitPrice) || 0)),
            label: String(t.label || `${t.minQty}+ ш`).trim().slice(0, 40),
          }))
          .filter((t) => t.unitPrice > 0)
          .sort((a, b) => a.minQty - b.minQty)
          .slice(0, 10)
      : [],
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `products/${safeId}`);
  }
}

export async function updateProductStockInline(
  product: Product,
  sizeStock: Record<string, number>
): Promise<void> {
  const ref = doc(db, 'products', product.id);
  const totalStock = computeTotalStock(product.sizes, sizeStock);
  try {
    await updateDoc(ref, {
      sizeStock,
      totalStock,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
  }
}

export async function deleteProductById(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function seedSampleCatalog(): Promise<void> {
  for (const item of SAMPLE_PRODUCTS) {
    await createOrUpdateProduct(item, true);
  }
  const configRef = doc(db, 'storeConfig', 'main');
  try {
    const snap = await getDoc(configRef);
    if (!snap.exists()) {
      await saveStoreConfig(DEFAULT_STORE_CONFIG);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storeConfig/main');
  }
}

// --- Past Works Portfolio Service (/pastWorks) ---

export function subscribePastWorks(
  onData: (works: PastWork[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'pastWorks'), orderBy('displayOrder', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: PastWork[] = snap.docs.map((d) => {
        const raw = d.data() as Omit<PastWork, 'id'>;
        return {
          ...raw,
          id: d.id,
          title: replaceLegacyBrandText(raw.title || ''),
          clientName: replaceLegacyBrandText(raw.clientName || ''),
          garmentSummary: replaceLegacyBrandText(raw.garmentSummary || ''),
          customizationMethod: replaceLegacyBrandText(raw.customizationMethod || ''),
          description: replaceLegacyBrandText(raw.description || ''),
          galleryImages: Array.isArray(raw.galleryImages) ? raw.galleryImages : [],
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'pastWorks');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function createOrUpdatePastWork(
  work: Omit<PastWork, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const safeId = work.id.replace(/[^a-zA-Z0-9_-]/g, '') || `pw-${Date.now()}`;
  const ref = doc(db, 'pastWorks', safeId);

  const validOccasions = ['graduation', 'corporate', 'club_team', 'event', 'hospitality', 'other'] as const;
  const occasion = validOccasions.includes(work.occasion) ? work.occasion : 'other';

  const basePayload = {
    title: String(work.title || 'Захиалгат бүтээл').trim().slice(0, 160),
    clientName: String(work.clientName || 'Байгууллага').trim().slice(0, 140),
    occasion,
    garmentSummary: String(work.garmentSummary || 'Бөөний хувцас').trim().slice(0, 140),
    customizationMethod: String(work.customizationMethod || 'Хатгамал & Хэвлэл').trim().slice(0, 140),
    quantityProduced: Math.max(1, Math.min(100000, Math.round(Number(work.quantityProduced) || 15))),
    yearLabel: String(work.yearLabel || '2026').trim().slice(0, 32),
    description: String(work.description || '').trim().slice(0, 2000),
    imageUrl: String(work.imageUrl || '').trim().slice(0, 600000),
    galleryImages: (work.galleryImages || [])
      .map((g) => String(g || '').trim().slice(0, 600000))
      .filter(Boolean)
      .slice(0, 4),
    baseProductId: String(work.baseProductId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128),
    featured: Boolean(work.featured),
    active: Boolean(work.active),
    displayOrder: Math.max(-10000, Math.min(100000, Math.round(Number(work.displayOrder) || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `pastWorks/${safeId}`);
  }
}

export async function deletePastWorkById(workId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'pastWorks', workId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pastWorks/${workId}`);
  }
}

export async function seedSamplePastWorks(): Promise<void> {
  for (const item of SAMPLE_PAST_WORKS) {
    await createOrUpdatePastWork(item, true);
  }
}

// --- Bulk Orders Service (/bulkOrders) ---

export async function submitBulkOrder(
  orderData: Omit<BulkOrder, 'id' | 'status' | 'adminNote' | 'createdAt' | 'updatedAt' | 'createdAtMs'>
): Promise<BulkOrder> {
  const orderId = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const ref = doc(db, 'bulkOrders', orderId);
  const cleanOrderNumber = orderData.orderNumber
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 40);
  const trackingRef = doc(db, 'orderStatusIndex', cleanOrderNumber);

  const payload = {
    orderNumber: cleanOrderNumber,
    userId: orderData.userId || '',
    status: 'quote_requested' as const,
    occasion: orderData.occasion,
    organizationName: orderData.organizationName.trim().slice(0, 160),
    contactName: orderData.contactName.trim().slice(0, 120),
    contactEmail: orderData.contactEmail.trim().slice(0, 160),
    contactPhone: orderData.contactPhone.replace(/\D/g, '').slice(0, 8),
    targetDate: (orderData.targetDate || '').trim().slice(0, 40),
    designNotes: (orderData.designNotes || '').trim().slice(0, 2000),
    designLink: (orderData.designLink || '').trim().slice(0, 500),
    address: {
      city: orderData.address.city.slice(0, 80),
      district: orderData.address.district.slice(0, 80),
      khoroo: orderData.address.khoroo.slice(0, 80),
      building: orderData.address.building.trim().slice(0, 120),
      apartment: orderData.address.apartment.trim().slice(0, 80),
      extraNote: (orderData.address.extraNote || '').trim().slice(0, 300),
    },
    paymentMode: orderData.paymentMode,
    senderBank: (orderData.senderBank || '').trim().slice(0, 120),
    senderAccountName: (orderData.senderAccountName || '').trim().slice(0, 120),
    transferMemo: (orderData.transferMemo || '').trim().slice(0, 200),
    items: orderData.items.slice(0, 30),
    totalPieces: Math.max(1, Math.round(orderData.totalPieces)),
    volumeDiscountPercent: Math.max(0, Math.min(90, Number(orderData.volumeDiscountPercent) || 0)),
    subtotal: Math.max(0, Math.round(orderData.subtotal)),
    discountAmount: Math.max(0, Math.round(orderData.discountAmount)),
    promoCode: (orderData.promoCode || '').trim().slice(0, 60),
    totalAmount: Math.max(0, Math.round(orderData.totalAmount)),
    depositAmount: Math.max(0, Math.round(orderData.depositAmount)),
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const trackingPayload = {
    orderNumber: cleanOrderNumber,
    orderId,
    status: 'quote_requested' as const,
    occasion: orderData.occasion,
    organizationName: payload.organizationName,
    totalPieces: payload.totalPieces,
    totalAmount: payload.totalAmount,
    targetDate: payload.targetDate,
    itemsSummary: payload.items
      .map(
        (it) =>
          `${it.name} (${it.color}) · ${formatSizeBreakdownText(it.sizeBreakdown)} = ${it.totalQty} ш`.slice(
            0,
            240
          )
      )
      .slice(0, 30),
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const phoneDigits = payload.contactPhone;
  const phoneTrackingRef = doc(db, 'phoneOrders', phoneDigits, 'entries', orderId);
  const phoneTrackingPayload = {
    phoneKey: phoneDigits,
    ...trackingPayload,
  };

  try {
    const batch = writeBatch(db);
    batch.set(ref, payload);
    batch.set(trackingRef, trackingPayload);
    batch.set(phoneTrackingRef, phoneTrackingPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bulkOrders/${orderId}`);
  }

  return {
    ...payload,
    id: orderId,
    createdAtMs: Date.now(),
  };
}

export async function lookupOrderStatusByCode(
  rawCode: string
): Promise<OrderTrackingSnapshot | null> {
  const cleanCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
  if (cleanCode.length < 4) return null;
  try {
    const snap = await getDoc(doc(db, 'orderStatusIndex', cleanCode));
    if (!snap.exists()) return null;
    const raw = snap.data() as Omit<OrderTrackingSnapshot, 'updatedAtMs'>;
    const ts = raw.updatedAt as { toMillis?: () => number } | undefined;
    return {
      ...raw,
      updatedAtMs: typeof ts?.toMillis === 'function' ? ts.toMillis() : Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `orderStatusIndex/${cleanCode}`);
  }
}

export async function lookupOrdersByPhone(
  rawPhone: string
): Promise<OrderTrackingSnapshot[]> {
  const cleanPhone = rawPhone.replace(/\D/g, '').slice(0, 8);
  if (cleanPhone.length !== 8) return [];
  try {
    const q = query(collection(db, 'phoneOrders', cleanPhone, 'entries'), limit(30));
    const snap = await getDocs(q);
    const items: OrderTrackingSnapshot[] = snap.docs.map((d) => {
      const raw = d.data() as Omit<OrderTrackingSnapshot, 'updatedAtMs'>;
      const updatedTs = raw.updatedAt as { toMillis?: () => number } | undefined;
      return {
        ...raw,
        updatedAtMs: typeof updatedTs?.toMillis === 'function' ? updatedTs.toMillis() : Date.now(),
      };
    });
    return items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `phoneOrders/${cleanPhone}/entries`);
  }
}

export function subscribeAllBulkOrdersAdmin(
  onData: (orders: BulkOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'bulkOrders'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: BulkOrder[] = snap.docs.map((d) => {
        const raw = d.data() as Omit<BulkOrder, 'id'>;
        const order: BulkOrder = { ...raw, id: d.id };
        order.createdAtMs = extractOrderTimestampMs(order);
        return order;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'bulkOrders');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function fetchUserBulkOrders(uid: string): Promise<BulkOrder[]> {
  const q = query(collection(db, 'bulkOrders'), where('userId', '==', uid), limit(100));
  try {
    const snap = await getDocs(q);
    const list: BulkOrder[] = snap.docs.map((d) => {
      const raw = d.data() as Omit<BulkOrder, 'id'>;
      const order: BulkOrder = { ...raw, id: d.id };
      order.createdAtMs = extractOrderTimestampMs(order);
      return order;
    });
    return list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `bulkOrders?userId=${uid}`);
  }
}

export async function updateBulkOrderStatus(
  orderId: string,
  nextStatus: BulkOrderStatus,
  adminNote?: string,
  orderNumber?: string
): Promise<void> {
  const ref = doc(db, 'bulkOrders', orderId);
  try {
    const patch: Record<string, unknown> = {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    };
    if (adminNote !== undefined) {
      patch.adminNote = adminNote.slice(0, 1000);
    }
    await updateDoc(ref, patch);

    const snap = await getDoc(ref);
    const orderData = snap.exists() ? (snap.data() as BulkOrder) : null;
    const code = orderNumber || (orderData ? String(orderData.orderNumber || '') : '');
    if (code) {
      const idxRef = doc(db, 'orderStatusIndex', code);
      const idxSnap = await getDoc(idxRef);
      if (idxSnap.exists()) {
        await updateDoc(idxRef, patch);
      }
    }
    const phoneDigits = orderData ? String(orderData.contactPhone || '').replace(/\D/g, '') : '';
    if (phoneDigits.length === 8) {
      const phoneRef = doc(db, 'phoneOrders', phoneDigits, 'entries', orderId);
      const phoneSnap = await getDoc(phoneRef);
      if (phoneSnap.exists()) {
        await updateDoc(phoneRef, patch);
      } else if (orderData) {
        await setDoc(phoneRef, {
          phoneKey: phoneDigits,
          orderNumber: orderData.orderNumber,
          orderId,
          status: nextStatus,
          occasion: orderData.occasion,
          organizationName: orderData.organizationName,
          totalPieces: orderData.totalPieces,
          totalAmount: orderData.totalAmount,
          targetDate: orderData.targetDate || '',
          itemsSummary: (orderData.items || [])
            .map((it) =>
              `${it.name} (${it.color}) · ${formatSizeBreakdownText(it.sizeBreakdown)} = ${it.totalQty} ш`.slice(
                0,
                240
              )
            )
            .slice(0, 30),
          adminNote: adminNote !== undefined ? adminNote.slice(0, 1000) : orderData.adminNote || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bulkOrders/${orderId}`);
  }
}

export async function updateBulkOrderAdminNote(
  orderId: string,
  adminNote: string,
  orderNumber?: string
): Promise<void> {
  const ref = doc(db, 'bulkOrders', orderId);
  try {
    const patch = {
      adminNote: adminNote.slice(0, 1000),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(ref, patch);

    const snap = await getDoc(ref);
    const orderData = snap.exists() ? (snap.data() as BulkOrder) : null;
    const code = orderNumber || (orderData ? String(orderData.orderNumber || '') : '');
    if (code) {
      const idxRef = doc(db, 'orderStatusIndex', code);
      const idxSnap = await getDoc(idxRef);
      if (idxSnap.exists()) {
        await updateDoc(idxRef, patch);
      }
    }
    const phoneDigits = orderData ? String(orderData.contactPhone || '').replace(/\D/g, '') : '';
    if (phoneDigits.length === 8) {
      const phoneRef = doc(db, 'phoneOrders', phoneDigits, 'entries', orderId);
      const phoneSnap = await getDoc(phoneRef);
      if (phoneSnap.exists()) {
        await updateDoc(phoneRef, patch);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bulkOrders/${orderId}`);
  }
}

export async function deleteBulkOrderById(orderId: string, orderNumber?: string): Promise<void> {
  try {
    const ref = doc(db, 'bulkOrders', orderId);
    const snap = await getDoc(ref);
    const orderData = snap.exists() ? (snap.data() as BulkOrder) : null;
    const code = orderNumber || (orderData ? String(orderData.orderNumber || '') : '');
    const phoneDigits = orderData ? String(orderData.contactPhone || '').replace(/\D/g, '') : '';
    await deleteDoc(ref);
    if (code) {
      await deleteDoc(doc(db, 'orderStatusIndex', code)).catch(() => {});
    }
    if (phoneDigits.length === 8) {
      await deleteDoc(doc(db, 'phoneOrders', phoneDigits, 'entries', orderId)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bulkOrders/${orderId}`);
  }
}

// --- Legacy Retail Orders Service (kept for compatibility) ---

export async function submitBankTransferOrder(
  orderData: Omit<Order, 'id' | 'status' | 'stockDeducted' | 'adminNote' | 'createdAt' | 'updatedAt' | 'createdAtMs'>
): Promise<Order> {
  const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const ref = doc(db, 'orders', orderId);
  const payload = {
    orderNumber: orderData.orderNumber.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40),
    userId: orderData.userId || '',
    status: 'pending_verification' as const,
    stockDeducted: false,
    customerName: orderData.customerName.trim().slice(0, 120),
    customerEmail: orderData.customerEmail.trim().slice(0, 160),
    customerPhone: orderData.customerPhone.replace(/\D/g, '').slice(0, 8),
    address: {
      city: orderData.address.city.slice(0, 80),
      district: orderData.address.district.slice(0, 80),
      khoroo: orderData.address.khoroo.slice(0, 80),
      building: orderData.address.building.trim().slice(0, 120),
      apartment: orderData.address.apartment.trim().slice(0, 80),
      extraNote: (orderData.address.extraNote || '').trim().slice(0, 300),
    },
    senderBank: orderData.senderBank.trim().slice(0, 120),
    senderAccountName: orderData.senderAccountName.trim().slice(0, 120),
    transferMemo: orderData.transferMemo.trim().slice(0, 200),
    transferNote: (orderData.transferNote || '').trim().slice(0, 500),
    items: orderData.items.slice(0, 50),
    subtotal: Math.max(0, Math.round(orderData.subtotal)),
    shippingFee: Math.max(0, Math.round(orderData.shippingFee)),
    discountAmount: Math.max(0, Math.round(orderData.discountAmount)),
    promoCode: (orderData.promoCode || '').trim().slice(0, 60),
    totalAmount: Math.max(0, Math.round(orderData.totalAmount)),
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }

  return {
    ...payload,
    id: orderId,
    createdAtMs: Date.now(),
  };
}

export function subscribeAllOrdersAdmin(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: Order[] = snap.docs.map((d) => {
        const raw = d.data() as Omit<Order, 'id'>;
        const order: Order = { ...raw, id: d.id };
        order.createdAtMs = extractOrderTimestampMs(order);
        return order;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(100));
  try {
    const snap = await getDocs(q);
    const list: Order[] = snap.docs.map((d) => {
      const raw = d.data() as Omit<Order, 'id'>;
      const order: Order = { ...raw, id: d.id };
      order.createdAtMs = extractOrderTimestampMs(order);
      return order;
    });
    return list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `orders?userId=${uid}`);
  }
}

export async function updateOrderStatusTransactional(
  orderId: string,
  nextStatus: OrderStatus,
  adminNote?: string
): Promise<void> {
  const orderRef = doc(db, 'orders', orderId);
  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('Захиалга олдсонгүй.');
      }
      const order = orderSnap.data() as Omit<Order, 'id'>;
      const { action, nextStockDeducted } = computeStockTransition(
        nextStatus,
        Boolean(order.stockDeducted)
      );

      if (action !== 'none') {
        const byProduct = new Map<string, { size: string; quantity: number }[]>();
        for (const item of order.items) {
          if (!item.productId) continue;
          const arr = byProduct.get(item.productId) || [];
          arr.push({ size: item.size, quantity: item.quantity });
          byProduct.set(item.productId, arr);
        }

        const productReads: Array<{
          ref: ReturnType<typeof doc>;
          data: Product | null;
          items: { size: string; quantity: number }[];
        }> = [];

        for (const [productId, items] of byProduct.entries()) {
          const pRef = doc(db, 'products', productId);
          const pSnap = await tx.get(pRef);
          productReads.push({
            ref: pRef,
            data: pSnap.exists() ? ({ ...(pSnap.data() as Omit<Product, 'id'>), id: pSnap.id }) : null,
            items,
          });
        }

        for (const entry of productReads) {
          if (!entry.data) continue;
          const { nextSizeStock, nextTotalStock } = applyStockDeltaToProduct(
            entry.data.sizes || [],
            entry.data.sizeStock || {},
            entry.items,
            action
          );
          tx.update(entry.ref, {
            sizeStock: nextSizeStock,
            totalStock: nextTotalStock,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(orderRef, {
        status: nextStatus,
        stockDeducted: nextStockDeducted,
        adminNote: adminNote !== undefined ? adminNote.slice(0, 1000) : order.adminNote || '',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function updateOrderAdminNote(orderId: string, adminNote: string): Promise<void> {
  const orderRef = doc(db, 'orders', orderId);
  try {
    await updateDoc(orderRef, {
      adminNote: adminNote.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function deleteOrderById(orderId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
  }
}

// --- Admin Access Control ---

export async function checkIsDelegatedAdmin(uid: string, email?: string | null): Promise<boolean> {
  try {
    const uidSnap = await getDoc(doc(db, 'admins', uid));
    if (uidSnap.exists()) return true;
  } catch {
    // continue to check email-based authorization
  }
  if (email) {
    try {
      const emailId = emailToAdminDocId(email);
      const emailSnap = await getDoc(doc(db, 'adminEmails', emailId));
      if (emailSnap.exists()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function subscribeAdmins(
  onData: (admins: AdminUser[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'admins'),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as AdminUser));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribeAdminEmails(
  onData: (invites: AdminEmailInvite[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'adminEmails'),
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdminEmailInvite, 'id'>),
        }))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'adminEmails');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function addDelegatedAdmin(
  uid: string,
  email: string,
  role: 'admin' | 'owner',
  addedBy: string
): Promise<void> {
  const cleanUid = uid.trim();
  const ref = doc(db, 'admins', cleanUid);
  try {
    await setDoc(ref, {
      uid: cleanUid,
      email: email.trim().slice(0, 160),
      role,
      addedBy: addedBy.slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function addAdminEmail(
  email: string,
  role: 'admin' | 'owner',
  addedBy: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 120);
  const docId = emailToAdminDocId(cleanEmail);
  const ref = doc(db, 'adminEmails', docId);
  try {
    await setDoc(ref, {
      email: cleanEmail,
      role,
      addedBy: addedBy.slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminEmails/${docId}`);
  }
}

export async function removeDelegatedAdmin(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}

export async function removeAdminEmail(docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'adminEmails', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adminEmails/${docId}`);
  }
}
