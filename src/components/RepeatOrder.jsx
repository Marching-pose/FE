import React from 'react';
import { ArrowRight, Clock3, Loader2, Repeat2, Sparkles } from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';

export default function RepeatOrder({
  orders = [],
  onRepeatOrder,
  repeatingOrderId = null,
  storeInfo = WORKSHOP_INFO,
}) {
  const { t } = useLanguage();
  const tr = t.customer.history.repeatPanel;
  const repeatableOrders = orders.filter((order) => order.canRepeat);
  const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.15em] text-gold-700">
            <Sparkles className="h-3.5 w-3.5" /> {tr.eyebrow}
          </p>
          <h3 className="mt-1 text-sm font-extrabold text-navy-900">{tr.title}</h3>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
            {tr.desc}
          </p>
        </div>
        <div className="rounded-xl bg-amber-50 p-2.5 text-gold-700">
          <Repeat2 className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {repeatableOrders.length > 0 ? (
          repeatableOrders.slice(0, 5).map((order) => {
            const isRepeating = repeatingOrderId === order.id;
            return (
              <article
                key={order.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#996515]/35 hover:bg-[#996515]/[0.08] hover:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.20)]"
              >
                <div className="flex gap-3">
                  <img src={order.image} alt="" className="h-14 w-14 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[9px] font-bold text-slate-400">
                      {order.orderCode}
                    </p>
                    <p className="line-clamp-2 text-[10px] font-extrabold leading-relaxed text-navy-900">
                      {order.title}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[9px] text-slate-400">
                      <Clock3 className="h-3 w-3" /> {order.date}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isRepeating}
                  onClick={() => onRepeatOrder?.(order)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-navy-900/10 bg-white px-3 py-2 text-[9px] font-extrabold text-navy-900 transition hover:border-navy-900 hover:bg-navy-900 hover:text-white disabled:opacity-60"
                >
                  {isRepeating ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>{tr.creatingBtn}</span>
                    </>
                  ) : (
                    <>
                      <span>{tr.repeatBtn}</span>
                      <ArrowRight className="h-3 w-3" />
                    </>
                  )}
                </button>
              </article>
            );
          })
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
            <p className="text-[10px] font-bold text-slate-600">{tr.emptyTitle}</p>
            <p className="mt-1 text-[9px] text-slate-400">
              {tr.emptyDesc}
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-xl bg-[#f8faff] p-3">
        <p className="text-[10px] font-bold text-navy-900">{tr.modifyTitle}</p>
        <p className="mt-1 text-[9px] leading-relaxed text-slate-500">
          {tr.modifyDesc}
        </p>
        <a
          href={`https://wa.me/${waNumber}`}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-[9px] font-extrabold text-gold-700 hover:text-gold-800"
        >
          {tr.consultLink} <ArrowRight className="h-3 w-3" />
        </a>
      </div>
    </section>
  );
}
