import React, { useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BULK_OCCASION_META } from '../../data/defaults';
import {
  createOrUpdatePastWork,
  deletePastWorkById,
  seedSamplePastWorks,
} from '../../lib/firestoreService';
import { compressImageFile } from '../../utils/imageProcessing';
import type { BulkOccasion, PastWork, Product } from '../../types/store';

interface PastWorkFormState {
  id: string;
  isNew: boolean;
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
}

const OCCASION_KEYS: BulkOccasion[] = [
  'graduation',
  'corporate',
  'club_team',
  'event',
  'hospitality',
  'other',
];

function createEmptyPastWorkForm(nextOrder: number, defaultProductId: string): PastWorkFormState {
  return {
    id: `pw-${Date.now()}`,
    isNew: true,
    title: '',
    clientName: '',
    occasion: 'graduation',
    garmentSummary: '480GSM Малгайтай цамц',
    customizationMethod: 'Цээжний хатгамал & Торгон хэвлэл',
    quantityProduced: 30,
    yearLabel: String(new Date().getFullYear()),
    description: '',
    imageUrl: '',
    galleryImages: [],
    baseProductId: defaultProductId,
    featured: true,
    active: true,
    displayOrder: nextOrder,
  };
}

export function AdminPastWorksTab({
  firestorePastWorks,
  products,
  showToast,
}: {
  firestorePastWorks: PastWork[];
  products: Product[];
  showToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [occasionFilter, setOccasionFilter] = useState<'all' | BulkOccasion>('all');
  const [seeding, setSeeding] = useState(false);
  const [editingForm, setEditingForm] = useState<PastWorkFormState | null>(null);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filteredWorks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return firestorePastWorks
      .filter((w) => {
        if (occasionFilter !== 'all' && w.occasion !== occasionFilter) return false;
        if (!q) return true;
        return (
          w.title.toLowerCase().includes(q) ||
          w.clientName.toLowerCase().includes(q) ||
          w.garmentSummary.toLowerCase().includes(q) ||
          w.customizationMethod.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  }, [firestorePastWorks, search, occasionFilter]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedSamplePastWorks();
      showToast('Жишээ 5 бүтээсэн бүтээлийг Firestore-д амжилттай үүсгэлээ!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Жишээ бүтээл үүсгэхэд алдаа гарлаа.');
    } finally {
      setSeeding(false);
    }
  };

  const openEditWork = (w: PastWork) => {
    setNewGalleryUrl('');
    setEditingForm({
      id: w.id,
      isNew: false,
      title: w.title,
      clientName: w.clientName,
      occasion: w.occasion,
      garmentSummary: w.garmentSummary,
      customizationMethod: w.customizationMethod,
      quantityProduced: w.quantityProduced,
      yearLabel: w.yearLabel,
      description: w.description,
      imageUrl: w.imageUrl,
      galleryImages: [...(w.galleryImages || [])],
      baseProductId: w.baseProductId || '',
      featured: w.featured,
      active: w.active,
      displayOrder: w.displayOrder,
    });
  };

  const handleUploadImage = async (file: File, target: 'primary' | 'gallery') => {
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
      showToast('Зургийг шахаж орууллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Зураг оруулахад алдаа гарлаа.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    if (!editingForm.title.trim() || !editingForm.clientName.trim()) {
      showToast('Төслийн гарчиг болон захиалагчийн нэрийг оруулна уу.');
      return;
    }

    setSaving(true);
    try {
      await createOrUpdatePastWork(
        {
          id: editingForm.id,
          title: editingForm.title.trim(),
          clientName: editingForm.clientName.trim(),
          occasion: editingForm.occasion,
          garmentSummary: editingForm.garmentSummary.trim() || 'Бөөний хувцас',
          customizationMethod:
            editingForm.customizationMethod.trim() || 'Хатгамал & Хэвлэл',
          quantityProduced: Math.max(1, Math.round(Number(editingForm.quantityProduced) || 15)),
          yearLabel: editingForm.yearLabel.trim() || String(new Date().getFullYear()),
          description: editingForm.description.trim(),
          imageUrl: editingForm.imageUrl.trim(),
          galleryImages: editingForm.galleryImages.filter(Boolean).slice(0, 4),
          baseProductId: editingForm.baseProductId.trim(),
          featured: editingForm.featured,
          active: editingForm.active,
          displayOrder: Number(editingForm.displayOrder) || 0,
        },
        editingForm.isNew
      );
      showToast(
        editingForm.isNew
          ? 'Шинэ бүтээсэн ажил нэмэгдлээ.'
          : 'Бүтээсэн ажлын мэдээллийг шинэчиллээ.'
      );
      setEditingForm(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Хадгалах үед алдаа гарлаа.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (workId: string) => {
    try {
      await deletePastWorkById(workId);
      setConfirmDeleteId(null);
      showToast('Бүтээсэн ажлыг устгалаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгах үед алдаа гарлаа.');
    }
  };

  const handleQuickToggleWork = async (
    work: PastWork,
    patch: Partial<Pick<PastWork, 'active' | 'featured'>>
  ) => {
    setTogglingId(work.id);
    try {
      await createOrUpdatePastWork({ ...work, ...patch }, false);
      if (patch.active !== undefined) {
        showToast(patch.active ? `${work.title} нийтлэгдлээ.` : `${work.title} нуугдлаа.`);
      } else if (patch.featured !== undefined) {
        showToast(
          patch.featured
            ? `${work.title} нүүр хуудсанд онцлогдлоо.`
            : `${work.title} онцлохоос хасагдлаа.`
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Төлөв шинэчлэхэд алдаа гарлаа.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Empty Database One-Click Seed */}
      {firestorePastWorks.length === 0 && (
        <div className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#F3F4F6]">
              Firestore бүтээсэн ажлуудын сан хоосон байна
            </p>
            <p className="text-xs text-[#A1A6B3]">
              Одоогоор нүүр болон бүтээлүүдийн хуудсанд 5 жишээ төсөл автоматаар харагдаж байгаа бөгөөд та эдгээрийг өгөгдлийн санд хадгалж засаж эхэлж болно.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
          >
            <Database className="w-4 h-4" />
            <span>{seeding ? 'Үүсгэж байна...' : 'Жишээ 5 бүтээлийг хадгалах'}</span>
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="rounded-2xl bg-[#111319]/92 backdrop-blur-md border border-[#272A34] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] sm:w-64 sm:flex-none">
            <Search className="w-4 h-4 text-[#A1A6B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Гарчиг, байгууллага хайх..."
              className="w-full rounded-lg bg-[#090A0E] border border-[#272A34] pl-9 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#2E90FA]"
            />
          </div>

          <select
            value={occasionFilter}
            onChange={(e) => setOccasionFilter(e.target.value as 'all' | BulkOccasion)}
            aria-label="Зориулалтаар шүүх"
            className="rounded-lg bg-[#090A0E] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
          >
            <option value="all">Бүх төрөл</option>
            {OCCASION_KEYS.map((k) => (
              <option key={k} value={k}>
                {BULK_OCCASION_META[k].shortLabel}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setNewGalleryUrl('');
            setEditingForm(
              createEmptyPastWorkForm(
                firestorePastWorks.length + 1,
                products[0]?.id || ''
              )
            );
          }}
          className="rounded-lg inline-flex items-center gap-1.5 px-4 py-2 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Шинэ бүтээл нэмэх</span>
        </button>
      </div>

      {/* Portfolio Table */}
      <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] overflow-x-auto">
        {filteredWorks.length === 0 ? (
          <div className="py-16 px-6 text-center text-xs text-[#A1A6B3]">
            Хайлт болон шүүлтүүрт тохирох бүтээсэн ажил олдсонгүй.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#272A34] bg-[#090A0E]/60 text-[#A1A6B3] font-mono uppercase text-[11px]">
                <th className="py-3 px-5">Бүтээл</th>
                <th className="py-3 px-4">Захиалагч · Төрөл</th>
                <th className="py-3 px-4 text-right">Ширхэг · Он</th>
                <th className="py-3 px-4">Загвар & Хатгамал</th>
                <th className="py-3 px-4">Төлөв</th>
                <th className="py-3 px-5 text-right">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272A34]">
              {filteredWorks.map((w) => {
                const occLabel = (BULK_OCCASION_META[w.occasion] || BULK_OCCASION_META.other)
                  .shortLabel;
                return (
                  <tr key={w.id} className="hover:bg-[#090A0E]/45 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3.5">
                        {w.imageUrl ? (
                          <img
                            src={w.imageUrl}
                            alt={w.title}
                            referrerPolicy="no-referrer"
                            className="w-14 h-10 object-cover bg-[#090A0E] border border-[#272A34] shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-10 bg-[#090A0E] border border-[#272A34] flex items-center justify-center text-[10px] font-mono text-[#A1A6B3] shrink-0">
                            IMG
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[#F3F4F6] font-medium text-sm truncate max-w-[260px]">
                            {w.title}
                          </p>
                          <p className="font-mono text-[11px] text-[#A1A6B3] mt-0.5 tabular-nums">
                            #{w.displayOrder}
                            {w.featured && (
                              <span className="ml-1.5 text-[#38BDF8]">· Нүүрэнд онцлох</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-[#F3F4F6] truncate max-w-[200px]">{w.clientName}</p>
                      <p className="font-mono text-[11px] text-[#A1A6B3] mt-0.5">{occLabel}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <p className="text-[#38BDF8] font-semibold">{w.quantityProduced} ш</p>
                      <p className="text-[11px] text-[#A1A6B3]">{w.yearLabel}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-[#F3F4F6] truncate max-w-[220px]">{w.garmentSummary}</p>
                      <p className="text-[11px] text-[#A1A6B3] truncate max-w-[220px] mt-0.5">
                        {w.customizationMethod}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={togglingId === w.id}
                          onClick={() => handleQuickToggleWork(w, { active: !w.active })}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                            w.active
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                              : 'border-[#272A34] bg-[#090A0E] text-[#A1A6B3] hover:text-[#F3F4F6]'
                          }`}
                        >
                          {w.active ? 'Нийтэлсэн' : 'Нуусан'}
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === w.id}
                          title={w.featured ? 'Онцлохоос хасах' : 'Нүүрэнд онцлох'}
                          aria-label={w.featured ? 'Онцлохоос хасах' : 'Нүүрэнд онцлох'}
                          onClick={() => handleQuickToggleWork(w, { featured: !w.featured })}
                          className={`rounded-md p-1.5 border transition-colors cursor-pointer ${
                            w.featured
                              ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                              : 'border-[#272A34] bg-[#090A0E] text-[#A1A6B3]/60 hover:text-[#F3F4F6]'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${w.featured ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditWork(w)}
                          className="rounded-lg inline-flex items-center gap-1 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Засах</span>
                        </button>
                        {confirmDeleteId === w.id ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(w.id)}
                            className="rounded-lg px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-semibold cursor-pointer"
                          >
                            Устгах?
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`${w.title} устгах`}
                            onClick={() => setConfirmDeleteId(w.id)}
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

      {/* Create / Edit Modal */}
      {editingForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Бүтээсэн ажил засах"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090A0E]/85 backdrop-blur-sm overflow-y-auto"
          onClick={() => setEditingForm(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-[#111319] border border-[#272A34] max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#272A34] pb-4">
              <h3 className="font-display text-xl font-semibold text-[#F4F4F6]">
                {editingForm.isNew ? 'Шинэ бүтээсэн ажил нэмэх' : 'Бүтээсэн ажил засах'}
              </h3>
              <button
                type="button"
                aria-label="Цонх хаах"
                onClick={() => setEditingForm(null)}
                className="p-1.5 text-[#A1A1AA] hover:text-[#F4F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Төслийн гарчиг *</label>
                <input
                  type="text"
                  required
                  value={editingForm.title}
                  onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })}
                  placeholder="Жишээ: МУИС МТЭС ’26 Varsity багц"
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Захиалагч байгууллага / Анги *</label>
                <input
                  type="text"
                  required
                  value={editingForm.clientName}
                  onChange={(e) => setEditingForm({ ...editingForm, clientName: e.target.value })}
                  placeholder="Жишээ: МУИС МТЭС / Гэрэгэ ХХК"
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Төрөл / Зориулалт</label>
                <select
                  value={editingForm.occasion}
                  onChange={(e) =>
                    setEditingForm({
                      ...editingForm,
                      occasion: e.target.value as BulkOccasion,
                    })
                  }
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                >
                  {OCCASION_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {BULK_OCCASION_META[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[#A1A1AA] mb-1.5">Ширхэг *</label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    required
                    value={editingForm.quantityProduced}
                    onChange={(e) =>
                      setEditingForm({
                        ...editingForm,
                        quantityProduced: Number(e.target.value) || 15,
                      })
                    }
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 font-mono text-[#F4F4F6]"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1.5">Он *</label>
                  <input
                    type="text"
                    required
                    value={editingForm.yearLabel}
                    onChange={(e) => setEditingForm({ ...editingForm, yearLabel: e.target.value })}
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 font-mono text-[#F4F4F6]"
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
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 font-mono text-[#F4F4F6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Ашигласан суурь загвар *</label>
                <input
                  type="text"
                  required
                  value={editingForm.garmentSummary}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, garmentSummary: e.target.value })
                  }
                  placeholder="Жишээ: 600GSM Varsity · 480GSM Худи"
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>

              <div>
                <label className="block text-[#A1A1AA] mb-1.5">Хэвлэлт / Хатгамлын хийц *</label>
                <input
                  type="text"
                  required
                  value={editingForm.customizationMethod}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, customizationMethod: e.target.value })
                  }
                  placeholder="Жишээ: 3D Chenille & Цээжний хатгамал"
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[#A1A1AA] mb-1.5">
                  Холбох суурь загвар (Хэрэглэгч &ldquo;Ижил загвараар захиалах&rdquo; дарахад нээгдэнэ)
                </label>
                <select
                  value={editingForm.baseProductId}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, baseProductId: e.target.value })
                  }
                  className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
                >
                  <option value="">Суурь загвар сонгохгүй (Каталог руу шилжих)</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-[#F4F4F6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingForm.active}
                  onChange={(e) => setEditingForm({ ...editingForm, active: e.target.checked })}
                  className="accent-[#38BDF8]"
                />
                <span>Сайтад нийтлэх</span>
              </label>
              <label className="inline-flex items-center gap-2 text-[#F4F4F6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingForm.featured}
                  onChange={(e) => setEditingForm({ ...editingForm, featured: e.target.checked })}
                  className="accent-[#38BDF8]"
                />
                <span>Нүүр хуудасны хэсэгт онцлох</span>
              </label>
            </div>

            <div>
              <label className="block text-[#A1A1AA] mb-1.5">Төслийн тайлбар</label>
              <textarea
                rows={3}
                value={editingForm.description}
                onChange={(e) =>
                  setEditingForm({ ...editingForm, description: e.target.value })
                }
                placeholder="Хэд хоногт үйлдвэрлэсэн, ямар даавуу болон хатгамал орсон тухай..."
                className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2 text-[#F4F4F6]"
              />
            </div>

            {/* Cover & Gallery Photos */}
            <div className="space-y-4 border-t border-[#272A34] pt-5">
              <p className="font-semibold text-[#F4F4F6]">Зураг ба Нэмэлт галерей</p>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="w-32 h-24 bg-[#090A0E] border border-[#272A34] flex items-center justify-center overflow-hidden shrink-0">
                  {editingForm.imageUrl ? (
                    <img
                      src={editingForm.imageUrl}
                      alt="Үндсэн зураг"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[#A1A6B3] font-mono text-[10px]">Үндсэн зураг</span>
                  )}
                </div>

                <div className="flex-1 space-y-2 w-full">
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#F4F4F6] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Компьютероос оруулах</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadImage(file, 'primary');
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={editingForm.imageUrl}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, imageUrl: e.target.value })
                    }
                    placeholder="Эсвэл зургийн холбоос (URL)..."
                    className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 font-mono text-[11px] text-[#F4F4F6]"
                  />
                </div>
              </div>

              {/* Gallery up to 4 */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A1A6B3]">Нэмэлт зургууд ({editingForm.galleryImages.length}/4)</span>
                  {editingForm.galleryImages.length < 4 && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#F4F4F6] cursor-pointer">
                      <Upload className="w-3 h-3 text-[#38BDF8]" />
                      <span>Нэмэлт зураг оруулах</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadImage(file, 'gallery');
                        }}
                      />
                    </label>
                  )}
                </div>

                {editingForm.galleryImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {editingForm.galleryImages.map((src, idx) => (
                      <div
                        key={`${src.slice(0, 24)}-${idx}`}
                        className="relative aspect-[4/3] bg-[#090A0E] border border-[#272A34] overflow-hidden"
                      >
                        <img
                          src={src}
                          alt={`Нэмэлт ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label="Зураг хасах"
                          onClick={() =>
                            setEditingForm({
                              ...editingForm,
                              galleryImages: editingForm.galleryImages.filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute top-1 right-1 p-1 bg-[#090A0E]/85 border border-[#272A34] text-[#F3F4F6] hover:text-red-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {editingForm.galleryImages.length < 4 && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      placeholder="Нэмэлт зургийн URL нэмэх..."
                      className="flex-1 bg-[#090A0E] border border-[#272A34] px-3 py-1.5 font-mono text-[11px] text-[#F4F4F6]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newGalleryUrl.trim();
                        if (!clean) return;
                        setEditingForm({
                          ...editingForm,
                          galleryImages: [...editingForm.galleryImages, clean].slice(0, 4),
                        });
                        setNewGalleryUrl('');
                      }}
                      className="px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#38BDF8] text-[#F4F4F6] cursor-pointer"
                    >
                      Нэмэх
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[#272A34] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="px-5 py-2.5 border border-[#272A34] text-[#A1A6B3] hover:text-[#F4F4F6] cursor-pointer"
              >
                Болих
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Хадгалж байна...' : 'Хадгалах'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
