import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Repeat2,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { ordersApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { mapBackendOrderToCustomerOrder } from '../utils/mappers';
import RepeatOrder from './RepeatOrder';

const FILTER_KEYS = ['all', 'menunggu_dp', 'dalam_produksi', 'siap_kirim', 'selesai', 'dibatalkan'];

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function OrderHistory({
  orders = [],
  isLoading = false,
  onRepeatOrder,
  onTrackOrder,
  storeInfo,
}) {
  const { t } = useLanguage();
  const tc = t.customer;
  const th = tc.history;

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

  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [repeatingOrderId, setRepeatingOrderId] = useState(null);
  const [detailModalOrder, setDetailModalOrder] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const completedCount = orders.filter((order) => order.orderStatus === 'selesai').length;
  const inProgressCount = orders.filter(
    (order) =>
      order.orderStatus === 'menunggu_dp' ||
      order.orderStatus === 'dalam_produksi' ||
      order.orderStatus === 'siap_kirim'
  ).length;
  const totalUnitsCount = orders.reduce(
    (sum, order) => sum + (Number.isFinite(order.itemsCount) ? order.itemsCount : 0),
    0
  );

  const visibleOrders = useMemo(
    () =>
      orders.filter((order) => {
        const matchesFilter = activeFilter === 'all' || order.orderStatus === activeFilter;
        const searchableText = [
          order.orderCode,
          order.id,
          order.title,
          order.itemSummary,
          order.shippingAddress,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return matchesFilter && searchableText.includes(search.toLowerCase());
      }),
    [orders, activeFilter, search]
  );

  const handleRepeatClick = async (order) => {
    if (!onRepeatOrder) return;
    setRepeatingOrderId(order.id);
    try {
      await onRepeatOrder(order);
    } finally {
      setRepeatingOrderId(null);
    }
  };

  const handleOpenDetail = async (order) => {
    setDetailModalOrder(order);
    if (!order?.backendId) return;
    setIsLoadingDetail(true);
    try {
      const res = await ordersApi.getOrder(order.backendId);
      if (res?.data) {
        setDetailModalOrder(mapBackendOrderToCustomerOrder(res.data));
      }
    } catch {
      // Keep list-level order summary if detail fetch fails
    } finally {
      setIsLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 xl:flex-row xl:items-center">
          <div>
            <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
              {th.eyebrow}
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {th.title}
            </h2>
            <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-500">
              {th.subtitle}
            </p>
          </div>
          <label className="flex w-full items-center gap-2 rounded-xl border border-[#996515]/35 bg-white px-3.5 py-2.5 shadow-[0_6px_16px_-6px_rgba(153,101,21,0.22),0_2px_6px_-2px_rgba(7,21,39,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#996515]/60 hover:shadow-[0_10px_22px_-6px_rgba(153,101,21,0.28)] focus-within:-translate-y-0.5 focus-within:border-[#996515] focus-within:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.32)] focus-within:ring-2 focus-within:ring-[#996515]/20 xl:max-w-xs">
            <Search className="h-4 w-4 text-[#996515]/75" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={th.searchPlaceholder}
              className="w-full bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400"
            />
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {[
            [th.stats.totalTx, th.stats.ordersUnit(orders.length), 'border-slate-200 bg-slate-50/80 text-slate-900 hover:border-[#996515]/40 hover:bg-[#996515]/[0.06]', 'text-slate-500'],
            [th.stats.completed, th.stats.ordersUnit(completedCount), 'border-emerald-200/80 bg-emerald-50/60 text-emerald-950 hover:border-emerald-400', 'text-emerald-700'],
            [th.stats.inProgress, th.stats.ordersUnit(inProgressCount), 'border-amber-200/80 bg-amber-50/60 text-slate-900 hover:border-amber-400', 'text-[#996515]'],
            [th.stats.totalItems, th.stats.itemsUnit(totalUnitsCount), 'border-blue-200/80 bg-blue-50/60 text-slate-900 hover:border-blue-400', 'text-blue-700'],
          ].map(([label, value, cardTone, labelTone]) => (
            <div
              key={label}
              className={`group cursor-default rounded-2xl border p-3.5 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-md hover:shadow-slate-200/80 ${cardTone}`}
            >
              <p className={`text-[10px] font-bold transition-colors ${labelTone}`}>{label}</p>
              <p className="mt-1 text-base font-black transition-transform duration-300 group-hover:translate-x-0.5">
                {value}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.8fr)]">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">{th.listTitle}</h3>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {isLoading ? th.loadingList : th.foundCount(visibleOrders.length)}
              </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
              {FILTER_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveFilter(key)}
                  className={`rounded-lg px-2.5 py-1.5 text-[9px] font-bold transition ${
                    activeFilter === key
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {th.filters[key] || key}
                </button>
              ))}
            </div>
          </div>

          {visibleOrders.length ? (
            visibleOrders.map((order) => {
              const isRepeating = repeatingOrderId === order.id;
              return (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#996515]/35 hover:bg-[#996515]/[0.06] hover:shadow-[0_10px_26px_-6px_rgba(153,101,21,0.22)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-semibold text-slate-500">
                      <span className="rounded-md bg-slate-100 px-2 py-1 font-mono font-bold text-navy-900">
                        {order.orderCode}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" /> {order.date}
                      </span>
                      <span className="rounded bg-slate-50 px-2 py-0.5 text-slate-600">
                        {translatePaymentScheme(order.paymentScheme)}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${
                        order.orderStatus === 'selesai'
                          ? 'bg-emerald-50 text-emerald-700'
                          : order.orderStatus === 'dibatalkan'
                            ? 'border border-rose-200 bg-rose-50 text-rose-700'
                            : order.orderStatus === 'menunggu_dp'
                              ? 'border border-amber-200 bg-amber-50 text-amber-800'
                              : 'border border-blue-200 bg-blue-50 text-blue-800'
                      }`}
                    >
                      {order.orderStatus === 'selesai' && <Check className="mr-1 inline h-3 w-3" />}
                      {order.orderStatus === 'dibatalkan' && <XCircle className="mr-1 inline h-3 w-3" />}
                      {order.orderStatus === 'menunggu_dp' && <Clock className="mr-1 inline h-3 w-3" />}
                      {tc.statusLabels[order.orderStatus] || order.status}
                    </span>
                  </div>

                  <div className="grid gap-4 p-4 sm:grid-cols-[112px_minmax(0,1fr)_170px] sm:items-center">
                    <img
                      src={order.image}
                      alt={order.title}
                      className="h-28 w-full rounded-xl bg-slate-100 object-cover sm:h-24"
                    />
                    <div className="min-w-0">
                      <p className="text-[9px] font-extrabold uppercase tracking-wider text-gold-700">
                        {translatePaymentStatus(order.paymentStatus)}
                      </p>
                      <h4 className="mt-1 text-sm font-extrabold text-navy-900">{order.title}</h4>
                      <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                        {order.description}
                      </p>
                      {order.items?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {order.items.map((it, idx) => (
                            <span
                              key={it.id || idx}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[9px] font-semibold text-slate-700"
                            >
                              <span>{it.name}</span>
                              <span className="font-extrabold text-navy-900">&times;{it.qty}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="mt-2 flex items-center gap-1 text-[9px] font-semibold text-slate-500">
                        <Package className="h-3 w-3" /> {th.orderItemsUnit(order.itemsCount)}
                      </p>
                    </div>
                    <div className="flex flex-row items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:flex-col sm:items-stretch sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                      <div className="sm:text-right">
                        <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                          {order.finalTotal !== null ? th.finalPrice : th.estTotal}
                        </p>
                        <p className="mt-0.5 text-sm font-black text-navy-900">
                          {order.total > 0 ? formatRupiah(order.total) : th.negotiable}
                        </p>
                        {order.paidAmount > 0 && (
                          <p className="mt-0.5 text-[9px] font-bold text-emerald-700">
                            {th.paidPrefix} {formatRupiah(order.paidAmount)}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTrackOrder?.(order)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[9px] font-bold text-navy-900 transition hover:bg-slate-50"
                        >
                          <FileText className="h-3 w-3" />
                          {th.viewProgressBtn}
                        </button>
                        {order.canRepeat && (
                          <button
                            type="button"
                            disabled={isRepeating}
                            onClick={() => handleRepeatClick(order)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 py-2 text-[9px] font-bold text-white transition hover:bg-navy-800 disabled:opacity-60"
                          >
                            {isRepeating ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Repeat2 className="h-3 w-3" />
                            )}
                            <span>{isRepeating ? th.processingBtn : th.repeatOrderBtn}</span>
                            {!isRepeating && <ArrowUpRight className="h-3 w-3" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2">
                    <p className="flex items-center gap-1.5 text-[9px] text-slate-500">
                      <ShieldCheck className="h-3 w-3 text-emerald-600" />
                      {order.shippingAddress
                        ? `${th.shipToPrefix} ${order.shippingAddress}`
                        : th.savedInSystem}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(order)}
                      className="inline-flex items-center gap-1 text-[9px] font-bold text-navy-800 hover:text-gold-700"
                    >
                      {th.detailBtn} <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Package className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2 text-xs font-bold text-slate-600">
                {orders.length === 0 ? th.emptyNoTx : th.emptyNotFound}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {orders.length === 0 ? th.emptyNoTxDesc : th.emptyNotFoundDesc}
              </p>
            </div>
          )}
        </section>

        <RepeatOrder
          orders={orders}
          onRepeatOrder={handleRepeatClick}
          repeatingOrderId={repeatingOrderId}
          storeInfo={storeInfo}
        />
      </div>

      {/* Modal Detail Pesanan */}
      {detailModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetailModalOrder(null);
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="shrink-0 flex items-center justify-between bg-navy-900 px-5 py-4 text-white">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  {th.modalTitle}
                </p>
                <h3 className="mt-0.5 font-mono text-sm font-extrabold">
                  {detailModalOrder.orderCode}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalOrder(null)}
                className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 p-5 text-xs">
              {isLoadingDetail && (
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{th.modalLoading}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">{th.orderStatusLabel}</p>
                  <p className="mt-0.5 font-extrabold text-navy-900">
                    {tc.statusLabels[detailModalOrder.orderStatus] || detailModalOrder.status}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">{th.paymentStatusLabel}</p>
                  <p className="mt-0.5 font-extrabold text-emerald-700">
                    {translatePaymentStatus(detailModalOrder.paymentStatus)} ({translatePaymentScheme(detailModalOrder.paymentScheme)})
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">
                    {detailModalOrder.finalTotal !== null ? th.finalAmountLabel : th.initialEstimateLabel}
                  </p>
                  <p className="mt-0.5 font-black text-navy-900">
                    {detailModalOrder.total > 0 ? formatRupiah(detailModalOrder.total) : th.negotiable}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">{th.paidAmountLabel}</p>
                  <p className="mt-0.5 font-bold text-slate-800">
                    {formatRupiah(detailModalOrder.paidAmount)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  {th.productDetailsTitle}
                </p>
                <div className="mt-2 space-y-2">
                  {detailModalOrder.items?.length > 0 ? (
                    detailModalOrder.items.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="flex justify-between gap-2">
                          <span className="font-bold text-navy-900">
                            {item.name} &times; {item.qty}
                          </span>
                          <span className="font-bold text-slate-700">
                            {item.subtotal !== null
                              ? formatRupiah(item.subtotal)
                              : item.price !== null
                                ? formatRupiah(item.price * item.qty)
                                : th.negotiable}
                          </span>
                        </div>
                        {(item.material || item.size || item.notes) && (
                          <p className="mt-1 text-[10px] text-slate-500">
                            {[item.material, item.size, item.notes].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] text-slate-500">{detailModalOrder.description}</p>
                  )}
                </div>
              </div>

              {(detailModalOrder.shippingAddress || detailModalOrder.recipientName) && (
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-amber-600" /> {th.shippingLabel}
                  </p>
                  <p className="mt-1 font-bold text-navy-900">
                    {detailModalOrder.recipientName}
                    {detailModalOrder.recipientPhone ? ` (${detailModalOrder.recipientPhone})` : ''}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {detailModalOrder.shippingAddress}
                    {detailModalOrder.shippingProvince ? `, ${detailModalOrder.shippingProvince}` : ''}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                {detailModalOrder.waUrl && (
                  <a
                    href={detailModalOrder.waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[10px] font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> {th.openWaBtn}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setDetailModalOrder(null)}
                  className="rounded-lg bg-navy-900 px-4 py-2 text-[10px] font-bold text-white hover:bg-navy-800"
                >
                  {th.closeBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
