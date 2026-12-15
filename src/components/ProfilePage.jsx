import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Save,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { authApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { INDONESIA_PROVINCES, formatApiError, validateImageFile } from '../utils/upload';

const inputClass =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-navy-700 focus:ring-2 focus:ring-navy-900/10';

export default function ProfilePage({
  customer,
  onSave,
  onAvatarUpdated,
  onNotice,
  onCancel,
}) {
  const { t } = useLanguage();
  const tp = t.customer.profile;

  const buildForm = (src = {}) => ({
    name: src?.name || '',
    institution_name: src?.institution_name || '',
    email: src?.email || '',
    phone_wa: src?.phone_wa || '',
    province: src?.province || '',
    address: src?.address || '',
  });

  const [form, setForm] = useState(() => buildForm(customer));
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [mapQuery, setMapQuery] = useState(() => customer?.address || 'Yogyakarta');

  // Avatar upload state (BE POST /auth/me/avatar)
  const fileInputRef = useRef(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);

  // Change password state (BE PATCH /auth/me/password)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  useEffect(() => {
    setForm(buildForm(customer));
    setAvatarImgFailed(false);
    if (customer?.address) {
      setMapQuery(customer.address);
    }
  }, [customer]);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setSaved(false);
    setSaveError('');
  };

  const handleSearchAddressOnMap = () => {
    const query = (form.address || '').trim();
    if (!query) return;
    setMapQuery(query);
  };

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery || 'Yogyakarta')}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  const externalMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery || 'Yogyakarta')}`;

  const submitProfile = async (event) => {
    event.preventDefault();
    setSaveError('');
    setSaved(false);

    if (!form.name.trim() || !form.phone_wa.trim()) {
      setSaveError(tp.errRequired);
      return;
    }

    setIsSaving(true);
    try {
      await onSave?.(form);
      setSaved(true);
      if (form.address.trim()) {
        setMapQuery(form.address.trim());
      }
    } catch (err) {
      setSaveError(err.errors?.[0]?.message || err.message || tp.errSaveFailed);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setPasswordFeedback({
        type: 'error',
        message: tp.errPasswordRule,
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({
        type: 'error',
        message: tp.errPasswordMismatch,
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      await authApi.updatePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordFeedback({
        type: 'success',
        message: tp.passwordUpdated,
      });
      onNotice?.(tp.passwordUpdatedNotice);
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        message: err.errors?.[0]?.message || err.message || tp.errPasswordFailed,
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarError('');

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setAvatarError(validation.error);
      onNotice?.(validation.error);
      event.target.value = '';
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const res = await authApi.uploadAvatar(file);
      const updatedUser = res?.data?.user || {
        ...customer,
        avatar_url: res?.data?.avatar_url || customer?.avatar_url || null,
      };
      setAvatarImgFailed(false);
      onAvatarUpdated?.(updatedUser);
      onNotice?.(tp.avatarUpdatedNotice);
    } catch (err) {
      const msg = formatApiError(err, tp.errAvatarFailed);
      setAvatarError(msg);
      onNotice?.(msg);
    } finally {
      setIsUploadingAvatar(false);
      event.target.value = '';
    }
  };

  const filledFields = [
    form.name,
    form.phone_wa,
    form.institution_name,
    form.province,
    form.address,
  ].filter((v) => Boolean(v && String(v).trim())).length;
  const completenessPercent = Math.round(((filledFields + 1) / 6) * 100);

  return (
    <div className="w-full space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
              {tp.eyebrow}
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">{tp.title}</h2>
            <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-500">
              {tp.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> {tp.protectedBadge}
          </div>
        </div>
      </section>

      <form onSubmit={submitProfile} className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p className="text-[9px] font-mono font-bold text-gold-700">{tp.section1Tag}</p>
              <h3 className="mt-1 text-xs font-extrabold text-navy-900">{tp.section1Title}</h3>
            </div>
            <span className="hidden text-[9px] font-bold text-slate-400 sm:block">{tp.section1Badge}</span>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
            <div className="space-y-3">
              {/* Foto Profil Avatar + Upload File (POST /auth/me/avatar) */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center gap-4">
                  {customer?.avatar_url && !avatarImgFailed ? (
                    <img
                      src={customer.avatar_url}
                      alt={form.name || tp.avatarTitle}
                      onError={() => setAvatarImgFailed(true)}
                      className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-lg font-black text-amber-300 shadow-sm">
                      {(form.name || 'P').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-navy-900">{tp.avatarTitle}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
                      {tp.avatarDesc}
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/15 bg-white px-3 py-2 text-[10px] font-bold text-navy-900 shadow-2xs transition hover:bg-navy-900 hover:text-white disabled:opacity-60"
                  >
                    {isUploadingAvatar ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>{tp.uploadingBtn}</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" />
                        <span>{customer?.avatar_url ? tp.changePhotoBtn : tp.uploadPhotoBtn}</span>
                      </>
                    )}
                  </button>
                </div>
                {avatarError && (
                  <p className="text-[10px] font-semibold text-rose-600">{avatarError}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-[10px] font-bold text-slate-700">
                  {tp.fullNameLabel}
                  <span className="relative block">
                    <UserRound className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      value={form.name}
                      onChange={updateField('name')}
                      placeholder={tp.fullNamePh}
                      className={`${inputClass} pl-9`}
                    />
                  </span>
                </label>

                <label className="text-[10px] font-bold text-slate-700">
                  {tp.institutionLabel}
                  <span className="relative block">
                    <Building2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={form.institution_name}
                      onChange={updateField('institution_name')}
                      placeholder={tp.institutionPh}
                      className={`${inputClass} pl-9`}
                    />
                  </span>
                </label>

                <label className="text-[10px] font-bold text-slate-700">
                  {tp.emailLabel}
                  <span className="relative block">
                    <Mail className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={form.email}
                      readOnly
                      disabled
                      className={`${inputClass} cursor-not-allowed bg-slate-100 pl-9 pr-9 text-slate-500`}
                    />
                    <Lock className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </span>
                  <span className="mt-1 block text-[9px] font-normal text-slate-400">
                    {tp.emailNote}
                  </span>
                </label>

                <label className="text-[10px] font-bold text-slate-700">
                  {tp.phoneLabel}
                  <span className="relative block">
                    <Phone className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      type="tel"
                      value={form.phone_wa}
                      onChange={updateField('phone_wa')}
                      placeholder="081234567890"
                      className={`${inputClass} pl-9`}
                    />
                  </span>
                  <span className="mt-1 block text-[9px] font-normal text-slate-400">
                    {tp.phoneNote}
                  </span>
                </label>
              </div>
            </div>

            <aside className="rounded-xl bg-[#f7f9fc] p-3.5 border border-slate-100 flex flex-col justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold text-navy-900">
                  <Lock className="h-3.5 w-3.5 text-gold-700" /> {tp.lockedEmailTitle}
                </p>
                <p className="mt-1.5 break-all text-[10px] font-semibold text-slate-600">
                  {form.email || '-'}
                </p>
              </div>
              <div className="mt-4">
                <p className="text-[9px] font-bold text-slate-500">{tp.completenessTitle}</p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${completenessPercent}%` }}
                  />
                </div>
                <p className="mt-1 text-[9px] font-bold text-emerald-700">
                  {tp.completenessValue(completenessPercent)}
                </p>
              </div>
            </aside>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="border-b border-slate-100 pb-3">
            <p className="text-[9px] font-mono font-bold text-gold-700">
              {tp.section2Tag}
            </p>
            <h3 className="mt-1 text-xs font-extrabold text-navy-900">{tp.section2Title}</h3>
          </div>
          <div className="mt-4 space-y-3">
            <label className="block text-[10px] font-bold text-slate-700">
              {tp.provinceLabel}
              <span className="relative block">
                <MapPin className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  list="profile-province-options"
                  value={form.province}
                  onChange={updateField('province')}
                  placeholder={tp.provincePh}
                  className={`${inputClass} pl-9`}
                />
                <datalist id="profile-province-options">
                  {INDONESIA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov} />
                  ))}
                </datalist>
              </span>
              <span className="mt-1 block text-[9px] font-normal text-slate-400">
                {tp.provinceNote}
              </span>
            </label>

            <label className="block text-[10px] font-bold text-slate-700">
              {tp.addressLabel}
              <span className="relative block">
                <MapPin className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
                <textarea
                  rows="3"
                  value={form.address}
                  onChange={updateField('address')}
                  placeholder={tp.addressPh}
                  className={`${inputClass} resize-y pl-9`}
                />
              </span>
              <span className="mt-1 block text-[9px] font-normal text-slate-400">
                {tp.addressNote}
              </span>
            </label>

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold text-slate-700">{tp.mapPreviewTitle}</p>
                  <p className="text-[9px] text-slate-400">
                    {tp.mapPreviewDesc}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSearchAddressOnMap}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[9px] font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <Search className="h-3 w-3 text-navy-800" /> {tp.refreshMapBtn}
                  </button>
                  <a
                    href={externalMapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-1.5 text-[9px] font-bold text-white transition hover:bg-navy-800"
                  >
                    <Navigation className="h-3 w-3" /> {tp.openMapsBtn} <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-inner">
                <iframe
                  title={tp.mapIframeTitle}
                  src={embedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-56 w-full border-0 sm:h-64"
                />
              </div>
            </div>
          </div>
        </section>

        {saveError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {saveError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:px-5">
          <p className="flex items-center gap-1.5 text-[10px] text-emerald-700">
            {saved && (
              <>
                <CheckCircle2 className="h-4 w-4" /> {tp.savedSuccess}
              </>
            )}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" /> {tp.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-[10px] font-bold text-white shadow-sm hover:bg-navy-800 disabled:opacity-60"
            >
              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>{isSaving ? tp.savingBtn : tp.saveBtn}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Change Password Form (BE PATCH /auth/me/password) */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 space-y-4"
      >
        <div className="border-b border-slate-100 pb-3">
          <p className="text-[9px] font-mono font-bold text-gold-700">{tp.section3Tag}</p>
          <h3 className="mt-1 text-xs font-extrabold text-navy-900">{tp.section3Title}</h3>
        </div>

        {passwordFeedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              passwordFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {passwordFeedback.message}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-[10px] font-bold text-slate-700">
            {tp.currentPwLabel}
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder={tp.currentPwPh}
              className={inputClass}
            />
          </label>
          <label className="text-[10px] font-bold text-slate-700">
            {tp.newPwLabel}
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={tp.newPwPh}
              className={inputClass}
            />
          </label>
          <label className="text-[10px] font-bold text-slate-700">
            {tp.confirmPwLabel}
            <input
              type="password"
              required
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder={tp.confirmPwPh}
              className={inputClass}
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isChangingPassword}
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900 bg-white px-4 py-2 text-[10px] font-bold text-navy-900 transition hover:bg-navy-900 hover:text-white disabled:opacity-60"
          >
            {isChangingPassword ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" />
            )}
            <span>{isChangingPassword ? tp.updatingPwBtn : tp.updatePwBtn}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
