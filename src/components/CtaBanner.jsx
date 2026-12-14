import React from 'react';
import { MessageCircle, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';
import ScrollReveal from './ScrollReveal';

export default function CtaBanner({ storeInfo = WORKSHOP_INFO, currentUser, onNavigate }) {
  const { t } = useLanguage();
  const openWhatsApp = () => {
    const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
    const msg = encodeURIComponent(t.hero.waMessage);
    window.open(`https://wa.me/${waNumber}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="py-12 w-full scroll-mt-24">
      <div className="site-container">
      <ScrollReveal variant="scale">
      <div className="relative bg-[#071527] rounded-3xl p-6 sm:p-10 lg:p-12 text-white overflow-hidden shadow-2xl border border-slate-700/60">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {t.cta.headline}
            </h2>

            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-2xl">
              {t.cta.description}
            </p>

            <div className="flex flex-wrap items-center gap-y-2 gap-x-6 pt-2 text-xs sm:text-sm text-slate-200">
              {t.cta.bullets.map((bullet) => (
                <div key={bullet} className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{bullet}</span>
                </div>
              ))}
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
              <span>{currentUser ? t.cta.portalLoggedIn : t.cta.portalGuest}</span>
            </button>

            <button
              type="button"
              onClick={openWhatsApp}
              className="w-full flex items-center justify-center gap-2 bg-slate-800/80 hover:bg-slate-700/80 text-slate-100 font-semibold text-xs sm:text-sm py-3.5 px-6 rounded-xl border border-slate-600/80 transition-all duration-200"
            >
              <MessageCircle className="w-4 h-4 text-amber-400" />
              <span>{t.cta.askWa}</span>
            </button>
          </div>
        </div>
      </div>
      </ScrollReveal>
      </div>
    </section>
  );
}
