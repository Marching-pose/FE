import React from 'react';
import { WORKSHOP_INFO } from '../data/mockData';
import { MapPin, Clock, Phone, Mail, Navigation, ExternalLink } from 'lucide-react';

export default function WorkshopLocation({ storeInfo = WORKSHOP_INFO }) {
  const address = storeInfo?.address || WORKSHOP_INFO.address;
  const hours = storeInfo?.hours || WORKSHOP_INFO.hours;
  const phone = storeInfo?.phone || WORKSHOP_INFO.phone;
  const email = storeInfo?.email || WORKSHOP_INFO.email;
  const latitude = storeInfo?.latitude ?? storeInfo?.lat;
  const longitude = storeInfo?.longitude ?? storeInfo?.lng;
  const hasCoords =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));
  const mapsUrl =
    storeInfo?.mapsUrl ||
    storeInfo?.maps_url ||
    storeInfo?.mapsEmbedUrl ||
    (hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`);
  const iframeSrc = hasCoords
    ? `https://maps.google.com/maps?q=${Number(latitude)},${Number(longitude)}&t=&z=16&ie=UTF8&iwloc=&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const openGoogleMaps = () => {
    window.open(mapsUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      id="workshop"
      className="py-20 w-full px-6 sm:px-10 md:px-14 lg:px-18 xl:px-24 2xl:px-28"
    >
      <div className="bg-white rounded-3xl p-6 sm:p-8 lg:p-12 border border-slate-200/90 shadow-xl shadow-slate-200/50">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              KUNJUNGAN WORKSHOP &amp; KONSULTASI PRODUK
            </span>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Kunjungi Toko &amp; Workshop Kami di Yogyakarta
            </h2>

            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Sekolah, instansi, atau komunitas dapat berkunjung langsung ke workshop Marching Pose untuk berkonsultasi mengenai bahan, ukuran seragam, dan spesifikasi peralatan drumband sebelum melakukan pemesanan.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-[#071527] text-amber-400 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                  <MapPin className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Alamat Toko &amp; Workshop
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-0.5 leading-snug">
                    {address}
                  </p>
                  {WORKSHOP_INFO.landmarks && (
                    <p className="text-[11px] text-slate-500 mt-1">{WORKSHOP_INFO.landmarks}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-[#071527] text-amber-400 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                  <Clock className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Jam Operasional
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-0.5">{hours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-[#071527] text-amber-400 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                  <Phone className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Kontak Resmi WhatsApp &amp; Email
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-0.5">
                    WhatsApp: {phone}
                  </p>
                  {email && (
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <span>{email}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={openGoogleMaps}
                className="inline-flex items-center gap-2 bg-[#0f2744] hover:bg-slate-900 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow-sm transition-all duration-200"
              >
                <Navigation className="w-4 h-4 text-amber-400" />
                <span>Buka di Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-md">
              <iframe
                title="Peta Lokasi Toko Marching Pose Yogyakarta"
                src={iframeSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-80 sm:h-96 w-full border-0"
              />
              <div className="bg-white/95 backdrop-blur-md px-4 py-3 border-t border-slate-200 flex items-center justify-between gap-3">
                <div className="text-[11px] text-slate-600 truncate">
                  <strong className="text-slate-900">Marching Pose Yogyakarta:</strong> {address}
                </div>
                <button
                  type="button"
                  onClick={openGoogleMaps}
                  className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline"
                >
                  <span>Rute Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
