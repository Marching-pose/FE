import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Mail,
  MapPin,
  Package,
  Phone,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

const PROGRESS_BY_STATUS = {
  menunggu_dp: 25,
  dalam_produksi: 55,
  siap_kirim: 85,
  selesai: 100,
  dibatalkan: 0,
};

export default function CustomerOverview({
  profile,
  orders = [],
  orderSummary = null,
  onNavigatePage,
  onTrackOrder,
}) {
  const { t } = useLanguage();
  const tc = t.customer;
  const tov = tc.overview;

  const translatePaymentStatus = (raw) => {
    if (!raw) return '';
    if (tc.paymentStatusLabels[raw]) return tc.paymentStatusLabels[raw];
    const lower = String(raw).toLowerCase();
    if (lower.includes('lunas')) return tc.paymentStatusLabels.paid;
    if (lower.includes('dp')) return tc.paymentStatusLabels.dp_paid;
    if (lower.includes('belum')) return tc.paymentStatusLabels.unpaid;
    return raw;
  };

  const translatePaymentScheme = (raw) => {
    if (!raw) return '';
    if (tc.paymentSchemeLabels[raw]) return tc.paymentSchemeLabels[raw];
    const lower = String(raw).toLowerCase();
    if (lower.includes('dp')) return tc.paymentSchemeLabels.dp_50;
    if (lower.includes('lunas') || lower.includes('penuh') || lower.includes('full')) {
      return tc.paymentSchemeLabels.full_payment;
    }
    return raw;
  };
  const byStatus = orderSummary?.orders_by_status || {};
  const totalOrders = orderSummary?.total_orders ?? orders.length;
  const waitingDpCount =
    byStatus.menunggu_dp ?? orders.filter((o) => o.orderStatus === 'menunggu_dp').length;
  const inProgressCount = orderSummary?.orders_by_status
    ? Number(byStatus.dalam_produksi || 0) + Number(byStatus.siap_kirim || 0)
    : orders.filter(
        (o) => o.orderStatus === 'dalam_produksi' || o.orderStatus === 'siap_kirim'
      ).length;
  const completedCount =
    orderSummary?.completed_orders ??
    byStatus.selesai ??
    orders.filter((o) => o.orderStatus === 'selesai').length;
  const cancelledCount =
    orderSummary?.cancelled_orders ??
    byStatus.dibatalkan ??
    orders.filter((o) => o.orderStatus === 'dibatalkan').length;

  const fallbackSpent = orders
    .filter((o) => o.orderStatus !== 'dibatalkan')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const fallbackPaid = orders.reduce((sum, o) => sum + Number(o.paidAmount || 0), 0);
  const totalSpent = Number(orderSummary?.total_spent ?? fallbackSpent);
  const totalPaid = Number(orderSummary?.total_paid ?? fallbackPaid);
  const unpaidBalance = Number(
    orderSummary?.unpaid_balance ?? Math.max(0, totalSpent - totalPaid)
  );

  const activeOrders = orders.filter(
    (o) =>
      o.orderStatus === 'menunggu_dp' ||
      o.orderStatus === 'dalam_produksi' ||
      o.orderStatus === 'siap_kirim'
  );

  const hasAddress = Boolean(profile?.address && String(profile.address).trim());
  const hasPhone = Boolean(profile?.phone_wa && String(profile.phone_wa).trim());

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-4 lg:overflow-hidden">
      {/* Account Summary Banner */}
      <section className="shrink-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
              {tov.eyebrow}
            </span>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {tov.hello(profile?.name || tc.customerFallback)}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              {profile?.institution_name && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[#996515]" />
                  {profile.institution_name}
                </span>
              )}
              {profile?.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#996515]" />
                  {profile.email}
                </span>
              )}
              {hasPhone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#996515]" />
                  {profile.phone_wa}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[11px] font-bold ${
                hasAddress && hasPhone
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-[#996515]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {hasAddress && hasPhone ? tov.profileComplete : tov.profileIncomplete}
            </span>
            <button
              type="button"
              onClick={() => onNavigatePage('marketplace')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#996515] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#7c5010]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {tov.createOrderBtn}
            </button>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 min-[900px]:grid-cols-4 sm:gap-3">
          {[
            [tov.metrics.totalOrders, tov.ordersUnit(totalOrders), 'border-slate-200 bg-slate-50/80 text-slate-900 hover:border-[#996515]/40 hover:bg-[#996515]/[0.06]', 'text-slate-500'],
            [tov.metrics.waitingDp, tov.ordersUnit(waitingDpCount), 'border-amber-200/80 bg-amber-50/60 text-slate-900 hover:border-amber-400', 'text-[#996515]'],
            [tov.metrics.inProgress, tov.ordersUnit(inProgressCount), 'border-blue-200/80 bg-blue-50/60 text-slate-900 hover:border-blue-400', 'text-blue-700'],
            [tov.metrics.completed, tov.ordersUnit(completedCount), 'border-emerald-200/80 bg-emerald-50/60 text-emerald-950 hover:border-emerald-400', 'text-emerald-700'],
          ].map(([label, val, cardClass, labelClass]) => (
            <div
              key={label}
              className={`group cursor-default rounded-2xl border p-3.5 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-md hover:shadow-slate-200/80 ${cardClass}`}
            >
              <p className={`text-[10px] font-bold ${labelClass}`}>{label}</p>
              <p className="mt-1 text-base font-black transition-transform duration-300 group-hover:translate-x-0.5">
                {val}
              </p>
            </div>
          ))}
        </div>

        {/* Ringkasan Finansial Akun dari GET /orders/summary */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="group cursor-default rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-2.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#996515]/35 hover:bg-[#996515]/[0.05] hover:shadow-sm">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
              {tov.financial.totalValue}
            </p>
            <p className="mt-0.5 text-sm font-black text-slate-900 transition-transform duration-300 group-hover:translate-x-0.5">
              {formatRupiah(totalSpent)}
            </p>
          </div>
          <div className="group cursor-default rounded-2xl border border-emerald-200/70 bg-emerald-50/50 px-4 py-2.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm">
            <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700">
              {tov.financial.totalPaid}
            </p>
            <p className="mt-0.5 text-sm font-black text-emerald-800 transition-transform duration-300 group-hover:translate-x-0.5">
              {formatRupiah(totalPaid)}
            </p>
          </div>
          <div className="group flex cursor-default items-center justify-between rounded-2xl border border-amber-200/70 bg-amber-50/50 px-4 py-2.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-sm">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#996515]">
                {tov.financial.remaining}
              </p>
              <p className="mt-0.5 text-sm font-black text-amber-900 transition-transform duration-300 group-hover:translate-x-0.5">
                {formatRupiah(unpaidBalance)}
              </p>
            </div>
            {cancelledCount > 0 && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-bold text-rose-700">
                {tov.financial.cancelledBadge(cancelledCount)}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Main Grid: Active Orders + Quick Actions */}
      <div className="grid flex-1 min-h-0 gap-4 min-[900px]:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.95fr)]">
        <section className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 overflow-hidden">
          <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">{tov.activeOrders.title}</h3>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {tov.activeOrders.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePage('history')}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-700 hover:text-gold-800"
            >
              {tov.activeOrders.allHistory} <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {activeOrders.length > 0 ? (
            <div className="flex-1 min-h-0 max-h-[340px] lg:max-h-none overflow-y-auto pr-1.5 mt-3 space-y-3">
              {activeOrders.map((order) => {
                const pct = PROGRESS_BY_STATUS[order.orderStatus] ?? 25;
                return (
                  <article
                    key={order.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#996515]/35 hover:bg-[#996515]/[0.07] hover:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.22)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          {order.orderCode}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {order.date}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[9px] font-extrabold ${
                          order.orderStatus === 'menunggu_dp'
                            ? 'border border-amber-200 bg-amber-50 text-amber-800'
                            : 'border border-blue-200 bg-blue-50 text-blue-800'
                        }`}
                      >
                        {tc.statusLabels[order.orderStatus] || order.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <h4 className="truncate text-xs font-extrabold text-navy-900">
                          {order.title}
                        </h4>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          {tov.activeOrders.itemsLabel(order.itemsCount)} &middot; {tov.activeOrders.schemePrefix}{' '}
                          {translatePaymentScheme(order.paymentScheme)} &middot;{' '}
                          {translatePaymentStatus(order.paymentStatus)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="text-[9px] text-slate-400">
                            {order.finalTotal !== null
                              ? tov.activeOrders.finalPrice
                              : tov.activeOrders.initialEstimate}
                          </p>
                          <p className="text-xs font-black text-navy-900">
                            {order.total > 0 ? formatRupiah(order.total) : tov.activeOrders.negotiable}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onTrackOrder(order)}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-navy-800"
                        >
                          {tov.activeOrders.trackStatus} <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[#996515]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[9px] font-bold text-slate-500">{pct}%</span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 flex flex-1 min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
              <Package className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-bold text-slate-600">{tov.activeOrders.emptyTitle}</p>
              <p className="mt-1 text-[10px] text-slate-400">
                {tov.activeOrders.emptyDesc}
              </p>
              <button
                type="button"
                onClick={() => onNavigatePage('marketplace')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-[10px] font-bold text-white hover:bg-navy-800"
              >
                <ShoppingBag className="h-3.5 w-3.5" /> {tov.activeOrders.browseBtn}
              </button>
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 overflow-hidden">
          <div className="shrink-0 border-b border-slate-100 pb-3">
            <p className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.15em] text-gold-700">
              <Sparkles className="h-3.5 w-3.5" /> {tov.quickNav.eyebrow}
            </p>
            <h3 className="mt-1 text-sm font-extrabold text-navy-900">{tov.quickNav.title}</h3>
          </div>

          <div className="flex-1 min-h-0 max-h-[320px] lg:max-h-none overflow-y-auto pr-1.5 mt-3 space-y-2.5">
            {[
              {
                id: 'marketplace',
                title: tov.quickNav.items.marketplaceTitle,
                desc: tov.quickNav.items.marketplaceDesc,
                icon: ShoppingBag,
              },
              {
                id: 'tracking',
                title: tov.quickNav.items.trackingTitle,
                desc: tov.quickNav.items.trackingDesc,
                icon: Truck,
              },
              {
                id: 'history',
                title: tov.quickNav.items.historyTitle,
                desc: tov.quickNav.items.historyDesc,
                icon: ClipboardList,
              },
              {
                id: 'profile',
                title: tov.quickNav.items.profileTitle,
                desc: tov.quickNav.items.profileDesc,
                icon: Settings,
              },
            ].map(({ id, title, desc, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigatePage(id)}
                className="group flex w-full items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#996515]/35 hover:bg-[#996515]/[0.08] hover:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.22)]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-amber-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-navy-900">{title}</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{desc}</p>
                </div>
                <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>
            ))}

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="text-xs font-extrabold text-navy-900">{tov.savedAddress.title}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                    {hasAddress
                      ? `${profile.address}${profile?.province ? `, ${profile.province}` : ''}`
                      : tov.savedAddress.empty}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-400">
                <Clock3 className="h-3 w-3" />
                <span>{tov.savedAddress.footerNote}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
