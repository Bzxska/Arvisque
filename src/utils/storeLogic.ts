import type {
  BulkOccasion,
  BulkOrder,
  BulkOrderStatus,
  BulkPriceTier,
  BulkQuoteItem,
  CartItem,
  LastDeletedTextMemory,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  Product,
  ProductPriceTier,
  PromoCode,
  SizeChartMode,
  SizeChartRow,
} from '../types/store';
import { DEFAULT_BULK_TIERS } from '../data/defaults';

export const NO_SIZE_KEY = 'STANDARD';

export function isNoSizeKey(size: string | null | undefined): boolean {
  const s = (size || '').trim();
  return !s || s === NO_SIZE_KEY;
}

export function isNoSizeProduct(
  product: Pick<Product, 'sizes'> | null | undefined
): boolean {
  if (!product || !Array.isArray(product.sizes) || product.sizes.length === 0) {
    return true;
  }
  return product.sizes.length === 1 && isNoSizeKey(product.sizes[0]);
}

export function formatSizeDisplay(size: string | null | undefined, fallback = ''): string {
  if (isNoSizeKey(size)) return fallback;
  return String(size);
}

const APPAREL_CHART_SIZE_SET = new Set(['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '2XL', '3XL']);

export function isApparelMeasurementEligible(product: Product | null | undefined): boolean {
  if (!product || isNoSizeProduct(product)) return false;
  if (product.customSizeChart && product.customSizeChart.rows.length > 0) {
    return true;
  }
  const mode = inferCategoryChartMode(product.category);
  if (mode === 'accessories') return false;
  return product.sizes.some((s) => APPAREL_CHART_SIZE_SET.has(s.trim().toUpperCase()));
}

export function formatMnt(amount: number, currency = '₮'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('en-US')}${currency}`;
}

export function sanitizePhoneInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 8);
}

export function isValidMongolianPhone(phone: string): boolean {
  return /^[0-9]{8}$/.test(phone);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function buildTransferMemo(orgOrName: string, phone: string): string {
  const cleanName = orgOrName.trim().replace(/\s+/g, ' ');
  const cleanPhone = sanitizePhoneInput(phone);
  if (!cleanName && !cleanPhone) return 'Байгууллага УтасныДугаар';
  if (!cleanPhone) return cleanName;
  if (!cleanName) return cleanPhone;
  return `${cleanName} ${cleanPhone}`;
}

export function generateOrderNumber(now = new Date(), prefix = 'ARV'): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${yy}${mm}${dd}-${rand}`;
}

export function generateSku(category: string, name: string): string {
  const catCode = (category || 'GN')
    .replace(/[^a-zA-ZА-Яа-яӨөҮү0-9]/g, '')
    .slice(0, 2)
    .toUpperCase() || 'ARV';
  const num = Math.floor(100 + Math.random() * 900);
  const suffix = (name || 'ITEM')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 2)
    .toUpperCase();
  return `ARV-${catCode}${suffix ? `-${suffix}` : ''}-${num}`;
}

// --- Bulk Volume Tier Pricing Engine ---

export interface ResolvedPriceTier {
  minQty: number;
  unitPrice: number;
  discountPercent: number;
  label: string;
}

export function resolveVolumeTier(
  totalPieces: number,
  tiers: BulkPriceTier[] = DEFAULT_BULK_TIERS
): {
  currentTier: BulkPriceTier | null;
  discountPercent: number;
  nextTier: BulkPriceTier | null;
  piecesToNextTier: number;
} {
  const sorted = [...(tiers.length ? tiers : DEFAULT_BULK_TIERS)].sort(
    (a, b) => a.minQty - b.minQty
  );
  let currentTier: BulkPriceTier | null = null;
  for (const t of sorted) {
    if (totalPieces >= t.minQty) {
      currentTier = t;
    }
  }
  const nextTier = sorted.find((t) => t.minQty > totalPieces) || null;
  return {
    currentTier,
    discountPercent: currentTier ? Math.max(0, Math.min(80, currentTier.discountPercent)) : 0,
    nextTier,
    piecesToNextTier: nextTier ? Math.max(0, nextTier.minQty - totalPieces) : 0,
  };
}

export function computeBulkUnitPrice(basePrice: number, discountPercent: number): number {
  const safeBase = Math.max(0, Math.round(basePrice));
  const safePct = Math.max(0, Math.min(80, discountPercent));
  return Math.max(0, Math.round((safeBase * (100 - safePct)) / 100));
}

export function resolveProductPriceTiers(
  basePrice: number,
  productTiers?: ProductPriceTier[],
  globalTiers: BulkPriceTier[] = DEFAULT_BULK_TIERS
): ResolvedPriceTier[] {
  const safeBase = Math.max(0, Math.round(basePrice));
  if (Array.isArray(productTiers) && productTiers.length > 0) {
    return [...productTiers]
      .filter((t) => Number.isFinite(t.minQty) && t.minQty >= 1 && Number.isFinite(t.unitPrice) && t.unitPrice >= 0)
      .sort((a, b) => a.minQty - b.minQty)
      .map((t) => {
        const unitPrice = Math.max(0, Math.round(t.unitPrice));
        const discountPercent =
          safeBase > 0 ? Math.max(0, Math.round(((safeBase - unitPrice) / safeBase) * 100)) : 0;
        return {
          minQty: Math.floor(t.minQty),
          unitPrice,
          discountPercent,
          label: t.label?.trim() || `${Math.floor(t.minQty)}+ ш`,
        };
      });
  }

  const sortedGlobal = [...(globalTiers.length ? globalTiers : DEFAULT_BULK_TIERS)].sort(
    (a, b) => a.minQty - b.minQty
  );
  return sortedGlobal.map((t) => ({
    minQty: Math.floor(t.minQty),
    unitPrice: computeBulkUnitPrice(safeBase, t.discountPercent),
    discountPercent: Math.max(0, Math.min(80, t.discountPercent)),
    label: t.label?.trim() || `${Math.floor(t.minQty)}+ ш`,
  }));
}

