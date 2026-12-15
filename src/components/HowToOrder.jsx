import React from 'react';
import {
  ShoppingBag,
  CreditCard,
  FileCheck2,
  Hammer,
  Truck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ScrollReveal from './ScrollReveal';

const STEP_ICONS = [ShoppingBag, CreditCard, FileCheck2, Hammer, Truck];

export default function HowToOrder() {
  const { t } = useLanguage();
  const steps = t.howToOrder.steps;

  return (
    <section
      id="cara-pesan"
      className="relative py-16 sm:py-20 w-full bg-white scroll-mt-24"
    >
      <div className="site-container">
        <ScrollReveal variant="up" className="text-center max-w-3xl mx-auto mb-12 sm:mb-14 space-y-3">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800 bg-amber-50 border border-amber-200/80 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>{t.howToOrder.badge}</span>
          </span>

          <h2 className="text-2xl sm:text-3xl md:text-[38px] font-extrabold text-slate-900 tracking-tight leading-[1.16] [text-wrap:balance]">
            {t.howToOrder.headlinePart1}{' '}
            <span className="text-[#996515]">{t.howToOrder.headlinePart2}</span>
          </h2>

          <p className="text-slate-600 text-sm sm:text-[15px] leading-[1.78] max-w-2xl mx-auto">
            {t.howToOrder.subtitle}
          </p>
        </ScrollReveal>

        <div className="relative">
          {/* Subtle horizontal connector line on desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-[10%] right-[10%] h-[2px] bg-gradient-to-r from-amber-200 via-slate-200 to-amber-200 pointer-events-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {steps.map((step, idx) => {
              const Icon = STEP_ICONS[idx % STEP_ICONS.length];
              return (
                <ScrollReveal key={step.code} variant="up" delay={idx * 80} className="h-full">
                  <article className="relative z-10 h-full bg-slate-50/75 hover:bg-white rounded-2xl border border-slate-200/85 hover:border-amber-400/90 p-5 sm:p-6 flex flex-col justify-between shadow-2xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-5">
                        <div className="w-12 h-12 rounded-2xl bg-[#071527] text-amber-400 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full text-[11px] font-extrabold tabular-nums bg-amber-50 text-amber-800 border border-amber-200/70">
                          {step.code}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 mb-2 leading-snug">
                        {step.title}
                      </h3>

                      <p className="text-xs sm:text-[13px] text-slate-600 leading-[1.7]">
                        {step.desc}
                      </p>
                    </div>

                    <div className="pt-4 mt-5 border-t border-slate-200/70 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-amber-700 transition-colors">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      <span>
                        {t.howToOrder.stepPrefix} {step.code} · {step.tag}
                      </span>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
