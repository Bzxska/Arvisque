import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_STORE_CONFIG, SAMPLE_PRODUCTS } from '../data/defaults';
import {
  applyStockDeltaToProduct,
  computeStockTransition,
  computeTotalStock,
  emailToAdminDocId,
  extractOrderTimestampMs,
  NO_SIZE_KEY,
  replaceLegacyBrandText,
} from '../utils/storeLogic';
import type {
  AdminEmailInvite,
  AdminUser,
  Order,
  OrderStatus,
  Product,
  StoreConfig,
} from '../types/store';

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'products'), orderBy('displayOrder', 'asc'));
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
        const mergedCopy = raw.copy
          ? { ...DEFAULT_STORE_CONFIG.copy, ...raw.copy }
          : DEFAULT_STORE_CONFIG.copy;
        const normalizedCopy: Record<string, string> = {};
        for (const [k, v] of Object.entries(mergedCopy)) {
          normalizedCopy[k] = typeof v === 'string' ? replaceLegacyBrandText(v) : v;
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
        onData({
          ...DEFAULT_STORE_CONFIG,
          ...raw,
          bankAccountHolder: replaceLegacyBrandText(
            raw.bankAccountHolder ?? DEFAULT_STORE_CONFIG.bankAccountHolder
          ),
          transferInstructions: replaceLegacyBrandText(
            raw.transferInstructions ?? DEFAULT_STORE_CONFIG.transferInstructions
          ),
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
  const safeId = product.id.replace(/[^a-zA-Z0-9_-]/g, '') || `vx-${Date.now()}`;
  const ref = doc(db, 'products', safeId);
  const sizes = product.sizes.length ? product.sizes.slice(0, 12) : [NO_SIZE_KEY];
  const cleanSizeStock: Record<string, number> = {};
  for (const s of sizes) {
    cleanSizeStock[s] = Math.max(0, Math.floor(Number(product.sizeStock[s] ?? 0)));
  }
  const totalStock = computeTotalStock(sizes, cleanSizeStock);

  const basePayload = {
    sku: String(product.sku || 'VX-001').slice(0, 64),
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
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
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
  const q = query(collection(db, 'orders'), where('userId', '==', uid));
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

/**
 * Atomically transitions order status and deducts or restores per-size & total stock
 * using a Firestore Transaction guarded by the order's `stockDeducted` flag.
 */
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
        // Group items by productId so each product doc is read & updated once in the transaction
        const byProduct = new Map<string, { size: string; quantity: number }[]>();
        for (const item of order.items) {
          if (!item.productId) continue;
          const arr = byProduct.get(item.productId) || [];
          arr.push({ size: item.size, quantity: item.quantity });
          byProduct.set(item.productId, arr);
        }

        // Firestore requires all reads before any writes inside a transaction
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
          if (!entry.data) continue; // Historical product deleted — skip stock mutation gracefully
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