export function computeEffectiveProductUnitPrice(
  basePrice: number,
  totalPieces: number,
  productTiers?: ProductPriceTier[],
  globalTiers: BulkPriceTier[] = DEFAULT_BULK_TIERS
): {
  unitPrice: number;
  discountPercent: number;
  activeTier: ResolvedPriceTier | null;
  nextTier: ResolvedPriceTier | null;
  piecesToNextTier: number;
} {
  const safeBase = Math.max(0, Math.round(basePrice));
  const resolved = resolveProductPriceTiers(safeBase, productTiers, globalTiers);
  let activeTier: ResolvedPriceTier | null = null;
  for (const t of resolved) {
    if (totalPieces >= t.minQty) {
      activeTier = t;
    }
  }
  const nextTier = resolved.find((t) => t.minQty > totalPieces) || null;
  const unitPrice = activeTier ? activeTier.unitPrice : safeBase;
  const discountPercent = activeTier ? activeTier.discountPercent : 0;

  return {
    unitPrice,
    discountPercent,
    activeTier,
    nextTier,
    piecesToNextTier: nextTier ? Math.max(0, nextTier.minQty - totalPieces) : 0,
  };
}

export function getLowestBulkUnitPrice(
  basePrice: number,
  tiers: BulkPriceTier[] = DEFAULT_BULK_TIERS,
  productTiers?: ProductPriceTier[]
): number {
  const resolved = resolveProductPriceTiers(basePrice, productTiers, tiers);
  if (resolved.length === 0) return Math.max(0, Math.round(basePrice));
  return Math.min(...resolved.map((t) => t.unitPrice));
}

export function sumSizeBreakdown(breakdown: Record<string, number>): number {
  return Object.values(breakdown).reduce(
    (sum, v) => sum + Math.max(0, Math.floor(Number(v) || 0)),
    0
  );
}

export function formatSizeBreakdownText(breakdown: Record<string, number>): string {
  const entries = Object.entries(breakdown).filter(([, qty]) => qty > 0);
  if (entries.length === 0) return '—';
  return entries
    .map(([sz, qty]) => (isNoSizeKey(sz) ? `${qty} ш` : `${sz}: ${qty}`))
    .join(' · ');
}

export interface BulkQuoteTotals {
  totalPieces: number;
  rawSubtotal: number;
  volumeDiscountPercent: number;
  volumeSavings: number;
  subtotalAfterVolume: number;
  promoDiscountAmount: number;
  total: number;
  depositAmount: number;
  nextTier: BulkPriceTier | null;
  piecesToNextTier: number;
}

export function calculateBulkQuoteTotals(
  items: BulkQuoteItem[],
  tiers: BulkPriceTier[] = DEFAULT_BULK_TIERS,
  appliedPromo: PromoCode | null = null,
  depositPercent = 50
): BulkQuoteTotals {
  const totalPieces = items.reduce((s, item) => s + Math.max(0, item.totalQty), 0);
  const { discountPercent, nextTier, piecesToNextTier } = resolveVolumeTier(totalPieces, tiers);

  let rawSubtotal = 0;
  let subtotalAfterVolume = 0;

  for (const item of items) {
    const qty = Math.max(0, item.totalQty);
    rawSubtotal += item.baseUnitPrice * qty;
    const effective = computeEffectiveProductUnitPrice(
      item.baseUnitPrice,
      totalPieces,
      item.priceTiers,
      tiers
    );
    subtotalAfterVolume += effective.unitPrice * qty;
  }

  const volumeSavings = Math.max(0, rawSubtotal - subtotalAfterVolume);
  const effectiveVolumeDiscountPct =
    rawSubtotal > 0 && volumeSavings > 0
      ? Math.round((volumeSavings / rawSubtotal) * 100)
      : discountPercent;

  let promoDiscountAmount = 0;
  if (appliedPromo && appliedPromo.active && subtotalAfterVolume > 0) {
    if (!appliedPromo.minSubtotal || subtotalAfterVolume >= appliedPromo.minSubtotal) {
      const raw =
        appliedPromo.type === 'percent'
          ? Math.round((subtotalAfterVolume * Math.min(100, Math.max(0, appliedPromo.value))) / 100)
          : Math.round(Math.max(0, appliedPromo.value));
      promoDiscountAmount = Math.min(subtotalAfterVolume, raw);
    }
  }

  const total = Math.max(0, subtotalAfterVolume - promoDiscountAmount);
  const safeDepPct = Math.max(0, Math.min(100, depositPercent));
  const depositAmount = Math.round((total * safeDepPct) / 100);

  return {
    totalPieces,
    rawSubtotal,
    volumeDiscountPercent: effectiveVolumeDiscountPct,
    volumeSavings,
    subtotalAfterVolume,
    promoDiscountAmount,
    total,
    depositAmount,
    nextTier,
    piecesToNextTier,
  };
}

/**
 * Smart Group Size Distribution Helper for coordinators ordering for classes/companies.
 */
