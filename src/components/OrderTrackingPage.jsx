import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CircleHelp,
  Clock3,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Truck,
  XCircle,
} from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';
import { ordersApi } from '../services/api';
import { ORDER_STATUS_LABEL, mapBackendOrderToCustomerOrder } from '../utils/mappers';
import CustomSelect from './CustomSelect';

const STEP_KEYS = ['menunggu_dp', 'dalam_produksi', 'siap_kirim', 'selesai'];

const STATUS_PROGRESS = {
  menunggu_dp: { stepIndex: 0, percent: 25 },
  dalam_produksi: { stepIndex: 1, percent: 55 },
  siap_kirim: { stepIndex: 2, percent: 85 },
  selesai: { stepIndex: 3, percent: 100 },
  dibatalkan: { stepIndex: -1, percent: 0 },
};

const formatLogTimestamp = (ts, lang = 'id') => {
  if (!ts) return null;
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function OrderTrackingPage({
  orders = [],
  selectedOrderId,
  onSelectOrder,
  customer,
  storeInfo = WORKSHOP_INFO,
  onBrowseCatalog,
}) {
  const { lang, t } = useLanguage();
  const tc = t.customer;
  const tt = tc.tracking;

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

  const [detailedOrder, setDetailedOrder] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const selectedFromList =
    orders.find(
      (o) =>
        String(o.orderCode) === String(selectedOrderId) ||
        String(o.id) === String(selectedOrderId) ||
        String(o.backendId) === String(selectedOrderId)
    ) ||
    orders.find((order) => order.statusType === 'pending' || order.statusType === 'progress') ||
    orders[0] ||
    null;

  useEffect(() => {
    if (!selectedFromList?.backendId) {
      setDetailedOrder(null);
      return;
    }
    let active = true;
    setIsLoadingDetail(true);
    ordersApi
      .getOrder(selectedFromList.backendId)
      .then((res) => {
        if (!active) return;
        if (res?.data) {
          setDetailedOrder(mapBackendOrderToCustomerOrder(res.data));
        }
      })
      .catch(() => {
        if (active) setDetailedOrder(null);
      })
      .finally(() => {
        if (active) setIsLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedFromList?.backendId]);

  const activeOrder =
    detailedOrder && detailedOrder.backendId === selectedFromList?.backendId
      ? detailedOrder
      : selectedFromList;

  if (!activeOrder) {
    return (
      <div className="space-y-5">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
            {tt.eyebrow}
          </span>
          <h2 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
            {tt.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {tt.subtitleEmpty}
          </p>
        </section>

        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
          <Package className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="mt-3 text-sm font-extrabold text-navy-900">{tt.emptyTitle}</h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {tt.emptyDesc}
          </p>
          {onBrowseCatalog && (
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
            >
              {tt.browseBtn} <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </section>
      </div>
    );
  }

  const isCancelled = activeOrder.orderStatus === 'dibatalkan';
  const statusMeta = STATUS_PROGRESS[activeOrder.orderStatus] || { stepIndex: 0, percent: 25 };
  const progress = statusMeta.percent;
  const statusLogs = Array.isArray(activeOrder.statusLogs) ? activeOrder.statusLogs : [];
  const cancelledLog = isCancelled
    ? [...statusLogs]
        .reverse()
        .find((log) => (log.to_status || log.status) === 'dibatalkan')
    : null;
  const progressSteps = STEP_KEYS.map((key, index) => {
    const stepDef = tt.steps[key] || { label: key, detail: '' };
    let state = 'upcoming';
    if (!isCancelled && statusMeta.stepIndex >= 0) {
      if (index < statusMeta.stepIndex || activeOrder.orderStatus === 'selesai') {
        state = 'complete';
      } else if (index === statusMeta.stepIndex) {
        state = 'current';
      }
    }
    const matchingLog = [...statusLogs]
      .reverse()
      .find((log) => log.to_status === key || log.status === key);
    const logTime = formatLogTimestamp(matchingLog?.created_at, lang);
    return {
      key,
      label: stepDef.label,
      detail: stepDef.detail,
      state,
      logNote: matchingLog?.note || '',
      date:
        logTime ||
        (index === 0
          ? activeOrder.date
          : state === 'complete'
            ? tt.stepStateComplete
            : tt.stepFollowsStore),
    };
  });

  const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
  const contactWaUrl =
    activeOrder.waUrl ||
    `https://wa.me/${waNumber}?text=${encodeURIComponent(
      tt.waInquiry(activeOrder.orderCode, activeOrder.title)
    )}`;
  const activeStatusLabel = tc.statusLabels[activeOrder.orderStatus] || activeOrder.status;

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
              {tt.eyebrow}
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {tt.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {tt.subtitleActive}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {orders.length > 1 && (
              <CustomSelect
                ariaLabel={tt.selectOrderAria}
                value={activeOrder.orderCode}
                onChange={(val) => onSelectOrder?.(String(val))}
                align="right"
                options={orders.map((ord) => ({
                  value: ord.orderCode,
                  label: `${ord.orderCode} — ${tc.statusLabels[ord.orderStatus] || ord.status}`,
                }))}
                triggerClassName="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-navy-900 hover:border-navy-400 focus:ring-2 focus:ring-amber-500"
              />
            )}
            <a
              href={contactWaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" /> {tt.contactWaBtn}
            </a>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl bg-navy-900 p-4 text-white shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md px-2 py-1 text-[8px] font-black uppercase tracking-wider ${
                  isCancelled ? 'bg-rose-500 text-white' : 'bg-amber-300 text-navy-900'
                }`}
              >
                {activeStatusLabel}
              </span>
              <span className="rounded-md bg-white/10 px-2 py-1 font-mono text-[9px] font-bold text-white/80">
                {activeOrder.orderCode}
              </span>
              <span className="rounded-md bg-white/10 px-2 py-1 text-[9px] font-semibold text-amber-200">
                {translatePaymentStatus(activeOrder.paymentStatus)}
              </span>
              {isLoadingDetail && <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />}
            </div>
            <h3 className="mt-2 text-base font-extrabold sm:text-lg">{activeOrder.title}</h3>
            <p className="mt-1 text-[10px] text-white/65">
              {customer?.institution_name || customer?.name || tc.customerFallback} &middot; {tt.schemePrefix}{' '}
              {translatePaymentScheme(activeOrder.paymentScheme)}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[9px]">
            <div>
              <p className="text-white/45">{tt.orderDate}</p>
              <p className="mt-1 font-bold">{activeOrder.date}</p>
            </div>
            <div>
              <p className="text-white/45">{tt.totalUnits}</p>
              <p className="mt-1 font-bold">{tt.itemsUnit(activeOrder.itemsCount)}</p>
            </div>
            <div>
              <p className="text-white/45">
                {activeOrder.finalTotal !== null ? tt.finalPrice : tt.estTotal}
              </p>
              <p className="mt-1 font-bold text-amber-300">
                {activeOrder.total > 0 ? formatRupiah(activeOrder.total) : tt.negotiable}
              </p>
            </div>
            <div>
              <p className="text-white/45">{tt.paidLabel}</p>
              <p className="mt-1 font-bold text-emerald-300">{formatRupiah(activeOrder.paidAmount)}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-navy-900">{tt.progressTitle}</h3>
            <p className="mt-1 text-[10px] text-slate-500">
              {tt.progressSubtitle}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${
              isCancelled ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'
            }`}
          >
            {tt.currentStatusPrefix} &middot; {activeStatusLabel}
          </span>
        </div>

        {isCancelled ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <span>{tt.cancelledTitle}</span>
              {cancelledLog?.created_at && (
                <p className="mt-1 text-[10px] font-medium text-rose-600">
                  {tt.cancelledTime} {formatLogTimestamp(cancelledLog.created_at, lang)}
                </p>
              )}
              {cancelledLog?.note && (
                <p className="mt-0.5 text-[10px] font-normal text-rose-700">
                  {tt.cancelledNote} {cancelledLog.note}
                </p>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-[9px] font-bold">
                <span className="text-slate-500">{tt.orderProgressLabel}</span>
                <span className="text-gold-700">{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-[#996515]" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="customer-status-progress mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {progressSteps.map((step, index) => (
                <article
                  key={step.key}
                  className={`rounded-xl border p-3 ${
                    step.state === 'current'
                      ? 'border-gold-300 bg-gold-50/50 ring-1 ring-gold-200'
                      : 'border-slate-100 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${
                        step.state === 'complete'
                          ? 'bg-emerald-100 text-emerald-700'
                          : step.state === 'current'
                            ? 'bg-gold-100 text-gold-800'
                            : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {step.state === 'complete' ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <span className="text-[9px] font-black">{String(index + 1).padStart(2, '0')}</span>
                      )}
                    </span>
                    <span
                      className={`text-[8px] font-extrabold uppercase ${
                        step.state === 'current'
                          ? 'text-gold-800'
                          : step.state === 'complete'
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {step.state === 'current'
                        ? tt.stepStateCurrent
                        : step.state === 'complete'
                          ? tt.stepStateComplete
                          : tt.stepStateUpcoming}
                    </span>
                  </div>
                  <h4 className="mt-3 text-[11px] font-extrabold text-navy-900">{step.label}</h4>
                  <p className="mt-1 text-[8px] font-semibold text-slate-400">{step.date}</p>
                  <p className="mt-2 text-[9px] leading-relaxed text-slate-500">
                    {step.logNote || step.detail}
                  </p>
                </article>
              ))}
            </div>
          </>
        )}

        {statusLogs.length > 0 && (
          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
              {tt.statusLogsTitle}
            </p>
            <div className="mt-2 space-y-1.5">
              {statusLogs.map((log, idx) => (
                <div
                  key={log.id || idx}
                  className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600"
                >
                  <span>
                    <strong className="text-navy-900">
                      {tc.statusLabels[log.to_status] || ORDER_STATUS_LABEL[log.to_status] || log.to_status}
                    </strong>
                    {log.note ? ` — ${log.note}` : ''}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {formatLogTimestamp(log.created_at, lang) || '-'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">{tt.itemsTitle}</h3>
              <p className="mt-1 text-[10px] text-slate-500">
                {tt.itemsSubtitle(activeOrder.orderCode)}
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-[9px] font-bold text-slate-600">
              {activeOrder.orderCode}
            </span>
          </div>

          <div className="mt-4 space-y-2.5 text-xs">
            {activeOrder.items?.length > 0 ? (
              activeOrder.items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-navy-900">
                        {item.name} &times; {item.qty}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {[
                          item.material ? `${tt.materialPrefix} ${item.material}` : null,
                          item.size ? `${tt.sizePrefix} ${item.size}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || tt.standardSpecs}
                      </p>
                      {item.notes && (
                        <p className="mt-1 text-[10px] italic text-amber-800">
                          {tt.notePrefix} {item.notes}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 text-xs font-bold text-navy-900">
                      {item.subtotal !== null
                        ? formatRupiah(item.subtotal)
                        : item.price !== null
                          ? formatRupiah(item.price * item.qty)
                          : tt.negotiable}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-[10px] font-bold text-slate-500">{tt.summaryLabel}</p>
                <p className="mt-1 text-xs font-bold text-navy-900">{activeOrder.description}</p>
              </div>
            )}

            {activeOrder.adminNotes && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <p className="text-[10px] font-bold text-amber-900">{tt.adminNotesTitle}</p>
                <p className="mt-1 text-xs text-amber-950">{activeOrder.adminNotes}</p>
              </div>
            )}
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold text-navy-900">{tt.shippingTitle}</h3>
            <div className="mt-3 flex gap-3 rounded-xl bg-slate-50 p-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-navy-800 shadow-sm">
                <Truck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold text-slate-700">
                  {activeOrder.recipientName || customer?.name || tt.recipientFallback}
                </p>
                {activeOrder.recipientPhone && (
                  <p className="mt-0.5 flex items-center gap-1 text-[9px] text-slate-500">
                    <Phone className="h-3 w-3" /> {activeOrder.recipientPhone}
                  </p>
                )}
                <p className="mt-1 flex items-start gap-1 text-[9px] leading-relaxed text-slate-500">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>
                    {activeOrder.shippingAddress || customer?.address || tt.addressEmpty}
                    {activeOrder.shippingProvince ? `, ${activeOrder.shippingProvince}` : ''}
                  </span>
                </p>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[9px] text-slate-500">
              <CalendarDays className="h-3 w-3" /> {tt.createdOn}{' '}
              <strong className="text-navy-900">{activeOrder.date}</strong>
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-500">
              <Clock3 className="h-3 w-3" /> {tt.shippingScheduleNote}
            </p>
          </section>

          <a
            href={contactWaUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-2xl bg-navy-900 p-4 text-white shadow-sm hover:bg-navy-800"
          >
            <span>
              <span className="flex items-center gap-1.5 text-xs font-extrabold">
                <CircleHelp className="h-4 w-4 text-amber-300" /> {tt.needHelpTitle}
              </span>
              <span className="mt-1 block text-[9px] text-white/65">
                {tt.needHelpDesc}
              </span>
            </span>
            <span className="rounded-lg bg-amber-300 px-2.5 py-2 text-[9px] font-extrabold text-navy-900">
              {tt.chatWaBtn}
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
