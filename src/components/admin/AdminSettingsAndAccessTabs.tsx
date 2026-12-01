import React, { useEffect, useState } from 'react';
import { LogIn, Mail, Plus, Save, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { BOOTSTRAP_ADMIN_EMAILS, OWNER_EMAIL } from '../../data/defaults';
import {
  addAdminEmail,
  addDelegatedAdmin,
  removeAdminEmail,
  removeDelegatedAdmin,
  saveStoreConfig,
} from '../../lib/firestoreService';
import { formatMnt, isValidEmail } from '../../utils/storeLogic';
import type { AdminEmailInvite, AdminUser, PromoCode, StoreConfig } from '../../types/store';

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
    <div className="space-y-6">
      {/* Bank & Shipping Settings */}
      <form
        onSubmit={handleSave}
        className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-6 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#272A34] pb-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F3F4F6]">
              Банк, Хүргэлт ба Холбоо барих тохиргоо
            </h2>
            <p className="text-[#A1A6B3] mt-0.5">
              Өөрчилсөн мэдээлэл нүүр хуудас болон төлбөрийн хэсэгт шууд шинэчлэгдэнэ.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold cursor-pointer"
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

          <div className="md:col-span-2">
            <label className="block text-[#A1A6B3] mb-1.5">Instagram / Сошиал холбоос</label>
            <input
              type="url"
              value={draft.instagramUrl}
              onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Холбоо барих утас</label>
            <input
              type="text"
              value={draft.contactPhone}
              onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Холбоо барих и-мэйл</label>
            <input
              type="email"
              value={draft.contactEmail}
              onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3.5 py-2.5 text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
            />
          </div>
        </div>
      </form>

      {/* Promo Codes Manager */}
      <section className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-5 text-xs">
        <div className="border-b border-[#272A34] pb-4">
          <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F3F4F6]">Промо кодууд</h3>
          <p className="text-[#A1A6B3] mt-0.5">
            Хэрэглэгчид зөвхөн сагсны цонхонд промо код оруулж хөнгөлөлт эдлэх боломжтой.
          </p>
        </div>

        <form
          onSubmit={handleAddPromo}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#090A0E] border border-[#272A34] p-4"
        >
          <div>
            <label className="block text-[#A1A6B3] mb-1.5">Код</label>
            <input
              type="text"
              required
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="DROP20"
              className="w-full bg-[#111319] border border-[#272A34] px-3 py-2 font-mono text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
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
  adminEmails,
  currentUserEmail,
  onSwitchAccount,
  showToast,
}: {
  admins: AdminUser[];
  adminEmails: AdminEmailInvite[];
  currentUserEmail: string;
  onSwitchAccount: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [grantMode, setGrantMode] = useState<'email' | 'uid'>('email');
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'owner'>('admin');
  const [submitting, setSubmitting] = useState(false);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      showToast('Хүчинтэй Google и-мэйл хаяг оруулна уу.');
      return;
    }
    if (grantMode === 'uid' && !uid.trim()) {
      showToast('Firebase UID дугаар оруулна уу.');
      return;
    }

    setSubmitting(true);
    try {
      if (grantMode === 'email') {
        await addAdminEmail(cleanEmail, role, currentUserEmail);
        setEmail('');
        setRole('admin');
        showToast(`${cleanEmail} бүртгэлд админ эрх олголоо. Энэ Google хаягаар шууд нэвтэрч орно уу.`);
      } else {
        await addDelegatedAdmin(uid.trim(), cleanEmail, role, currentUserEmail);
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
    try {
      await removeAdminEmail(emailDocId);
      showToast('И-мэйл админ эрхийг цуцаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    }
  };

  const handleRemoveUid = async (targetUid: string) => {
    try {
      await removeDelegatedAdmin(targetUid);
      showToast('UID админ эрхийг цуцаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#272A34] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#090A0E] border border-[#272A34] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F3F4F6]">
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#272A34] bg-[#090A0E] hover:border-[#2E90FA] text-[#F3F4F6] transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Өөр Google хаягаар нэвтрэх</span>
          </button>
        </div>

        {/* Bootstrapped Owner & Built-in Google Admins */}
        <div className="divide-y divide-[#272A34] border border-[#272A34] bg-[#090A0E]">
          {BOOTSTRAP_ADMIN_EMAILS.map((adminEmail) => {
            const isPrimaryOwner = adminEmail.toLowerCase() === OWNER_EMAIL.toLowerCase();
            return (
              <div
                key={adminEmail}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[#F3F4F6] font-semibold">{adminEmail}</p>
                  <p className="text-[#A1A6B3] font-mono text-[11px] mt-0.5">
                    {isPrimaryOwner
                      ? 'Үндсэн эзэмшигч (Системийн үндсэн эрх)'
                      : 'Google бүртгэлээр шууд нэвтрэх үндсэн админ'}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 border font-mono text-[11px] uppercase ${
                    isPrimaryOwner
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-[#2E90FA]/15 border-[#2E90FA]/40 text-[#38BDF8]'
                  }`}
                >
                  {isPrimaryOwner ? 'OWNER' : 'ADMIN'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Mode Toggle + Add Admin Form */}
        <div className="bg-[#090A0E] border border-[#272A34] p-4 space-y-3.5">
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
                Google И-мэйлээр нэмэх (Хялбар)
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
            <span className="text-[11px] text-[#A1A6B3]">
              {grantMode === 'email'
                ? 'Зөвхөн Google и-мэйл хаягийг оруулснаар шууд нэвтрэх эрхтэй болно'
                : 'Хэрэв хэрэглэгч UID-ээ илгээсэн бол UID-ээр холбоно'}
            </span>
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

        {/* Email-Authorized Admins List */}
        <div className="space-y-2">
          <p className="font-mono uppercase text-[11px] text-[#A1A6B3]">
            И-мэйлээр эрх олгогдсон бүртгэлүүд ({adminEmails.length})
          </p>
          <div className="divide-y divide-[#272A34] border border-[#272A34]">
            {adminEmails.length === 0 ? (
              <p className="p-5 text-[#A1A6B3] text-center">
                Нэмэлт и-мэйл бүртгэл одоогоор алга байна. Дээрээс Google и-мэйл оруулж нэмнэ үү.
              </p>
            ) : (
              adminEmails.map((adm) => (
                <div
                  key={adm.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                    <div>
                      <p className="text-[#F3F4F6] font-medium">{adm.email}</p>
                      <p className="font-mono text-[11px] text-[#A1A6B3]">
                        Нэмсэн: {adm.addedBy}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 bg-[#090A0E] border border-[#272A34] font-mono uppercase text-[#38BDF8]">
                      {adm.role}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEmail(adm.id)}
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

        {/* UID-Based Delegated Admins List */}
        {admins.length > 0 && (
          <div className="space-y-2">
            <p className="font-mono uppercase text-[11px] text-[#A1A6B3]">
              UID-ээр эрх олгогдсон бүртгэлүүд ({admins.length})
            </p>
            <div className="divide-y divide-[#272A34] border border-[#272A34]">
              {admins.map((adm) => (
                <div
                  key={adm.uid}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-[#F3F4F6] font-medium">{adm.email}</p>
                    <p className="font-mono text-[11px] text-[#A1A6B3]">
                      UID: {adm.uid} · Нэмсэн: {adm.addedBy}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono uppercase text-[#A1A6B3]">{adm.role}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveUid(adm.uid)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-500/30 text-red-400 hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Хасах</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
