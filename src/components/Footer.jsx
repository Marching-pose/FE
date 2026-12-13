import React from 'react';
import { WORKSHOP_INFO, NAV_LINKS } from '../data/mockData';
import { Phone, MapPin, Clock, ShieldCheck } from 'lucide-react';

export default function Footer({ storeInfo = WORKSHOP_INFO }) {
  const address = storeInfo?.address || WORKSHOP_INFO.address;
  const hours = storeInfo?.hours || WORKSHOP_INFO.hours;
  const phone = storeInfo?.phone || WORKSHOP_INFO.phone;
  const description = storeInfo?.description || WORKSHOP_INFO.description;

  return (
    <footer className="bg-white border-t border-slate-200 pt-16 pb-12 text-slate-600 text-xs sm:text-sm">
      <div className="w-full px-6 sm:px-10 md:px-14 lg:px-18 xl:px-24 2xl:px-28">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-200">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex items-center justify-center p-1 flex-shrink-0">
                <img
                  src="/logo.jpg"
                  alt="Marching Pose Logo"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div>
                <span className="block text-base font-bold text-slate-900 leading-tight">
                  Marching Pose
                </span>
                <span className="block text-xs font-semibold text-amber-600 tracking-wider uppercase">
                  Drumband &amp; Kostum Yogyakarta
                </span>
              </div>
            </div>

            <p className="text-slate-500 text-xs sm:text-sm leading-relaxed max-w-sm">
              {description}
            </p>

            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 w-fit">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{storeInfo?.paymentInfo || WORKSHOP_INFO.paymentInfo}</span>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Navigasi Cepat
            </h4>
            <ul className="space-y-2">
              {NAV_LINKS.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.href}
                    className="text-slate-500 hover:text-slate-900 transition-colors text-xs"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#workshop"
                  className="text-slate-500 hover:text-slate-900 transition-colors text-xs"
                >
                  Lokasi Workshop Yogyakarta
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Workshop &amp; Informasi
            </h4>
            <div className="space-y-2 text-xs text-slate-500 leading-relaxed">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                <span>{address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span>{hours}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span>WhatsApp: {phone}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; 2026 Marching Pose Yogyakarta (Ibu Nur Herwiyanti). All Rights Reserved.</p>
          <div className="flex items-center gap-4">
            <span>Sistem Manajemen Pesanan &amp; Laporan Penjualan</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
