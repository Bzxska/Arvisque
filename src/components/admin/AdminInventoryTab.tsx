import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Edit3,
  Eraser,
  Grid,
  List,
  Plus,
  RotateCcw,
  Save,
  Search,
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
  computeTotalStock,
  formatMnt,
  generateSku,
  getStockStatus,
} from '../../utils/storeLogic';
import type {
  CustomSizeChart,
  Product,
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
}

function createEmptyProductForm(defaultCategory: string, nextOrder: number): ProductFormState {
  return {
    id: `vx-${Date.now()}`,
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
    sizes: ['S', 'M', 'L', 'XL'],
    sizeStock: { S: 5, M: 5, L: 5, XL: 5 },
    imageUrl: '',
    galleryImages: [],
    useCustomChart: false,
    customChartMode: 'tops',
    customChartRows: [
      { size: 'S', minHeight: 160, maxHeight: 170, minWeight: 50, maxWeight: 62, chest: 58, shoulder: 54, length: 66, sleeve: 58 },
      { size: 'M', minHeight: 170, maxHeight: 178, minWeight: 61, maxWeight: 74, chest: 61, shoulder: 57, length: 69, sleeve: 60 },
      { size: 'L', minHeight: 177, maxHeight: 186, minWeight: 73, maxWeight: 88, chest: 64, shoulder: 60, length: 72, sleeve: 62 },
    ],
  };
}

