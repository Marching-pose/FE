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
import { mapBackendOrderToCustomerOrder } from '../utils/mappers';
import RepeatOrder from './RepeatOrder';

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'menunggu_dp', label: 'Menunggu DP' },
  { key: 'dalam_produksi', label: 'Dalam Produksi' },
  { key: 'siap_kirim', label: 'Siap Kirim' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
];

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
      <section className="rounded-2xl border border-navy-700 border-b-4 border-b-[#996515] bg-navy-900 p-4 text-white shadow-md sm:p-5">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div>
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-300">
              Portal Pelanggan / Riwayat &amp; Repeat Order
            </p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-white sm:text-xl">
              Riwayat Pesanan &amp; Repeat Order
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300">
              Lihat seluruh riwayat pesanan Anda dan pesan ulang perlengkapan dengan spesifikasi yang sama dalam 1 klik.
            </p>
          </div>
          <label className="flex w-full items-center gap-2 rounded-xl border border-navy-700 bg-navy-800 px-3 py-2.5 xl:max-w-xs">
            <Search className="h-4 w-4 text-gold-300" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari ID pesanan atau produk..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-400"
            />
          </label>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            ['Total Transaksi', `${orders.length} pesanan`, 'border-navy-700 bg-navy-800 text-white', 'text-slate-300'],
            ['Pesanan Selesai', `${completedCount} pesanan`, 'border-emerald-200 bg-emerald-50 text-emerald-950', 'text-emerald-700'],
            ['Dalam Proses', `${inProgressCount} pesanan`, 'border-gold-200 bg-gold-50 text-navy-900', 'text-[#996515]'],
            ['Total Item', `${totalUnitsCount} item`, 'border-slate-200 bg-slate-100 text-navy-900', 'text-slate-600'],
          ].map(([label, value, cardTone, labelTone]) => (
            <div key={label} className={`rounded-xl border p-3 ${cardTone}`}>
              <p className={`text-[9px] font-bold ${labelTone}`}>{label}</p>
              <p className="mt-1 text-sm font-extrabold">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.8fr)]">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">Daftar Riwayat Transaksi</h3>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {isLoading ? 'Memuat riwayat pesanan...' : `${visibleOrders.length} pesanan ditemukan`}
              </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
              {FILTERS.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setActiveFilter(filter.key)}
                  className={`rounded-lg px-2.5 py-1.5 text-[9px] font-bold transition ${
                    activeFilter === filter.key
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {filter.label}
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
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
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
                        {order.paymentScheme}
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
                      {order.status}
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
                        {order.paymentStatus}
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
                        <Package className="h-3 w-3" /> {order.itemsCount} item pesanan
                      </p>
                    </div>
                    <div className="flex flex-row items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:flex-col sm:items-stretch sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                      <div className="sm:text-right">
                        <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                          {order.finalTotal !== null ? 'Harga Final' : 'Estimasi Total'}
                        </p>
                        <p className="mt-0.5 text-sm font-black text-navy-900">
                          {order.total > 0 ? formatRupiah(order.total) : 'Harga Negosiasi'}
                        </p>
                        {order.paidAmount > 0 && (
                          <p className="mt-0.5 text-[9px] font-bold text-emerald-700">
                            Dibayar: {formatRupiah(order.paidAmount)}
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
                          Lihat Progres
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
                            <span>{isRepeating ? 'Memproses...' : 'Pesan Ulang'}</span>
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
                        ? `Kirim ke: ${order.shippingAddress}`
                        : 'Pesanan tersimpan di sistem Marching Pose'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(order)}
                      className="inline-flex items-center gap-1 text-[9px] font-bold text-navy-800 hover:text-gold-700"
                    >
                      Detail <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Package className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2 text-xs font-bold text-slate-600">
                {orders.length === 0 ? 'Belum ada transaksi' : 'Pesanan tidak ditemukan'}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {orders.length === 0
                  ? 'Pesanan yang Anda buat melalui Marketplace akan muncul di sini.'
                  : 'Coba kata kunci atau filter status yang berbeda.'}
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
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-navy-900 px-5 py-4 text-white">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  Detail Pesanan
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

            <div className="space-y-4 p-5 text-xs">
              {isLoadingDetail && (
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Memuat rincian terbaru dari server...</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Status Pesanan</p>
                  <p className="mt-0.5 font-extrabold text-navy-900">{detailModalOrder.status}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Status Pembayaran</p>
                  <p className="mt-0.5 font-extrabold text-emerald-700">
                    {detailModalOrder.paymentStatus} ({detailModalOrder.paymentScheme})
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">
                    {detailModalOrder.finalTotal !== null ? 'Nominal Final' : 'Estimasi Awal'}
                  </p>
                  <p className="mt-0.5 font-black text-navy-900">
                    {detailModalOrder.total > 0 ? formatRupiah(detailModalOrder.total) : 'Negosiasi'}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Sudah Dibayar</p>
                  <p className="mt-0.5 font-bold text-slate-800">
                    {formatRupiah(detailModalOrder.paidAmount)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Rincian Produk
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
                                : 'Negosiasi'}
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
                    <MapPin className="h-3.5 w-3.5 text-amber-600" /> Pengiriman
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
                    <MessageCircle className="h-3.5 w-3.5" /> Buka Pesan WA
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setDetailModalOrder(null)}
                  className="rounded-lg bg-navy-900 px-4 py-2 text-[10px] font-bold text-white hover:bg-navy-800"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
