import React, { useEffect, useState } from 'react';
import {
  AtSign,
  Building2,
  CheckCircle2,
  Crosshair,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Save,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { CUSTOMER_PROFILE } from '../data/customerData';
import { getToken } from '../services/api';

const inputClass =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-navy-700 focus:ring-2 focus:ring-navy-900/10';

export default function ProfilePage({ customer = CUSTOMER_PROFILE, onSave, onCancel }) {
  const buildForm = (src) => {
    const base = getToken() ? { address: '', whatsapp: '', email: '', contactName: '', origin: '' } : CUSTOMER_PROFILE;
    return {
      ...base,
      ...src,
      contactName: src?.contactName || src?.name || base.contactName || '',
      origin: src?.origin || src?.city || base.origin || '',
      whatsapp: src?.whatsapp || src?.phone_wa || src?.phone || base.whatsapp || '',
      address: src?.address || base.address || '',
      email: src?.email || base.email || '',
    };
  };

  const [form, setForm] = useState(() => buildForm(customer));
  const [saved, setSaved] = useState(false);
  const [mapQuery, setMapQuery] = useState(() => {
    if (customer?.latitude && customer?.longitude) {
      return `${customer.latitude},${customer.longitude}`;
    }
    return customer?.address || CUSTOMER_PROFILE.address;
  });
  const [isLocating, setIsLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  useEffect(() => {
    setForm(buildForm(customer));
  }, [customer]);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setSaved(false);
  };

  const handleSearchAddressOnMap = () => {
    const query = (form.address || form.origin || '').trim();
    if (!query) return;
    setMapQuery(query);
    setGeoMessage('Peta diperbarui mengikuti alamat pengiriman.');
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Browser tidak mendukung deteksi lokasi GPS.');
      return;
    }
    setIsLocating(true);
    setGeoMessage('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        setForm((current) => ({ ...current, latitude: lat, longitude: lng }));
        setMapQuery(`${lat},${lng}`);
        setSaved(false);
        setIsLocating(false);
        setGeoMessage(`Titik GPS berhasil dideteksi (${lat}, ${lng}).`);
      },
      () => {
        setIsLocating(false);
        setGeoMessage('Izin lokasi ditolak atau GPS tidak tersedia. Gunakan tombol Cari di Peta.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  const externalMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

  const submitProfile = (event) => {
    event.preventDefault();
    onSave?.(form);
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <section className="rounded-2xl border border-navy-700 border-b-4 border-b-[#996515] bg-navy-900 p-4 text-white shadow-md sm:p-5">
        <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-300">
          Portal Pelanggan / Pengaturan Profil
        </p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-white sm:text-xl">Pengaturan Profil Pelanggan</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300">
              Pastikan data pemesan, asal daerah, kontak, dan alamat pengiriman selalu sesuai untuk keperluan pesanan.
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-[9px] font-extrabold text-emerald-300">
            <ShieldCheck className="h-4 w-4 text-emerald-300" /> Akun pelanggan terverifikasi
          </div>
        </div>
      </section>

      <form onSubmit={submitProfile} className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p className="text-[9px] font-mono font-bold text-gold-700">01 / IDENTITAS PEMESAN &amp; ASAL DAERAH</p>
              <h3 className="mt-1 text-xs font-extrabold text-navy-900">Informasi utama pemesan</h3>
            </div>
            <span className="hidden text-[9px] font-bold text-slate-400 sm:block">Profil Pemesan</span>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[10px] font-bold text-slate-700 sm:col-span-2">
                Nama Lengkap Pemesan *
                <span className="relative block">
                  <UserRound className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input required value={form.contactName} onChange={updateField('contactName')} className={`${inputClass} pl-9`} />
                </span>
              </label>
              <label className="text-[10px] font-bold text-slate-700 sm:col-span-2">
                Asal Daerah / Kota *
                <span className="relative block">
                  <MapPin className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    value={form.origin || ''}
                    onChange={updateField('origin')}
                    placeholder="Contoh: Sleman, D.I. Yogyakarta"
                    className={`${inputClass} pl-9`}
                  />
                </span>
              </label>
            </div>
            <aside className="rounded-xl bg-[#f7f9fc] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-extrabold text-navy-900">
                <Mail className="h-3.5 w-3.5 text-gold-700" /> Alamat Email Aktif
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

            {/* Peta Lokasi Customer */}
            <div className="sm:col-span-2 space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold text-slate-700">Peta Titik Lokasi Pengiriman</p>
                  <p className="text-[9px] text-slate-400">
                    Pastikan pin lokasi sesuai untuk memudahkan armada pengiriman &amp; penjemputan alat.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSearchAddressOnMap}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[9px] font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <Search className="h-3 w-3 text-navy-800" /> Cari dari Alamat
                  </button>
                  <button
                    type="button"
                    disabled={isLocating}
                    onClick={handleUseCurrentLocation}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[9px] font-bold text-navy-900 transition hover:bg-blue-100 disabled:opacity-60"
                  >
                    {isLocating ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Crosshair className="h-3 w-3 text-blue-700" />
                    )}
                    Gunakan Lokasi Saat Ini
                  </button>
                  <a
                    href={externalMapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-1.5 text-[9px] font-bold text-white transition hover:bg-navy-800"
                  >
                    <Navigation className="h-3 w-3" /> Buka Google Maps <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              </div>

              {geoMessage && (
                <p className="rounded-lg bg-blue-50/80 px-3 py-1.5 text-[9px] font-semibold text-navy-800">
                  {geoMessage}
                </p>
              )}

              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-inner">
                <iframe
                  title="Peta Lokasi Customer"
                  src={embedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-64 w-full border-0 sm:h-72"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3.5 py-2.5 text-[9px]">
                  <div className="flex items-center gap-2 text-slate-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span className="font-bold text-navy-900">{form.contactName}</span>
                    {form.origin && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="font-semibold text-amber-800">{form.origin}</span>
                      </>
                    )}
                    <span className="hidden text-slate-300 sm:inline">•</span>
                    <span className="hidden truncate max-w-md text-slate-500 sm:inline">{form.address}</span>
                  </div>
                  {form.latitude && form.longitude && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-600">
                      {form.latitude}, {form.longitude}
                    </span>
                  )}
                </div>
              </div>
            </div>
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