export function AdminInventoryTab({
  firestoreProducts,
  storeConfig,
  showToast,
}: {
  firestoreProducts: Product[];
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'list' | 'matrix'>('list');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [seeding, setSeeding] = useState(false);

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
      showToast('Жишээ 4 загвар болон дэлгүүрийн тохиргоог Firestore-д амжилттай үүсгэлээ!');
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

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    if (!editingForm.name.trim()) {
      showToast('Бүтээгдэхүүний нэрийг оруулна уу.');
      return;
    }
    if (editingForm.sizes.length === 0) {
      showToast('Ядаж нэг хэмжээ оруулна уу.');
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

  return (
    <div className="space-y-8">
      {/* Empty Database One-Click Seeding Banner */}
      {firestoreProducts.length === 0 && (
        <div className="bg-[#111319] border border-[#272A34] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#F4F4F6]">
              Firestore бүтээгдэхүүний сан одоогоор хоосон байна
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Нэг товчоор ARVISQUE-ийн 4 жишээ загвар болон анхдагч тохиргоог өгөгдлийн санд үүсгэж эхэлнэ үү.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F4F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Database className="w-4 h-4" />
            <span>{seeding ? 'Үүсгэж байна...' : 'Жишээ барааны сан үүсгэх (4 загвар)'}</span>
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Нэр, SKU хайх..."
              className="w-full bg-[#111319] border border-[#272A34] pl-9 pr-3 py-2 text-xs text-[#F4F4F6] placeholder:text-[#A1A1AA]/60 focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Ангиллаар шүүх"
            className="bg-[#111319] border border-[#272A34] px-3 py-2 text-xs text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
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
            className="bg-[#111319] border border-[#272A34] px-3 py-2 text-xs text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
          >
            <option value="all">Бүх үлдэгдэл</option>
            <option value="low">Цөөн үлдсэн (1–5)</option>
            <option value="out">Дууссан (0)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#111319] border border-[#272A34] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer ${
                viewMode === 'list' ? 'bg-[#F4F4F6] text-[#090A0E] font-semibold' : 'text-[#A1A1AA]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Жагсаалт</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer ${
                viewMode === 'matrix' ? 'bg-[#F4F4F6] text-[#090A0E] font-semibold' : 'text-[#A1A1AA]'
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
                  firestoreProducts.length + 1
                )
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Шинэ загвар нэмэх</span>
          </button>
        </div>
      </div>

      {/* Product List OR Size-Stock Matrix */}
      {viewMode === 'list' ? (
        <div className="bg-[#111319] border border-[#272A34] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#272A34] text-[#A1A1AA] font-mono uppercase">
                <th className="py-3.5 px-5">Бүтээгдэхүүн</th>
                <th className="py-3.5 px-4">Ангилал</th>
                <th className="py-3.5 px-4 text-right">Үнэ</th>
                <th className="py-3.5 px-4">Хэмжээний үлдэгдэл</th>
                <th className="py-3.5 px-4">Төлөв</th>
                <th className="py-3.5 px-5 text-right">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272A34]">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="hover:bg-[#090A0E]/40 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-12 object-cover bg-[#090A0E] shrink-0"
                      />
                      <div>
                        <p className="text-[#F4F4F6] font-medium text-sm">{p.name}</p>
                        <p className="font-mono text-[11px] text-[#A1A1AA]">
                          {p.sku} · Эрэмбэ #{p.displayOrder}
                          {p.featured ? ' · Онцлох' : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-[#A1A1AA]">{p.category}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-[#F4F4F6] tabular-nums">
                    {formatMnt(p.price, storeConfig.currency)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#A1A1AA] tabular-nums">
                    {p.sizes.map((s) => `${s}:${p.sizeStock[s] ?? 0}`).join(' · ')} (Нийт:{' '}
                    <strong className="text-[#F4F4F6]">{p.totalStock}</strong>)
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={p.active ? 'text-emerald-400' : 'text-[#A1A1AA]'}>
                      {p.active ? 'Идэвхтэй' : 'Нуусан'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Засах</span>
                      </button>
                      {confirmDeleteProdId === p.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="px-3 py-1.5 bg-red-600 text-white font-semibold cursor-pointer"
                        >
                          Устгах?
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`${p.name} устгах`}
                          onClick={() => setConfirmDeleteProdId(p.id)}
                          className="p-1.5 text-[#A1A1AA] hover:text-red-400 border border-[#272A34] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Inline Size-Stock Matrix View */
        <div className="bg-[#111319] border border-[#272A34] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#272A34] text-[#A1A1AA] font-mono uppercase">
                <th className="py-3.5 px-5">Бүтээгдэхүүн</th>
                {allMatrixSizes.map((s) => (
                  <th key={s} className="py-3.5 px-2 text-center">
                    {s}
                  </th>
                ))}
                <th className="py-3.5 px-3 text-right">Нийт</th>
                <th className="py-3.5 px-5 text-right">Хадгалах</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272A34] font-mono tabular-nums">
              {filteredProducts.map((p) => {
                const draftStock = matrixEdits[p.id] || p.sizeStock;
                const isDirty = Boolean(matrixEdits[p.id]);
                const total = computeTotalStock(p.sizes, draftStock);
                return (
                  <tr key={p.id}>
                    <td className="py-3.5 px-5 font-sans">
                      <p className="text-[#F4F4F6] font-medium">{p.name}</p>
                      <p className="font-mono text-[11px] text-[#A1A1AA]">{p.sku}</p>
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
                              className="w-16 bg-[#090A0E] border border-[#272A34] px-2 py-1 text-center text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
                            />
                          ) : (
                            <span className="text-[#A1A1AA]/50">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-3.5 px-3 text-right font-semibold text-[#F4F4F6]">{total}</td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        disabled={!isDirty || savingMatrixId === p.id}
                        onClick={() => handleSaveMatrixRow(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#F4F4F6] hover:bg-white disabled:bg-[#272A34] disabled:text-[#A1A1AA] text-[#090A0E] font-sans font-semibold cursor-pointer"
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
      <section className="bg-[#111319] border border-[#272A34] p-6 sm:p-8 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-[#F4F4F6]">Ангиллын удирдлага</h3>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Шинэ ангилал нэмэх, нэр солих, дараалал өөрчлөх эсвэл устгах (өмнөх борлуулалтын түүхэд нөлөөлөхгүй).
          </p>
        </div>

        <form onSubmit={handleAddCategory} className="flex gap-2 max-w-md">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Шинэ ангиллын нэр..."
            className="flex-1 bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-xs text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#F4F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold cursor-pointer"
          >
            Нэмэх
          </button>
        </form>

        <div className="divide-y divide-[#272A34] border border-[#272A34]">
          {storeConfig.categories.map((cat, idx) => (
            <div
              key={`${cat}-${idx}`}
              className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
            >
              {renamingIdx === idx ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    className="bg-[#090A0E] border border-[#272A34] px-2.5 py-1.5 text-[#F4F4F6]"
                  />
                  <button
                    type="button"
                    onClick={() => handleConfirmRename(idx)}
                    className="px-3 py-1.5 bg-[#F4F4F6] text-[#090A0E] font-semibold cursor-pointer"
                  >
                    Хадгалах
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenamingIdx(null)}
                    className="px-2 py-1 text-[#A1A1AA] cursor-pointer"
                  >
                    Болих
                  </button>
                </div>
              ) : (
                <span className="text-[#F4F4F6] font-medium">{cat}</span>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Дээш зөөх"
                  disabled={idx === 0}
                  onClick={() => handleMoveCategory(idx, -1)}
                  className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Доош зөөх"
                  disabled={idx === storeConfig.categories.length - 1}
                  onClick={() => handleMoveCategory(idx, 1)}
                  className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenamingIdx(idx);
                    setRenameValue(cat);
                  }}
                  className="px-2.5 py-1 border border-[#272A34] text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
                >
                  Нэр засах
                </button>
                <button
                  type="button"
                  aria-label={`${cat} устгах`}
                  onClick={() => handleDeleteCategory(idx)}
                  className="p-1.5 text-[#A1A1AA] hover:text-red-400 cursor-pointer"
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

            {/* Sizes & Per-Size Stock */}
            <div className="space-y-3 border-t border-[#272A34] pt-5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F4F4F6]">
                  Хэмжээ ба Үлдэгдэл (Нийт:{' '}
                  {computeTotalStock(editingForm.sizes, editingForm.sizeStock)} ш)
                </span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newSizeLabel}
                    onChange={(e) => setNewSizeLabel(e.target.value.toUpperCase())}
                    placeholder="Жишээ: XXL"
                    className="w-24 bg-[#090A0E] border border-[#272A34] px-2.5 py-1 font-mono text-[#F4F4F6]"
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
                    + Хэмжээ
                  </button>
                </div>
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
            </div>

            {/* Primary Photo + Up to 4 Gallery Photos with Upload Compression & Background Removal */}
            <div className="space-y-4 border-t border-[#272A34] pt-5">
              <p className="font-semibold text-[#F4F4F6]">
                Зураг (Үндсэн зураг + 4 хүртэлх нэмэлт зураг · Автомат шахалт & Дэвсгэр арилгагч)
              </p>

              {/* Primary Image */}
              <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  {editingForm.imageUrl && (
                    <img
                      src={editingForm.imageUrl}
                      alt="Үндсэн зураг"
                      className="w-16 h-20 object-cover bg-[#111319] border border-[#272A34]"
                    />
                  )}
                  <div className="flex-1 min-w-[200px] space-y-2">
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
                        <span>Зураг хуулах</span>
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
                        <button
                          type="button"
                          disabled={processingBgTarget === 'primary'}
                          onClick={() => void handleRemoveBg('primary')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
                        >
                          <Eraser className="w-3.5 h-3.5 text-[#A1A1AA]" />
                          <span>
                            {processingBgTarget === 'primary'
                              ? 'Боловсруулж байна...'
                              : 'Дэвсгэр арилгах'}
                          </span>
                        </button>
                      )}

                      {previousImagesUndo.primary && (
                        <button
                          type="button"
                          onClick={() => handleUndoBg('primary')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-amber-500/40 text-amber-300 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Өмнөх зураг руу буцаах</span>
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
                        <img
                          src={img}
                          alt={`Нэмэлт зураг ${idx + 1}`}
                          className="w-full aspect-square object-cover bg-[#111319]"
                        />
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => void handleRemoveBg(idx)}
                            className="text-[10px] text-[#A1A1AA] hover:text-[#F4F4F6] underline cursor-pointer"
                          >
                            Дэвсгэр арилгах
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
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Optional Per-Product Custom Size Chart */}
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
    </div>
  );
}