export function distributeGroupSizes(
  headcount: number,
  profile: 'unisex' | 'mens_heavy' | 'womens_heavy',
  availableSizes: string[] = ['XS', 'S', 'M', 'L', 'XL', '2XL']
): Record<string, number> {
  const safeCount = Math.max(1, Math.min(5000, Math.round(headcount)));
  const weightsByProfile: Record<string, Record<string, number>> = {
    unisex: { XS: 0.08, S: 0.2, M: 0.34, L: 0.24, XL: 0.1, '2XL': 0.04 },
    mens_heavy: { XS: 0.02, S: 0.1, M: 0.28, L: 0.35, XL: 0.18, '2XL': 0.07 },
    womens_heavy: { XS: 0.15, S: 0.34, M: 0.31, L: 0.14, XL: 0.05, '2XL': 0.01 },
  };
  const weights = weightsByProfile[profile] || weightsByProfile.unisex;
  const sizes = availableSizes.length ? availableSizes : ['S', 'M', 'L', 'XL'];

  let weightSum = 0;
  for (const s of sizes) {
    weightSum += weights[s] ?? 0.15;
  }
  if (weightSum <= 0) weightSum = 1;

  const result: Record<string, number> = {};
  let assigned = 0;
  const remainders: { size: string; rem: number }[] = [];

  for (const s of sizes) {
    const exact = (safeCount * (weights[s] ?? 0.15)) / weightSum;
    const floored = Math.floor(exact);
    result[s] = floored;
    assigned += floored;
    remainders.push({ size: s, rem: exact - floored });
  }

  remainders.sort((a, b) => b.rem - a.rem);
  let left = safeCount - assigned;
  let idx = 0;
  while (left > 0 && remainders.length > 0) {
    result[remainders[idx % remainders.length].size] += 1;
    left -= 1;
    idx += 1;
  }

  return result;
}

export interface PromoValidationResult {
  valid: boolean;
  promo: PromoCode | null;
  discountAmount: number;
  message: string;
}

export function validateAndCalculatePromo(
  rawCode: string,
  subtotal: number,
  promoCodes: PromoCode[],
  currency = '₮'
): PromoValidationResult {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      promo: null,
      discountAmount: 0,
      message: 'Түншийн эсвэл промо кодоо оруулна уу.',
    };
  }
  const found = promoCodes.find((p) => p.code.trim().toUpperCase() === normalized);
  if (!found || !found.active) {
    return {
      valid: false,
      promo: null,
      discountAmount: 0,
      message: 'Хүчингүй эсвэл идэвхгүй код байна.',
    };
  }
  if (found.minSubtotal && subtotal < found.minSubtotal) {
    return {
      valid: false,
      promo: null,
      discountAmount: 0,
      message: `Энэ код ${formatMnt(found.minSubtotal, currency)}-с дээш захиалгад хүчинтэй.`,
    };
  }
  const rawDiscount =
    found.type === 'percent'
      ? Math.round((subtotal * Math.min(100, Math.max(0, found.value))) / 100)
      : Math.round(Math.max(0, found.value));
  const discountAmount = Math.min(subtotal, rawDiscount);
  return {
    valid: true,
    promo: found,
    discountAmount,
    message:
      found.type === 'percent'
        ? `${found.code} код амжилттай идэвхжлээ (-${found.value}%)`
        : `${found.code} код амжилттай идэвхжлээ (-${formatMnt(discountAmount, currency)})`,
  };
}

export interface BagTotals {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  total: number;
  remainingForFreeShipping: number;
}

export function calculateBagTotals(
  items: CartItem[],
  flatShippingFee: number,
  freeShippingThreshold: number,
  appliedPromo: PromoCode | null
): BagTotals {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  if (items.length === 0 || subtotal <= 0) {
    return {
      subtotal: 0,
      shippingFee: 0,
      discountAmount: 0,
      total: 0,
      remainingForFreeShipping: freeShippingThreshold,
    };
  }

  let discountAmount = 0;
  if (appliedPromo && appliedPromo.active) {
    if (!appliedPromo.minSubtotal || subtotal >= appliedPromo.minSubtotal) {
      const raw =
        appliedPromo.type === 'percent'
          ? Math.round((subtotal * Math.min(100, Math.max(0, appliedPromo.value))) / 100)
          : Math.round(Math.max(0, appliedPromo.value));
      discountAmount = Math.min(subtotal, raw);
    }
  }

  const shippingFee = subtotal >= freeShippingThreshold ? 0 : Math.max(0, flatShippingFee);
  const total = Math.max(0, subtotal - discountAmount + shippingFee);
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  return {
    subtotal,
    shippingFee,
    discountAmount,
    total,
    remainingForFreeShipping,
  };
}

export function inferCategoryChartMode(category: string): SizeChartMode {
  const c = category.toLowerCase();
  if (c.includes('өмд') || c.includes('шорт') || c.includes('bottom') || c.includes('pant') || c.includes('cargo')) {
    return 'bottoms';
  }
  if (c.includes('футболк') || c.includes('подволк') || c.includes('tee') || c.includes('t-shirt')) {
    return 'tees';
  }
  if (c.includes('нэмэлт') || (c.includes('малгай') && !c.includes('цамц')) || c.includes('цүнх') || c.includes('access') || c.includes('cap') || c.includes('аксессуар')) {
    return 'accessories';
  }
  return 'tops';
}

export function getEffectiveSizeChart(
  product: Product | null,
  storeCharts: Record<SizeChartMode, SizeChartRow[]>
): { mode: SizeChartMode; rows: SizeChartRow[]; isCustom: boolean } {
  if (product?.customSizeChart && product.customSizeChart.rows.length > 0) {
    return {
      mode: product.customSizeChart.mode,
      rows: product.customSizeChart.rows,
      isCustom: true,
    };
  }
  const mode = product ? inferCategoryChartMode(product.category) : 'tops';
  return {
    mode,
    rows: storeCharts[mode] || storeCharts.tops || [],
    isCustom: false,
  };
}

