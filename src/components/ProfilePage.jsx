import React, { useEffect, useState } from 'react';
import { AtSign, Building2, CheckCircle2, Download, Mail, MapPin, Save, ShieldCheck, UserRound, X } from 'lucide-react';
import { CUSTOMER_PROFILE } from '../data/customerData';
import { getToken } from '../services/api';

const inputClass =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-navy-700 focus:ring-2 focus:ring-navy-900/10';

export default function ProfilePage({ customer = CUSTOMER_PROFILE, onSave, onCancel }) {
  const buildForm = (src) => {
    const base = getToken() ? { role: 'PIC Pengadaan', school: '', address: '', whatsapp: '', email: '', contactName: '' } : CUSTOMER_PROFILE;
    return {
      ...base,
      ...src,
      contactName: src?.contactName || src?.name || base.contactName || '',
      whatsapp: src?.whatsapp || src?.phone_wa || src?.phone || base.whatsapp || '',
      school: src?.school || src?.institution_name || base.school || '',
      address: src?.address || base.address || '',
      email: src?.email || base.email || '',
    };
  };

  const [form, setForm] = useState(() => buildForm(customer));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(buildForm(customer));
  }, [customer]);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setSaved(false);
  };

  const submitProfile = (event) => {
    event.preventDefault();
    onSave?.(form);
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-700">
          Portal Pelanggan / Pengaturan Profil
        </p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-navy-900 sm:text-xl">Pengaturan Profil Sekolah</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
              Pastikan data penanggung jawab, kontak, dan alamat pengiriman selalu sesuai untuk keperluan pesanan.
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-[9px] font-extrabold text-emerald-800">
            <ShieldCheck className="h-4 w-4" /> Akun sekolah terverifikasi
          </div>
        </div>
      </section>

      <form onSubmit={submitProfile} className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p className="text-[9px] font-mono font-bold text-gold-700">01 / IDENTITAS SEKOLAH &amp; PEMBINA</p>
              <h3 className="mt-1 text-xs font-extrabold text-navy-900">Informasi utama pemesan</h3>
            </div>
            <span className="hidden text-[9px] font-bold text-slate-400 sm:block">Profil Publik SPK</span>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[10px] font-bold text-slate-700 sm:col-span-2">
                Nama Sekolah / Sanggar / Lembaga *
                <span className="relative block">
                  <Building2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input required value={form.school} onChange={updateField('school')} className={`${inputClass} pl-9`} />
                </span>
              </label>
              <label className="text-[10px] font-bold text-slate-700">
                Nama Lengkap Penanggung Jawab *
                <span className="relative block">
                  <UserRound className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input required value={form.contactName} onChange={updateField('contactName')} className={`${inputClass} pl-9`} />
                </span>
              </label>
              <label className="text-[10px] font-bold text-slate-700">
                Jabatan / Peran Pengadaan *
                <input required value={form.role} onChange={updateField('role')} className={inputClass} />
              </label>
            </div>
            <aside className="rounded-xl bg-[#f7f9fc] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-extrabold text-navy-900">
                <Mail className="h-3.5 w-3.5 text-gold-700" /> Alamat Email Kedinasan
              </p>
              <p className="mt-2 break-all text-[10px] font-semibold text-slate-600">{form.email}</p>
              <p className="mt-4 text-[9px] font-bold text-slate-500">Tingkat Kelengkapan Profil</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full w-full rounded-full bg-emerald-500" />
              </div>
              <p className="mt-1 text-[9px] font-bold text-emerald-700">100% (Lengkap)</p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-white p-2.5">
                <p className="text-[9px] font-bold text-slate-600">Template BAST Dinas</p>
                <p className="mt-1 text-[9px] text-slate-400">Format Serah Terima Alat 2025</p>
                <button type="button" className="mt-2 flex items-center gap-1 text-[9px] font-bold text-navy-800">
                  <Download className="h-3 w-3" /> Unduh format
                </button>
              </div>
            </aside>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="border-b border-slate-100 pb-3">
            <p className="text-[9px] font-mono font-bold text-gold-700">02 / SALURAN KOMUNIKASI CEPAT (WHATSAPP)</p>
            <h3 className="mt-1 text-xs font-extrabold text-navy-900">Informasi komunikasi dan notifikasi</h3>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-[10px] font-bold text-slate-700">
              Nomor WhatsApp Aktif *
              <span className="relative block">
                <AtSign className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input required type="tel" value={form.whatsapp} onChange={updateField('whatsapp')} className={`${inputClass} pl-9`} />
              </span>
              <span className="mt-1 block text-[9px] font-normal text-slate-400">Gunakan nomor aktif untuk konfirmasi pesanan.</span>
            </label>
            <label className="text-[10px] font-bold text-slate-700">
              Email Kedinasan *
              <span className="relative block">
                <Mail className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input required type="email" value={form.email} onChange={updateField('email')} className={`${inputClass} pl-9`} />
              </span>
              <span className="mt-1 block text-[9px] font-normal text-slate-400">Untuk dokumen transaksi dan informasi pesanan.</span>
            </label>
          </div>
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-[10px] leading-relaxed text-slate-600">
            <input type="checkbox" defaultChecked className="mt-0.5 accent-[#0f2744]" />
            <span><strong className="text-slate-800">Terima update notifikasi produksi via WhatsApp.</strong> Pembaruan status konfirmasi, pengerjaan, dan pengiriman pesanan dapat dikirim ke nomor ini.</span>
          </label>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="border-b border-slate-100 pb-3">
            <p className="text-[9px] font-mono font-bold text-gold-700">03 / ALAMAT PENGIRIMAN LOGISTIK &amp; EKSPEDISI</p>
            <h3 className="mt-1 text-xs font-extrabold text-navy-900">Lokasi penerimaan pesanan</h3>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-[10px] font-bold text-slate-700 sm:col-span-2">
              Alamat Lengkap Tujuan Kirim *
              <span className="relative block">
                <MapPin className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
                <textarea required rows="3" value={form.address} onChange={updateField('address')} className={`${inputClass} resize-y pl-9`} />
              </span>
            </label>
            <label className="text-[10px] font-bold text-slate-700 sm:col-span-2">
              Catatan Penerima &amp; Titik Bongkar Muat
              <input value={form.deliveryNote} onChange={updateField('deliveryNote')} className={inputClass} />
              <span className="mt-1 block text-[9px] font-normal text-slate-400">Tambahkan petunjuk akses atau nama penerima pesanan.</span>
            </label>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:px-5">
          <p className="flex items-center gap-1.5 text-[10px] text-emerald-700">
            {saved && <><CheckCircle2 className="h-4 w-4" /> Perubahan tersimpan di sesi ini.</>}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onCancel} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-50">
              <X className="h-3.5 w-3.5" /> Batal
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-[10px] font-bold text-white shadow-sm hover:bg-navy-800">
              <Save className="h-3.5 w-3.5" /> Simpan Perubahan Profil
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
