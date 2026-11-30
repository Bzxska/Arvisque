import React, { useEffect, useState } from 'react';
import { Plus, Save, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { OWNER_EMAIL } from '../../data/defaults';
import {
  addDelegatedAdmin,
  removeDelegatedAdmin,
  saveStoreConfig,
} from '../../lib/firestoreService';
import { formatMnt } from '../../utils/storeLogic';
import type { AdminUser, PromoCode, StoreConfig } from '../../types/store';

export function AdminSettingsTab({
  storeConfig,
  showToast,
}: {
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<StoreConfig>(storeConfig);
  const [saving, setSaving] = useState(false);

  // New promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoValue, setPromoValue] = useState(10);
  const [promoMinSubtotal, setPromoMinSubtotal] = useState(0);

  useEffect(() => {
    setDraft(storeConfig);
  }, [storeConfig]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStoreConfig(draft);
      showToast('Банк, хүргэлт болон дэлгүүрийн тохиргоог хадгаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Хадгалахад алдаа гарлаа.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promoCode.trim().toUpperCase();
    if (!clean) return;
    if (draft.promoCodes.some((p) => p.code.toUpperCase() === clean)) {
      showToast('Энэ промо код аль хэдийн бүртгэлтэй байна.');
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
      showToast(`${clean} промо кодыг нэмлээ.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Промо код хадгалахад алдаа гарлаа.');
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
      showToast('Промо кодын төлөвийг шинэчиллээ.');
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
      showToast('Промо кодыг устгалаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Алдаа гарлаа.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Bank & Shipping Settings */}
      <form
        onSubmit={handleSave}
        className="bg-[#111319] border border-[#272A34] p-6 sm:p-8 space-y-6 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#272A34] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F4F6]">
              Банк, Хүргэлт ба Холбоо барих тохиргоо
            </h2>
            <p className="text-[#A1A1AA] mt-1">
              Өөрчилсөн мэдээлэл нүүр хуудас болон төлбөрийн хэсэгт шууд шинэчлэгдэнэ.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#F4F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Хадгалж байна...' : 'Хадгалах'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Хүлээн авах банк</label>
            <input
              type="text"
              value={draft.bankName}
              onChange={(e) => setDraft({ ...draft, bankName: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Данс эзэмшигчийн нэр</label>
            <input
              type="text"
              value={draft.bankAccountHolder}
              onChange={(e) => setDraft({ ...draft, bankAccountHolder: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Дансны дугаар</label>
            <input
              type="text"
              value={draft.bankAccountNumber}
              onChange={(e) => setDraft({ ...draft, bankAccountNumber: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Валютын тэмдэг</label>
            <input
              type="text"
              value={draft.currency}
              onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[#A1A1AA] mb-1.5">Шилжүүлгийн заавар</label>
            <textarea
              rows={2}
              value={draft.transferInstructions}
              onChange={(e) =>
                setDraft({ ...draft, transferInstructions: e.target.value })
              }
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>

          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Энгийн хүргэлтийн төлбөр (₮)</label>
            <input
              type="number"
              min={0}
              value={draft.shippingFee}
              onChange={(e) =>
                setDraft({ ...draft, shippingFee: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Үнэгүй хүргэлтийн босго дүн (₮)</label>
            <input
              type="number"
              min={0}
              value={draft.freeShippingThreshold}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>

          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Instagram / Сошиал холбоос</label>
            <input
              type="url"
              value={draft.instagramUrl}
              onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#A1A1AA] mb-1.5">Холбоо барих утас</label>
              <input
                type="text"
                value={draft.contactPhone}
                onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
                className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1.5">Холбоо барих и-мэйл</label>
              <input
                type="email"
                value={draft.contactEmail}
                onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Promo Codes Manager */}
      <section className="bg-[#111319] border border-[#272A34] p-6 sm:p-8 space-y-6 text-xs">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#F4F4F6]">Промо кодууд</h3>
          <p className="text-[#A1A1AA] mt-1">
            Хэрэглэгчид зөвхөн сагсны цонхонд промо код оруулж хөнгөлөлт эдлэх боломжтой.
          </p>
        </div>

        <form
          onSubmit={handleAddPromo}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-[#090A0E] border border-[#272A34] p-5"
        >
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Код</label>
            <input
              type="text"
              required
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="DROP20"
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F4F4F6]"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Төрөл</label>
            <select
              value={promoType}
              onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')}
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 text-[#F4F4F6]"
            >
              <option value="percent">Хувиар (%)</option>
              <option value="fixed">Тогтмол дүн (₮)</option>
            </select>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">
              Утга ({promoType === 'percent' ? '%' : '₮'})
            </label>
            <input
              type="number"
              min={1}
              required
              value={promoValue}
              onChange={(e) => setPromoValue(Number(e.target.value) || 0)}
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F4F4F6]"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Доод захиалга (₮)</label>
            <input
              type="number"
              min={0}
              value={promoMinSubtotal}
              onChange={(e) => setPromoMinSubtotal(Number(e.target.value) || 0)}
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F4F4F6]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#F4F4F6] hover:bg-white text-[#090A0E] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Код нэмэх</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-[#272A34] border border-[#272A34]">
          {draft.promoCodes.length === 0 ? (
            <p className="p-6 text-[#A1A1AA] text-center">Промо код бүртгэгдээгүй байна.</p>
          ) : (
            draft.promoCodes.map((p) => (
              <div
                key={p.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-[#F4F4F6] text-sm">{p.code}</span>
                  <span className="font-mono text-[#A1A1AA]">
                    {p.type === 'percent'
                      ? `-${p.value}%`
                      : `-${formatMnt(p.value, draft.currency)}`}
                  </span>
                  {p.minSubtotal ? (
                    <span className="text-[#A1A1AA]/75 font-mono">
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
                        : 'border-[#272A34] bg-[#090A0E] text-[#A1A1AA]'
                    }`}
                  >
                    {p.active ? 'Идэвхтэй' : 'Идэвхгүй'}
                  </button>
                  <button
                    type="button"
                    aria-label={`${p.code} устгах`}
                    onClick={() => handleDeletePromo(p.id)}
                    className="p-1.5 text-[#A1A1AA] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export function AdminAccessTab({
  admins,
  currentUserEmail,
  showToast,
}: {
  admins: AdminUser[];
  currentUserEmail: string;
  showToast: (msg: string) => void;
}) {
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'owner'>('admin');
  const [submitting, setSubmitting] = useState(false);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid.trim() || !email.trim()) return;
    setSubmitting(true);
    try {
      await addDelegatedAdmin(uid.trim(), email.trim(), role, currentUserEmail);
      setUid('');
      setEmail('');
      setRole('admin');
      showToast('Шинэ админ эрх нэмэгдлээ.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Админ нэмэхэд алдаа гарлаа.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (targetUid: string) => {
    try {
      await removeDelegatedAdmin(targetUid);
      showToast('Админ эрхийг цуцаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[#111319] border border-[#272A34] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-[#F4F4F6]" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F4F6]">
              Админ эрхийн удирдлага
            </h2>
            <p className="text-[#A1A1AA] mt-0.5">
              Үндсэн эзэмшигч болон итгэмжлэгдсэн админуудын жагсаалт.
            </p>
          </div>
        </div>

        {/* Bootstrapped Owner */}
        <div className="bg-[#090A0E] border border-[#272A34] p-5 flex items-center justify-between">
          <div>
            <p className="text-[#F4F4F6] font-semibold">{OWNER_EMAIL}</p>
            <p className="text-[#A1A1AA] font-mono text-[11px] mt-0.5">
              Үндсэн эзэмшигч (Системийн үндсэн эрх)
            </p>
          </div>
          <span className="font-mono text-emerald-400 uppercase">OWNER</span>
        </div>

        {/* Add Delegated Admin Form */}
        <form
          onSubmit={handleAddAdmin}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#090A0E] border border-[#272A34] p-5"
        >
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Firebase UID *</label>
            <input
              type="text"
              required
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="Жишээ: 7xK9mN..."
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F4F4F6]"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Google И-мэйл *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@arvisque.mn"
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 text-[#F4F4F6]"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1.5">Эрхийн түвшин</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'admin' | 'owner')}
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 text-[#F4F4F6]"
            >
              <option value="admin">Admin</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#F4F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Админ нэмэх</span>
            </button>
          </div>
        </form>

        {/* Delegated Admins List */}
        <div className="divide-y divide-[#272A34] border border-[#272A34]">
          {admins.length === 0 ? (
            <p className="p-6 text-[#A1A1AA] text-center">
              Нэмэлт итгэмжлэгдсэн админ бүртгэгдээгүй байна.
            </p>
          ) : (
            admins.map((adm) => (
              <div
                key={adm.uid}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[#F4F4F6] font-medium">{adm.email}</p>
                  <p className="font-mono text-[11px] text-[#A1A1AA]">
                    UID: {adm.uid} · Нэмсэн: {adm.addedBy}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono uppercase text-[#A1A1AA]">{adm.role}</span>
                  <button
                    type="button"
                    onClick={() => handleRemove(adm.uid)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-500/30 text-red-400 hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Хасах</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
