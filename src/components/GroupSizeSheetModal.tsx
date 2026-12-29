import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardPlus,
  Copy,
  Link2,
  Lock,
  LockOpen,
  Plus,
  Ruler,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DEFAULT_GARMENT_COLORS } from '../data/defaults';
import {
  createSizeSheet,
  deleteSizeSheetEntry,
  setSizeSheetActive,
  submitSizeSheetEntry,
  subscribeSizeSheet,
  subscribeSizeSheetEntries,
} from '../lib/firestoreService';
import {
  formatMnt,
  isNoSizeKey,
  isValidSizeSheetId,
  summarizeSizeSheetEntries,
} from '../utils/storeLogic';
import type { SizeSheet, SizeSheetEntry } from '../types/store';

function extractSheetIdInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('://') || trimmed.includes('?')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://example.com/${trimmed.replace(/^\/+/, '')}`);
      const q = url.searchParams.get('sheet');
      if (q) return q.trim().toUpperCase();
    }
  } catch {
    // ignore URL parse error and fall back to raw token
  }
  return trimmed.toUpperCase();
}

export function GroupSizeSheetModal() {
  const {
    sizeSheetOpen,
    activeSizeSheetId,
    sizeSheetPreset,
    openSizeSheet,
    closeSizeSheet,
    products,
    storeConfig,
    addBulkQuoteItem,
    setIsBagOpen,
    user,
    isAdmin,
    navigate,
    showToast,
  } = useStore();

  // Create/Join state (when activeSizeSheetId is null)
  const [selectedProductId, setSelectedProductId] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [colorInput, setColorInput] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [creating, setCreating] = useState(false);

  // Collaborative Sheet state (when activeSizeSheetId is set)
  const [sheet, setSheet] = useState<SizeSheet | null>(null);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [entries, setEntries] = useState<SizeSheetEntry[]>([]);
  const [memberName, setMemberName] = useState('');
  const [memberSize, setMemberSize] = useState('');
  const [memberQty, setMemberQty] = useState(1);
  const [memberNote, setMemberNote] = useState('');
  const [submittingEntry, setSubmittingEntry] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const selectableProducts = useMemo(() => {
    const active = products.filter((p) => p.active);
    return active.length > 0 ? active : products;
  }, [products]);

  const selectedProductObj = useMemo(
    () => selectableProducts.find((p) => p.id === selectedProductId) || selectableProducts[0] || null,
    [selectableProducts, selectedProductId]
  );

  // Sync preset product & color when opening create screen
  useEffect(() => {
    if (!sizeSheetOpen || activeSizeSheetId) return;
    const presetProd = sizeSheetPreset?.product || selectableProducts[0] || null;
    if (presetProd) {
      setSelectedProductId(presetProd.id);
      const colors =
        presetProd.availableColors && presetProd.availableColors.length > 0
          ? presetProd.availableColors
          : DEFAULT_GARMENT_COLORS;
      setColorInput(sizeSheetPreset?.color || colors[0]);
    }
    setTitleInput('');
    setJoinCodeInput('');
  }, [sizeSheetOpen, activeSizeSheetId, sizeSheetPreset, selectableProducts]);

  // Update default color when product selection changes on create screen
  useEffect(() => {
    if (!selectedProductObj || activeSizeSheetId) return;
    const colors =
      selectedProductObj.availableColors && selectedProductObj.availableColors.length > 0
        ? selectedProductObj.availableColors
        : DEFAULT_GARMENT_COLORS;
    if (!colors.includes(colorInput)) {
      setColorInput(colors[0]);
    }
  }, [selectedProductObj, activeSizeSheetId, colorInput]);

  // Subscribe to collaborative sheet + entries
  useEffect(() => {
    if (!sizeSheetOpen || !activeSizeSheetId) {
      setSheet(null);
      setEntries([]);
      setSheetLoading(false);
      return;
    }
    setSheetLoading(true);
    const unsubSheet = subscribeSizeSheet(
      activeSizeSheetId,
      (data) => {
        setSheet(data);
        setSheetLoading(false);
      },
      (err) => {
        setSheetLoading(false);
        showToast(err.message);
      }
    );
    const unsubEntries = subscribeSizeSheetEntries(
      activeSizeSheetId,
      (list) => setEntries(list),
      () => {
        // handled silently if sheet does not exist yet
      }
    );
    return () => {
      unsubSheet();
      unsubEntries();
    };
  }, [sizeSheetOpen, activeSizeSheetId, showToast]);

  // Preselect first valid size when sheet loads
  useEffect(() => {
    if (!sheet || !sheet.sizes.length) return;
    if (!sheet.sizes.includes(memberSize)) {
      setMemberSize(sheet.sizes[0]);
    }
  }, [sheet, memberSize]);

  // Escape key to close modal
  useEffect(() => {
    if (!sizeSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSizeSheet();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sizeSheetOpen, closeSizeSheet]);

  const summary = useMemo(
    () => summarizeSizeSheetEntries(entries, sheet?.sizes || []),
    [entries, sheet?.sizes]
  );

  if (!sizeSheetOpen) return null;

  const canManageSheet = Boolean(
    sheet &&
      (isAdmin ||
        (user && user.emailVerified && sheet.ownerUid && sheet.ownerUid === user.uid))
  );

  const shareUrl = sheet
    ? `${window.location.origin}/?sheet=${encodeURIComponent(sheet.id)}`
    : '';

  const copyShareUrl = async (urlToCopy: string) => {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
      showToast('Бүлгийн хэмжээ цуглуулах линкийг хууллаа!');
    } catch {
      showToast('Линкийг гараар хуулна уу.');
    }
  };

  const handleCreateSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleInput.trim();
    if (!cleanTitle) {
      showToast('Анги, баг эсвэл байгууллагын нэрээ оруулна уу.');
      return;
    }
    const prod = selectedProductObj;
    setCreating(true);
    try {
      const created = await createSizeSheet({
        title: cleanTitle,
        productId: prod?.id || 'custom',
        productSku: prod?.sku || 'ARV-CUSTOM',
        productName: prod?.name || 'Бөөний загвар',
        category: prod?.category || 'Бөөний хувцас',
        imageUrl: prod?.imageUrl || '',
        baseUnitPrice: prod?.price || 0,
        priceTiers: prod?.priceTiers,
        color: colorInput.trim() || DEFAULT_GARMENT_COLORS[0],
        customization: 'Чатаар тохирно',
        sizes: prod?.sizes && prod.sizes.length > 0 ? prod.sizes : ['XS', 'S', 'M', 'L', 'XL', '2XL'],
        ownerUid: user && user.emailVerified ? user.uid : '',
      });
      const createdUrl = `${window.location.origin}/?sheet=${encodeURIComponent(created.id)}`;
      openSizeSheet({ sheetId: created.id });
      void copyShareUrl(createdUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Хүснэгт үүсгэхэд алдаа гарлаа.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinSheet = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedId = extractSheetIdInput(joinCodeInput);
    if (!isValidSizeSheetId(parsedId)) {
      showToast('Зөв код эсвэл линк оруулна уу (жишээ: SZ-ABC123).');
      return;
    }
    openSizeSheet({ sheetId: parsedId });
  };

  const handleAddMemberEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheet) return;
    if (!sheet.active) {
      showToast('Энэ бүлгийн хүснэгт хаагдсан тул нэмэх боломжгүй.');
      return;
    }
    if (!memberName.trim()) {
      showToast('Өөрийн нэрээ оруулна уу.');
      return;
    }
    const chosenSize = memberSize || sheet.sizes[0] || 'M';
    setSubmittingEntry(true);
    try {
      await submitSizeSheetEntry(sheet.id, {
        memberName: memberName.trim(),
        size: chosenSize,
        quantity: Math.max(1, Math.min(500, Math.floor(Number(memberQty) || 1))),
        note: memberNote.trim(),
      });
      setMemberName('');
      setMemberQty(1);
      setMemberNote('');
      showToast('Таны хэмжээ амжилттай бүртгэгдлээ!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Хэмжээ бүртгэхэд алдаа гарлаа.');
    } finally {
      setSubmittingEntry(false);
    }
  };

  const handleImportToBag = () => {
    if (!sheet || summary.totalQty <= 0) {
      showToast('Одоогоор бүртгэгдсэн хэмжээ алга байна.');
      return;
    }
    const liveProduct = products.find((p) => p.id === sheet.productId);
    const res = addBulkQuoteItem({
      productId: liveProduct?.id || sheet.productId,
      sku: liveProduct?.sku || sheet.productSku,
      name: liveProduct?.name || sheet.productName,
      category: liveProduct?.category || sheet.category,
      imageUrl: liveProduct?.imageUrl || sheet.imageUrl,
      baseUnitPrice: liveProduct?.price ?? sheet.baseUnitPrice,
      priceTiers: liveProduct?.priceTiers ?? sheet.priceTiers,
      minOrderQty: 1,
      color: sheet.color,
      customization: sheet.customization || 'Чатаар тохирно',
      customNote: `Хэмжээний линк (${sheet.id}): ${sheet.title}`,
      sizeBreakdown: summary.sizeBreakdown,
      totalQty: summary.totalQty,
    });
    if (res.ok) {
      closeSizeSheet();
      setIsBagOpen(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-size-sheet-title"
      className="fixed inset-0 z-[55] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto"
      onClick={closeSizeSheet}
    >
      <div
        className="w-full max-w-3xl rounded-3xl overflow-hidden bg-[#111319] border border-[#272A34] my-auto max-h-[92vh] flex flex-col shadow-[0_28px_80px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#272A34] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 text-[#38BDF8] shrink-0" />
            <div className="min-w-0">
              <h2
                id="group-size-sheet-title"
                className="font-display text-base sm:text-lg font-semibold text-[#F3F4F6] truncate"
              >
                {activeSizeSheetId
                  ? sheet?.title || `Хэмжээ цуглуулах хуудас (${activeSizeSheetId})`
                  : 'Анги, багаас хэмжээ цуглуулах линк'}
              </h2>
              <p className="text-[11px] text-[#A1A6B3] truncate">
                {activeSizeSheetId
                  ? 'Гишүүн бүр өөрийн нэр болон хэмжээгээ оруулахад нийт тоо автоматаар нэгтгэгдэнэ.'
                  : 'Хуваалцдаг линк үүсгээд ангийнхан, хамт олон руугаа явуулаарай.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Цонх хаах"
            onClick={closeSizeSheet}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#A1A6B3] hover:text-[#F3F4F6] hover:bg-[#090A0E] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {!activeSizeSheetId ? (
            <>
              {/* Create New Sheet Form */}
              <form
                onSubmit={handleCreateSheet}
                className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-4 sm:p-5 space-y-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono uppercase tracking-wider text-[#38BDF8]">
                    1. Шинэ цуглуулах линк үүсгэх
                  </p>
                  <p className="text-xs text-[#A1A6B3]">
                    Линк үүссэний дараа групп чат руу хуваалцаж хүн бүрийн хэмжээг нэг дороос цуглуулаарай.
                  </p>
                </div>

                <div>
                  <label htmlFor="sheet-title-input" className="block text-xs text-[#A1A6B3] mb-1.5">
                    Анги / Баг / Байгууллагын нэр *
                  </label>
                  <input
                    id="sheet-title-input"
                    type="text"
                    required
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder="Жишээ: МУИС МТЭС 4А анги · Төгсөлтийн цамц"
                    className="w-full rounded-xl bg-[#111319] border border-[#272A34] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#A1A6B3]/55 focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>

                {selectableProducts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="sheet-product-select" className="block text-xs text-[#A1A6B3] mb-1.5">
                        Загвар сонгох *
                      </label>
                      <select
                        id="sheet-product-select"
                        value={selectedProductObj?.id || ''}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                        className="w-full rounded-xl bg-[#111319] border border-[#272A34] px-3.5 py-2.5 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                      >
                        {selectableProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({formatMnt(p.price, storeConfig.currency)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="sheet-color-select" className="block text-xs text-[#A1A6B3] mb-1.5">
                        Хувцасны өнгө
                      </label>
                      <select
                        id="sheet-color-select"
                        value={colorInput}
                        onChange={(e) => setColorInput(e.target.value)}
                        className="w-full rounded-xl bg-[#111319] border border-[#272A34] px-3.5 py-2.5 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                      >
                        {(
                          (selectedProductObj?.availableColors?.length
                            ? selectedProductObj.availableColors
                            : DEFAULT_GARMENT_COLORS)
                        ).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creating || selectableProducts.length === 0}
                  className="w-full rounded-full inline-flex items-center justify-center gap-2 py-3 px-6 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Link2 className="w-4 h-4" />
                  <span>{creating ? 'Линк үүсгэж байна...' : 'Хэмжээ цуглуулах линк үүсгэх'}</span>
                </button>
              </form>

              {/* Join Existing Sheet by Code or Link */}
              <form
                onSubmit={handleJoinSheet}
                className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-4 sm:p-5 space-y-3"
              >
                <p className="text-xs font-mono uppercase tracking-wider text-[#A1A6B3]">
                  2. Бэлэн линк эсвэл кодоор нээх
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder="Код (SZ-ABC123) эсвэл линк оруулах..."
                    className="flex-1 rounded-xl bg-[#111319] border border-[#272A34] px-3.5 py-2 text-xs font-mono text-[#F3F4F6] placeholder:text-[#A1A6B3]/55 focus:outline-none focus:border-[#38BDF8]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl px-4 py-2 bg-[#111319] border border-[#272A34] hover:border-[#38BDF8] text-xs font-semibold text-[#F3F4F6] cursor-pointer whitespace-nowrap"
                  >
                    Нээх
                  </button>
                </div>
              </form>
            </>
          ) : sheetLoading ? (
            <div className="py-16 text-center text-xs font-mono text-[#A1A6B3]">
              Бүлгийн хэмжээний хуудсыг ачааллаж байна...
            </div>
          ) : !sheet ? (
            <div className="py-14 text-center space-y-4">
              <p className="text-sm font-medium text-[#F3F4F6]">
                &ldquo;{activeSizeSheetId}&rdquo; кодтой хэмжээний хүснэгт олдсонгүй.
              </p>
              <button
                type="button"
                onClick={() => openSizeSheet()}
                className="rounded-full px-5 py-2.5 bg-[#F3F4F6] hover:bg-white text-[#090A0E] text-xs font-semibold cursor-pointer"
              >
                Шинэ линк үүсгэх
              </button>
            </div>
          ) : (
            <>
              {/* Product + Share Link Strip */}
              <div className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {sheet.imageUrl && (
                      <img
                        src={sheet.imageUrl}
                        alt={sheet.productName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-14 rounded-xl object-cover bg-[#111319] border border-[#272A34] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F3F4F6] truncate">
                        {sheet.productName}
                      </p>
                      <p className="text-xs text-[#A1A6B3] truncate">
                        Өнгө: <strong className="text-[#F3F4F6]">{sheet.color}</strong> ·{' '}
                        <span className={sheet.active ? 'text-emerald-400' : 'text-amber-400'}>
                          {sheet.active ? 'Идэвхтэй цуглуулж байна' : 'Хаагдсан'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canManageSheet && (
                      <button
                        type="button"
                        onClick={() => void setSizeSheetActive(sheet.id, !sheet.active)}
                        className="rounded-full inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#111319] hover:border-[#38BDF8] text-xs text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
                      >
                        {sheet.active ? (
                          <>
                            <Lock className="w-3.5 h-3.5 text-amber-400" />
                            <span>Хаах</span>
                          </>
                        ) : (
                          <>
                            <LockOpen className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Нээх</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void copyShareUrl(shareUrl)}
                      className="rounded-full inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2E90FA] hover:bg-[#38BDF8] text-white text-xs font-semibold cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Хуулсан' : 'Линк хуулах'}</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-[#111319] border border-[#272A34] px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-mono text-[#A1A6B3]">
                  <span className="truncate">{shareUrl}</span>
                  <span className="text-[#38BDF8] shrink-0 font-semibold">{sheet.id}</span>
                </div>
              </div>

              {/* Live Per-Size Tally */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono uppercase tracking-wider text-[#38BDF8]">
                    Одоогийн нийлбэр ({summary.entryCount} хүн · {summary.totalQty} ш)
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {Object.entries(summary.sizeBreakdown).map(([sz, count]) => (
                    <div
                      key={sz}
                      className={`rounded-xl border p-2.5 text-center ${
                        count > 0
                          ? 'bg-[#2E90FA]/12 border-[#38BDF8]/60'
                          : 'bg-[#090A0E] border-[#272A34]'
                      }`}
                    >
                      <span className="block font-mono text-[11px] text-[#A1A6B3]">
                        {isNoSizeKey(sz) ? 'Тоо' : sz}
                      </span>
                      <span className="block font-mono text-base font-bold text-[#F3F4F6] tabular-nums mt-0.5">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Member Size Submission Form */}
              {sheet.active ? (
                <form
                  onSubmit={handleAddMemberEntry}
                  className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#F3F4F6]">
                      Өөрийн нэр ба хэмжээгээ нэмэх
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        closeSizeSheet();
                        navigate('sizing');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      <Ruler className="w-3 h-3" />
                      <span>Хэмжээ тооцоолуур шалгах</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <label htmlFor="member-name-input" className="block text-[11px] text-[#A1A6B3] mb-1">
                        Таны нэр *
                      </label>
                      <input
                        id="member-name-input"
                        type="text"
                        required
                        value={memberName}
                        onChange={(e) => setMemberName(e.target.value)}
                        placeholder="Жишээ: Анужин"
                        className="w-full rounded-xl bg-[#111319] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label htmlFor="member-size-select" className="block text-[11px] text-[#A1A6B3] mb-1">
                        Хэмжээ *
                      </label>
                      <select
                        id="member-size-select"
                        value={memberSize}
                        onChange={(e) => setMemberSize(e.target.value)}
                        className="w-full rounded-xl bg-[#111319] border border-[#272A34] px-3 py-2 text-xs font-mono text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                      >
                        {sheet.sizes.map((sz) => (
                          <option key={sz} value={sz}>
                            {isNoSizeKey(sz) ? 'Стандарт' : sz}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="member-qty-input" className="block text-[11px] text-[#A1A6B3] mb-1">
                        Тоо *
                      </label>
                      <input
                        id="member-qty-input"
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={memberQty}
                        onChange={(e) => setMemberQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full rounded-xl bg-[#111319] border border-[#272A34] px-3 py-2 text-xs font-mono text-[#F3F4F6] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-end">
                      <button
                        type="submit"
                        disabled={submittingEntry}
                        className="w-full rounded-xl inline-flex items-center justify-center gap-1 py-2 px-3 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{submittingEntry ? '...' : 'Нэмэх'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={memberNote}
                      onChange={(e) => setMemberNote(e.target.value)}
                      placeholder="Нэмэлт тэмдэглэл (заавал биш — ж: ард бичүүлэх хоч г.м.)"
                      className="w-full rounded-xl bg-[#111319] border border-[#272A34] px-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/55 focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </form>
              ) : (
                <div className="rounded-xl bg-amber-950/30 border border-amber-500/35 px-4 py-3 text-xs text-amber-200">
                  Зохион байгуулагч энэ хүснэгтийг түр хаасан байна. Одоо байгаа нийлбэрээр захиалга руу оруулж болно.
                </div>
              )}

              {/* Registered Entries List */}
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#A1A6B3]">
                  Бүртгүүлсэн гишүүд ({entries.length})
                </p>
                {entries.length === 0 ? (
                  <p className="rounded-2xl bg-[#090A0E] border border-[#272A34] p-6 text-center text-xs text-[#A1A6B3]">
                    Одоогоор хэн ч хэмжээгээ оруулаагүй байна. Дээрх хэсгээс эхэлж бүртгүүлээрэй.
                  </p>
                ) : (
                  <div className="rounded-2xl overflow-hidden border border-[#272A34] divide-y divide-[#272A34] bg-[#090A0E]">
                    {entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#F3F4F6] truncate">{entry.memberName}</p>
                          {entry.note && (
                            <p className="text-[11px] text-[#A1A6B3] truncate">{entry.note}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="rounded-lg px-2.5 py-1 bg-[#111319] border border-[#272A34] font-mono text-[#38BDF8] font-semibold">
                            {isNoSizeKey(entry.size) ? 'Стандарт' : entry.size} × {entry.quantity}
                          </span>
                          {canManageSheet && (
                            <button
                              type="button"
                              aria-label={`${entry.memberName} устгах`}
                              onClick={() => void deleteSizeSheetEntry(sheet.id, entry.id)}
                              className="p-1 text-[#A1A6B3] hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer CTA when inspecting an active sheet with entries */}
        {activeSizeSheetId && sheet && (
          <div className="px-5 sm:px-6 py-4 border-t border-[#272A34] bg-[#090A0E] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openSizeSheet()}
              className="text-xs text-[#A1A6B3] hover:text-[#F3F4F6] cursor-pointer"
            >
              ← Өөр линк үүсгэх / нээх
            </button>

            <button
              type="button"
              disabled={summary.totalQty <= 0}
              onClick={handleImportToBag}
              className="rounded-full inline-flex items-center gap-2 px-5 py-2.5 bg-[#F3F4F6] hover:bg-white disabled:bg-[#272A34] disabled:text-[#A1A6B3] disabled:cursor-not-allowed text-[#090A0E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <ClipboardPlus className="w-4 h-4" />
              <span>Захиалгын жагсаалт руу оруулах ({summary.totalQty} ш)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
