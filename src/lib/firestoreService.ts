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
} from '../data/defaults';
import {
  computeTotalStock,
  emailToAdminDocId,
  extractOrderTimestampMs,
  formatSizeBreakdownText,
  isValidSizeSheetId,
  NO_SIZE_KEY,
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
  SizeSheet,
  SizeSheetEntry,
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
          name: raw.name || '',
          description: raw.description || '',
          fabricSpec: raw.fabricSpec || '',
          dropTag: raw.dropTag || '',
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
        onData({
          ...DEFAULT_STORE_CONFIG,
          ...raw,
          bankName: raw.bankName ?? DEFAULT_STORE_CONFIG.bankName,
          bankAccountNumber: raw.bankAccountNumber ?? DEFAULT_STORE_CONFIG.bankAccountNumber,
          bankAccountHolder: raw.bankAccountHolder ?? DEFAULT_STORE_CONFIG.bankAccountHolder,
          transferInstructions:
            raw.transferInstructions ?? DEFAULT_STORE_CONFIG.transferInstructions,
          instagramUrl: raw.instagramUrl ?? DEFAULT_STORE_CONFIG.instagramUrl,
          contactPhone: raw.contactPhone ?? DEFAULT_STORE_CONFIG.contactPhone,
          contactEmail: raw.contactEmail ?? DEFAULT_STORE_CONFIG.contactEmail,
          copy: raw.copy ? { ...DEFAULT_STORE_CONFIG.copy, ...raw.copy } : { ...DEFAULT_STORE_CONFIG.copy },
          visualStyles: raw.visualStyles ?? {},
          customBlocks: Array.isArray(raw.customBlocks) ? raw.customBlocks : [],
          categories: Array.isArray(raw.categories) ? raw.categories : DEFAULT_STORE_CONFIG.categories,
          promoCodes: Array.isArray(raw.promoCodes) ? raw.promoCodes : DEFAULT_STORE_CONFIG.promoCodes,
          sizeCharts: {
            ...DEFAULT_STORE_CONFIG.sizeCharts,
            ...(raw.sizeCharts || {}),
          },
          bulkDiscountTiers:
            Array.isArray(raw.bulkDiscountTiers) && raw.bulkDiscountTiers.length > 0
              ? raw.bulkDiscountTiers
              : DEFAULT_BULK_TIERS,
          depositPercent:
            typeof raw.depositPercent === 'number'
              ? raw.depositPercent
              : DEFAULT_STORE_CONFIG.depositPercent,
          defaultMoq:
            typeof raw.defaultMoq === 'number'
              ? raw.defaultMoq
              : DEFAULT_STORE_CONFIG.defaultMoq,
          leadTimeText: raw.leadTimeText ?? DEFAULT_STORE_CONFIG.leadTimeText,
          logoUrl: typeof raw.logoUrl === 'string' ? raw.logoUrl : '',
          wordmarkUrl: typeof raw.wordmarkUrl === 'string' ? raw.wordmarkUrl : '',
          faviconUrl: typeof raw.faviconUrl === 'string' ? raw.faviconUrl : '',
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
    logoUrl: String(config.logoUrl || '').trim().slice(0, 600000),
    wordmarkUrl: String(config.wordmarkUrl || '').trim().slice(0, 600000),
    faviconUrl: String(config.faviconUrl || '').trim().slice(0, 600000),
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
          title: raw.title || '',
          clientName: raw.clientName || '',
          garmentSummary: raw.garmentSummary || '',
          customizationMethod: raw.customizationMethod || '',
          description: raw.description || '',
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
    progressImages: [] as string[],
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
    progressImages: [] as string[],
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
          progressImages: Array.isArray(orderData.progressImages) ? orderData.progressImages.slice(0, 6) : [],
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

export async function updateBulkOrderProgressImages(
  orderId: string,
  progressImages: string[],
  orderNumber?: string
): Promise<void> {
  const cleanImages = progressImages
    .map((u) => String(u || '').trim().slice(0, 600000))
    .filter(Boolean)
    .slice(0, 6);
  const ref = doc(db, 'bulkOrders', orderId);
  try {
    const patch = {
      progressImages: cleanImages,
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

// --- Collaborative Group Size Sheets (/sizeSheets) ---

function generateSizeSheetCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SZ-${rand}`;
}

export async function createSizeSheet(input: {
  title: string;
  productId: string;
  productSku: string;
  productName: string;
  category: string;
  imageUrl: string;
  baseUnitPrice: number;
  priceTiers?: Product['priceTiers'];
  color: string;
  customization: string;
  sizes: string[];
  ownerUid?: string;
}): Promise<SizeSheet> {
  const sheetId = generateSizeSheetCode();
  const cleanSizes = (input.sizes || [])
    .map((s) => String(s).trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, 12);
  const resolvedSizes = cleanSizes.length ? cleanSizes : ['S', 'M', 'L', 'XL'];

  const payload = {
    title: String(input.title || 'Ангийн хэмжээ цуглуулах хуудас').trim().slice(0, 140),
    productId: String(input.productId || 'custom').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'custom',
    productSku: String(input.productSku || 'ARV').trim().slice(0, 64) || 'ARV',
    productName: String(input.productName || 'Загвар').trim().slice(0, 160) || 'Загвар',
    category: String(input.category || 'Бусад').trim().slice(0, 80) || 'Бусад',
    imageUrl: String(input.imageUrl || '').trim().slice(0, 600000),
    baseUnitPrice: Math.max(0, Math.round(Number(input.baseUnitPrice) || 0)),
    priceTiers: Array.isArray(input.priceTiers)
      ? input.priceTiers
          .map((t) => ({
            minQty: Math.max(1, Math.floor(Number(t.minQty) || 1)),
            unitPrice: Math.max(0, Math.round(Number(t.unitPrice) || 0)),
            label: String(t.label || `${t.minQty}+ ш`).trim().slice(0, 40),
          }))
          .slice(0, 10)
      : [],
    color: String(input.color || 'Үндсэн өнгө').trim().slice(0, 60) || 'Үндсэн өнгө',
    customization: String(input.customization || 'Чатаар тохирно').trim().slice(0, 80) || 'Чатаар тохирно',
    sizes: resolvedSizes,
    active: true,
    ownerUid: String(input.ownerUid || '').trim().slice(0, 128),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'sizeSheets', sheetId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `sizeSheets/${sheetId}`);
  }

  return {
    id: sheetId,
    title: payload.title,
    productId: payload.productId,
    productSku: payload.productSku,
    productName: payload.productName,
    category: payload.category,
    imageUrl: payload.imageUrl,
    baseUnitPrice: payload.baseUnitPrice,
    priceTiers: payload.priceTiers,
    color: payload.color,
    customization: payload.customization,
    sizes: payload.sizes,
    active: true,
    ownerUid: payload.ownerUid,
  };
}

export function subscribeSizeSheet(
  sheetId: string,
  onData: (sheet: SizeSheet | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const cleanId = sheetId.trim();
  if (!isValidSizeSheetId(cleanId)) {
    onData(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'sizeSheets', cleanId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const raw = snap.data() as Omit<SizeSheet, 'id'>;
      onData({
        ...raw,
        id: snap.id,
        sizes: Array.isArray(raw.sizes) ? raw.sizes : ['S', 'M', 'L', 'XL'],
        priceTiers: Array.isArray(raw.priceTiers) ? raw.priceTiers : [],
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `sizeSheets/${cleanId}`);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribeSizeSheetEntries(
  sheetId: string,
  onData: (entries: SizeSheetEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const cleanId = sheetId.trim();
  if (!isValidSizeSheetId(cleanId)) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'sizeSheets', cleanId, 'entries'),
    where('sheetId', '==', cleanId),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: SizeSheetEntry[] = snap.docs.map((d) => {
        const raw = d.data() as Omit<SizeSheetEntry, 'id'>;
        return {
          ...raw,
          id: d.id,
        };
      });
      list.sort(
        (a, b) =>
          extractOrderTimestampMs({ createdAt: b.createdAt }) -
          extractOrderTimestampMs({ createdAt: a.createdAt })
      );
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `sizeSheets/${cleanId}/entries`);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function submitSizeSheetEntry(
  sheetId: string,
  entry: { memberName: string; size: string; quantity: number; note?: string }
): Promise<void> {
  const cleanId = sheetId.trim();
  if (!isValidSizeSheetId(cleanId)) {
    throw new Error('Хүснэгтийн код буруу байна.');
  }
  const entryId = `ent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    sheetId: cleanId,
    memberName: entry.memberName.trim().slice(0, 80),
    size: entry.size.trim().slice(0, 24),
    quantity: Math.max(1, Math.min(500, Math.round(Number(entry.quantity) || 1))),
    note: (entry.note || '').trim().slice(0, 120),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'sizeSheets', cleanId, 'entries', entryId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `sizeSheets/${cleanId}/entries/${entryId}`);
  }
}

export async function deleteSizeSheetEntry(sheetId: string, entryId: string): Promise<void> {
  const cleanId = sheetId.trim();
  try {
    await deleteDoc(doc(db, 'sizeSheets', cleanId, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sizeSheets/${cleanId}/entries/${entryId}`);
  }
}

export async function setSizeSheetActive(sheetId: string, active: boolean): Promise<void> {
  const cleanId = sheetId.trim();
  try {
    await updateDoc(doc(db, 'sizeSheets', cleanId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `sizeSheets/${cleanId}`);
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
  const cleanEmail = email.trim().slice(0, 160);
  const cleanAddedBy = addedBy.slice(0, 160);
  const ref = doc(db, 'admins', cleanUid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        email: cleanEmail,
        role,
        addedBy: cleanAddedBy,
      });
    } else {
      await setDoc(ref, {
        uid: cleanUid,
        email: cleanEmail,
        role,
        addedBy: cleanAddedBy,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${cleanUid}`);
  }
}

export async function addAdminEmail(
  email: string,
  role: 'admin' | 'owner',
  addedBy: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 120);
  const cleanAddedBy = addedBy.slice(0, 160);
  const docId = emailToAdminDocId(cleanEmail);
  const ref = doc(db, 'adminEmails', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        role,
        addedBy: cleanAddedBy,
      });
    } else {
      await setDoc(ref, {
        email: cleanEmail,
        role,
        addedBy: cleanAddedBy,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `adminEmails/${docId}`);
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

// --- Full Database Export / Import (Cross-Project Migration) ---

export interface DatabaseBackupDoc {
  id: string;
  data: Record<string, unknown>;
}

export interface DatabaseBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  sourceProjectId: string;
  sourceDatabaseId: string;
  storeConfig: Record<string, unknown> | null;
  products: DatabaseBackupDoc[];
  pastWorks: DatabaseBackupDoc[];
  bulkOrders: DatabaseBackupDoc[];
  orders: DatabaseBackupDoc[];
  admins: DatabaseBackupDoc[];
  adminEmails: DatabaseBackupDoc[];
}

export interface DatabaseImportSummary {
  storeConfig: boolean;
  products: number;
  pastWorks: number;
  bulkOrders: number;
  orders: number;
  admins: number;
  adminEmails: number;
  errors: string[];
}

function serializeFirestoreValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'object') {
    const maybeTs = value as { toDate?: () => Date; seconds?: number; nanoseconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      try {
        return maybeTs.toDate().toISOString();
      } catch {
        return null;
      }
    }
    if (Array.isArray(value)) {
      return value.map((item) => serializeFirestoreValue(item));
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = serializeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

export async function exportDatabaseBackup(
  sourceProjectId: string,
  sourceDatabaseId: string
): Promise<DatabaseBackupPayload> {
  const [configSnap, productsSnap, pastWorksSnap, bulkOrdersSnap, ordersSnap, adminsSnap, adminEmailsSnap] =
    await Promise.all([
      getDoc(doc(db, 'storeConfig', 'main')).catch(() => null),
      getDocs(query(collection(db, 'products'), limit(500))),
      getDocs(query(collection(db, 'pastWorks'), limit(500))),
      getDocs(query(collection(db, 'bulkOrders'), limit(500))),
      getDocs(query(collection(db, 'orders'), limit(500))),
      getDocs(query(collection(db, 'admins'), limit(200))),
      getDocs(query(collection(db, 'adminEmails'), limit(200))),
    ]);

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    sourceProjectId,
    sourceDatabaseId,
    storeConfig:
      configSnap && configSnap.exists()
        ? (serializeFirestoreValue(configSnap.data()) as Record<string, unknown>)
        : null,
    products: productsSnap.docs.map((d) => ({
      id: d.id,
      data: serializeFirestoreValue(d.data()) as Record<string, unknown>,
    })),
    pastWorks: pastWorksSnap.docs.map((d) => ({
      id: d.id,
      data: serializeFirestoreValue(d.data()) as Record<string, unknown>,
    })),
    bulkOrders: bulkOrdersSnap.docs.map((d) => ({
      id: d.id,
      data: serializeFirestoreValue(d.data()) as Record<string, unknown>,
    })),
    orders: ordersSnap.docs.map((d) => ({
      id: d.id,
      data: serializeFirestoreValue(d.data()) as Record<string, unknown>,
    })),
    admins: adminsSnap.docs.map((d) => ({
      id: d.id,
      data: serializeFirestoreValue(d.data()) as Record<string, unknown>,
    })),
    adminEmails: adminEmailsSnap.docs.map((d) => ({
      id: d.id,
      data: serializeFirestoreValue(d.data()) as Record<string, unknown>,
    })),
  };
}

function sanitizeAddress(raw: unknown) {
  const addr = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    city: String(addr.city || 'Улаанбаатар').trim().slice(0, 80) || 'Улаанбаатар',
    district: String(addr.district || '-').trim().slice(0, 80) || '-',
    khoroo: String(addr.khoroo || '-').trim().slice(0, 80) || '-',
    building: String(addr.building || '-').trim().slice(0, 120) || '-',
    apartment: String(addr.apartment || '-').trim().slice(0, 80) || '-',
    extraNote: String(addr.extraNote || '').trim().slice(0, 300),
  };
}

export async function importDatabaseBackup(
  backup: DatabaseBackupPayload,
  onProgress?: (statusText: string) => void
): Promise<DatabaseImportSummary> {
  const summary: DatabaseImportSummary = {
    storeConfig: false,
    products: 0,
    pastWorks: 0,
    bulkOrders: 0,
    orders: 0,
    admins: 0,
    adminEmails: 0,
    errors: [],
  };

  // 1. Store Config
  if (backup.storeConfig && typeof backup.storeConfig === 'object') {
    onProgress?.('Дэлгүүрийн тохиргоог хуулж байна...');
    try {
      const merged: StoreConfig = {
        ...DEFAULT_STORE_CONFIG,
        ...(backup.storeConfig as Partial<StoreConfig>),
      };
      await saveStoreConfig(merged);
      summary.storeConfig = true;
    } catch (err) {
      summary.errors.push(`storeConfig/main: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 2. Products
  if (Array.isArray(backup.products)) {
    for (let i = 0; i < backup.products.length; i++) {
      const entry = backup.products[i];
      const safeId = String(entry.id || `prod-${i}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (!safeId) continue;
      onProgress?.(`Загварууд хуулж байна (${i + 1}/${backup.products.length})...`);
      try {
        const existing = await getDoc(doc(db, 'products', safeId));
        const raw = (entry.data || {}) as Partial<Product>;
        await createOrUpdateProduct(
          {
            id: safeId,
            sku: String(raw.sku || safeId),
            name: String(raw.name || 'Загвар'),
            category: String(raw.category || 'Бусад'),
            price: Number(raw.price) || 0,
            featured: Boolean(raw.featured),
            displayOrder: Number(raw.displayOrder) || i,
            active: raw.active !== false,
            dropTag: raw.dropTag || '',
            fabricSpec: String(raw.fabricSpec || ''),
            description: String(raw.description || ''),
            sizes: Array.isArray(raw.sizes) && raw.sizes.length ? raw.sizes : [NO_SIZE_KEY],
            sizeStock: raw.sizeStock && typeof raw.sizeStock === 'object' ? raw.sizeStock : {},
            totalStock: Number(raw.totalStock) || 0,
            imageUrl: String(raw.imageUrl || ''),
            galleryImages: Array.isArray(raw.galleryImages) ? raw.galleryImages : [],
            customSizeChart: raw.customSizeChart ?? null,
            minOrderQty: typeof raw.minOrderQty === 'number' && raw.minOrderQty >= 1 ? raw.minOrderQty : 1,
            availableColors: Array.isArray(raw.availableColors) ? raw.availableColors : DEFAULT_GARMENT_COLORS,
            customizationOptions: Array.isArray(raw.customizationOptions)
              ? raw.customizationOptions
              : DEFAULT_CUSTOMIZATION_OPTIONS,
            priceTiers: Array.isArray(raw.priceTiers) ? raw.priceTiers : [],
          },
          !existing.exists()
        );
        summary.products += 1;
      } catch (err) {
        summary.errors.push(`products/${safeId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 3. Past Works
  if (Array.isArray(backup.pastWorks)) {
    for (let i = 0; i < backup.pastWorks.length; i++) {
      const entry = backup.pastWorks[i];
      const safeId = String(entry.id || `pw-${i}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (!safeId) continue;
      onProgress?.(`Бүтээсэн ажлууд хуулж байна (${i + 1}/${backup.pastWorks.length})...`);
      try {
        const existing = await getDoc(doc(db, 'pastWorks', safeId));
        const raw = (entry.data || {}) as Partial<PastWork>;
        await createOrUpdatePastWork(
          {
            id: safeId,
            title: String(raw.title || 'Захиалгат бүтээл'),
            clientName: String(raw.clientName || 'Байгууллага'),
            occasion: raw.occasion || 'other',
            garmentSummary: String(raw.garmentSummary || 'Бөөний хувцас'),
            customizationMethod: String(raw.customizationMethod || 'Хатгамал & Хэвлэл'),
            quantityProduced: Number(raw.quantityProduced) || 1,
            yearLabel: String(raw.yearLabel || '2026'),
            description: String(raw.description || ''),
            imageUrl: String(raw.imageUrl || ''),
            galleryImages: Array.isArray(raw.galleryImages) ? raw.galleryImages : [],
            baseProductId: String(raw.baseProductId || ''),
            featured: Boolean(raw.featured),
            active: raw.active !== false,
            displayOrder: Number(raw.displayOrder) || i,
          },
          !existing.exists()
        );
        summary.pastWorks += 1;
      } catch (err) {
        summary.errors.push(`pastWorks/${safeId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 4. Bulk Orders + Tracking Indexes
  const validBulkStatuses: BulkOrderStatus[] = [
    'quote_requested',
    'design_approved',
    'in_production',
    'ready_for_delivery',
    'cancelled',
  ];
  const validOccasions = ['graduation', 'corporate', 'club_team', 'event', 'hospitality', 'other'] as const;
  const validPaymentModes = ['quote_first', 'corporate_invoice', 'deposit_transfer'] as const;

  if (Array.isArray(backup.bulkOrders)) {
    for (let i = 0; i < backup.bulkOrders.length; i++) {
      const entry = backup.bulkOrders[i];
      const safeId = String(entry.id || `blk-${Date.now()}-${i}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (!safeId) continue;
      onProgress?.(`Бөөний захиалгууд хуулж байна (${i + 1}/${backup.bulkOrders.length})...`);
      try {
        const raw = (entry.data || {}) as Partial<BulkOrder>;
        const cleanOrderNumber =
          String(raw.orderNumber || `ARV-${safeId.slice(-6).toUpperCase()}`)
            .toUpperCase()
            .replace(/[^A-Z0-9-]/g, '')
            .slice(0, 40) || `ARV-${1000 + i}`;
        const normalizedOrderNumber =
          cleanOrderNumber.length >= 4 ? cleanOrderNumber : `ARV-${cleanOrderNumber}`;
        const status: BulkOrderStatus = validBulkStatuses.includes(raw.status as BulkOrderStatus)
          ? (raw.status as BulkOrderStatus)
          : 'quote_requested';
        const occasion = validOccasions.includes(raw.occasion as (typeof validOccasions)[number])
          ? (raw.occasion as (typeof validOccasions)[number])
          : 'other';
        const paymentMode = validPaymentModes.includes(raw.paymentMode as (typeof validPaymentModes)[number])
          ? (raw.paymentMode as (typeof validPaymentModes)[number])
          : 'quote_first';
        const rawPhone = String(raw.contactPhone || '').replace(/\D/g, '');
        const contactPhone = rawPhone.length === 8 ? rawPhone : '00000000';
        const items =
          Array.isArray(raw.items) && raw.items.length > 0
            ? raw.items.slice(0, 30)
            : [
                {
                  productId: 'imported',
                  sku: 'IMP',
                  name: 'Захиалга',
                  category: 'Бусад',
                  color: '-',
                  customization: '-',
                  customNote: '',
                  sizeBreakdown: { M: 1 },
                  totalQty: 1,
                  baseUnitPrice: 0,
                  unitPrice: 0,
                  lineTotal: 0,
                },
              ];

        const bulkRef = doc(db, 'bulkOrders', safeId);
        const trackingRef = doc(db, 'orderStatusIndex', normalizedOrderNumber);
        const phoneRef = doc(db, 'phoneOrders', contactPhone, 'entries', safeId);
        const existingBulk = await getDoc(bulkRef);

        if (existingBulk.exists()) {
          await updateBulkOrderStatus(
            safeId,
            status,
            String(raw.adminNote || '').slice(0, 1000),
            normalizedOrderNumber
          );
        } else {
          const bulkPayload = {
            orderNumber: normalizedOrderNumber,
            userId: String(raw.userId || '').slice(0, 128),
            status,
            occasion,
            organizationName: String(raw.organizationName || 'Захиалагч').trim().slice(0, 160) || 'Захиалагч',
            contactName: String(raw.contactName || 'Захиалагч').trim().slice(0, 120) || 'Захиалагч',
            contactEmail: String(raw.contactEmail || '').trim().slice(0, 160),
            contactPhone,
            targetDate: String(raw.targetDate || '').trim().slice(0, 40),
            designNotes: String(raw.designNotes || '').trim().slice(0, 2000),
            designLink: String(raw.designLink || '').trim().slice(0, 500),
            address: sanitizeAddress(raw.address),
            paymentMode,
            senderBank: String(raw.senderBank || '').trim().slice(0, 120),
            senderAccountName: String(raw.senderAccountName || '').trim().slice(0, 120),
            transferMemo: String(raw.transferMemo || '').trim().slice(0, 200),
            items,
            totalPieces: Math.max(1, Math.min(100000, Math.round(Number(raw.totalPieces) || 1))),
            volumeDiscountPercent: Math.max(0, Math.min(90, Number(raw.volumeDiscountPercent) || 0)),
            subtotal: Math.max(0, Math.round(Number(raw.subtotal) || 0)),
            discountAmount: Math.max(0, Math.round(Number(raw.discountAmount) || 0)),
            promoCode: String(raw.promoCode || '').trim().slice(0, 60),
            totalAmount: Math.max(0, Math.round(Number(raw.totalAmount) || 0)),
            depositAmount: Math.max(0, Math.round(Number(raw.depositAmount) || 0)),
            adminNote: String(raw.adminNote || '').slice(0, 1000),
            progressImages: Array.isArray(raw.progressImages)
              ? raw.progressImages.map((u) => String(u || '').slice(0, 600000)).filter(Boolean).slice(0, 6)
              : [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          const itemsSummary = items
            .map((it) =>
              `${it.name || 'Загвар'} (${it.color || '-'}) · ${formatSizeBreakdownText(
                it.sizeBreakdown || {}
              )} = ${it.totalQty || 1} ш`.slice(0, 240)
            )
            .slice(0, 30);

          const trackingPayload = {
            orderNumber: normalizedOrderNumber,
            orderId: safeId,
            status,
            occasion,
            organizationName: bulkPayload.organizationName,
            totalPieces: bulkPayload.totalPieces,
            totalAmount: bulkPayload.totalAmount,
            targetDate: bulkPayload.targetDate,
            itemsSummary,
            adminNote: bulkPayload.adminNote,
            progressImages: bulkPayload.progressImages,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          const [existingTrack, existingPhone] = await Promise.all([
            getDoc(trackingRef),
            getDoc(phoneRef),
          ]);

          const batch = writeBatch(db);
          batch.set(bulkRef, bulkPayload);
          if (!existingTrack.exists()) {
            batch.set(trackingRef, trackingPayload);
          }
          if (!existingPhone.exists()) {
            batch.set(phoneRef, { phoneKey: contactPhone, ...trackingPayload });
          }
          await batch.commit();
        }
        summary.bulkOrders += 1;
      } catch (err) {
        summary.errors.push(`bulkOrders/${safeId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 5. Legacy Orders
  const validLegacyStatuses: OrderStatus[] = ['pending_verification', 'verified', 'shipped', 'cancelled'];
  if (Array.isArray(backup.orders)) {
    for (let i = 0; i < backup.orders.length; i++) {
      const entry = backup.orders[i];
      const safeId = String(entry.id || `ord-${Date.now()}-${i}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (!safeId) continue;
      onProgress?.(`Өмнөх захиалгууд хуулж байна (${i + 1}/${backup.orders.length})...`);
      try {
        const raw = (entry.data || {}) as Partial<Order>;
        const orderRef = doc(db, 'orders', safeId);
        const existingOrder = await getDoc(orderRef);
        const status: OrderStatus = validLegacyStatuses.includes(raw.status as OrderStatus)
          ? (raw.status as OrderStatus)
          : 'pending_verification';

        if (existingOrder.exists()) {
          await updateDoc(orderRef, {
            status,
            stockDeducted: Boolean(raw.stockDeducted),
            adminNote: String(raw.adminNote || '').slice(0, 1000),
            updatedAt: serverTimestamp(),
          });
        } else {
          const cleanOrderNumber =
            String(raw.orderNumber || `ORD-${1000 + i}`)
              .toUpperCase()
              .replace(/[^A-Z0-9-]/g, '')
              .slice(0, 40) || `ORD-${1000 + i}`;
          const normalizedOrderNumber =
            cleanOrderNumber.length >= 4 ? cleanOrderNumber : `ORD-${cleanOrderNumber}`;
          const rawPhone = String(raw.customerPhone || '').replace(/\D/g, '');
          const customerPhone = rawPhone.length === 8 ? rawPhone : '00000000';
          const items =
            Array.isArray(raw.items) && raw.items.length > 0
              ? raw.items.slice(0, 50)
              : [
                  {
                    productId: 'imported',
                    sku: 'IMP',
                    name: 'Захиалга',
                    category: 'Бусад',
                    size: 'M',
                    unitPrice: 0,
                    quantity: 1,
                  },
                ];

          await setDoc(orderRef, {
            orderNumber: normalizedOrderNumber,
            userId: String(raw.userId || '').slice(0, 128),
            status,
            stockDeducted: Boolean(raw.stockDeducted),
            customerName: String(raw.customerName || 'Захиалагч').trim().slice(0, 120) || 'Захиалагч',
            customerEmail: String(raw.customerEmail || 'n/a@local').trim().slice(0, 160) || 'n/a@local',
            customerPhone,
            address: sanitizeAddress(raw.address),
            senderBank: String(raw.senderBank || '-').trim().slice(0, 120) || '-',
            senderAccountName: String(raw.senderAccountName || '-').trim().slice(0, 120) || '-',
            transferMemo: String(raw.transferMemo || normalizedOrderNumber).trim().slice(0, 200) || normalizedOrderNumber,
            transferNote: String(raw.transferNote || '').trim().slice(0, 500),
            items,
            subtotal: Math.max(0, Math.round(Number(raw.subtotal) || 0)),
            shippingFee: Math.max(0, Math.round(Number(raw.shippingFee) || 0)),
            discountAmount: Math.max(0, Math.round(Number(raw.discountAmount) || 0)),
            promoCode: String(raw.promoCode || '').trim().slice(0, 60),
            totalAmount: Math.max(0, Math.round(Number(raw.totalAmount) || 0)),
            adminNote: String(raw.adminNote || '').slice(0, 1000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        summary.orders += 1;
      } catch (err) {
        summary.errors.push(`orders/${safeId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 6. Delegated Admin UIDs
  if (Array.isArray(backup.admins)) {
    for (const entry of backup.admins) {
      const safeUid = String(entry.id || (entry.data?.uid as string) || '')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 128);
      const email = String(entry.data?.email || '').trim().slice(0, 160);
      if (!safeUid || email.length < 3) continue;
      const role = entry.data?.role === 'owner' ? 'owner' : 'admin';
      const addedBy = String(entry.data?.addedBy || 'migration').slice(0, 160);
      try {
        const ref = doc(db, 'admins', safeUid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, { email, role, addedBy });
        } else {
          await setDoc(ref, {
            uid: safeUid,
            email,
            role,
            addedBy,
            createdAt: serverTimestamp(),
          });
        }
        summary.admins += 1;
      } catch (err) {
        summary.errors.push(`admins/${safeUid}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 7. Delegated Admin Emails
  if (Array.isArray(backup.adminEmails)) {
    for (const entry of backup.adminEmails) {
      const cleanEmail = String(entry.data?.email || '').trim().toLowerCase().slice(0, 120);
      if (cleanEmail.length < 3) continue;
      const docId = emailToAdminDocId(cleanEmail);
      const role = entry.data?.role === 'owner' ? 'owner' : 'admin';
      const addedBy = String(entry.data?.addedBy || 'migration').slice(0, 160);
      try {
        const ref = doc(db, 'adminEmails', docId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, { role, addedBy });
        } else {
          await setDoc(ref, {
            email: cleanEmail,
            role,
            addedBy,
            createdAt: serverTimestamp(),
          });
        }
        summary.adminEmails += 1;
      } catch (err) {
        summary.errors.push(`adminEmails/${docId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  return summary;
}
