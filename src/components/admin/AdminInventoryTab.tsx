import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Database,
  Edit3,
  Eraser,
  Grid,
  Image as ImageIcon,
  List,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createOrUpdateProduct,
  deleteProductById,
  saveStoreConfig,
  seedSampleCatalog,
  updateProductStockInline,
} from '../../lib/firestoreService';
import {
  compressImageFile,
  removeImageBackgroundClientSide,
} from '../../utils/imageProcessing';
import {
  computeBulkUnitPrice,
  computeTotalStock,
  formatMnt,
  generateSku,
  getLowestBulkUnitPrice,
  getStockStatus,
  isNoSizeKey,
  isNoSizeProduct,
  NO_SIZE_KEY,
} from '../../utils/storeLogic';
import {
  DEFAULT_BULK_TIERS,
  DEFAULT_CUSTOMIZATION_OPTIONS,
  DEFAULT_GARMENT_COLORS,
} from '../../data/defaults';
import { BackgroundRemoverModal } from './BackgroundRemoverModal';
import type {
  CustomSizeChart,
  Product,
  ProductPriceTier,
  SizeChartRow,
  StoreConfig,
} from '../../types/store';

interface ProductFormState {
  id: string;
  isNew: boolean;
  sku: string;
  name: string;
  category: string;
  price: number;
  featured: boolean;
  displayOrder: number;
  active: boolean;
  dropTag: string;
  fabricSpec: string;
  description: string;
  sizes: string[];
  sizeStock: Record<string, number>;
  imageUrl: string;
  galleryImages: string[];
  useCustomChart: boolean;
  customChartMode: 'tops' | 'bottoms' | 'accessories';
  customChartRows: SizeChartRow[];
  minOrderQty: number;
  priceTiers: ProductPriceTier[];
  availableColorsText: string;
  customizationOptionsText: string;
}

function buildDefaultProductPriceTiers(basePrice: number): ProductPriceTier[] {
  return DEFAULT_BULK_TIERS.map((t) => ({
    minQty: t.minQty,
    unitPrice: computeBulkUnitPrice(basePrice, t.discountPercent),
    label: t.label,
  }));
}

function createEmptyProductForm(
  defaultCategory: string,
  nextOrder: number,
  defaultMoq = 15
): ProductFormState {
  return {
    id: `arvisque-${Date.now()}`,
    isNew: true,
    sku: generateSku(defaultCategory, 'NEW'),
    name: '',
    category: defaultCategory || 'Малгайтай цамц',
    price: 120000,
    featured: false,
    displayOrder: nextOrder,
    active: true,
    dropTag: '',
    fabricSpec: '',
    description: '',
    sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL'],
    sizeStock: { XS: 25, S: 50, M: 80, L: 80, XL: 50, '2XL': 25 },
    imageUrl: '',
    galleryImages: [],
    useCustomChart: false,
    customChartMode: 'tops',
    customChartRows: [
      { size: 'S', minHeight: 160, maxHeight: 170, minWeight: 50, maxWeight: 62, chest: 58, shoulder: 54, length: 66, sleeve: 58 },
      { size: 'M', minHeight: 170, maxHeight: 178, minWeight: 61, maxWeight: 74, chest: 61, shoulder: 57, length: 69, sleeve: 60 },
      { size: 'L', minHeight: 177, maxHeight: 186, minWeight: 73, maxWeight: 88, chest: 64, shoulder: 60, length: 72, sleeve: 62 },
    ],
    minOrderQty: defaultMoq,
    priceTiers: buildDefaultProductPriceTiers(120000),
    availableColorsText: DEFAULT_GARMENT_COLORS.join(', '),
    customizationOptionsText: DEFAULT_CUSTOMIZATION_OPTIONS.join('\n'),
  };
}

