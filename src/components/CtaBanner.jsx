import React from 'react';
import { MessageCircle, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';

export default function CtaBanner({ storeInfo = WORKSHOP_INFO, currentUser, onNavigate }) {
  const openWhatsApp = () => {
    const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
    const msg = encodeURIComponent(
      'Halo Marching Pose Yogyakarta, kami ingin berkonsultasi mengenai pemesanan peralatan drumband dan seragam untuk sekolah/instansi kami.'
    );
    window.open(`https://wa.me/${waNumber}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="py-12 w-full px-6 sm:px-10 md:px-14 lg:px-18 xl:px-24 2xl:px-28">
      <div className="relative bg-[#071527] rounded-3xl p-8 sm:p-10 lg:p-12 text-white overflow-hidden shadow-2xl border border-slate-700/60">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Siapkan Pengadaan Alat &amp; Seragam Marching Band Tim Anda
            </h2>

            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-2xl">
              Susun daftar pesanan Anda melalui Portal Pelanggan, dapatkan format pesan WhatsApp otomatis lengkap dengan ID Pesanan, dan diskusikan spesifikasi serta harga final langsung bersama Ibu Nur Herwiyanti.
            </p>

            <div className="flex flex-wrap items-center gap-y-2 gap-x-6 pt-2 text-xs sm:text-sm text-slate-200">
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Mendukung DP 50% &amp; Pelunasan</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Pelacakan Status Produksi Real-Time</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Repeat Order Praktis 1-Klik</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-3 justify-center">
            <button
              type="button"
              onClick={() =>
                onNavigate?.(
                  currentUser?.role === 'admin'
                    ? 'admin-login'
                    : currentUser
                      ? 'customer'
                      : 'login'
                )
              }
              className="w-full flex items-center justify-center gap-2.5 bg-[#996515] hover:bg-[#805310] active:bg-[#6b440b] text-white font-bold text-xs sm:text-sm uppercase tracking-wider py-4 px-6 rounded-xl shadow-lg transition-all duration-200"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{currentUser ? 'Buka Portal Pelanggan' : 'Masuk / Daftar untuk Pesan'}</span>
            </button>

            <button
              type="button"
              onClick={openWhatsApp}
              className="w-full flex items-center justify-center gap-2 bg-slate-800/80 hover:bg-slate-700/80 text-slate-100 font-semibold text-xs sm:text-sm py-3.5 px-6 rounded-xl border border-slate-600/80 transition-all duration-200"
            >
              <MessageCircle className="w-4 h-4 text-amber-400" />
              <span>Tanya ke WhatsApp Kami</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
