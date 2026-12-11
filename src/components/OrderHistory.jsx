import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  Package,
  Repeat2,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { CUSTOMER_ORDERS } from '../data/customerData';
import PaymentSimulationModal from './PaymentSimulationModal';
import RepeatOrder from './RepeatOrder';

const FILTERS = ['Semua Transaksi', 'Menunggu Pembayaran', 'Sewa', 'Pembelian', 'Sedang Diproses'];

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);

export default function OrderHistory({ orders = CUSTOMER_ORDERS, onRepeatOrder, onPayOrder }) {
  const [activeFilter, setActiveFilter] = useState(FILTERS[0]);
  const [search, setSearch] = useState('');
  const [payingOrder, setPayingOrder] = useState(null);

  const completedCount = orders.filter((order) => order.statusType === 'complete').length;
  const inProgressCount = orders.filter(
    (order) =>
      order.statusType === 'progress' ||
      order.statusType === 'pending' ||
      order.statusType === 'approved_unpaid'
  ).length;
  const totalUnitsCount = orders.reduce(
    (sum, order) => sum + (Number.isFinite(order.itemsCount) ? order.itemsCount : 0),
    0
  );

  const visibleOrders = useMemo(
    () =>
      orders.filter((order) => {
        const matchesFilter =
          activeFilter === 'Semua Transaksi' ||
          (activeFilter === 'Menunggu Pembayaran'
            ? order.statusType === 'approved_unpaid'
            : activeFilter === 'Sedang Diproses'
              ? order.statusType === 'progress' || order.statusType === 'pending' || order.statusType === 'approved_unpaid'
              : order.category === activeFilter);
        const searchableText = `${order.id} ${order.title} ${order.origin || ''}`.toLowerCase();
        return matchesFilter && searchableText.includes(search.toLowerCase());
      }),
    [orders, activeFilter, search]
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-navy-700 border-b-4 border-b-[#996515] bg-navy-900 p-4 text-white shadow-md sm:p-5">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div>
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-300">
              Portal Pelanggan / Riwayat & Repeat Order
            </p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-white sm:text-xl">
              Riwayat Pesanan &amp; Repeat Order
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300">
              Lihat riwayat transaksi Anda dan pesan kembali perlengkapan marching band dengan lebih praktis.
            </p>
          </div>
          <label className="flex w-full items-center gap-2 rounded-xl border border-navy-700 bg-navy-800 px-3 py-2.5 xl:max-w-xs">
            <Search className="h-4 w-4 text-gold-300" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nomor pesanan atau asal..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-400"
            />
          </label>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            ['Total Transaksi', `${orders.length} transaksi`, 'border-navy-700 bg-navy-800 text-white', 'text-slate-300'],
            ['Pesanan Selesai', `${completedCount} pesanan`, 'border-emerald-200 bg-emerald-50 text-emerald-950', 'text-emerald-700'],
            ['Sedang Diproses', `${inProgressCount} pesanan`, 'border-gold-200 bg-gold-50 text-navy-900', 'text-[#996515]'],
            ['Item Terdata', `${totalUnitsCount} unit`, 'border-slate-200 bg-slate-100 text-navy-900', 'text-slate-600'],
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
              <h3 className="text-sm font-extrabold text-navy-900">Daftar Arsip &amp; Transaksi</h3>
              <p className="mt-0.5 text-[10px] text-slate-500">{visibleOrders.length} pesanan ditemukan</p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
              {FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`rounded-lg px-2.5 py-1.5 text-[9px] font-bold transition ${
                    activeFilter === filter ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {visibleOrders.length ? (
            visibleOrders.map((order) => (
              <article key={order.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-semibold text-slate-500">
                    <span className="rounded-md bg-slate-100 px-2 py-1 font-mono font-bold text-navy-900">{order.id}</span>
                    <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Tanggal: {order.date}</span>
                    {order.origin && <span className="hidden sm:inline">Asal: {order.origin}</span>}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${
                      order.statusType === 'complete'
                        ? 'bg-emerald-50 text-emerald-700'
                        : order.statusType === 'approved_unpaid'
                          ? 'border border-blue-200 bg-blue-50 text-blue-800'
                          : order.statusType === 'rejected'
                            ? 'border border-rose-200 bg-rose-50 text-rose-700'
                            : order.statusType === 'pending'
                              ? 'border border-amber-200 bg-amber-50 text-amber-800'
                              : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {order.statusType === 'complete' && <Check className="mr-1 inline h-3 w-3" />}
                    {order.statusType === 'approved_unpaid' && <CreditCard className="mr-1 inline h-3 w-3" />}
                    {order.statusType === 'rejected' && <XCircle className="mr-1 inline h-3 w-3" />}
                    {order.statusType === 'pending' && <Clock className="mr-1 inline h-3 w-3" />}
                    {order.status}
                  </span>
                </div>

                <div className="grid gap-4 p-4 sm:grid-cols-[112px_minmax(0,1fr)_150px] sm:items-center">
                  <img
                    src={order.image}
                    alt={order.title}
                    className="h-28 w-full rounded-xl bg-slate-100 object-cover sm:h-24"
                  />
                  <div className="min-w-0">
                    <p className="text-[9px] font-extrabold uppercase tracking-wider text-gold-700">
                      {order.category} / Paket Marching Band
                    </p>
                    <h4 className="mt-1 text-sm font-extrabold text-navy-900">{order.title}</h4>
                    <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">{order.description}</p>
                    <p className="mt-2 flex items-center gap-1 text-[9px] font-semibold text-slate-500">
                      <Package className="h-3 w-3" /> {order.items}
                    </p>
                  </div>
                  <div className="flex flex-row items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-col sm:items-stretch sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                        {order.total > 0 ? 'Biaya Full' : 'Total Transaksi'}
                      </p>
                      <p className="mt-0.5 text-sm font-black text-navy-900">
                        {order.total > 0 ? formatRupiah(order.total) : 'Menunggu Penawaran'}
                      </p>
                      {order.dpAmount > 0 && order.paymentPlan === 'dp' && (
                        <p className="mt-0.5 text-[9px] font-bold text-[#996515]">
                          DP 50%: {formatRupiah(order.dpAmount)}
                        </p>
                      )}
                      {order.paymentMethod && (
                        <p className="mt-0.5 text-[8px] font-semibold text-slate-500">
                          Via {order.paymentMethod}
                        </p>
                      )}
                    </div>
                    {order.statusType === 'approved_unpaid' ? (
                      <button
                        type="button"
                        onClick={() => setPayingOrder(order)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#996515] px-3 py-2 text-[9px] font-extrabold text-white shadow-sm transition hover:bg-[#805310]"
                      >
                        <CreditCard className="h-3 w-3" />
                        Bayar Sekarang
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => (order.canRepeat ? onRepeatOrder?.(order) : undefined)}
                        disabled={!order.canRepeat}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 py-2 text-[9px] font-bold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {order.canRepeat ? <Repeat2 className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                        {order.canRepeat ? 'Pesan Ulang' : 'Lihat Progres'}
                        {order.canRepeat && <ArrowUpRight className="h-3 w-3" />}
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2">
                  <p className="flex items-center gap-1.5 text-[9px] text-slate-500">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    {order.isPaid
                      ? `Terbayar via ${order.paymentMethod}${order.paymentReference ? ` • Ref: ${order.paymentReference}` : ''}`
                      : order.statusType === 'approved_unpaid'
                        ? 'Pesanan disetujui Admin. Silakan lakukan pembayaran melalui tombol Bayar Sekarang.'
                        : 'Dokumen transaksi dan layanan tersedia'}
                  </p>
                  <button type="button" className="inline-flex items-center gap-1 text-[9px] font-bold text-navy-800 hover:text-gold-700">
                    Detail <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Package className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2 text-xs font-bold text-slate-600">
                {orders.length === 0 ? 'Belum ada transaksi' : 'Pesanan tidak ditemukan'}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {orders.length === 0
                  ? 'Pesanan yang Anda buat melalui Marketplace akan muncul di sini.'
                  : 'Coba kata kunci atau filter yang berbeda.'}
              </p>
            </div>
          )}
        </section>

        <RepeatOrder orders={orders} onRepeatOrder={onRepeatOrder} />
      </div>

      <PaymentSimulationModal
        order={payingOrder}
        isOpen={Boolean(payingOrder)}
        onClose={() => setPayingOrder(null)}
        onConfirmPayment={(orderId, paymentData) => {
          onPayOrder?.(orderId, paymentData);
        }}
      />
    </div>
  );
}
