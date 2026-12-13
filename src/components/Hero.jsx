import React, { useEffect, useState } from 'react';
import { MessageCircle, BookOpen, Zap, Star, Sparkles } from 'lucide-react';
import { STATS, WORKSHOP_INFO } from '../data/mockData';

function CountUpStat({ value, duration = 900 }) {
  const match = String(value).match(/^(\d+)(.*)$/);
  const target = match ? Number(match[1]) : 0;
  const suffix = match ? match[2] : '';
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!target) return undefined;
    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return match ? `${display}${suffix}` : value;
}

const formatRupiah = (num) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);

export default function Hero({
  products = [],
  storeInfo = WORKSHOP_INFO,
  onSelectProduct,
}) {
  const featuredProduct =
    products.find((p) => p.is_available !== false && p.price !== null) || products[0] || null;

  const openWhatsApp = () => {
    const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
    const msg = encodeURIComponent(
      'Halo Marching Pose Yogyakarta, saya ingin konsultasi pemesanan alat drumband dan seragam marching band.'
    );
    window.open(`https://wa.me/${waNumber}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('katalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="profil"
      className="relative text-white pt-28 pb-24 sm:pt-32 lg:pt-36 lg:pb-28 overflow-hidden min-h-[680px] flex items-center"
    >
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="/marching-hero-bg.jpg"
          alt="Marching Band Pose Wallpaper"
          className="w-full h-full object-cover object-center scale-105 filter brightness-[0.75] contrast-[1.15]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040e1b]/95 via-[#07172c]/88 to-[#051325]/75"></div>
        <div className="absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-[#071527]/60 to-transparent"></div>
        <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[#f6f8fb] via-[#07172c]/50 to-transparent"></div>
      </div>

      <div className="relative z-10 w-full px-6 sm:px-10 md:px-14 lg:px-18 xl:px-24 2xl:px-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-center">
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            <div className="animate-hero-up flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-blue-200 border border-white/20 backdrop-blur-md">
                <span className="text-amber-400">📍</span> {storeInfo?.tagline || 'PENGADAAN DRUMBAND & SERAGAM'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 backdrop-blur-md">
                <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> TERHUBUNG WHATSAPP &amp; AI 24/7
              </span>
            </div>

            <h1 className="animate-hero-up-1 text-3xl sm:text-4xl md:text-5xl xl:text-6xl font-extrabold tracking-tight text-white leading-[1.15] drop-shadow-sm">
              Marching Pose Yogyakarta
            </h1>

            <p className="animate-hero-up-2 text-slate-200 text-sm sm:text-base xl:text-lg leading-relaxed max-w-3xl drop-shadow-sm">
              {storeInfo?.description || WORKSHOP_INFO.description}
            </p>

            <div className="animate-hero-up-3 flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={openWhatsApp}
                className="inline-flex items-center gap-2.5 bg-[#996515] hover:bg-[#805310] active:bg-[#6b440b] text-white font-bold text-xs sm:text-sm uppercase tracking-wider px-6 py-3.5 rounded-xl shadow-xl shadow-amber-950/40 hover:-translate-y-0.5 transition-all duration-200"
              >
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>Konsultasi via WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2.5 bg-slate-900/80 hover:bg-slate-800 text-slate-100 font-semibold text-xs sm:text-sm px-5 py-3.5 rounded-xl border border-slate-600/80 shadow-md backdrop-blur-md transition-all duration-200"
              >
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>Lihat Katalog Produk</span>
              </button>
            </div>

            <div className="animate-hero-up-3 pt-6 border-t border-white/15">
              <div className="grid grid-cols-3 gap-6 max-w-lg">
                {STATS.map((stat, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="text-2xl sm:text-3xl xl:text-4xl font-extrabold text-white tracking-tight tabular-nums drop-shadow-sm">
                      <CountUpStat value={stat.number} />
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 font-medium leading-snug">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 xl:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-md xl:max-w-lg bg-gradient-to-b from-slate-900/90 to-[#0b1c33]/90 rounded-2xl p-4 border border-slate-700/80 shadow-2xl backdrop-blur-xl hover:border-amber-500/60 transition-all duration-300 group">
              <div className="relative rounded-xl overflow-hidden aspect-[16/10] bg-slate-950">
                <img
                  src={featuredProduct?.image || '/products/snappy snare.webp'}
                  alt={featuredProduct?.title || 'Produk Unggulan Marching Pose'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent"></div>
                <div className="absolute top-3 left-3 bg-[#996515]/95 text-amber-100 text-xs font-semibold px-2.5 py-1 rounded-md backdrop-blur-sm border border-amber-400/30 flex items-center gap-1.5 shadow-md">
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  <span>Produk Unggulan</span>
                </div>
              </div>

              <div className="p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-amber-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> {featuredProduct?.categoryName || 'Katalog Workshop'}
                  </span>
                  <span>{featuredProduct?.default_size_info || 'Standar Workshop'}</span>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-amber-300 transition-colors">
                  {featuredProduct?.title || 'Snare Drum 14" & Seragam Parade'}
                </h3>

                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {featuredProduct?.desc ||
                    'Kelengkapan peralatan drumband dan seragam marching band berkualitas langsung dari workshop Yogyakarta.'}
                </p>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    Estimasi:{' '}
                    <strong className="text-white text-sm sm:text-base">
                      {featuredProduct?.price !== null && featuredProduct?.price !== undefined
                        ? formatRupiah(featuredProduct.price)
                        : 'Harga Negosiasi'}
                    </strong>
                  </span>
                  {featuredProduct && (
                    <button
                      type="button"
                      onClick={() => onSelectProduct && onSelectProduct(featuredProduct.id)}
                      className="text-xs font-bold text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1"
                    >
                      Lihat Spesifikasi &rarr;
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