export interface SizeRecommendation {
  recommendedSize: string | null;
  matchedRow: SizeChartRow | null;
  betweenSizes: string | null;
  outOfRange: boolean;
  fitAdvice: string;
  chartMode: SizeChartMode;
  isCustomChart: boolean;
}

export function recommendSizeForGarment(
  heightCm: number,
  weightKg: number,
  product: Product | null,
  storeCharts: Record<SizeChartMode, SizeChartRow[]>
): SizeRecommendation {
  const { mode, rows, isCustom } = getEffectiveSizeChart(product, storeCharts);
  if (!rows.length) {
    return {
      recommendedSize: null,
      matchedRow: null,
      betweenSizes: null,
      outOfRange: true,
      fitAdvice: 'Энэ загварын хэмжээний хүснэгт олдсонгүй. Студитэй холбогдоно уу.',
      chartMode: mode,
      isCustomChart: isCustom,
    };
  }

  if (mode === 'accessories' && rows.length === 1) {
    return {
      recommendedSize: rows[0].size,
      matchedRow: rows[0],
      betweenSizes: null,
      outOfRange: false,
      fitAdvice: rows[0].notes || 'Чөлөөт хэмжээ тул ихэнх хэрэглэгчид тохирно.',
      chartMode: mode,
      isCustomChart: isCustom,
    };
  }

  const minChartH = Math.min(...rows.map((r) => r.minHeight));
  const maxChartH = Math.max(...rows.map((r) => r.maxHeight));
  const minChartW = Math.min(...rows.map((r) => r.minWeight));
  const maxChartW = Math.max(...rows.map((r) => r.maxWeight));

  if (
    heightCm < minChartH - 4 ||
    heightCm > maxChartH + 4 ||
    weightKg < minChartW - 4 ||
    weightKg > maxChartW + 4
  ) {
    return {
      recommendedSize: null,
      matchedRow: null,
      betweenSizes: null,
      outOfRange: true,
      fitAdvice:
        'Таны өндөр эсвэл жин стандарт хүснэгтээс хэтэрсэн байна. Бөөний захиалга өгөхдөө захиалгат тусгай хэмжээгээр оёулах тэмдэглэл оруулах боломжтой.',
      chartMode: mode,
      isCustomChart: isCustom,
    };
  }

  const scored = rows.map((row, index) => {
    const hCenter = (row.minHeight + row.maxHeight) / 2;
    const hHalf = Math.max(1, (row.maxHeight - row.minHeight) / 2);
    const wCenter = (row.minWeight + row.maxWeight) / 2;
    const wHalf = Math.max(1, (row.maxWeight - row.minWeight) / 2);

    const hInRange = heightCm >= row.minHeight && heightCm <= row.maxHeight;
    const wInRange = weightKg >= row.minWeight && weightKg <= row.maxWeight;

    const hDist = Math.abs(heightCm - hCenter) / hHalf;
    const wDist = Math.abs(weightKg - wCenter) / wHalf;

    const penalty = (hInRange ? 0 : 0.45) + (wInRange ? 0 : 0.55);
    const score = hDist * 0.45 + wDist * 0.55 + penalty;
    return { row, index, score, hInRange, wInRange };
  });

  scored.sort((a, b) => a.score - b.score);
  const best = scored[0];
  const second = scored[1];

  let betweenSizes: string | null = null;
  let fitAdvice = `Өндөр (${heightCm} см) болон жинд (${weightKg} кг) ${best.row.size} хэмжээ хамгийн оновчтой таарна.`;

  if (second && Math.abs(second.score - best.score) <= 0.35 && Math.abs(second.index - best.index) === 1) {
    const smaller = best.index < second.index ? best.row.size : second.row.size;
    const larger = best.index < second.index ? second.row.size : best.row.size;
    betweenSizes = `${smaller} / ${larger}`;
    fitAdvice = `Та ${smaller} болон ${larger} хэмжээний зааг дээр байна. Биедээ таарсан (regular) бол ${smaller}, сул чөлөөтэй (oversized) өмсөх бол ${larger} хэмжээг сонгоно уу.`;
  }

  return {
    recommendedSize: best.row.size,
    matchedRow: best.row,
    betweenSizes,
    outOfRange: false,
    fitAdvice,
    chartMode: mode,
    isCustomChart: isCustom,
  };
}

export function getFirstInStockSize(product: Product): string | null {
  for (const size of product.sizes) {
    if ((product.sizeStock[size] ?? 0) > 0) {
      return size;
    }
  }
  return product.sizes[0] || null;
}

export function getStockStatus(totalStock: number): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (totalStock <= 0) return 'out_of_stock';
  if (totalStock <= 5) return 'low_stock';
  return 'in_stock';
}

export function computeTotalStock(sizes: string[], sizeStock: Record<string, number>): number {
  return sizes.reduce((sum, s) => sum + Math.max(0, Math.floor(Number(sizeStock[s] ?? 0))), 0);
}

export function computeStockTransition(
  nextStatus: OrderStatus,
  currentlyStockDeducted: boolean
): { action: 'deduct' | 'restore' | 'none'; nextStockDeducted: boolean } {
  const shouldBeDeducted = nextStatus === 'verified' || nextStatus === 'shipped';
  if (shouldBeDeducted && !currentlyStockDeducted) {
    return { action: 'deduct', nextStockDeducted: true };
  }
  if (!shouldBeDeducted && currentlyStockDeducted) {
    return { action: 'restore', nextStockDeducted: false };
  }
  return { action: 'none', nextStockDeducted: currentlyStockDeducted };
}

