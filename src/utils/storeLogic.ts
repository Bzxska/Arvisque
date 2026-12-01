import type {
  CartItem,
  CustomSizeChart,
  LastDeletedTextMemory,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  Product,
  PromoCode,
  SizeChartMode,
  SizeChartRow,
} from '../types/store';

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

export function buildTransferMemo(fullName: string, phone: string): string {
  const cleanName = fullName.trim().replace(/\s+/g, ' ');
  const cleanPhone = sanitizePhoneInput(phone);
  if (!cleanName && !cleanPhone) return 'Нэр УтасныДугаар';
  if (!cleanPhone) return cleanName;
  if (!cleanName) return cleanPhone;
  return `${cleanName} ${cleanPhone}`;
}

export function generateOrderNumber(now = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `VX-${yy}${mm}${dd}-${rand}`;
}

export function generateSku(category: string, name: string): string {
  const catCode = (category || 'GN')
    .replace(/[^a-zA-ZА-Яа-яӨөҮү0-9]/g, '')
    .slice(0, 2)
    .toUpperCase() || 'VX';
  const num = Math.floor(100 + Math.random() * 900);
  const suffix = (name || 'ITEM')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 2)
    .toUpperCase();
  return `VX-${catCode}${suffix ? `-${suffix}` : ''}-${num}`;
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
      message: 'Промо кодоо оруулна уу.',
    };
  }
  const found = promoCodes.find((p) => p.code.trim().toUpperCase() === normalized);
  if (!found || !found.active) {
    return {
      valid: false,
      promo: null,
      discountAmount: 0,
      message: 'Хүчингүй эсвэл идэвхгүй промо код байна.',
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
  if (c.includes('нэмэлт') || c.includes('малгай') && !c.includes('цамц') || c.includes('цүнх') || c.includes('access') || c.includes('cap')) {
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
      fitAdvice: 'Энэ загварын хэмжээний хүснэгт олдсонгүй. Дэлгүүртэй холбогдоно уу.',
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

  // Check if clearly out of range (allow 4cm / 4kg grace before declaring out-of-range)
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
        'Таны өндөр эсвэл жин стандарт хүснэгтээс хэтэрсэн байна. Манай хуудас руу холбогдон захиалгат хэмжээгээр хийлгэх боломжтой.',
      chartMode: mode,
      isCustomChart: isCustom,
    };
  }

  // Score each row by normalized distance from center of [minHeight,maxHeight] and [minWeight,maxWeight]
  const scored = rows.map((row, index) => {
    const hCenter = (row.minHeight + row.maxHeight) / 2;
    const hHalf = Math.max(1, (row.maxHeight - row.minHeight) / 2);
    const wCenter = (row.minWeight + row.maxWeight) / 2;
    const wHalf = Math.max(1, (row.maxWeight - row.minWeight) / 2);

    const hInRange = heightCm >= row.minHeight && heightCm <= row.maxHeight;
    const wInRange = weightKg >= row.minWeight && weightKg <= row.maxWeight;

    const hDist = Math.abs(heightCm - hCenter) / hHalf;
    const wDist = Math.abs(weightKg - wCenter) / wHalf;

    // Slight preference to weight for oversized streetwear fit
    const penalty = (hInRange ? 0 : 0.45) + (wInRange ? 0 : 0.55);
    const score = hDist * 0.45 + wDist * 0.55 + penalty;
    return { row, index, score, hInRange, wInRange };
  });

  scored.sort((a, b) => a.score - b.score);
  const best = scored[0];
  const second = scored[1];

  let betweenSizes: string | null = null;
  let fitAdvice = `Таны өндөр (${heightCm} см) болон жинд (${weightKg} кг) ${best.row.size} хэмжээ хамгийн оновчтой таарна.`;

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
  return null;
}

export function getStockStatus(totalStock: number): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (totalStock <= 0) return 'out_of_stock';
  if (totalStock <= 5) return 'low_stock';
  return 'in_stock';
}

export function computeTotalStock(sizes: string[], sizeStock: Record<string, number>): number {
  return sizes.reduce((sum, s) => sum + Math.max(0, Math.floor(Number(sizeStock[s] ?? 0))), 0);
}

/**
 * Transactional stock state machine (guarded by stockDeducted flag)
 */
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

export function extractOrderTimestampMs(order: Order): number {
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

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.round(((current - previous) / previous) * 100);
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

    if (!isCancelled) {
      grossRevenue += order.totalAmount;
    }
    if (isVerified) {
      verifiedRevenue += order.totalAmount;
    }
    if (isPending) {
      pendingRevenue += order.totalAmount;
    }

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
    if (o.status === 'verified' || o.status === 'shipped') {
      prevVerified += o.totalAmount;
    }
  }
  const prevAov = prevNonCancelled > 0 ? Math.round(prevGross / prevNonCancelled) : 0;

  const sizeStockMap = new Map<string, number>();
  for (const p of products) {
    for (const [size, qty] of Object.entries(p.sizeStock || {})) {
      sizeStockMap.set(size, (sizeStockMap.get(size) || 0) + Math.max(0, qty));
    }
  }
  const allSizes = Array.from(new Set([...sizeSoldMap.keys(), ...sizeStockMap.keys()]));
  const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'OS'];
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

  // 1. Page center X
  checkX(pageCenterX, movingCenterX, 'center');

  // 2. Original axis lines (dx=0, dy=0)
  checkX(baseRect.centerX, movingCenterX, 'origin');
  checkY(baseRect.centerY, movingCenterY, 'origin');

  // 3. Neighboring sibling edges & centers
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

/**
 * Single just-deleted text memory helper.
 * Strictly stores ONLY 1 item (overwrites any previous deleted item) and clears immediately upon restore.
 */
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


