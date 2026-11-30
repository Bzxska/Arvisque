export type StorefrontView = 'home' | 'collection' | 'sizing' | 'admin';

export type OrderStatus =
  | 'pending_verification'
  | 'verified'
  | 'shipped'
  | 'cancelled';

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
  view: 'home' | 'collection' | 'sizing';
  text: string;
  x: number;
  y: number;
  fontFamily: FontStyleKey;
  fontSize: number;
  color?: string;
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
  categories: string[];
  promoCodes: PromoCode[];
  sizeCharts: Record<SizeChartMode, SizeChartRow[]>;
  copy: Record<string, string>;
  visualStyles: Record<string, VisualStyleOverride>;
  customBlocks: CustomTextBlock[];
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