export function AdminInventoryTab({
  firestoreProducts,
  storeConfig,
  showToast,
  externalSearch,
}: {
  firestoreProducts: Product[];
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
  externalSearch?: string;
}) {
  const [viewMode, setViewMode] = useState<'list' | 'matrix'>('list');
  const [search, setSearch] = useState(externalSearch || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [seeding, setSeeding] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  React.useEffect(() => {
    if (externalSearch !== undefined && externalSearch !== '') {
      setSearch(externalSearch);
    }
  }, [externalSearch]);

  // Category manager state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [renamingIdx, setRenamingIdx] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Inline matrix draft edits
  const [matrixEdits, setMatrixEdits] = useState<Record<string, Record<string, number>>>({});
  const [savingMatrixId, setSavingMatrixId] = useState<string | null>(null);

  // Product editor modal/panel state
  const [editingForm, setEditingForm] = useState<ProductFormState | null>(null);
  const [newSizeLabel, setNewSizeLabel] = useState('');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [processingBgTarget, setProcessingBgTarget] = useState<string | null>(null);
  const [bgStudioTarget, setBgStudioTarget] = useState<{
    target: 'primary' | number;
    src: string;
  } | null>(null);
  const [previousImagesUndo, setPreviousImagesUndo] = useState<Record<string, string>>({});
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return firestoreProducts.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      const st = getStockStatus(p.totalStock);
      if (stockFilter === 'low' && st !== 'low_stock') return false;
      if (stockFilter === 'out' && st !== 'out_of_stock') return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [firestoreProducts, search, categoryFilter, stockFilter]);

  const allMatrixSizes = useMemo(() => {
    const set = new Set<string>(['S', 'M', 'L', 'XL']);
    for (const p of firestoreProducts) {
      for (const s of p.sizes) set.add(s);
    }
    return Array.from(set);
  }, [firestoreProducts]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedSampleCatalog();
      showToast('Жишээ 5 бөөний суурь загвар болон тохиргоог Firestore-д амжилттай үүсгэлээ!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Жишээ өгөгдөл үүсгэхэд алдаа гарлаа.');
    } finally {
      setSeeding(false);
    }
  };

  // --- Category Manager Handlers ---
  const saveCategories = async (nextCategories: string[]) => {
    try {
      await saveStoreConfig({ ...storeConfig, categories: nextCategories });
      showToast('Ангиллын жагсаалтыг шинэчиллээ.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ангилал хадгалахад алдаа гарлаа.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) return;
    if (storeConfig.categories.includes(clean)) {
      showToast('Энэ ангилал аль хэдийн байна.');
      return;
    }
    await saveCategories([...storeConfig.categories, clean]);
    setNewCategoryName('');
  };

  const handleMoveCategory = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= storeConfig.categories.length) return;
    const copy = [...storeConfig.categories];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    await saveCategories(copy);
  };

  const handleDeleteCategory = async (idx: number) => {
    const copy = storeConfig.categories.filter((_, i) => i !== idx);
    await saveCategories(copy);
  };

  const handleConfirmRename = async (idx: number) => {
    const clean = renameValue.trim();
    if (!clean) return;
    const copy = [...storeConfig.categories];
    copy[idx] = clean;
    setRenamingIdx(null);
    await saveCategories(copy);
  };

  // --- Matrix Inline Stock Save ---
  const handleSaveMatrixRow = async (product: Product) => {
    const draft = matrixEdits[product.id];
    if (!draft) return;
    setSavingMatrixId(product.id);
    try {
      await updateProductStockInline(product, draft);
      setMatrixEdits((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      showToast(`${product.name} үлдэгдлийг шинэчиллээ.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Үлдэгдэл хадгалахад алдаа гарлаа.');
    } finally {
      setSavingMatrixId(null);
    }
  };

  // --- Product Form Open / Save ---
  const openEditProduct = (p: Product) => {
    setPreviousImagesUndo({});
    setEditingForm({
      id: p.id,
      isNew: false,
      sku: p.sku,
      name: p.name,
      category: p.category,
      price: p.price,
      featured: p.featured,
      displayOrder: p.displayOrder,
      active: p.active,
      dropTag: p.dropTag || '',
      fabricSpec: p.fabricSpec,
      description: p.description,
      sizes: [...p.sizes],
      sizeStock: { ...p.sizeStock },
      imageUrl: p.imageUrl,
      galleryImages: [...(p.galleryImages || [])],
      useCustomChart: Boolean(p.customSizeChart && p.customSizeChart.rows.length > 0),
      customChartMode: p.customSizeChart?.mode || 'tops',
      customChartRows: p.customSizeChart?.rows?.length
        ? p.customSizeChart.rows.map((r) => ({ ...r }))
        : [
            { size: 'S', minHeight: 160, maxHeight: 170, minWeight: 50, maxWeight: 62, chest: 58, shoulder: 54, length: 66, sleeve: 58 },
            { size: 'M', minHeight: 170, maxHeight: 178, minWeight: 61, maxWeight: 74, chest: 61, shoulder: 57, length: 69, sleeve: 60 },
          ],
      minOrderQty: p.minOrderQty ?? storeConfig.defaultMoq ?? 15,
      priceTiers:
        p.priceTiers && p.priceTiers.length > 0
          ? p.priceTiers.map((t) => ({ ...t }))
          : buildDefaultProductPriceTiers(p.price),
      availableColorsText: (p.availableColors?.length
        ? p.availableColors
        : DEFAULT_GARMENT_COLORS
      ).join(', '),
      customizationOptionsText: (p.customizationOptions?.length
        ? p.customizationOptions
        : DEFAULT_CUSTOMIZATION_OPTIONS
      ).join('\n'),
    });
  };

  const handleImageFileUpload = async (
    file: File,
    target: 'primary' | 'gallery'
  ) => {
    if (!editingForm) return;
    try {
      const compressed = await compressImageFile(file);
      if (target === 'primary') {
        setEditingForm({ ...editingForm, imageUrl: compressed });
      } else {
        if (editingForm.galleryImages.length >= 4) {
          showToast('Нэмэлт зураг хамгийн ихдээ 4 ширхэг байна.');
          return;
        }
        setEditingForm({
          ...editingForm,
          galleryImages: [...editingForm.galleryImages, compressed],
        });
      }
      showToast('Зургийг оновчтой хэмжээгээр шахаж орууллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Зураг оруулахад алдаа гарлаа.');
    }
  };

  const handleRemoveBg = async (target: 'primary' | number) => {
    if (!editingForm) return;
    const key = target === 'primary' ? 'primary' : `gallery-${target}`;
    const src =
      target === 'primary'
        ? editingForm.imageUrl
        : editingForm.galleryImages[target];
    if (!src) return;
    setProcessingBgTarget(key);
    try {
      const transparentPng = await removeImageBackgroundClientSide(src);
      setPreviousImagesUndo((prev) => ({ ...prev, [key]: src }));
      if (target === 'primary') {
        setEditingForm({ ...editingForm, imageUrl: transparentPng });
      } else {
        const nextGallery = [...editingForm.galleryImages];
        nextGallery[target] = transparentPng;
        setEditingForm({ ...editingForm, galleryImages: nextGallery });
      }
      showToast('Дэвсгэрийг арилгалаа. Хэрэв буцаах бол "Буцаах" товчийг дарна уу.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Дэвсгэр арилгахад алдаа гарлаа.');
    } finally {
      setProcessingBgTarget(null);
    }
  };

  const handleUndoBg = (target: 'primary' | number) => {
    if (!editingForm) return;
    const key = target === 'primary' ? 'primary' : `gallery-${target}`;
    const prevSrc = previousImagesUndo[key];
    if (!prevSrc) return;
    if (target === 'primary') {
      setEditingForm({ ...editingForm, imageUrl: prevSrc });
    } else {
      const nextGallery = [...editingForm.galleryImages];
      nextGallery[target] = prevSrc;
      setEditingForm({ ...editingForm, galleryImages: nextGallery });
    }
    setPreviousImagesUndo((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleApplyBgStudioCutout = (cutoutDataUrl: string) => {
    if (!editingForm || !bgStudioTarget) return;
    const key =
      bgStudioTarget.target === 'primary' ? 'primary' : `gallery-${bgStudioTarget.target}`;
    setPreviousImagesUndo((prev) => ({ ...prev, [key]: bgStudioTarget.src }));
    if (bgStudioTarget.target === 'primary') {
      setEditingForm({ ...editingForm, imageUrl: cutoutDataUrl });
    } else {
      const nextGallery = [...editingForm.galleryImages];
      nextGallery[bgStudioTarget.target] = cutoutDataUrl;
      setEditingForm({ ...editingForm, galleryImages: nextGallery });
    }
    setBgStudioTarget(null);
    showToast('Дэвсгэрийг арилгаж хадгаллаа. Хэрэв буцаах бол "Буцаах" товчийг дарна уу.');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    if (!editingForm.name.trim()) {
      showToast('Бүтээгдэхүүний нэрийг оруулна уу.');
      return;
    }
    if (editingForm.sizes.length === 0) {
      showToast('Хэмжээ эсвэл хэмжээгүй үлдэгдэл оруулна уу.');
      return;
    }

    setSavingProduct(true);
    try {
      const customChart: CustomSizeChart | null = editingForm.useCustomChart
        ? {
            mode: editingForm.customChartMode,
            rows: editingForm.customChartRows,
          }
        : null;
      const totalStock = computeTotalStock(editingForm.sizes, editingForm.sizeStock);
      const parsedColors = editingForm.availableColorsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 20);
      const parsedCustomizations = editingForm.customizationOptionsText
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 12);

      await createOrUpdateProduct(
        {
          id: editingForm.id,
          sku: editingForm.sku.trim() || generateSku(editingForm.category, editingForm.name),
          name: editingForm.name.trim(),
          category: editingForm.category,
          price: Math.max(0, Number(editingForm.price) || 0),
          featured: editingForm.featured,
          displayOrder: Number(editingForm.displayOrder) || 0,
          active: editingForm.active,
          dropTag: editingForm.dropTag.trim(),
          fabricSpec: editingForm.fabricSpec.trim(),
          description: editingForm.description.trim(),
          sizes: editingForm.sizes,
          sizeStock: editingForm.sizeStock,
          totalStock,
          imageUrl: editingForm.imageUrl.trim(),
          galleryImages: editingForm.galleryImages.filter(Boolean).slice(0, 4),
          customSizeChart: customChart,
          minOrderQty: Math.max(1, Math.floor(Number(editingForm.minOrderQty) || 15)),
          priceTiers: editingForm.priceTiers
            .filter((t) => Number.isFinite(t.minQty) && t.minQty >= 1 && Number.isFinite(t.unitPrice) && t.unitPrice >= 0)
            .map((t) => ({
              minQty: Math.max(1, Math.floor(Number(t.minQty))),
              unitPrice: Math.max(0, Math.round(Number(t.unitPrice))),
              label: (t.label || '').trim() || `${Math.max(1, Math.floor(Number(t.minQty)))}+ ш`,
            }))
            .sort((a, b) => a.minQty - b.minQty)
            .slice(0, 10),
          availableColors: parsedColors.length > 0 ? parsedColors : [...DEFAULT_GARMENT_COLORS],
          customizationOptions:
            parsedCustomizations.length > 0
              ? parsedCustomizations
              : [...DEFAULT_CUSTOMIZATION_OPTIONS],
        },
        editingForm.isNew
      );
      showToast(
        editingForm.isNew
          ? 'Шинэ бүтээгдэхүүн нэмэгдлээ.'
          : 'Бүтээгдэхүүний мэдээллийг шинэчиллээ.'
      );
      setEditingForm(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Бүтээгдэхүүн хадгалахад алдаа гарлаа.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductById(productId);
      setConfirmDeleteProdId(null);
      showToast('Бүтээгдэхүүнийг устгалаа (өмнөх захиалгын түүх хадгалагдсан).');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    }
  };

  const handleQuickToggleProduct = async (
    product: Product,
    patch: Partial<Pick<Product, 'active' | 'featured'>>
  ) => {
    setTogglingId(product.id);
    try {
      await createOrUpdateProduct({ ...product, ...patch }, false);
      if (patch.active !== undefined) {
        showToast(
          patch.active
            ? `${product.name} дэлгүүрт идэвхжлээ.`
            : `${product.name} түр нуугдлаа.`
        );
      } else if (patch.featured !== undefined) {
        showToast(
          patch.featured
            ? `${product.name} онцлох загвар боллоо.`
            : `${product.name} онцлохоос хасагдлаа.`
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Төлөв шинэчлэхэд алдаа гарлаа.');
    } finally {
      setTogglingId(null);
    }
  };

  const activeCount = firestoreProducts.filter((p) => p.active).length;
  const featuredCount = firestoreProducts.filter((p) => p.featured).length;

  return (
    <div className="space-y-5">
      {/* Quick Catalog Overview Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#111319]/92 border border-[#272A34] px-4 py-3">
          <p className="text-[11px] text-[#A1A6B3]">Нийт загвар</p>
          <p className="font-mono text-xl font-bold text-[#F3F4F6] tabular-nums mt-0.5">
            {firestoreProducts.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#111319]/92 border border-[#272A34] px-4 py-3">
          <p className="text-[11px] text-[#A1A6B3]">Дэлгүүрт идэвхтэй</p>
          <p className="font-mono text-xl font-bold text-emerald-400 tabular-nums mt-0.5">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl bg-[#111319]/92 border border-[#272A34] px-4 py-3">
          <p className="text-[11px] text-[#A1A6B3]">Нүүрэнд онцлох</p>
          <p className="font-mono text-xl font-bold text-[#38BDF8] tabular-nums mt-0.5">
            {featuredCount}
          </p>
        </div>
        <div className="rounded-xl bg-[#111319]/92 border border-[#272A34] px-4 py-3">
          <p className="text-[11px] text-[#A1A6B3]">Нийт ангилал</p>
          <p className="font-mono text-xl font-bold text-[#F3F4F6] tabular-nums mt-0.5">
            {storeConfig.categories.length}
          </p>
        </div>
      </div>
      {/* Empty Database One-Click Seeding Banner */}
      {firestoreProducts.length === 0 && (
        <div className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#F3F4F6]">
              Firestore бүтээгдэхүүний сан одоогоор хоосон байна
            </p>
            <p className="text-xs text-[#A1A6B3]">
              Нэг товчоор ARVISQUE-ийн 5 бөөний суурь загвар болон анхдагч тохиргоог өгөгдлийн санд үүсгэж эхэлнэ үү.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Database className="w-4 h-4" />
            <span>{seeding ? 'Үүсгэж байна...' : 'Суурь загварын сан үүсгэх (5 загвар)'}</span>
          </button>
        </div>
      )}

      {/* Unified Toolbar */}
      <div className="rounded-2xl bg-[#111319]/92 backdrop-blur-md border border-[#272A34] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] sm:w-64 sm:flex-none">
            <Search className="w-4 h-4 text-[#A1A6B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Нэр, SKU хайх..."
              className="w-full rounded-lg bg-[#090A0E] border border-[#272A34] pl-9 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#2E90FA]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Ангиллаар шүүх"
            className="rounded-lg bg-[#090A0E] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
          >
            <option value="all">Бүх ангилал</option>
            {storeConfig.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'all' | 'low' | 'out')}
            aria-label="Үлдэгдлээр шүүх"
            className="rounded-lg bg-[#090A0E] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
          >
            <option value="all">Бүх үлдэгдэл</option>
            <option value="low">Цөөн үлдсэн (1–5)</option>
            <option value="out">Дууссан (0)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl bg-[#090A0E] border border-[#272A34] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-lg inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#2E90FA] text-white font-semibold'
                  : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Жагсаалт</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`rounded-lg inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                viewMode === 'matrix'
                  ? 'bg-[#2E90FA] text-white font-semibold'
                  : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Хэмжээний матриц</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setEditingForm(
                createEmptyProductForm(
                  storeConfig.categories[0] || 'Малгайтай цамц',
                  firestoreProducts.length + 1,
                  storeConfig.defaultMoq ?? 15
                )
              )
            }
            className="rounded-lg inline-flex items-center gap-1.5 px-4 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Шинэ загвар нэмэх</span>
          </button>
        </div>
      </div>

      {/* Product List OR Size-Stock Matrix */}
      {viewMode === 'list' ? (
        <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] overflow-x-auto">
          {filteredProducts.length === 0 ? (
            <div className="py-16 px-6 text-center text-xs text-[#A1A6B3]">
              Шүүлтүүрт тохирох бүтээгдэхүүн олдсонгүй.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#272A34] bg-[#090A0E]/60 text-[#A1A6B3] font-mono uppercase text-[11px]">
                  <th className="py-3 px-5">Бүтээгдэхүүн</th>
                  <th className="py-3 px-4">Ангилал</th>
                  <th className="py-3 px-4 text-right">Суурь / Бөөний үнэ</th>
                  <th className="py-3 px-3 text-right">Доод тоо</th>
                  <th className="py-3 px-4">Хэмжээ ба Өнгө</th>
                  <th className="py-3 px-4">Төлөв</th>
                  <th className="py-3 px-5 text-right">Үйлдэл</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#272A34]">
                {filteredProducts.map((p) => {
                  const tiers = storeConfig.bulkDiscountTiers?.length
                    ? storeConfig.bulkDiscountTiers
                    : DEFAULT_BULK_TIERS;
                  const lowestBulk = getLowestBulkUnitPrice(p.price, tiers, p.priceTiers);
                  const moq = p.minOrderQty ?? storeConfig.defaultMoq ?? 15;
                  return (
                  <tr key={p.id} className="hover:bg-[#090A0E]/45 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3.5">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-12 object-cover bg-[#090A0E] border border-[#272A34] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-12 bg-[#090A0E] border border-[#272A34] flex items-center justify-center text-[10px] font-mono text-[#A1A6B3] shrink-0">
                            IMG
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[#F3F4F6] font-medium text-sm truncate max-w-[260px]">
                            {p.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#A1A6B3] mt-0.5">
                            {p.sku} · #{p.displayOrder}
                            {p.featured && (
                              <span className="ml-1.5 text-[#38BDF8]">· Онцлох</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#A1A6B3] whitespace-nowrap">{p.category}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <p className="text-[#F3F4F6]">{formatMnt(p.price, storeConfig.currency)}</p>
                      <p className="text-[11px] text-[#38BDF8]">
                        100+ ш: {formatMnt(lowestBulk, storeConfig.currency)}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#F3F4F6] tabular-nums whitespace-nowrap">
                      {moq}+ ш
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        {p.sizes.map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center px-1.5 py-0.5 border border-[#272A34] bg-[#090A0E] font-mono text-[11px] text-[#F3F4F6]"
                          >
                            {isNoSizeKey(s) ? 'Стандарт' : s}
                          </span>
                        ))}
                      </div>
                      {p.availableColors && p.availableColors.length > 0 && (
                        <p className="text-[10px] text-[#A1A6B3] mt-1 truncate max-w-[200px]">
                          {p.availableColors.length} өнгө · {p.customizationOptions?.length || 0} хэвлэлт
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={togglingId === p.id}
                          onClick={() => handleQuickToggleProduct(p, { active: !p.active })}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                            p.active
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                              : 'border-[#272A34] bg-[#090A0E] text-[#A1A6B3] hover:text-[#F3F4F6]'
                          }`}
                        >
                          {p.active ? 'Идэвхтэй' : 'Нуусан'}
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === p.id}
                          title={p.featured ? 'Онцлохоос хасах' : 'Нүүрэнд онцлох'}
                          aria-label={p.featured ? 'Онцлохоос хасах' : 'Нүүрэнд онцлох'}
                          onClick={() => handleQuickToggleProduct(p, { featured: !p.featured })}
                          className={`rounded-md p-1.5 border transition-colors cursor-pointer ${
                            p.featured
                              ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                              : 'border-[#272A34] bg-[#090A0E] text-[#A1A6B3]/60 hover:text-[#F3F4F6]'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${p.featured ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          className="rounded-lg inline-flex items-center gap-1 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Засах</span>
                        </button>
                        {confirmDeleteProdId === p.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="rounded-lg px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-semibold cursor-pointer"
                          >
                            Устгах?
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`${p.name} устгах`}
                            onClick={() => setConfirmDeleteProdId(p.id)}
                            className="rounded-lg p-1.5 text-[#A1A6B3] hover:text-red-400 border border-[#272A34] bg-[#090A0E] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        /* Inline Size-Stock Matrix View */
        <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#272A34] bg-[#090A0E]/60 text-[#A1A6B3] font-mono uppercase text-[11px]">
                <th className="py-3 px-5">Бүтээгдэхүүн</th>
                {allMatrixSizes.map((s) => (
                  <th key={s} className="py-3 px-2 text-center">
                    {isNoSizeKey(s) ? 'Хэмжээгүй' : s}
                  </th>
                ))}
                <th className="py-3 px-3 text-right">Нийт</th>
                <th className="py-3 px-5 text-right">Хадгалах</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
              {filteredProducts.map((p) => {
                const draftStock = matrixEdits[p.id] || p.sizeStock;
                const isDirty = Boolean(matrixEdits[p.id]);
                const total = computeTotalStock(p.sizes, draftStock);
                return (
                  <tr key={p.id} className="hover:bg-[#090A0E]/40">
                    <td className="py-3.5 px-5 font-sans">
                      <p className="text-[#F3F4F6] font-medium">{p.name}</p>
                      <p className="font-mono text-[11px] text-[#A1A6B3]">{p.sku}</p>
                    </td>
                    {allMatrixSizes.map((s) => {
                      const hasSize = p.sizes.includes(s);
                      return (
                        <td key={s} className="py-2.5 px-2 text-center">
                          {hasSize ? (
                            <input
                              type="number"
                              min={0}
                              value={draftStock[s] ?? 0}
                              onChange={(e) => {
                                const val = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                setMatrixEdits((prev) => ({
                                  ...prev,
                                  [p.id]: { ...(prev[p.id] || p.sizeStock), [s]: val },
                                }));
                              }}
                              className="w-16 bg-[#090A0E] border border-[#272A34] px-2 py-1 text-center text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
                            />
                          ) : (
                            <span className="text-[#A1A6B3]/50">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-3.5 px-3 text-right font-semibold text-[#F3F4F6]">{total}</td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={!isDirty || savingMatrixId === p.id}
                        onClick={() => handleSaveMatrixRow(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2E90FA] hover:bg-[#38BDF8] disabled:bg-[#272A34] disabled:text-[#A1A6B3] text-white font-sans font-semibold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingMatrixId === p.id ? '...' : 'Хадгалах'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Category Manager */}
      <section className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#272A34] pb-4">
          <div>
            <h3 className="text-sm font-semibold text-[#F3F4F6]">Ангиллын удирдлага</h3>
            <p className="text-xs text-[#A1A6B3] mt-0.5">
              Шинэ ангилал нэмэх, нэр солих, дараалал өөрчлөх эсвэл устгах (өмнөх борлуулалтын түүхэд нөлөөлөхгүй)
            </p>
          </div>

          <form onSubmit={handleAddCategory} className="flex gap-2 w-full sm:w-auto sm:min-w-[300px]">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Шинэ ангиллын нэр..."
              className="flex-1 rounded-lg bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
            <button
              type="submit"
              className="rounded-lg inline-flex items-center gap-1.5 px-4 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Нэмэх</span>
            </button>
          </form>
        </div>

        <div className="rounded-xl overflow-hidden divide-y divide-[#272A34] border border-[#272A34] bg-[#090A0E]/50">
          {storeConfig.categories.map((cat, idx) => (
            <div
              key={`${cat}-${idx}`}
              className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
            >
              {renamingIdx === idx ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    className="bg-[#090A0E] border border-[#2E90FA] px-2.5 py-1.5 text-[#F3F4F6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleConfirmRename(idx)}
                    className="px-3 py-1.5 bg-[#F3F4F6] text-[#090A0E] font-semibold cursor-pointer"
                  >
                    Хадгалах
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenamingIdx(null)}
                    className="px-2 py-1 text-[#A1A6B3] cursor-pointer"
                  >
                    Болих
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] text-[#A1A6B3]/60 tabular-nums w-5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[#F3F4F6] font-medium">{cat}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Дээш зөөх"
                  disabled={idx === 0}
                  onClick={() => handleMoveCategory(idx, -1)}
                  className="p-1.5 text-[#A1A6B3] hover:text-[#F3F4F6] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Доош зөөх"
                  disabled={idx === storeConfig.categories.length - 1}
                  onClick={() => handleMoveCategory(idx, 1)}
                  className="p-1.5 text-[#A1A6B3] hover:text-[#F3F4F6] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenamingIdx(idx);
                    setRenameValue(cat);
                  }}
                  className="px-2.5 py-1 border border-[#272A34] bg-[#111319] text-[#A1A6B3] hover:text-[#F3F4F6] hover:border-[#2E90FA] cursor-pointer"
                >
                  Нэр засах
                </button>
                <button
                  type="button"
                  aria-label={`${cat} устгах`}
                  onClick={() => handleDeleteCategory(idx)}
                  className="p-1.5 text-[#A1A6B3] hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Product Create/Edit Modal */}
      {editingForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Бүтээгдэхүүн засах"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090A0E]/85 backdrop-blur-sm overflow-y-auto"
          onClick={() => setEditingForm(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-[#111319] border border-[#272A34] max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#272A34] pb-4">
              <h3 className="font-display text-xl font-semibold text-[#F4F4F6]">
                {editingForm.isNew ? 'Шинэ бүтээгдэхүүн нэмэх' : 'Бүтээгдэхүүн засах'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Basic Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Бүтээгдэхүүний нэр *</label>
                <input
                  type="text"
                  required
                  value={editingForm.name}
                  onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })}
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#A1A1AA] mb-1.5">SKU код</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={editingForm.sku}
                    onChange={(e) => setEditingForm({ ...editingForm, sku: e.target.value })}
                    className="flex-1 bg-[#090A0E] border border-[#272A34] px-3.5 py-2 font-mono text-[#F4F4F6]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditingForm({
                        ...editingForm,
                        sku: generateSku(editingForm.category, editingForm.name),
                      })
                    }
                    className="px-3 border border-[#272A34] bg-[#090A0E] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
                  >
                    Авто
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Ангилал</label>
                <select
                  value={editingForm.category}
                  onChange={(e) => setEditingForm({ ...editingForm, category: e.target.value })}
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                >
                  {storeConfig.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#A1A1AA] mb-1.5">Үнэ (₮) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingForm.price}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, price: Number(e.target.value) || 0 })
                    }
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 font-mono text-[#F4F4F6]"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1.5">Эрэмбэ</label>
                  <input
                    type="number"
                    value={editingForm.displayOrder}
                    onChange={(e) =>
                      setEditingForm({
                        ...editingForm,
                        displayOrder: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 font-mono text-[#F4F4F6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Drop шошго (Заавал биш)</label>
                <input
                  type="text"
                  value={editingForm.dropTag}
                  onChange={(e) => setEditingForm({ ...editingForm, dropTag: e.target.value })}
                  placeholder="Жишээ: DROP 01"
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Материалын үзүүлэлт</label>
                <input
                  type="text"
                  value={editingForm.fabricSpec}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, fabricSpec: e.target.value })
                  }
                  placeholder="100% Хөвөн · 480 GSM"
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-[#F4F4F6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingForm.active}
                  onChange={(e) => setEditingForm({ ...editingForm, active: e.target.checked })}
                  className="accent-[#F4F4F6]"
                />
                <span>Дэлгүүрт идэвхтэй харагдах</span>
              </label>
              <label className="inline-flex items-center gap-2 text-[#F4F4F6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingForm.featured}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, featured: e.target.checked })
                  }
                  className="accent-[#F4F4F6]"
                />
                <span>Нүүр хуудсанд онцлох</span>
              </label>
            </div>

            <div>
              <label className="block text-[#A1A1AA] mb-1.5">Дэлгэрэнгүй тайлбар</label>
              <textarea
                rows={3}
                value={editingForm.description}
                onChange={(e) =>
                  setEditingForm({ ...editingForm, description: e.target.value })
                }
                className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
              />
            </div>

            {/* Bulk Ordering Specs: MOQ, Colors, Customization Methods */}
            <div className="space-y-4 border-t border-[#272A34] pt-5">
              <p className="font-semibold text-[#F4F4F6]">
                Бөөний захиалгын нөхцөл (MOQ, Өнгө, Хэвлэлт/Хатгамал)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[#A1A1AA] mb-1.5">
                    Доод захиалгын тоо (MOQ, ширхэг)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={editingForm.minOrderQty}
                    onChange={(e) =>
                      setEditingForm({
                        ...editingForm,
                        minOrderQty: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 font-mono text-[#F4F4F6]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#A1A1AA] mb-1.5">
                    Боломжит өнгөнүүд (таслалаар тусгаарлана)
                  </label>
                  <input
                    type="text"
                    value={editingForm.availableColorsText}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, availableColorsText: e.target.value })
                    }
                    placeholder="Хар, Цагаан, Саарал, Хөх, Ойн ногоон"
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                  />
                </div>
              </div>
              {/* Per-Product Quantity Price Tiers */}
              <div className="space-y-2.5 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[#F4F4F6] font-medium">
                    Тоо ширхгийн үнийн сонголтууд (1 ширхгийн үнэ, ₮)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingForm({
                        ...editingForm,
                        priceTiers: buildDefaultProductPriceTiers(editingForm.price),
                      })
                    }
                    className="px-2.5 py-1 border border-[#272A34] bg-[#090A0E] hover:border-[#38BDF8] text-[11px] text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
                  >
                    Суурь үнээс автоматаар бодох
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {editingForm.priceTiers.map((tier, idx) => (
                    <div
                      key={idx}
                      className="bg-[#090A0E] border border-[#272A34] p-2.5 grid grid-cols-12 gap-2 items-end"
                    >
                      <div className="col-span-3">
                        <span className="block text-[10px] text-[#A1A6B3] mb-1">Доод ш</span>
                        <input
                          type="number"
                          min={1}
                          value={tier.minQty}
                          onChange={(e) => {
                            const next = [...editingForm.priceTiers];
                            next[idx] = { ...tier, minQty: Math.max(1, Number(e.target.value) || 1) };
                            setEditingForm({ ...editingForm, priceTiers: next });
                          }}
                          className="w-full bg-[#111319] border border-[#272A34] px-2 py-1.5 font-mono text-[#F4F4F6]"
                        />
                      </div>
                      <div className="col-span-4">
                        <span className="block text-[10px] text-[#A1A6B3] mb-1">Шошго</span>
                        <input
                          type="text"
                          value={tier.label}
                          onChange={(e) => {
                            const next = [...editingForm.priceTiers];
                            next[idx] = { ...tier, label: e.target.value };
                            setEditingForm({ ...editingForm, priceTiers: next });
                          }}
                          className="w-full bg-[#111319] border border-[#272A34] px-2 py-1.5 text-[#F4F4F6]"
                        />
                      </div>
                      <div className="col-span-5">
                        <span className="block text-[10px] text-[#A1A6B3] mb-1">1 ш үнэ (₮)</span>
                        <input
                          type="number"
                          min={0}
                          value={tier.unitPrice}
                          onChange={(e) => {
                            const next = [...editingForm.priceTiers];
                            next[idx] = { ...tier, unitPrice: Math.max(0, Number(e.target.value) || 0) };
                            setEditingForm({ ...editingForm, priceTiers: next });
                          }}
                          className="w-full bg-[#111319] border border-[#272A34] px-2 py-1.5 font-mono text-[#38BDF8]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">
                  Хатгамал / Хэвлэлтийн сонголтууд (мөр бүрт нэг сонголт)
                </label>
                <textarea
                  rows={3}
                  value={editingForm.customizationOptionsText}
                  onChange={(e) =>
                    setEditingForm({
                      ...editingForm,
                      customizationOptionsText: e.target.value,
                    })
                  }
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>
            </div>

            {/* Sizes & Per-Size Stock (Supports Clothing Sizes, Shoe Sizes, OR No-Size Products) */}
            <div className="space-y-3 border-t border-[#272A34] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#F4F4F6]">
                  Хэмжээ ба Үлдэгдэл (Нийт:{' '}
                  {computeTotalStock(editingForm.sizes, editingForm.sizeStock)} ш)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const total = computeTotalStock(editingForm.sizes, editingForm.sizeStock);
                      setEditingForm({
                        ...editingForm,
                        sizes: [NO_SIZE_KEY],
                        sizeStock: { [NO_SIZE_KEY]: total || 10 },
                        useCustomChart: false,
                      });
                    }}
                    className={`px-2.5 py-1 border text-[11px] cursor-pointer ${
                      isNoSizeProduct(editingForm)
                        ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold'
                        : 'border-[#272A34] bg-[#090A0E] text-[#A1A6B3] hover:text-[#F4F4F6]'
                    }`}
                  >
                    Хэмжээгүй (Чихэвч / Аксессуар)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingForm({
                        ...editingForm,
                        sizes: ['S', 'M', 'L', 'XL'],
                        sizeStock: {
                          S: editingForm.sizeStock.S ?? 5,
                          M: editingForm.sizeStock.M ?? 5,
                          L: editingForm.sizeStock.L ?? 5,
                          XL: editingForm.sizeStock.XL ?? 5,
                        },
                      })
                    }
                    className="px-2.5 py-1 border border-[#272A34] bg-[#090A0E] text-[11px] text-[#A1A6B3] hover:text-[#F4F4F6] cursor-pointer"
                  >
                    Хувцас (S–XL)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingForm({
                        ...editingForm,
                        sizes: ['39', '40', '41', '42', '43'],
                        sizeStock: { '39': 2, '40': 3, '41': 4, '42': 3, '43': 2 },
                        useCustomChart: false,
                      })
                    }
                    className="px-2.5 py-1 border border-[#272A34] bg-[#090A0E] text-[11px] text-[#A1A6B3] hover:text-[#F4F4F6] cursor-pointer"
                  >
                    Гутал (39–43)
                  </button>
                </div>
              </div>

              {isNoSizeProduct(editingForm) ? (
                <div className="bg-[#090A0E] border border-[#272A34] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[#F4F4F6] font-medium">
                      Энэ бараа хэмжээний сонголтгүй (Нэг стандарт загвар)
                    </p>
                    <p className="text-[11px] text-[#A1A6B3] mt-0.5">
                      Чихэвч, цүнх, малгай, дагалдах хэрэгсэлд тохиромжтой — дэлгүүрт хэмжээ сонгох хэсэг харагдахгүй.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor="no-size-stock" className="text-[#A1A6B3]">
                      Үлдэгдэл (ш):
                    </label>
                    <input
                      id="no-size-stock"
                      type="number"
                      min={0}
                      value={editingForm.sizeStock[editingForm.sizes[0] || NO_SIZE_KEY] ?? 0}
                      onChange={(e) => {
                        const key = editingForm.sizes[0] || NO_SIZE_KEY;
                        setEditingForm({
                          ...editingForm,
                          sizes: [key],
                          sizeStock: {
                            [key]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                          },
                        });
                      }}
                      className="w-24 bg-[#111319] border border-[#272A34] px-3 py-1.5 text-center font-mono text-[#F4F4F6]"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-end gap-1.5">
                    <input
                      type="text"
                      value={newSizeLabel}
                      onChange={(e) => setNewSizeLabel(e.target.value.toUpperCase())}
                      placeholder="Жишээ: XXL, 44, 58см"
                      className="w-36 bg-[#090A0E] border border-[#272A34] px-2.5 py-1 font-mono text-[#F4F4F6]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const s = newSizeLabel.trim();
                        if (!s || editingForm.sizes.includes(s)) return;
                        setEditingForm({
                          ...editingForm,
                          sizes: [...editingForm.sizes, s],
                          sizeStock: { ...editingForm.sizeStock, [s]: 0 },
                        });
                        setNewSizeLabel('');
                      }}
                      className="px-3 py-1 border border-[#272A34] bg-[#090A0E] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
                    >
                      + Хэмжээ нэмэх
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {editingForm.sizes.map((size) => (
                      <div
                        key={size}
                        className="bg-[#090A0E] border border-[#272A34] p-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="font-mono font-semibold text-[#F4F4F6]">{size}</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={editingForm.sizeStock[size] ?? 0}
                            onChange={(e) =>
                              setEditingForm({
                                ...editingForm,
                                sizeStock: {
                                  ...editingForm.sizeStock,
                                  [size]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                                },
                              })
                            }
                            className="w-14 bg-[#111319] border border-[#272A34] px-1.5 py-1 text-center font-mono text-[#F4F4F6]"
                          />
                          <button
                            type="button"
                            aria-label={`${size} хасах`}
                            onClick={() => {
                              const nextSizes = editingForm.sizes.filter((s) => s !== size);
                              const nextStock = { ...editingForm.sizeStock };
                              delete nextStock[size];
                              setEditingForm({
                                ...editingForm,
                                sizes: nextSizes,
                                sizeStock: nextStock,
                              });
                            }}
                            className="text-[#A1A1AA] hover:text-red-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Primary Photo + Up to 4 Gallery Photos with Upload Compression & Interactive Background Remover */}
            <div className="space-y-4 border-t border-[#272A34] pt-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#F4F4F6] flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#38BDF8]" />
                  <span>Зураг ба Дэвсгэр арилгагч (Үндсэн + 4 нэмэлт зураг)</span>
                </p>
              </div>

              {/* Primary Image */}
              <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-3">
                <div className="flex flex-wrap items-start gap-3.5">
                  {editingForm.imageUrl && (
                    <div
                      className="w-20 h-24 border border-[#272A34] overflow-hidden shrink-0"
                      style={{
                        backgroundImage:
                          'linear-gradient(45deg, #1b1e28 25%, transparent 25%), linear-gradient(-45deg, #1b1e28 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1e28 75%), linear-gradient(-45deg, transparent 75%, #1b1e28 75%)',
                        backgroundSize: '12px 12px',
                        backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
                        backgroundColor: '#111319',
                      }}
                    >
                      <img
                        src={editingForm.imageUrl}
                        alt="Үндсэн зураг"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-[200px] space-y-2.5">
                    <input
                      type="text"
                      value={editingForm.imageUrl}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, imageUrl: e.target.value })
                      }
                      placeholder="Үндсэн зургийн URL эсвэл доороос файл оруулна уу"
                      className="w-full bg-[#111319] border border-[#272A34] px-3 py-1.5 text-[#F4F4F6]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Зураг хуулах / солих</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleImageFileUpload(f, 'primary');
                            e.target.value = '';
                          }}
                        />
                      </label>

                      {editingForm.imageUrl && (
                        <>
                          <button
                            type="button"
                            disabled={processingBgTarget === 'primary'}
                            onClick={() => void handleRemoveBg('primary')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
                          >
                            <Eraser className="w-3.5 h-3.5 text-[#A1A6B3]" />
                            <span>
                              {processingBgTarget === 'primary'
                                ? 'Боловсруулж байна...'
                                : '1 товшилтоор арилгах'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setBgStudioTarget({
                                target: 'primary',
                                src: editingForm.imageUrl,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#2E90FA]/60 bg-[#2E90FA]/15 hover:bg-[#2E90FA]/25 text-[#38BDF8] font-medium cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Дэвсгэр засах студи</span>
                          </button>
                        </>
                      )}

                      {previousImagesUndo.primary && (
                        <button
                          type="button"
                          onClick={() => handleUndoBg('primary')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-amber-500/40 text-amber-300 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Буцаах</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Gallery Images (Max 4) */}
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newGalleryUrl}
                    onChange={(e) => setNewGalleryUrl(e.target.value)}
                    placeholder="Нэмэлт зургийн URL..."
                    className="flex-1 bg-[#090A0E] border border-[#272A34] px-3 py-1.5 text-[#F4F4F6]"
                  />
                  <button
                    type="button"
                    disabled={editingForm.galleryImages.length >= 4}
                    onClick={() => {
                      if (!newGalleryUrl.trim()) return;
                      setEditingForm({
                        ...editingForm,
                        galleryImages: [...editingForm.galleryImages, newGalleryUrl.trim()].slice(
                          0,
                          4
                        ),
                      });
                      setNewGalleryUrl('');
                    }}
                    className="px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#F4F4F6]/40 disabled:opacity-40 text-[#F4F4F6] cursor-pointer"
                  >
                    + URL нэмэх
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Файл нэмэх ({editingForm.galleryImages.length}/4)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImageFileUpload(f, 'gallery');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {editingForm.galleryImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {editingForm.galleryImages.map((img, idx) => (
                      <div
                        key={idx}
                        className="bg-[#090A0E] border border-[#272A34] p-2 space-y-2"
                      >
                        <div
                          className="w-full aspect-square overflow-hidden"
                          style={{
                            backgroundImage:
                              'linear-gradient(45deg, #1b1e28 25%, transparent 25%), linear-gradient(-45deg, #1b1e28 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1e28 75%), linear-gradient(-45deg, transparent 75%, #1b1e28 75%)',
                            backgroundSize: '12px 12px',
                            backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
                            backgroundColor: '#111319',
                          }}
                        >
                          <img
                            src={img}
                            alt={`Нэмэлт зураг ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title="Үндсэн зураг болгох"
                              onClick={() => {
                                const prevPrimary = editingForm.imageUrl;
                                const nextGallery = editingForm.galleryImages.filter(
                                  (_, i) => i !== idx
                                );
                                if (prevPrimary) nextGallery.splice(idx, 0, prevPrimary);
                                setEditingForm({
                                  ...editingForm,
                                  imageUrl: img,
                                  galleryImages: nextGallery.slice(0, 4),
                                });
                              }}
                              className="p-1 text-[#A1A6B3] hover:text-[#38BDF8] cursor-pointer"
                            >
                              <Star className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              title="Зүүн тийш зөөх"
                              disabled={idx === 0}
                              onClick={() => {
                                const copy = [...editingForm.galleryImages];
                                [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                                setEditingForm({ ...editingForm, galleryImages: copy });
                              }}
                              className="p-1 text-[#A1A6B3] hover:text-[#F4F4F6] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              title="Баруун тийш зөөх"
                              disabled={idx === editingForm.galleryImages.length - 1}
                              onClick={() => {
                                const copy = [...editingForm.galleryImages];
                                [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                                setEditingForm({ ...editingForm, galleryImages: copy });
                              }}
                              className="p-1 text-[#A1A6B3] hover:text-[#F4F4F6] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setBgStudioTarget({ target: idx, src: img })}
                              className="text-[10px] text-[#38BDF8] hover:underline cursor-pointer"
                            >
                              Дэвсгэр
                            </button>
                            {previousImagesUndo[`gallery-${idx}`] && (
                              <button
                                type="button"
                                onClick={() => handleUndoBg(idx)}
                                className="text-[10px] text-amber-300 underline cursor-pointer"
                              >
                                Буцаах
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label="Зураг устгах"
                              onClick={() =>
                                setEditingForm({
                                  ...editingForm,
                                  galleryImages: editingForm.galleryImages.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                              className="text-red-400 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Optional Per-Product Custom Size Chart (Shown Only for Sized Products) */}
            {!isNoSizeProduct(editingForm) && (
              <div className="space-y-3 border-t border-[#272A34] pt-5">
                <label className="inline-flex items-center gap-2 text-[#F4F4F6] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.useCustomChart}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, useCustomChart: e.target.checked })
                    }
                    className="accent-[#F4F4F6]"
                  />
                  <span>Энэ загварт тусгай хэмжээний хүснэгт ашиглах</span>
                </label>

                {editingForm.useCustomChart && (
                <div className="space-y-3 bg-[#090A0E] border border-[#272A34] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <select
                      value={editingForm.customChartMode}
                      onChange={(e) =>
                        setEditingForm({
                          ...editingForm,
                          customChartMode: e.target.value as
                            | 'tops'
                            | 'bottoms'
                            | 'accessories',
                        })
                      }
                      className="bg-[#111319] border border-[#272A34] px-3 py-1.5 text-[#F4F4F6]"
                    >
                      <option value="tops">Дээд хувцас (Цээж / Мөр / Урт / Ханцуй)</option>
                      <option value="bottoms">Өмд (Бүсэлхий / Гуя / Урт / Дотор урт)</option>
                      <option value="accessories">Нэмэлт хэрэгсэл (Тойрог)</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingForm({
                          ...editingForm,
                          customChartRows: [
                            ...editingForm.customChartRows,
                            {
                              size: 'XL',
                              minHeight: 180,
                              maxHeight: 192,
                              minWeight: 82,
                              maxWeight: 100,
                              chest: 66,
                              shoulder: 62,
                              length: 74,
                              sleeve: 64,
                            },
                          ],
                        })
                      }
                      className="px-3 py-1 border border-[#272A34] bg-[#111319] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
                    >
                      + Мөр нэмэх
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead>
                        <tr className="text-[#A1A1AA] border-b border-[#272A34]">
                          <th className="py-1.5 pr-1">Хэмжээ</th>
                          <th className="py-1.5 px-1">Өндөр min-max</th>
                          <th className="py-1.5 px-1">Жин min-max</th>
                          {editingForm.customChartMode === 'bottoms' ? (
                            <>
                              <th className="py-1.5 px-1">Бүсэлхий</th>
                              <th className="py-1.5 px-1">Гуя</th>
                              <th className="py-1.5 px-1">Урт</th>
                            </>
                          ) : editingForm.customChartMode === 'accessories' ? (
                            <th className="py-1.5 px-1">Тойрог</th>
                          ) : (
                            <>
                              <th className="py-1.5 px-1">Цээж</th>
                              <th className="py-1.5 px-1">Мөр</th>
                              <th className="py-1.5 px-1">Урт</th>
                            </>
                          )}
                          <th />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#272A34]">
                        {editingForm.customChartRows.map((row, rIdx) => {
                          const patchRow = (patch: Partial<SizeChartRow>) => {
                            const next = editingForm.customChartRows.map((r, i) =>
                              i === rIdx ? { ...r, ...patch } : r
                            );
                            setEditingForm({ ...editingForm, customChartRows: next });
                          };
                          return (
                            <tr key={rIdx}>
                              <td className="py-1.5 pr-1">
                                <input
                                  type="text"
                                  value={row.size}
                                  onChange={(e) => patchRow({ size: e.target.value })}
                                  className="w-12 bg-[#111319] border border-[#272A34] px-1.5 py-1 text-[#F4F4F6]"
                                />
                              </td>
                              <td className="py-1.5 px-1 whitespace-nowrap">
                                <input
                                  type="number"
                                  value={row.minHeight}
                                  onChange={(e) => patchRow({ minHeight: Number(e.target.value) })}
                                  className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                />
                                -
                                <input
                                  type="number"
                                  value={row.maxHeight}
                                  onChange={(e) => patchRow({ maxHeight: Number(e.target.value) })}
                                  className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                />
                              </td>
                              <td className="py-1.5 px-1 whitespace-nowrap">
                                <input
                                  type="number"
                                  value={row.minWeight}
                                  onChange={(e) => patchRow({ minWeight: Number(e.target.value) })}
                                  className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                />
                                -
                                <input
                                  type="number"
                                  value={row.maxWeight}
                                  onChange={(e) => patchRow({ maxWeight: Number(e.target.value) })}
                                  className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                />
                              </td>
                              {editingForm.customChartMode === 'bottoms' ? (
                                <>
                                  <td className="py-1.5 px-1">
                                    <input
                                      type="number"
                                      value={row.waist ?? 0}
                                      onChange={(e) => patchRow({ waist: Number(e.target.value) })}
                                      className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                    />
                                  </td>
                                  <td className="py-1.5 px-1">
                                    <input
                                      type="number"
                                      value={row.thigh ?? 0}
                                      onChange={(e) => patchRow({ thigh: Number(e.target.value) })}
                                      className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                    />
                                  </td>
                                  <td className="py-1.5 px-1">
                                    <input
                                      type="number"
                                      value={row.length ?? 0}
                                      onChange={(e) => patchRow({ length: Number(e.target.value) })}
                                      className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                    />
                                  </td>
                                </>
                              ) : editingForm.customChartMode === 'accessories' ? (
                                <td className="py-1.5 px-1">
                                  <input
                                    type="number"
                                    value={row.circumference ?? 58}
                                    onChange={(e) =>
                                      patchRow({ circumference: Number(e.target.value) })
                                    }
                                    className="w-16 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                  />
                                </td>
                              ) : (
                                <>
                                  <td className="py-1.5 px-1">
                                    <input
                                      type="number"
                                      value={row.chest ?? 0}
                                      onChange={(e) => patchRow({ chest: Number(e.target.value) })}
                                      className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                    />
                                  </td>
                                  <td className="py-1.5 px-1">
                                    <input
                                      type="number"
                                      value={row.shoulder ?? 0}
                                      onChange={(e) =>
                                        patchRow({ shoulder: Number(e.target.value) })
                                      }
                                      className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                    />
                                  </td>
                                  <td className="py-1.5 px-1">
                                    <input
                                      type="number"
                                      value={row.length ?? 0}
                                      onChange={(e) => patchRow({ length: Number(e.target.value) })}
                                      className="w-14 bg-[#111319] border border-[#272A34] px-1 py-1 text-[#F4F4F6]"
                                    />
                                  </td>
                                </>
                              )}
                              <td className="py-1.5 pl-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingForm({
                                      ...editingForm,
                                      customChartRows: editingForm.customChartRows.filter(
                                        (_, i) => i !== rIdx
                                      ),
                                    })
                                  }
                                  className="text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-[#272A34]">
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="px-4 py-2 border border-[#272A34] text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
              >
                Болих
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-5 py-2 bg-[#F4F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
              >
                {savingProduct ? 'Хадгалж байна...' : 'Хадгалах'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Background Remover Studio Modal */}
      {bgStudioTarget && (
        <BackgroundRemoverModal
          imageSrc={bgStudioTarget.src}
          onApply={handleApplyBgStudioCutout}
          onClose={() => setBgStudioTarget(null)}
        />
      )}
    </div>
  );
}
