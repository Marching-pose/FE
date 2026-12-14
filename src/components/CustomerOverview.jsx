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
    <div className="space-y-5">
      {/* Account Summary Banner */}
      <section className="rounded-2xl border border-navy-700 border-b-4 border-b-[#996515] bg-navy-900 p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-300">
              Portal Pelanggan / Ringkasan Akun
            </p>
            <h2 className="text-lg font-black tracking-tight text-white sm:text-2xl">
              Halo, {profile?.name || 'Pelanggan'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-300">
              {profile?.institution_name && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-amber-300" />
                  {profile.institution_name}
                </span>
              )}
              {profile?.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-amber-300" />
                  {profile.email}
                </span>
              )}
              {hasPhone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-amber-300" />
                  {profile.phone_wa}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[10px] font-bold ${
                hasAddress && hasPhone
                  ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                  : 'border-amber-400/30 bg-amber-500/15 text-amber-200'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {hasAddress && hasPhone
                ? 'Profil & Alamat Pengiriman Lengkap'
                : 'Lengkapi Alamat & No. WA di Profil'}
            </span>
            <button
              type="button"
              onClick={() => onNavigatePage('marketplace')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#996515] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#805310]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Buat Pesanan Baru
            </button>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Total Pesanan', `${totalOrders} pesanan`, 'border-navy-700 bg-navy-800 text-white', 'text-slate-300'],
            ['Menunggu DP', `${waitingDpCount} pesanan`, 'border-amber-200 bg-amber-50 text-navy-900', 'text-amber-800'],
            ['Produksi / Siap Kirim', `${inProgressCount} pesanan`, 'border-blue-200 bg-blue-50 text-navy-900', 'text-blue-800'],
            ['Selesai', `${completedCount} pesanan`, 'border-emerald-200 bg-emerald-50 text-emerald-950', 'text-emerald-700'],
          ].map(([label, val, cardClass, labelClass]) => (
            <div key={label} className={`rounded-xl border p-3.5 ${cardClass}`}>
              <p className={`text-[10px] font-bold ${labelClass}`}>{label}</p>
              <p className="mt-1 text-base font-black">{val}</p>
            </div>
          ))}
        </div>

        {/* Ringkasan Finansial Akun dari GET /orders/summary */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-300">
              Total Nilai Pesanan
            </p>
            <p className="mt-0.5 text-sm font-black text-white">{formatRupiah(totalSpent)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
            <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
              Total Sudah Dibayar
            </p>
            <p className="mt-0.5 text-sm font-black text-emerald-300">{formatRupiah(totalPaid)}</p>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                Sisa Tagihan
              </p>
              <p className="mt-0.5 text-sm font-black text-amber-300">
                {formatRupiah(unpaidBalance)}
              </p>
            </div>
            {cancelledCount > 0 && (
              <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[9px] font-bold text-rose-200">
                {cancelledCount} dibatalkan
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Main Grid: Active Orders + Quick Actions */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.9fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">Pesanan Aktif Saat Ini</h3>
              <p className="mt-0.5 text-[10px] text-slate-500">
                Daftar pesanan yang sedang menunggu DP, dalam produksi, atau siap dikirim.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePage('history')}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-700 hover:text-gold-800"
            >
              Semua Riwayat <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {activeOrders.length > 0 ? (
            <div className="mt-4 space-y-3">
              {activeOrders.slice(0, 4).map((order) => {
                const pct = PROGRESS_BY_STATUS[order.orderStatus] ?? 25;
                return (
                  <article
                    key={order.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-amber-300 hover:bg-white"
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
                        {order.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <h4 className="truncate text-xs font-extrabold text-navy-900">
                          {order.title}
                        </h4>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          {order.itemsCount} item &middot; Skema {order.paymentScheme} &middot;{' '}
                          {order.paymentStatus}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <div className="sm:text-right">
                          <p className="text-[9px] text-slate-400">
                            {order.finalTotal !== null ? 'Harga Final' : 'Estimasi Awal'}
                          </p>
                          <p className="text-xs font-black text-navy-900">
                            {order.total > 0 ? formatRupiah(order.total) : 'Negosiasi'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onTrackOrder(order)}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-navy-800"
                        >
                          Lacak Status <ArrowRight className="h-3 w-3" />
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
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
              <Package className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-xs font-bold text-slate-600">Belum ada pesanan aktif</p>
              <p className="mt-1 text-[10px] text-slate-400">
                Pilih produk drumband atau seragam di Marketplace Produk untuk membuat pesanan baru.
              </p>
              <button
                type="button"
                onClick={() => onNavigatePage('marketplace')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-[10px] font-bold text-white hover:bg-navy-800"
              >
                <ShoppingBag className="h-3.5 w-3.5" /> Jelajahi Marketplace
              </button>
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.15em] text-gold-700">
              <Sparkles className="h-3.5 w-3.5" /> Navigasi Cepat
            </p>
            <h3 className="mt-1 text-sm font-extrabold text-navy-900">Akses Fitur Pelanggan</h3>

            <div className="mt-4 space-y-2.5">
              {[
                {
                  id: 'marketplace',
                  title: 'Marketplace & Form Pemesanan',
                  desc: 'Pilih produk, isi jumlah/catatan & buat pesan WA otomatis.',
                  icon: ShoppingBag,
                },
                {
                  id: 'tracking',
                  title: 'Pelacakan Status Pesanan',
                  desc: 'Pantau progres Menunggu DP hingga Selesai secara real-time.',
                  icon: Truck,
                },
                {
                  id: 'history',
                  title: 'Riwayat & Repeat Order',
                  desc: 'Lihat transaksi lama dan pesan ulang 1-klik.',
                  icon: ClipboardList,
                },
                {
                  id: 'profile',
                  title: 'Pengaturan Profil & Alamat',
                  desc: 'Perbarui nama, WhatsApp aktif, dan alamat auto-fill pengiriman.',
                  icon: Settings,
                },
              ].map(({ id, title, desc, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigatePage(id)}
                  className="flex w-full items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-amber-400 hover:bg-white"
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
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="text-xs font-extrabold text-navy-900">Alamat Pengiriman Tersimpan</p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  {hasAddress
                    ? `${profile.address}${profile?.province ? `, ${profile.province}` : ''}`
                    : 'Belum ada alamat pengiriman tersimpan. Tambahkan di Pengaturan Profil agar otomatis terisi saat checkout.'}
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-400">
              <Clock3 className="h-3 w-3" />
              <span>Alamat terisi otomatis pada formulir pemesanan.</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