export function applyStockDeltaToProduct(
  sizes: string[],
  currentSizeStock: Record<string, number>,
  orderItemsForProduct: Pick<OrderItemSnapshot, 'size' | 'quantity'>[],
  direction: 'deduct' | 'restore'
): { nextSizeStock: Record<string, number>; nextTotalStock: number } {
  const nextSizeStock: Record<string, number> = { ...currentSizeStock };
  for (const item of orderItemsForProduct) {
    const prev = Math.max(0, Math.floor(Number(nextSizeStock[item.size] ?? 0)));
    const delta = Math.max(0, Math.floor(Number(item.quantity)));
    nextSizeStock[item.size] = direction === 'deduct' ? Math.max(0, prev - delta) : prev + delta;
  }
  const allKeys = Array.from(new Set([...sizes, ...Object.keys(nextSizeStock)]));
  const nextTotalStock = computeTotalStock(allKeys, nextSizeStock);
  return { nextSizeStock, nextTotalStock };
}

export function extractOrderTimestampMs(order: { createdAtMs?: number; createdAt?: unknown }): number {
  if (typeof order.createdAtMs === 'number' && Number.isFinite(order.createdAtMs)) {
    return order.createdAtMs;
  }
  const ts = order.createdAt as { toMillis?: () => number; seconds?: number } | string | number | undefined;
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

// --- Bulk Order Analytics Engine ---

export interface BulkAnalyticsSummary {
  totalPipelineValue: number;
  confirmedRevenue: number;
  quotePendingValue: number;
  totalPiecesOrdered: number;
  averagePiecesPerOrder: number;
  averageOrderValue: number;
  totalOrders: number;
  statusCounts: Record<BulkOrderStatus, number>;
  deltas: {
    pipelinePct: number | null;
    confirmedPct: number | null;
    piecesPct: number | null;
    ordersPct: number | null;
  };
  revenueTrend: { date: string; pipeline: number; confirmed: number; pieces: number }[];
  occasionBreakdown: { occasion: BulkOccasion; orders: number; pieces: number; revenue: number }[];
  sizeDemand: { size: string; orderedUnits: number }[];
  topProducts: { productId: string; name: string; sku: string; pieces: number; revenue: number }[];
}

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.round(((current - previous) / previous) * 100);
}

