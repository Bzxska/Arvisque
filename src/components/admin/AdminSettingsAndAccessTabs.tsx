import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  ImagePlus,
  LogIn,
  Mail,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  BOOTSTRAP_ADMIN_EMAILS,
  BRAND_ASSETS,
  DEFAULT_BULK_TIERS,
  OWNER_EMAIL,
} from '../../data/defaults';
import { activeFirebaseProject } from '../../lib/firebase';
import { uploadImageAsset } from '../../lib/storageService';
import {
  addAdminEmail,
  addDelegatedAdmin,
  exportDatabaseBackup,
  importDatabaseBackup,
  removeAdminEmail,
  removeDelegatedAdmin,
  saveStoreConfig,
  type DatabaseBackupPayload,
  type DatabaseImportSummary,
} from '../../lib/firestoreService';
import { formatMnt, isValidEmail } from '../../utils/storeLogic';
import type {
  AdminEmailInvite,
  AdminUser,
  BulkPriceTier,
  PromoCode,
  StoreConfig,
} from '../../types/store';

export function AdminSettingsTab({
  storeConfig,
  showToast,
}: {
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<StoreConfig>({
    ...storeConfig,
    bulkDiscountTiers:
      storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
        ? storeConfig.bulkDiscountTiers
        : DEFAULT_BULK_TIERS,
    depositPercent: storeConfig.depositPercent ?? 50,
    defaultMoq: storeConfig.defaultMoq ?? 1,
    leadTimeText: storeConfig.leadTimeText || '7–14 ажлын өдөр',
    logoUrl: storeConfig.logoUrl || '',
    wordmarkUrl: storeConfig.wordmarkUrl || '',
    faviconUrl: storeConfig.faviconUrl || '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingBrandField, setUploadingBrandField] = useState<'logoUrl' | 'wordmarkUrl' | 'faviconUrl' | null>(null);
  const [settingsSection, setSettingsSection] = useState<'pricing' | 'branding' | 'promos' | 'migration'>('pricing');
  const [exportingDb, setExportingDb] = useState(false);
  const [importingDb, setImportingDb] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState('');
  const [importResult, setImportResult] = useState<DatabaseImportSummary | null>(null);
  const importFileRef = useRef<HTMLInputElement | null>(null);

  // New promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoValue, setPromoValue] = useState(10);
  const [promoMinSubtotal, setPromoMinSubtotal] = useState(1000000);

  useEffect(() => {
    setDraft({
      ...storeConfig,
      bulkDiscountTiers:
        storeConfig.bulkDiscountTiers && storeConfig.bulkDiscountTiers.length > 0
          ? storeConfig.bulkDiscountTiers
          : DEFAULT_BULK_TIERS,
      depositPercent: storeConfig.depositPercent ?? 50,
      defaultMoq: storeConfig.defaultMoq ?? 1,
      leadTimeText: storeConfig.leadTimeText || '7–14 ажлын өдөр',
      logoUrl: storeConfig.logoUrl || '',
      wordmarkUrl: storeConfig.wordmarkUrl || '',
      faviconUrl: storeConfig.faviconUrl || '',
    });
  }, [storeConfig]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedTiers = (draft.bulkDiscountTiers || DEFAULT_BULK_TIERS)
        .map((t) => ({
          minQty: Math.max(1, Math.floor(Number(t.minQty) || 1)),
          discountPercent: Math.max(0, Math.min(80, Math.floor(Number(t.discountPercent) || 0))),
          label: t.label.trim() || `${t.minQty}+ ш`,
        }))
        .sort((a, b) => a.minQty - b.minQty);

      await saveStoreConfig({
        ...draft,
        contactPhone: '',
        contactEmail: '',
        bulkDiscountTiers: cleanedTiers,
      });
      showToast('Бөөний үнийн шатлал, банк болон холбоо барих тохиргоог хадгаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Хадгалахад алдаа гарлаа.');
    } finally {
      setSaving(false);
    }
  };

  const updateTier = (idx: number, patch: Partial<BulkPriceTier>) => {
    const next = [...(draft.bulkDiscountTiers || DEFAULT_BULK_TIERS)];
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, bulkDiscountTiers: next });
  };

  const addTier = () => {
    const current = draft.bulkDiscountTiers || DEFAULT_BULK_TIERS;
    if (current.length >= 8) return;
    const last = current[current.length - 1];
    const nextQty = last ? last.minQty + 50 : 15;
    setDraft({
      ...draft,
      bulkDiscountTiers: [
        ...current,
        { minQty: nextQty, discountPercent: Math.min(50, (last?.discountPercent ?? 0) + 5), label: `${nextQty}+ ш` },
      ],
    });
  };

  const removeTier = (idx: number) => {
    const current = draft.bulkDiscountTiers || DEFAULT_BULK_TIERS;
    if (current.length <= 1) return;
    setDraft({
      ...draft,
      bulkDiscountTiers: current.filter((_, i) => i !== idx),
    });
  };

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promoCode.trim().toUpperCase();
    if (!clean) return;
    if (draft.promoCodes.some((p) => p.code.toUpperCase() === clean)) {
      showToast('Энэ код аль хэдийн бүртгэлтэй байна.');
      return;
    }
    const nextPromo: PromoCode = {
      id: `promo-${Date.now()}`,
      code: clean,
      type: promoType,
      value: Math.max(1, Number(promoValue) || 0),
      minSubtotal: Math.max(0, Number(promoMinSubtotal) || 0),
      active: true,
    };
    const nextConfig = { ...draft, promoCodes: [nextPromo, ...draft.promoCodes] };
    setDraft(nextConfig);
    setPromoCode('');
    try {
      await saveStoreConfig(nextConfig);
      showToast(`${clean} кодыг нэмлээ.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Код хадгалахад алдаа гарлаа.');
    }
  };

  const handleTogglePromo = async (id: string) => {
    const nextConfig = {
      ...draft,
      promoCodes: draft.promoCodes.map((p) =>
        p.id === id ? { ...p, active: !p.active } : p
      ),
    };
    setDraft(nextConfig);
    try {
      await saveStoreConfig(nextConfig);
      showToast('Кодын төлөвийг шинэчиллээ.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Алдаа гарлаа.');
    }
  };

  const handleDeletePromo = async (id: string) => {
    const nextConfig = {
      ...draft,
      promoCodes: draft.promoCodes.filter((p) => p.id !== id),
    };
    setDraft(nextConfig);
    try {
      await saveStoreConfig(nextConfig);
      showToast('Кодыг устгалаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Алдаа гарлаа.');
    }
  };

  const handleExportDatabase = async () => {
    setExportingDb(true);
    setMigrationStatus('Бүх цуглуулгын өгөгдлийг уншиж байна...');
    try {
      const payload = await exportDatabaseBackup(
        activeFirebaseProject.projectId,
        activeFirebaseProject.databaseId
      );
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `arvisque-db-${activeFirebaseProject.projectId}-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      const totalDocs =
        (payload.storeConfig ? 1 : 0) +
        payload.products.length +
        payload.pastWorks.length +
        payload.bulkOrders.length +
        payload.orders.length +
        payload.admins.length +
        payload.adminEmails.length;
      setMigrationStatus(
        `Амжилттай татлаа: ${totalDocs} бичлэг (Загвар ${payload.products.length}, Бүтээл ${payload.pastWorks.length}, Захиалга ${payload.bulkOrders.length + payload.orders.length}).`
      );
      showToast('Өгөгдлийн сангийн нөөц файлыг татлаа.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Өгөгдөл татахад алдаа гарлаа.';
      setMigrationStatus(msg);
      showToast(msg);
    } finally {
      setExportingDb(false);
    }
  };

  const handleImportDatabaseFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingDb(true);
    setImportResult(null);
    setMigrationStatus('JSON файлыг шалгаж байна...');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as DatabaseBackupPayload;
      if (!parsed || typeof parsed !== 'object' || typeof parsed.schemaVersion !== 'number') {
        throw new Error('Буруу форматын нөөц файл байна.');
      }
      const summary = await importDatabaseBackup(parsed, (msg) => setMigrationStatus(msg));
      setImportResult(summary);
      setMigrationStatus(
        summary.errors.length === 0
          ? 'Бүх өгөгдөл шинэ өгөгдлийн сан руу амжилттай шилжлээ.'
          : `Өгөгдөл шилжлээ (${summary.errors.length} анхааруулга гарсан).`
      );
      showToast('Өгөгдлийн сангийн мэдээллийг амжилттай орууллаа.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Импорт хийхэд алдаа гарлаа.';
      setMigrationStatus(msg);
      showToast(msg);
    } finally {
      setImportingDb(false);
    }
  };

  const handleUploadBrandAsset = async (
    field: 'logoUrl' | 'wordmarkUrl' | 'faviconUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingBrandField(field);
    try {
      const maxDim = field === 'faviconUrl' ? 256 : field === 'logoUrl' ? 640 : 800;
      const { url: uploadedUrl, storedIn, warning } = await uploadImageAsset(
        file,
        'branding',
        maxDim
      );
      setDraft((prev) => ({ ...prev, [field]: uploadedUrl }));
      showToast(
        storedIn === 'inline' && warning
          ? warning
          : 'Брэндийн зургийг байршууллаа. Хадгалах товчоор баталгаажуулна уу.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Зураг байршуулахад алдаа гарлаа.');
    } finally {
      setUploadingBrandField(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-Section Switcher */}
      <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center rounded-xl bg-[#090A0E] border border-[#272A34] p-1 gap-1">
          <button
            type="button"
            onClick={() => setSettingsSection('pricing')}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              settingsSection === 'pricing'
                ? 'bg-[#2E90FA] text-white font-semibold'
                : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
            }`}
          >
            Бөөний үнэ & Данс
          </button>
          <button
            type="button"
            onClick={() => setSettingsSection('branding')}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              settingsSection === 'branding'
                ? 'bg-[#2E90FA] text-white font-semibold'
                : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
            }`}
          >
            Лого & Брэнд зураг
          </button>
          <button
            type="button"
            onClick={() => setSettingsSection('promos')}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              settingsSection === 'promos'
                ? 'bg-[#2E90FA] text-white font-semibold'
                : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
            }`}
          >
            Промо кодууд ({draft.promoCodes.length})
          </button>
          <button
            type="button"
            onClick={() => setSettingsSection('migration')}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              settingsSection === 'migration'
                ? 'bg-[#2E90FA] text-white font-semibold'
                : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
            }`}
          >
            Өгөгдөл шилжүүлэх
          </button>
        </div>
      </div>

      {/* Bulk Pricing Tiers, Bank & Contact Settings */}
      {settingsSection === 'pricing' && (
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-6 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#272A34] pb-4">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6]">
              Бөөний үнийн шатлал, Данс ба Холбоо барих
            </h2>
            <p className="text-[#A1A6B3] mt-0.5">
              Өөрчилсөн мэдээлэл нүүр хуудас болон бөөний тооцоолуурт шууд шинэчлэгдэнэ.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg inline-flex items-center gap-1.5 px-5 py-2 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Хадгалж байна...' : 'Хадгалах'}</span>
          </button>
        </div>

        {/* Bulk Production Parameters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4 border-b border-[#272A34]">
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Үндсэн доод тоо (MOQ, ширхэг)</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={draft.defaultMoq ?? 1}
              onChange={(e) =>
                setDraft({ ...draft, defaultMoq: Math.max(1, Number(e.target.value) || 1) })
              }
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Урьдчилгааны хувь (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.depositPercent ?? 50}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  depositPercent: Math.max(0, Math.min(100, Number(e.target.value) || 50)),
                })
              }
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Үйлдвэрлэлийн хугацаа</label>
            <input
              type="text"
              value={draft.leadTimeText || ''}
              onChange={(e) => setDraft({ ...draft, leadTimeText: e.target.value })}
              placeholder="7–14 ажлын өдөр"
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
        </div>

        {/* Editable Volume Discount Tiers */}
        <div className="space-y-3 pb-4 border-b border-[#272A34]">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-[#F3F4F6]">Тоо ширхгийн шаталсан хөнгөлөлт</p>
              <p className="text-[#A1A6B3]">
                Нийт захиалгын ширхгээс хамаарч нэгж үнээс автоматаар хөнгөлөх шатлалууд
              </p>
            </div>
            <button
              type="button"
              onClick={addTier}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#38BDF8] text-[#F3F4F6] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Шатлал нэмэх</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(draft.bulkDiscountTiers || DEFAULT_BULK_TIERS).map((tier, idx) => (
              <div
                key={idx}
                className="bg-[#090A0E] border border-[#272A34] p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[#38BDF8]">Шатлал #{idx + 1}</span>
                  {(draft.bulkDiscountTiers?.length ?? 0) > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTier(idx)}
                      className="text-[#A1A6B3] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] text-[#A1A6B3] mb-1">Шошго</label>
                  <input
                    type="text"
                    value={tier.label}
                    onChange={(e) => updateTier(idx, { label: e.target.value })}
                    className="w-full bg-[#111319] border border-[#272A34] px-2.5 py-1.5 text-[#F3F4F6]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#A1A6B3] mb-1">Доод тоо</label>
                    <input
                      type="number"
                      min={1}
                      value={tier.minQty}
                      onChange={(e) => updateTier(idx, { minQty: Number(e.target.value) || 1 })}
                      className="w-full bg-[#111319] border border-[#272A34] px-2 py-1.5 font-mono text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#A1A6B3] mb-1">Хөнгөлөлт %</label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={tier.discountPercent}
                      onChange={(e) =>
                        updateTier(idx, { discountPercent: Number(e.target.value) || 0 })
                      }
                      className="w-full bg-[#111319] border border-[#272A34] px-2 py-1.5 font-mono text-[#F3F4F6]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bank & Contact Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Хүлээн авах банк</label>
            <input
              type="text"
              value={draft.bankName}
              onChange={(e) => setDraft({ ...draft, bankName: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Байгууллагын данс эзэмшигч</label>
            <input
              type="text"
              value={draft.bankAccountHolder}
              onChange={(e) => setDraft({ ...draft, bankAccountHolder: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Дансны дугаар</label>
            <input
              type="text"
              value={draft.bankAccountNumber}
              onChange={(e) => setDraft({ ...draft, bankAccountNumber: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Валютын тэмдэг</label>
            <input
              type="text"
              value={draft.currency}
              onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[#A1A6B3] mb-1.5">Урьдчилгаа / Нэхэмжлэхийн заавар</label>
            <textarea
              rows={2}
              value={draft.transferInstructions}
              onChange={(e) =>
                setDraft({ ...draft, transferInstructions: e.target.value })
              }
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[#A1A6B3] mb-1.5">Instagram холбоос (Зөвхөн Instagram-аар холбогдоно)</label>
            <input
              type="url"
              value={draft.instagramUrl}
              onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
        </div>
      </form>
      )}

      {/* Branding Logo, Wordmark & Favicon Settings */}
      {settingsSection === 'branding' && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-6 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#272A34] pb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6]">
                Лого, Бичвэр болон Хөтчийн дүрс (Favicon)
              </h2>
              <p className="text-[#A1A6B3] mt-0.5">
                Энд оруулсан зураг толгой хэсэг, хөл хэсэг, хэвлэмэл нэхэмжлэх болон хөтчийн таб дээр шууд шинэчлэгдэнэ.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving || uploadingBrandField !== null}
              className="rounded-lg inline-flex items-center gap-1.5 px-5 py-2 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Хадгалж байна...' : 'Өөрчлөлтийг хадгалах'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(
              [
                {
                  field: 'logoUrl' as const,
                  title: 'Толгойн эмблем лого',
                  hint: 'Зүүн дээд буланд харагдах үндсэн дүрс лого (PNG тунгалаг дэвсгэртэй байвал тохиромжтой).',
                  fallback: BRAND_ASSETS.topLeftLogo,
                },
                {
                  field: 'wordmarkUrl' as const,
                  title: 'Брэнд бичвэр (Wordmark)',
                  hint: 'Гол хэсэг, хөл хэсэг болон хэвлэмэл хуудсанд харагдах Arvisque бичигтэй лого.',
                  fallback: BRAND_ASSETS.wordmark,
                },
                {
                  field: 'faviconUrl' as const,
                  title: 'Хөтчийн таб дүрс (Favicon)',
                  hint: 'Хөтчийн таб дээр гарах жижиг дөрвөлжин лого (PNG/ICO).',
                  fallback: '/favicon-32x32.png',
                },
              ] as const
            ).map(({ field, title, hint, fallback }) => {
              const currentVal = (draft[field] || '').trim();
              const previewSrc = currentVal || fallback;
              const isBusy = uploadingBrandField === field;
              return (
                <div
                  key={field}
                  className="rounded-xl bg-[#090A0E] border border-[#272A34] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#F3F4F6] text-sm">{title}</p>
                        <p className="text-[11px] text-[#A1A6B3] mt-0.5 leading-relaxed">{hint}</p>
                      </div>
                    </div>

                    <div className="h-24 rounded-xl bg-[#111319] border border-[#272A34] flex items-center justify-center p-3 overflow-hidden">
                      <img
                        src={previewSrc}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#A1A6B3] mb-1">
                        Зургийн холбоос (HTTPS URL)
                      </label>
                      <input
                        type="text"
                        value={draft[field] || ''}
                        onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                        placeholder="Хоосон бол үндсэн лого ашиглана"
                        className="w-full rounded-lg bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[11px] text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex-1 rounded-lg inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#2E90FA] hover:bg-[#38BDF8] text-white font-semibold cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Байршуулж байна...' : 'Файл оруулах'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isBusy}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          void handleUploadBrandAsset(field, file);
                        }}
                        className="hidden"
                      />
                    </label>
                    {currentVal && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, [field]: '' })}
                        title="Анхдагч лого руу буцаах"
                        className="rounded-lg inline-flex items-center gap-1 px-3 py-2 border border-[#272A34] bg-[#111319] hover:border-[#38BDF8] text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Анхдагч</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </form>
      )}

      {/* Partner / School Promo Codes Manager */}
      {settingsSection === 'promos' && (
      <section className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-5 text-xs">
        <div className="border-b border-[#272A34] pb-4">
          <h3 className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6]">
            Түнш байгууллага & Сургуулийн кодууд
          </h3>
          <p className="text-[#A1A6B3] mt-0.5">
            Бөөний шаталсан хөнгөлөлт дээр нэмэгдэх түншийн болон төгсөлтийн тусгай хөнгөлөлтийн кодууд.
          </p>
        </div>

        <form
          onSubmit={handleAddPromo}
          className="rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#090A0E] border border-[#272A34] p-4"
        >
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Код</label>
            <input
              type="text"
              required
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="GRAD2026"
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Төрөл</label>
            <select
              value={promoType}
              onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')}
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 text-[#F3F4F6]"
            >
              <option value="percent">Хувиар (%)</option>
              <option value="fixed">Тогтмол дүн (₮)</option>
            </select>
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">
              Утга ({promoType === 'percent' ? '%' : '₮'})
            </label>
            <input
              type="number"
              min={1}
              required
              value={promoValue}
              onChange={(e) => setPromoValue(Number(e.target.value) || 0)}
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F3F4F6]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Доод дүн (₮)</label>
            <input
              type="number"
              min={0}
              value={promoMinSubtotal}
              onChange={(e) => setPromoMinSubtotal(Number(e.target.value) || 0)}
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F3F4F6]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#F3F4F6] hover:bg-white text-[#090A0E] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Код нэмэх</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-[#272A34] border border-[#272A34]">
          {draft.promoCodes.length === 0 ? (
            <p className="p-6 text-[#A1A6B3] text-center">Код бүртгэгдээгүй байна.</p>
          ) : (
            draft.promoCodes.map((p) => (
              <div
                key={p.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-[#F3F4F6] text-sm">{p.code}</span>
                  <span className="font-mono text-[#A1A6B3]">
                    {p.type === 'percent'
                      ? `-${p.value}%`
                      : `-${formatMnt(p.value, draft.currency)}`}
                  </span>
                  {p.minSubtotal ? (
                    <span className="text-[#A1A6B3]/75 font-mono">
                      (Доод дүн: {formatMnt(p.minSubtotal, draft.currency)})
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePromo(p.id)}
                    className={`px-3 py-1.5 border font-medium cursor-pointer ${
                      p.active
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-[#272A34] bg-[#090A0E] text-[#A1A6B3]'
                    }`}
                  >
                    {p.active ? 'Идэвхтэй' : 'Идэвхгүй'}
                  </button>
                  <button
                    type="button"
                    aria-label={`${p.code} устгах`}
                    onClick={() => handleDeletePromo(p.id)}
                    className="p-1.5 text-[#A1A6B3] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
      )}

      {/* Database Backup & Cross-Project Migration */}
      {settingsSection === 'migration' && (
        <section className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-5 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#272A34] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#090A0E] border border-[#272A34] flex items-center justify-center shrink-0">
                <Database className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6]">
                  Өгөгдлийн сан нөөцлөх & Шилжүүлэх
                </h3>
                <p className="text-[#A1A6B3] mt-0.5">
                  Бүх загвар, бүтээсэн ажил, захиалга, тохиргоо болон админ бүртгэлийг JSON файлаар татаж өөр Firebase төсөл рүү шилжүүлнэ.
                </p>
              </div>
            </div>
            <div className="rounded-lg bg-[#090A0E] border border-[#272A34] px-3 py-2 font-mono text-[11px] text-[#A1A6B3]">
              Төсөл: <span className="text-[#38BDF8] font-semibold">{activeFirebaseProject.projectId}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#090A0E] border border-[#272A34] p-4 space-y-3">
              <div>
                <p className="font-semibold text-[#F3F4F6] text-sm">1. Одоогийн өгөгдлийг татах (Export)</p>
                <p className="text-[#A1A6B3] mt-1 leading-relaxed">
                  Одоо холбогдсон <span className="font-mono text-[#F3F4F6]">{activeFirebaseProject.projectId}</span> өгөгдлийн сангийн бүх мэдээллийг нэг JSON файл болгон компьютертээ хадгална.
                </p>
              </div>
              <button
                type="button"
                disabled={exportingDb || importingDb}
                onClick={() => void handleExportDatabase()}
                className="w-full rounded-lg inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{exportingDb ? 'Татаж байна...' : 'Бүх өгөгдөл татах (Export JSON)'}</span>
              </button>
            </div>

            <div className="rounded-xl bg-[#090A0E] border border-[#272A34] p-4 space-y-3">
              <div>
                <p className="font-semibold text-[#F3F4F6] text-sm">2. Шинэ сан руу оруулах (Import)</p>
                <p className="text-[#A1A6B3] mt-1 leading-relaxed">
                  Шинэ төсөл рүү шилжсэний дараа өмнө нь татсан JSON файлаа сонгож бүх мэдээлэл болон захиалгын хяналтын кодуудыг сэргээнэ.
                </p>
              </div>
              <input
                ref={importFileRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleImportDatabaseFile(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={exportingDb || importingDb}
                onClick={() => importFileRef.current?.click()}
                className="w-full rounded-lg inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#2E90FA] hover:bg-[#38BDF8] disabled:opacity-50 text-white font-semibold cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{importingDb ? 'Оруулж байна...' : 'JSON файлаас оруулах (Import)'}</span>
              </button>
            </div>
          </div>

          {migrationStatus && (
            <div className="rounded-xl bg-[#090A0E] border border-[#272A34] px-4 py-3 text-[#F3F4F6] font-mono text-[11px]">
              {migrationStatus}
            </div>
          )}

          {importResult && (
            <div className="rounded-xl bg-[#090A0E] border border-emerald-500/35 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Шилжүүлгийн дүн ({activeFirebaseProject.projectId})</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px] text-[#A1A6B3]">
                <div>Тохиргоо: <span className="text-[#F3F4F6]">{importResult.storeConfig ? 'Тийм' : 'Үгүй'}</span></div>
                <div>Загвар: <span className="text-[#F3F4F6]">{importResult.products}</span></div>
                <div>Бүтээл: <span className="text-[#F3F4F6]">{importResult.pastWorks}</span></div>
                <div>Бөөний захиалга: <span className="text-[#F3F4F6]">{importResult.bulkOrders}</span></div>
                <div>Өмнөх захиалга: <span className="text-[#F3F4F6]">{importResult.orders}</span></div>
                <div>Админ (UID): <span className="text-[#F3F4F6]">{importResult.admins}</span></div>
                <div>Админ (И-мэйл): <span className="text-[#F3F4F6]">{importResult.adminEmails}</span></div>
              </div>
              {importResult.errors.length > 0 && (
                <div className="pt-2 border-t border-[#272A34] space-y-1 text-red-300 font-mono text-[11px] max-h-36 overflow-y-auto">
                  {importResult.errors.map((err, i) => (
                    <p key={i}>{err}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function AdminAccessTab({
  admins,
  adminEmails,
  currentUserEmail,
  currentUserUid,
  onSwitchAccount,
  showToast,
}: {
  admins: AdminUser[];
  adminEmails: AdminEmailInvite[];
  currentUserEmail: string;
  currentUserUid: string;
  onSwitchAccount: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [grantMode, setGrantMode] = useState<'email' | 'uid'>('email');
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'owner'>('admin');
  const [submitting, setSubmitting] = useState(false);
  const [confirmRemoveKey, setConfirmRemoveKey] = useState<string | null>(null);
  const [removingKey, setRemovingKey] = useState<string | null>(null);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      showToast('Хүчинтэй Google и-мэйл хаяг оруулна уу.');
      return;
    }
    const cleanUid = uid.trim();
    if (grantMode === 'uid' && !cleanUid) {
      showToast('Firebase UID дугаар оруулна уу.');
      return;
    }

    if (grantMode === 'email') {
      const inBootstrap = BOOTSTRAP_ADMIN_EMAILS.some((b) => b.toLowerCase() === cleanEmail);
      const inInvites = adminEmails.some((a) => a.email.trim().toLowerCase() === cleanEmail);
      if (inBootstrap || inInvites) {
        showToast(`${cleanEmail} аль хэдийн админ жагсаалтад бүртгэлтэй байна.`);
        return;
      }
    } else {
      const existingUid = admins.some((a) => a.uid === cleanUid);
      if (existingUid) {
        showToast('Энэ UID аль хэдийн админ жагсаалтад бүртгэлтэй байна.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (grantMode === 'email') {
        await addAdminEmail(cleanEmail, role, currentUserEmail);
        setEmail('');
        setRole('admin');
        showToast(`${cleanEmail} бүртгэлд админ эрх олголоо.`);
      } else {
        await addDelegatedAdmin(cleanUid, cleanEmail, role, currentUserEmail);
        setUid('');
        setEmail('');
        setRole('admin');
        showToast('UID бүртгэлээр шинэ админ эрх нэмэгдлээ.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Админ нэмэхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveEmail = async (emailDocId: string) => {
    const key = `email:${emailDocId}`;
    setRemovingKey(key);
    try {
      await removeAdminEmail(emailDocId);
      setConfirmRemoveKey(null);
      showToast('И-мэйл админ эрхийг цуцаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    } finally {
      setRemovingKey(null);
    }
  };

  const handleRemoveUid = async (targetUid: string) => {
    const key = `uid:${targetUid}`;
    setRemovingKey(key);
    try {
      await removeDelegatedAdmin(targetUid);
      setConfirmRemoveKey(null);
      showToast('UID админ эрхийг цуцаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    } finally {
      setRemovingKey(null);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-2xl bg-[#111319]/92 border border-[#272A34] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#272A34] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#090A0E] border border-[#272A34] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6]">
                Админ эрхийн удирдлага
              </h2>
              <p className="text-[#A1A6B3] mt-0.5">
                Өөр Google бүртгэлийн и-мэйлийг нэмж админ самбар руу хандах эрх олгоно уу
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onSwitchAccount()}
            className="rounded-lg inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#272A34] bg-[#090A0E] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Өөр Google хаягаар нэвтрэх</span>
          </button>
        </div>

        <div className="rounded-xl overflow-hidden divide-y divide-[#272A34] border border-[#272A34] bg-[#090A0E]">
          {BOOTSTRAP_ADMIN_EMAILS.map((adminEmail) => {
            const isPrimaryOwner = adminEmail.toLowerCase() === OWNER_EMAIL.toLowerCase();
            return (
              <div key={adminEmail} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[#F3F4F6] font-semibold">{adminEmail}</p>
                  <p className="text-[#A1A6B3] font-mono text-[11px] mt-0.5">
                    {isPrimaryOwner
                      ? 'Үндсэн эзэмшигч (Системийн үндсэн эрх)'
                      : 'Google бүртгэлээр шууд нэвтрэх үндсэн админ'}
                  </p>
                </div>
                <span className="font-mono text-[11px] uppercase text-[#38BDF8]">
                  {isPrimaryOwner ? 'OWNER' : 'ADMIN'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#090A0E] border border-[#272A34] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex border border-[#272A34] bg-[#111319] p-0.5">
              <button
                type="button"
                onClick={() => setGrantMode('email')}
                className={`px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  grantMode === 'email'
                    ? 'bg-[#2E90FA] text-white'
                    : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
                }`}
              >
                Google И-мэйлээр нэмэх
              </button>
              <button
                type="button"
                onClick={() => setGrantMode('uid')}
                className={`px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  grantMode === 'uid'
                    ? 'bg-[#2E90FA] text-white'
                    : 'text-[#A1A6B3] hover:text-[#F3F4F6]'
                }`}
              >
                Firebase UID-ээр нэмэх
              </button>
            </div>
          </div>

          <form
            onSubmit={handleAddAdmin}
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              grantMode === 'uid' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
            } gap-3`}
          >
            {grantMode === 'uid' && (
              <div>
                <label className="block text-[#A1A6B3] mb-1.5">Firebase UID *</label>
                <input
                  type="text"
                  required
                  value={uid}
                  onChange={(e) => setUid(e.target.value)}
                  placeholder="Жишээ: 7xK9mN..."
                  className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
                />
              </div>
            )}
            <div>
              <label className="block text-[#A1A6B3] mb-1.5">Google И-мэйл *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
              />
            </div>
            <div>
              <label className="block text-[#A1A6B3] mb-1.5">Эрхийн түвшин</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'admin' | 'owner')}
                className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
              >
                <option value="admin">Admin</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{submitting ? 'Нэмж байна...' : 'Шинэ админ нэмэх'}</span>
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-2">
          <p className="font-mono uppercase text-[11px] text-[#A1A6B3]">
            И-мэйлээр эрх олгогдсон бүртгэлүүд ({adminEmails.length})
          </p>
          <div className="divide-y divide-[#272A34] border border-[#272A34]">
            {adminEmails.length === 0 ? (
              <p className="p-5 text-[#A1A6B3] text-center">
                Нэмэлт и-мэйл бүртгэл одоогоор алга байна.
              </p>
            ) : (
              adminEmails.map((adm) => {
                const key = `email:${adm.id}`;
                const isSelf = adm.email.trim().toLowerCase() === currentUserEmail.trim().toLowerCase();
                const isOwnerRole = adm.role === 'owner';
                const confirming = confirmRemoveKey === key;
                return (
                  <div
                    key={adm.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Mail className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                      <div>
                        <p className="text-[#F3F4F6] font-medium">
                          {adm.email}
                          {isSelf && (
                            <span className="ml-2 text-[10px] font-mono text-[#38BDF8]">(Таны хаяг)</span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] text-[#A1A6B3]">
                          Нэмсэн: {adm.addedBy}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono uppercase text-[#38BDF8]">{adm.role}</span>
                      {confirming ? (
                        <div className="flex flex-wrap items-center gap-2 bg-red-950/35 border border-red-500/35 rounded-lg px-2.5 py-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span className="text-[11px] text-red-200">
                            {isSelf
                              ? 'Өөрийн эрхийг хасвал хандалт алдагдана!'
                              : isOwnerRole
                              ? 'Owner эрхтэй админыг хасах уу?'
                              : 'Эрхийг хасах уу?'}
                          </span>
                          <button
                            type="button"
                            disabled={removingKey === key}
                            onClick={() => void handleRemoveEmail(adm.id)}
                            className="rounded px-2 py-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Тийм, хасах
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveKey(null)}
                            className="rounded px-2 py-1 border border-[#272A34] text-[#A1A6B3] hover:text-[#F3F4F6] text-[11px] cursor-pointer"
                          >
                            Болих
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveKey(key)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-500/30 text-red-400 hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Хасах</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {admins.length > 0 && (
          <div className="space-y-2">
            <p className="font-mono uppercase text-[11px] text-[#A1A6B3]">
              UID-ээр эрх олгогдсон бүртгэлүүд ({admins.length})
            </p>
            <div className="divide-y divide-[#272A34] border border-[#272A34]">
              {admins.map((adm) => {
                const key = `uid:${adm.uid}`;
                const isSelf =
                  (Boolean(currentUserUid) && adm.uid === currentUserUid) ||
                  adm.email.trim().toLowerCase() === currentUserEmail.trim().toLowerCase();
                const isOwnerRole = adm.role === 'owner';
                const confirming = confirmRemoveKey === key;
                return (
                  <div
                    key={adm.uid}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-[#F3F4F6] font-medium">
                        {adm.email}
                        {isSelf && (
                          <span className="ml-2 text-[10px] font-mono text-[#38BDF8]">(Таны хаяг)</span>
                        )}
                      </p>
                      <p className="font-mono text-[11px] text-[#A1A6B3]">
                        UID: {adm.uid} · Нэмсэн: {adm.addedBy}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono uppercase text-[#A1A6B3]">{adm.role}</span>
                      {confirming ? (
                        <div className="flex flex-wrap items-center gap-2 bg-red-950/35 border border-red-500/35 rounded-lg px-2.5 py-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span className="text-[11px] text-red-200">
                            {isSelf
                              ? 'Өөрийн UID эрхийг хасвал хандалт алдагдана!'
                              : isOwnerRole
                              ? 'Owner эрхтэй админыг хасах уу?'
                              : 'UID эрхийг хасах уу?'}
                          </span>
                          <button
                            type="button"
                            disabled={removingKey === key}
                            onClick={() => void handleRemoveUid(adm.uid)}
                            className="rounded px-2 py-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Тийм, хасах
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveKey(null)}
                            className="rounded px-2 py-1 border border-[#272A34] text-[#A1A6B3] hover:text-[#F3F4F6] text-[11px] cursor-pointer"
                          >
                            Болих
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveKey(key)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-500/30 text-red-400 hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Хасах</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
