export type StorefrontView = 'home' | 'collection' | 'made' | 'sizing' | 'admin';

export type OrderStatus =
  | 'pending_verification'
  | 'verified'
  | 'shipped'
  | 'cancelled';

export type BulkOrderStatus =
  | 'quote_requested'
  | 'design_approved'
  | 'in_production'
  | 'ready_for_delivery'
  | 'cancelled';

export type BulkOccasion =
  | 'graduation'
  | 'corporate'
  | 'club_team'
  | 'event'
  | 'hospitality'
  | 'other';

export type BulkPaymentMode =
  | 'quote_first'
  | 'corporate_invoice'
  | 'deposit_transfer';

export interface BulkPriceTier {
  minQty: number;
  discountPercent: number;
  label: string;
}

export type SizeChartMode = 'tops' | 'tees' | 'bottoms' | 'accessories';

export interface SizeChartRow {
  size: string;
  minHeight: number;
  maxHeight: number;
  minWeight: number;
  maxWeight: number;
  chest?: number;
  shoulder?: number;
  length?: number;
  sleeve?: number;
  waist?: number;
  thigh?: number;
  inseam?: number;
  circumference?: number;
  notes?: string;
}

export interface CustomSizeChart {
  mode: 'tops' | 'bottoms' | 'accessories';
  rows: SizeChartRow[];
}

export interface ProductPriceTier {
  minQty: number;
  unitPrice: number;
  label?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  featured: boolean;
  displayOrder: number;
  active: boolean;
  dropTag?: string;
  fabricSpec: string;
  description: string;
  sizes: string[];
  sizeStock: Record<string, number>;
  totalStock: number;
  imageUrl: string;
  galleryImages: string[];
  customSizeChart?: CustomSizeChart | null;
  minOrderQty?: number;
  availableColors?: string[];
  customizationOptions?: string[];
  priceTiers?: ProductPriceTier[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  category: string;
  size: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
}

export interface BulkQuoteItem {
  id: string;
  productId: string;
  sku: string;
  name: string;
  category: string;
  imageUrl: string;
  baseUnitPrice: number;
  minOrderQty: number;
  priceTiers?: ProductPriceTier[];
  color: string;
  customization: string;
  customNote: string;
  sizeBreakdown: Record<string, number>;
  totalQty: number;
}

export interface BulkOrderItemSnapshot {
  productId: string;
  sku: string;
  name: string;
  category: string;
  color: string;
  customization: string;
  customNote: string;
  sizeBreakdown: Record<string, number>;
  totalQty: number;
  baseUnitPrice: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderItemSnapshot {
  productId: string;
  sku: string;
  name: string;
  category: string;
  size: string;
  unitPrice: number;
  quantity: number;
}

export interface DeliveryAddress {
  city: string;
  district: string;
  khoroo: string;
  building: string;
  apartment: string;
  extraNote: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  stockDeducted: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: DeliveryAddress;
  senderBank: string;
  senderAccountName: string;
  transferMemo: string;
  transferNote: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  promoCode: string;
  totalAmount: number;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
}

export interface BulkOrder {
  id: string;
  orderNumber: string;
  userId: string;
  status: BulkOrderStatus;
  occasion: BulkOccasion;
  organizationName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  targetDate: string;
  designNotes: string;
  designLink: string;
  address: DeliveryAddress;
  paymentMode: BulkPaymentMode;
  senderBank: string;
  senderAccountName: string;
  transferMemo: string;
  items: BulkOrderItemSnapshot[];
  totalPieces: number;
  volumeDiscountPercent: number;
  subtotal: number;
  discountAmount: number;
  promoCode: string;
  totalAmount: number;
  depositAmount: number;
  adminNote: string;
  progressImages?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
}

export interface OrderTrackingSnapshot {
  phoneKey?: string;
  orderNumber: string;
  orderId: string;
  status: BulkOrderStatus;
  occasion: BulkOccasion;
  organizationName: string;
  totalPieces: number;
  totalAmount: number;
  targetDate: string;
  itemsSummary: string[];
  adminNote: string;
  progressImages?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtMs?: number;
}

export interface SizeSheet {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  category: string;
  imageUrl: string;
  baseUnitPrice: number;
  priceTiers?: ProductPriceTier[];
  title: string;
  color: string;
  customization: string;
  sizes: string[];
  active: boolean;
  ownerUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SizeSheetEntry {
  id: string;
  sheetId: string;
  memberName: string;
  size: string;
  quantity: number;
  note: string;
  createdAt?: unknown;
}

export interface PromoCode {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal?: number;
  active: boolean;
}

export type FontStyleKey = 'sans' | 'display' | 'mono';

export interface VisualStyleOverride {
  fontFamily?: FontStyleKey;
  fontSize?: number;
  color?: string;
  offsetX?: number;
  offsetY?: number;
}

export interface CustomTextBlock {
  id: string;
  view: 'home' | 'collection' | 'made' | 'sizing';
  text: string;
  x: number;
  y: number;
  fontFamily: FontStyleKey;
  fontSize: number;
  color?: string;
}

export interface PastWork {
  id: string;
  title: string;
  clientName: string;
  occasion: BulkOccasion;
  garmentSummary: string;
  customizationMethod: string;
  quantityProduced: number;
  yearLabel: string;
  description: string;
  imageUrl: string;
  galleryImages: string[];
  baseProductId: string;
  featured: boolean;
  active: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreConfig {
  bankName: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  transferInstructions: string;
  currency: string;
  shippingFee: number;
  freeShippingThreshold: number;
  instagramUrl: string;
  contactPhone: string;
  contactEmail: string;
  logoUrl?: string;
  wordmarkUrl?: string;
  faviconUrl?: string;
  categories: string[];
  promoCodes: PromoCode[];
  sizeCharts: Record<SizeChartMode, SizeChartRow[]>;
  copy: Record<string, string>;
  visualStyles: Record<string, VisualStyleOverride>;
  customBlocks: CustomTextBlock[];
  bulkDiscountTiers?: BulkPriceTier[];
  depositPercent?: number;
  defaultMoq?: number;
  leadTimeText?: string;
  updatedAt?: unknown;
}

export interface AdminUser {
  uid: string;
  email: string;
  role: 'admin' | 'owner';
  addedBy: string;
  createdAt?: unknown;
}

export interface AdminEmailInvite {
  id: string;
  email: string;
  role: 'admin' | 'owner';
  addedBy: string;
  createdAt?: unknown;
}

export interface EditableCopyMeta {
  key: string;
  section: string;
  label: string;
  multiline?: boolean;
}

export interface LastDeletedTextMemory {
  kind: 'copy' | 'customBlock';
  key?: string;
  text: string;
  style?: VisualStyleOverride;
  block?: CustomTextBlock;
}
