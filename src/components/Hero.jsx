import React, { useEffect, useState } from 'react';
import { MessageCircle, BookOpen, ShoppingBag, Building2, Award, ChevronDown } from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';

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

export default function Hero({
  storeInfo = WORKSHOP_INFO,
}) {
  const { t } = useLanguage();

  const openWhatsApp = () => {
    const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
    const msg = encodeURIComponent(t.hero.waMessage);
    window.open(`https://wa.me/${waNumber}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('katalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToAbout = () => {
    const el = document.getElementById('keunggulan');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const statIcons = [ShoppingBag, Building2, Award];

  return (
    <div className="relative z-20 bg-white pb-[72px] sm:pb-[78px]">
      {/* Outer Soft Layered Ribbon (Layer 1) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 bottom-[54px] sm:bottom-[60px] z-0 rounded-b-[34px] sm:rounded-b-[46px] bg-[#dce2ea]"
      >
        <svg
          viewBox="0 0 232 52"
          className="absolute left-1/2 -bottom-[50px] -translate-x-1/2 h-[52px] w-[232px]"
        >
          <path d="M0 0 C50 0 58 50 116 50 C174 50 182 0 232 0 Z" fill="#dce2ea" />
        </svg>
      </div>

      {/* Middle Translucent-Tone Layered Ribbon (Layer 2) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 bottom-[63px] sm:bottom-[69px] z-10 rounded-b-[31px] sm:rounded-b-[42px] bg-[#b4bdc9]"
      >
        <svg
          viewBox="0 0 216 49"
          className="absolute left-1/2 -bottom-[47px] -translate-x-1/2 h-[49px] w-[216px]"
        >
          <path d="M0 0 C46 0 55 47 108 47 C161 47 170 0 216 0 Z" fill="#b4bdc9" />
        </svg>
      </div>

      <section
        id="profil"
        className="relative z-20 text-white pt-32 sm:pt-36 lg:pt-40 pb-0 min-h-[640px] flex flex-col justify-between bg-[#040e1b] rounded-b-[28px] sm:rounded-b-[38px] scroll-mt-24"
      >
        {/* Background Wallpaper clipped cleanly to Hero rounded bottom corners */}
        <div className="absolute inset-0 z-0 overflow-hidden rounded-b-[28px] sm:rounded-b-[38px] pointer-events-none">
          <img
            src="/marching-hero-bg.jpg"
            alt="Marching Band Pose Wallpaper"
            className="w-full h-full object-cover object-center scale-105 filter brightness-[0.75] contrast-[1.15]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040e1b]/95 via-[#07172c]/82 to-[#051325]/45"></div>
          <div className="absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-[#071527]/60 to-transparent"></div>
          <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[#040e1b] via-[#040e1b]/75 to-transparent"></div>
        </div>

        <div className="relative z-10 site-container my-auto pb-10 sm:pb-12 lg:pb-14">
          <div className="max-w-2xl xl:max-w-3xl space-y-5 min-w-0">
            <div className="animate-hero-up flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold tracking-[0.12em] uppercase bg-amber-400/15 text-amber-200 border border-amber-300/35 backdrop-blur-md">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                {t.hero.badgeMain}
              </span>
            </div>

            <h1 className="animate-hero-up-1 text-3xl sm:text-4xl md:text-5xl xl:text-[56px] font-extrabold tracking-tight text-white leading-[1.14] drop-shadow-sm">
              {t.hero.headlinePart1}{' '}
              <span className="sm:whitespace-nowrap bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-200 bg-clip-text text-transparent">
                {t.hero.headlinePart2}
              </span>
            </h1>

            <div className="animate-hero-up-2 w-full">
              <p className="text-slate-200/90 text-sm sm:text-base xl:text-lg leading-relaxed drop-shadow-sm">
                {t.hero.description}
              </p>
            </div>

            <div className="animate-hero-up-3 flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={openWhatsApp}
                className="inline-flex items-center gap-2.5 bg-[#996515] hover:bg-[#805310] active:bg-[#6b440b] text-white font-bold text-xs sm:text-sm uppercase tracking-wider px-6 py-3.5 rounded-xl shadow-xl shadow-amber-950/40 hover:-translate-y-0.5 transition-all duration-200"
              >
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>{t.hero.ctaWhatsapp}</span>
              </button>

              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2.5 bg-slate-900/80 hover:bg-slate-800 text-slate-100 font-semibold text-xs sm:text-sm px-5 py-3.5 rounded-xl border border-slate-600/80 shadow-md backdrop-blur-md transition-all duration-200"
              >
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>{t.hero.ctaCatalog}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Floating Semi-Transparent Glass Stats Bar */}
        <div className="relative z-10 site-container pb-8 sm:pb-10">
          <div className="w-full rounded-3xl bg-[#07172c]/45 border border-white/15 backdrop-blur-md px-5 py-5 sm:px-8 sm:py-6 shadow-[0_18px_45px_rgba(2,8,18,0.42)] transition-all duration-300 hover:bg-[#07172c]/55 hover:border-amber-300/30">
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/12">
              {t.hero.stats.map((stat, i) => {
                const StatIcon = statIcons[i] || Award;
                return (
                  <div
                    key={i}
                    className="group flex items-center justify-start sm:justify-center gap-3.5 py-3 sm:py-1 sm:px-6 transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-white/10 text-amber-300 backdrop-blur-sm transition-colors group-hover:border-amber-300/50 group-hover:bg-amber-400/20">
                      <StatIcon className="h-5 w-5 stroke-[1.75]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xl sm:text-2xl xl:text-[26px] font-extrabold text-white tracking-tight tabular-nums leading-none drop-shadow-sm">
                        <CountUpStat value={stat.number} />
                      </div>
                      <div className="mt-1 text-xs sm:text-[13px] text-slate-200/90 font-medium leading-snug">
                        {stat.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Seamless Downward Curved Center Tab + Scroll Chevron */}
        <div className="absolute left-1/2 -bottom-[44px] -translate-x-1/2 z-30">
          <svg
            aria-hidden="true"
            viewBox="0 0 200 46"
            className="pointer-events-none block h-[46px] w-[200px]"
          >
            <path d="M0 0 C42 0 52 44 100 44 C148 44 158 0 200 0 Z" fill="#040e1b" />
          </svg>

          <button
            type="button"
            onClick={scrollToAbout}
            aria-label="Lanjut ke Tentang Kami"
            title="Lanjut ke Tentang Kami"
            className="group absolute left-1/2 top-[6px] -translate-x-1/2 flex h-9 w-12 items-center justify-center rounded-full text-amber-300/90 transition-all duration-200 hover:text-amber-200 hover:translate-y-0.5"
          >
            <ChevronDown className="h-5 w-5 stroke-[2.2]" />
          </button>
        </div>
      </section>
    </div>
  );
}