export function computeBulkAnalytics(
  orders: BulkOrder[],
  rangeDays: number | 'all',
  nowMs = Date.now()
): BulkAnalyticsSummary {
  const dayMs = 24 * 60 * 60 * 1000;
  let currentOrders = orders;
  let previousOrders: BulkOrder[] = [];

  if (rangeDays !== 'all') {
    const startMs = nowMs - rangeDays * dayMs;
    const prevStartMs = startMs - rangeDays * dayMs;
    currentOrders = orders.filter((o) => extractOrderTimestampMs(o) >= startMs);
    previousOrders = orders.filter((o) => {
      const t = extractOrderTimestampMs(o);
      return t >= prevStartMs && t < startMs;
    });
  }

  const statusCounts: Record<BulkOrderStatus, number> = {
    quote_requested: 0,
    design_approved: 0,
    in_production: 0,
    ready_for_delivery: 0,
    cancelled: 0,
  };

  let totalPipelineValue = 0;
  let confirmedRevenue = 0;
  let quotePendingValue = 0;
  let totalPiecesOrdered = 0;

  const trendMap = new Map<string, { pipeline: number; confirmed: number; pieces: number }>();
  const occasionMap = new Map<BulkOccasion, { orders: number; pieces: number; revenue: number }>();
  const sizeMap = new Map<string, number>();
  const productMap = new Map<string, { productId: string; name: string; sku: string; pieces: number; revenue: number }>();

  for (const order of currentOrders) {
    statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
    const isCancelled = order.status === 'cancelled';
    const isConfirmed =
      order.status === 'design_approved' ||
      order.status === 'in_production' ||
      order.status === 'ready_for_delivery';
    const isPending = order.status === 'quote_requested';

    if (!isCancelled) {
      totalPipelineValue += order.totalAmount;
      totalPiecesOrdered += order.totalPieces;
    }
    if (isConfirmed) {
      confirmedRevenue += order.totalAmount;
    }
    if (isPending) {
      quotePendingValue += order.totalAmount;
    }

    const ms = extractOrderTimestampMs(order) || nowMs;
    const d = new Date(ms);
    const dateKey = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    const trend = trendMap.get(dateKey) || { pipeline: 0, confirmed: 0, pieces: 0 };
    if (!isCancelled) {
      trend.pipeline += order.totalAmount;
      trend.pieces += order.totalPieces;
    }
    if (isConfirmed) trend.confirmed += order.totalAmount;
    trendMap.set(dateKey, trend);

    if (!isCancelled) {
      const occ = order.occasion || 'other';
      const occEntry = occasionMap.get(occ) || { orders: 0, pieces: 0, revenue: 0 };
      occEntry.orders += 1;
      occEntry.pieces += order.totalPieces;
      occEntry.revenue += order.totalAmount;
      occasionMap.set(occ, occEntry);

      for (const item of order.items) {
        const pKey = item.productId || item.sku || item.name;
        const pEntry = productMap.get(pKey) || {
          productId: item.productId,
          name: item.name,
          sku: item.sku,
          pieces: 0,
          revenue: 0,
        };
        pEntry.pieces += item.totalQty;
        pEntry.revenue += item.lineTotal;
        productMap.set(pKey, pEntry);

        for (const [sz, qty] of Object.entries(item.sizeBreakdown || {})) {
          if (qty > 0) {
            sizeMap.set(sz, (sizeMap.get(sz) || 0) + qty);
          }
        }
      }
    }
  }

  const nonCancelledCount = currentOrders.length - statusCounts.cancelled;
  const averageOrderValue = nonCancelledCount > 0 ? Math.round(totalPipelineValue / nonCancelledCount) : 0;
  const averagePiecesPerOrder = nonCancelledCount > 0 ? Math.round(totalPiecesOrdered / nonCancelledCount) : 0;

  let prevPipeline = 0;
  let prevConfirmed = 0;
  let prevPieces = 0;
  for (const o of previousOrders) {
    if (o.status !== 'cancelled') {
      prevPipeline += o.totalAmount;
      prevPieces += o.totalPieces;
    }
    if (
      o.status === 'design_approved' ||
      o.status === 'in_production' ||
      o.status === 'ready_for_delivery'
    ) {
      prevConfirmed += o.totalAmount;
    }
  }

  const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', 'OS'];
  const allSizes = Array.from(sizeMap.keys()).sort((a, b) => {
    const ia = sizeOrder.indexOf(a);
    const ib = sizeOrder.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return {
    totalPipelineValue,
    confirmedRevenue,
    quotePendingValue,
    totalPiecesOrdered,
    averagePiecesPerOrder,
    averageOrderValue,
    totalOrders: currentOrders.length,
    statusCounts,
    deltas: {
      pipelinePct: rangeDays === 'all' ? null : pctChange(totalPipelineValue, prevPipeline),
      confirmedPct: rangeDays === 'all' ? null : pctChange(confirmedRevenue, prevConfirmed),
      piecesPct: rangeDays === 'all' ? null : pctChange(totalPiecesOrdered, prevPieces),
      ordersPct: rangeDays === 'all' ? null : pctChange(currentOrders.length, previousOrders.length),
    },
    revenueTrend: Array.from(trendMap.entries())
      .map(([date, val]) => ({ date, ...val }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    occasionBreakdown: Array.from(occasionMap.entries())
      .map(([occasion, val]) => ({ occasion, ...val }))
      .sort((a, b) => b.revenue - a.revenue),
    sizeDemand: allSizes.map((size) => ({
      size: isNoSizeKey(size) ? 'Чөлөөт' : size,
      orderedUnits: sizeMap.get(size) || 0,
    })),
    topProducts: Array.from(productMap.values())
      .sort((a, b) => b.pieces - a.pieces)
      .slice(0, 8),
  };
}

// Keep legacy computeAnalytics for existing unit tests compatibility
export interface AnalyticsSummary {
  grossRevenue: number;
  verifiedRevenue: number;
  pendingRevenue: number;
  averageOrderValue: number;
  totalOrders: number;
  statusCounts: Record<OrderStatus, number>;
  deltas: {
    grossRevenuePct: number | null;
    verifiedRevenuePct: number | null;
    ordersPct: number | null;
    aovPct: number | null;
  };
  revenueTrend: { date: string; gross: number; verified: number; orders: number }[];
  categoryBreakdown: { category: string; revenue: number; units: number }[];
  sizeDemand: { size: string; soldUnits: number; currentStock: number }[];
  topProducts: { productId: string; name: string; sku: string; units: number; revenue: number }[];
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
}

export function computeAnalytics(
  orders: Order[],
  products: Product[],
  rangeDays: number | 'all',
  nowMs = Date.now()
): AnalyticsSummary {
  const dayMs = 24 * 60 * 60 * 1000;
  let currentOrders = orders;
  let previousOrders: Order[] = [];

  if (rangeDays !== 'all') {
    const startMs = nowMs - rangeDays * dayMs;
    const prevStartMs = startMs - rangeDays * dayMs;
    currentOrders = orders.filter((o) => extractOrderTimestampMs(o) >= startMs);
    previousOrders = orders.filter((o) => {
      const t = extractOrderTimestampMs(o);
      return t >= prevStartMs && t < startMs;
    });
  }

  const statusCounts: Record<OrderStatus, number> = {
    pending_verification: 0,
    verified: 0,
    shipped: 0,
    cancelled: 0,
  };

  let grossRevenue = 0;
  let verifiedRevenue = 0;
  let pendingRevenue = 0;

  const trendMap = new Map<string, { gross: number; verified: number; orders: number }>();
  const categoryMap = new Map<string, { revenue: number; units: number }>();
  const sizeSoldMap = new Map<string, number>();
  const productMap = new Map<string, { productId: string; name: string; sku: string; units: number; revenue: number }>();

  for (const order of currentOrders) {
    statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
    const isCancelled = order.status === 'cancelled';
    const isVerified = order.status === 'verified' || order.status === 'shipped';
    const isPending = order.status === 'pending_verification';

    if (!isCancelled) grossRevenue += order.totalAmount;
    if (isVerified) verifiedRevenue += order.totalAmount;
    if (isPending) pendingRevenue += order.totalAmount;

    const ms = extractOrderTimestampMs(order) || nowMs;
    const d = new Date(ms);
    const dateKey = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    const existingTrend = trendMap.get(dateKey) || { gross: 0, verified: 0, orders: 0 };
    if (!isCancelled) existingTrend.gross += order.totalAmount;
    if (isVerified) existingTrend.verified += order.totalAmount;
    existingTrend.orders += 1;
    trendMap.set(dateKey, existingTrend);

    if (!isCancelled) {
      for (const item of order.items) {
        const lineRev = item.unitPrice * item.quantity;
        const cat = item.category || 'Бусад';
        const catEntry = categoryMap.get(cat) || { revenue: 0, units: 0 };
        catEntry.revenue += lineRev;
        catEntry.units += item.quantity;
        categoryMap.set(cat, catEntry);
        sizeSoldMap.set(item.size, (sizeSoldMap.get(item.size) || 0) + item.quantity);

        const pKey = item.productId || item.sku || item.name;
        const pEntry = productMap.get(pKey) || {
          productId: item.productId,
          name: item.name,
          sku: item.sku,
          units: 0,
          revenue: 0,
        };
        pEntry.units += item.quantity;
        pEntry.revenue += lineRev;
        productMap.set(pKey, pEntry);
      }
    }
  }

  const nonCancelledCount = currentOrders.length - statusCounts.cancelled;
  const averageOrderValue = nonCancelledCount > 0 ? Math.round(grossRevenue / nonCancelledCount) : 0;

  let prevGross = 0;
  let prevVerified = 0;
  let prevNonCancelled = 0;
  for (const o of previousOrders) {
    if (o.status !== 'cancelled') {
      prevGross += o.totalAmount;
      prevNonCancelled += 1;
    }
    if (o.status === 'verified' || o.status === 'shipped') prevVerified += o.totalAmount;
  }
  const prevAov = prevNonCancelled > 0 ? Math.round(prevGross / prevNonCancelled) : 0;

  const sizeStockMap = new Map<string, number>();
  for (const p of products) {
    for (const [size, qty] of Object.entries(p.sizeStock || {})) {
      sizeStockMap.set(size, (sizeStockMap.get(size) || 0) + Math.max(0, qty));
    }
  }
  const allSizes = Array.from(new Set([...sizeSoldMap.keys(), ...sizeStockMap.keys()]));
  const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', 'OS'];
  allSizes.sort((a, b) => {
    const ia = sizeOrder.indexOf(a);
    const ib = sizeOrder.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return {
    grossRevenue,
    verifiedRevenue,
    pendingRevenue,
    averageOrderValue,
    totalOrders: currentOrders.length,
    statusCounts,
    deltas: {
      grossRevenuePct: rangeDays === 'all' ? null : pctChange(grossRevenue, prevGross),
      verifiedRevenuePct: rangeDays === 'all' ? null : pctChange(verifiedRevenue, prevVerified),
      ordersPct: rangeDays === 'all' ? null : pctChange(currentOrders.length, previousOrders.length),
      aovPct: rangeDays === 'all' ? null : pctChange(averageOrderValue, prevAov),
    },
    revenueTrend: Array.from(trendMap.entries())
      .map(([date, val]) => ({ date, ...val }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    categoryBreakdown: Array.from(categoryMap.entries())
      .map(([category, val]) => ({ category, ...val }))
      .sort((a, b) => b.revenue - a.revenue),
    sizeDemand: allSizes.map((size) => ({
      size: isNoSizeKey(size) ? 'Хэмжээгүй' : size,
      soldUnits: sizeSoldMap.get(size) || 0,
      currentStock: sizeStockMap.get(size) || 0,
    })),
    topProducts: Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8),
    lowStockProducts: products.filter((p) => p.active && p.totalStock > 0 && p.totalStock <= 5),
    outOfStockProducts: products.filter((p) => p.active && p.totalStock <= 0),
  };
}

export interface CustomerOrderHistorySummary {
  totalOrders: number;
  verifiedLifetimeSpend: number;
  orders: Order[];
}

export function aggregateCustomerHistory(
  allOrders: Order[],
  customerPhone: string,
  customerEmail: string
): CustomerOrderHistorySummary {
  const normPhone = sanitizePhoneInput(customerPhone);
  const normEmail = customerEmail.trim().toLowerCase();
  const matched = allOrders.filter((o) => {
    const pMatch = normPhone && sanitizePhoneInput(o.customerPhone) === normPhone;
    const eMatch = normEmail && o.customerEmail.trim().toLowerCase() === normEmail;
    return Boolean(pMatch || eMatch);
  });
  const verifiedLifetimeSpend = matched
    .filter((o) => o.status === 'verified' || o.status === 'shipped')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  return {
    totalOrders: matched.length,
    verifiedLifetimeSpend,
    orders: matched,
  };
}

export interface RectBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

export interface AlignmentGuideLine {
  orientation: 'vertical' | 'horizontal';
  position: number;
  kind: 'center' | 'origin' | 'sibling';
}

export interface SnapAlignmentResult {
  snappedDx: number;
  snappedDy: number;
  guides: AlignmentGuideLine[];
}

export function computeSnapAlignment(
  rawDx: number,
  rawDy: number,
  baseRect: RectBox,
  pageCenterX: number,
  siblingRects: RectBox[],
  snapEnabled: boolean,
  thresholdPx = 6
): SnapAlignmentResult {
  if (!snapEnabled) {
    return { snappedDx: rawDx, snappedDy: rawDy, guides: [] };
  }

  let bestDx = rawDx;
  let bestDy = rawDy;
  let minDistX = thresholdPx + 1;
  let minDistY = thresholdPx + 1;
  let verticalGuide: AlignmentGuideLine | null = null;
  let horizontalGuide: AlignmentGuideLine | null = null;

  const movingLeft = baseRect.left + rawDx;
  const movingRight = baseRect.right + rawDx;
  const movingCenterX = baseRect.centerX + rawDx;
  const movingTop = baseRect.top + rawDy;
  const movingBottom = baseRect.bottom + rawDy;
  const movingCenterY = baseRect.centerY + rawDy;

  const checkX = (targetX: number, currentVal: number, kind: AlignmentGuideLine['kind']) => {
    const dist = Math.abs(currentVal - targetX);
    if (dist <= thresholdPx && dist < minDistX) {
      minDistX = dist;
      bestDx = rawDx + (targetX - currentVal);
      verticalGuide = { orientation: 'vertical', position: targetX, kind };
    }
  };

  const checkY = (targetY: number, currentVal: number, kind: AlignmentGuideLine['kind']) => {
    const dist = Math.abs(currentVal - targetY);
    if (dist <= thresholdPx && dist < minDistY) {
      minDistY = dist;
      bestDy = rawDy + (targetY - currentVal);
      horizontalGuide = { orientation: 'horizontal', position: targetY, kind };
    }
  };

  checkX(pageCenterX, movingCenterX, 'center');
  checkX(baseRect.centerX, movingCenterX, 'origin');
  checkY(baseRect.centerY, movingCenterY, 'origin');

  for (const sib of siblingRects) {
    checkX(sib.left, movingLeft, 'sibling');
    checkX(sib.right, movingRight, 'sibling');
    checkX(sib.centerX, movingCenterX, 'sibling');

    checkY(sib.top, movingTop, 'sibling');
    checkY(sib.bottom, movingBottom, 'sibling');
    checkY(sib.centerY, movingCenterY, 'sibling');
  }

  const guides: AlignmentGuideLine[] = [];
  if (verticalGuide) guides.push(verticalGuide);
  if (horizontalGuide) guides.push(horizontalGuide);

  return {
    snappedDx: Math.round(bestDx),
    snappedDy: Math.round(bestDy),
    guides,
  };
}

export function recordSingleDeletedText(
  nextDeleted: LastDeletedTextMemory
): LastDeletedTextMemory {
  return { ...nextDeleted };
}

export function consumeSingleDeletedText(
  memory: LastDeletedTextMemory | null
): { restored: LastDeletedTextMemory | null; nextMemory: null } {
  return { restored: memory, nextMemory: null };
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildBulkOrdersCsv(orders: BulkOrder[]): string {
  const headers = [
    'Захиалгын дугаар',
    'Төлөв',
    'Огноо',
    'Зориулалт',
    'Байгууллага / Анги',
    'Хариуцах хүн',
    'Утас',
    'И-мэйл',
    'Хэрэгтэй хугацаа',
    'Нийт ширхэг',
    'Бөөний хөнгөлөлт (%)',
    'Захиалсан загварууд',
    'Дизайн тайлбар',
    'Дизайн холбоос',
    'Төлбөрийн хэлбэр',
    'Нийт дүн',
    'Урьдчилгаа (50%)',
    'Админ тэмдэглэл',
  ];
  const rows = orders.map((o) => {
    const dateStr = new Date(extractOrderTimestampMs(o) || Date.now()).toISOString();
    const itemsStr = o.items
      .map(
        (i) =>
          `${i.name} [${i.color} / ${i.customization}] (${formatSizeBreakdownText(i.sizeBreakdown)}) = ${i.totalQty} ш`
      )
      .join('; ');
    return [
      o.orderNumber,
      o.status,
      dateStr,
      o.occasion,
      o.organizationName,
      o.contactName,
      o.contactPhone,
      o.contactEmail,
      o.targetDate || '',
      o.totalPieces,
      o.volumeDiscountPercent,
      itemsStr,
      o.designNotes || '',
      o.designLink || '',
      o.paymentMode,
      o.totalAmount,
      o.depositAmount,
      o.adminNote || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function buildOrdersCsv(orders: Order[]): string {
  const headers = [
    'Захиалгын дугаар',
    'Төлөв',
    'Огноо',
    'Хэрэглэгч',
    'Утас',
    'И-мэйл',
    'Хот/Аймаг',
    'Дүүрэг/Сум',
    'Хороо/Баг',
    'Байр',
    'Тоот',
    'Банк',
    'Данс эзэмшигч',
    'Гүйлгээний утга',
    'Бараа',
    'Промо код',
    'Хөнгөлөлт',
    'Хүргэлт',
    'Нийт дүн',
    'Админ тэмдэглэл',
  ];
  const rows = orders.map((o) => {
    const dateStr = new Date(extractOrderTimestampMs(o) || Date.now()).toISOString();
    const itemsStr = o.items
      .map((i) =>
        isNoSizeKey(i.size)
          ? `${i.name} x${i.quantity}`
          : `${i.name} (${i.size}) x${i.quantity}`
      )
      .join('; ');
    return [
      o.orderNumber,
      o.status,
      dateStr,
      o.customerName,
      o.customerPhone,
      o.customerEmail,
      o.address.city,
      o.address.district,
      o.address.khoroo,
      o.address.building,
      o.address.apartment,
      o.senderBank,
      o.senderAccountName,
      o.transferMemo,
      itemsStr,
      o.promoCode || '',
      o.discountAmount,
      o.shippingFee,
      o.totalAmount,
      o.adminNote || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function emailToAdminDocId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '_');
}

export function isAuthorizedBootstrapEmail(
  email: string | null | undefined,
  allowlist: readonly string[]
): boolean {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return false;
  return allowlist.some((item) => item.trim().toLowerCase() === clean);
}

export function replaceLegacyBrandText(value: string): string {
  if (!value) return value;
  return value
    .replace(/ВЕСКҮЭКС/gi, 'ARVISQUE')
    .replace(/vesquex/gi, (match) => {
      if (match === match.toUpperCase()) return 'ARVISQUE';
      if (match === match.toLowerCase()) return 'arvisque';
      if (match[0] === match[0].toUpperCase()) return 'Arvisque';
      return 'arvisque';
    });
}
