import React from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CircleHelp,
  Clock3,
  FileCheck2,
  MapPin,
  Package,
  Phone,
  Truck,
} from 'lucide-react';

const STEP_DEFINITIONS = [
  {
    key: 'menunggu_dp',
    label: 'Menunggu DP',
    detail: 'Pesanan tercatat dan menunggu konfirmasi pembayaran DP atau pelunasan.',
  },
  {
    key: 'dalam_produksi',
    label: 'Dalam Produksi',
    detail: 'Perakitan instrumen dan penjahitan seragam sedang berlangsung.',
  },
  {
    key: 'siap_kirim',
    label: 'Siap Kirim',
    detail: 'Pemeriksaan akhir, pengemasan, dan penjadwalan armada.',
  },
  {
    key: 'selesai',
    label: 'Selesai',
    detail: 'Pesanan diterima oleh sekolah/komunitas dan transaksi selesai.',
  },
];

const STATUS_PROGRESS = {
  menunggu_dp: { stepIndex: 0, percent: 25 },
  dalam_produksi: { stepIndex: 1, percent: 55 },
  siap_kirim: { stepIndex: 2, percent: 85 },
  selesai: { stepIndex: 3, percent: 100 },
  dibatalkan: { stepIndex: -1, percent: 0 },
};

export default function OrderTrackingPage({ orders = [], customer, onBrowseCatalog }) {
  const activeOrder =
    orders.find((order) => order.statusType === 'pending' || order.statusType === 'progress') ||
    orders[0] ||
    null;

  if (!activeOrder) {
    return (
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-700">
            Portal Pelanggan / Pelacakan Pesanan
          </p>
          <h2 className="mt-1 text-lg font-black text-navy-900 sm:text-xl">
            Pelacakan Status &amp; Progres Produksi
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Pantau perkembangan pesanan Anda dari konfirmasi hingga pengiriman.
          </p>
        </section>

        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
          <Package className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="mt-3 text-sm font-extrabold text-navy-900">Belum ada pesanan untuk dilacak</h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Setelah Anda membuat pesanan melalui Marketplace Produk, status produksi dan pengirimannya akan muncul di sini.
          </p>
          {onBrowseCatalog && (
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
            >
              Lihat Marketplace Produk <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </section>
      </div>
    );
  }

  const statusMeta = STATUS_PROGRESS[activeOrder.orderStatus] || { stepIndex: 0, percent: 25 };
  const progress = statusMeta.percent;
  const progressSteps = STEP_DEFINITIONS.map((step, index) => {
    let state = 'upcoming';
    if (statusMeta.stepIndex >= 0) {
      if (index < statusMeta.stepIndex || activeOrder.orderStatus === 'selesai') {
        state = 'complete';
      } else if (index === statusMeta.stepIndex) {
        state = 'current';
      }
    }
    return {
      ...step,
      state,
      date: index === 0 ? activeOrder.date : state === 'complete' ? 'Selesai' : 'Mengikuti progres workshop',
    };
  });

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-700">
              Portal Pelanggan / Pelacakan Pesanan
            </p>
            <h2 className="mt-1 text-lg font-black text-navy-900 sm:text-xl">Pelacakan Status &amp; Progres Produksi</h2>
            <p className="mt-1 text-xs text-slate-500">Pantau perkembangan pesanan sekolah dari konfirmasi hingga pengiriman.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[9px] font-bold text-slate-600 hover:bg-slate-50">
              <FileCheck2 className="h-3.5 w-3.5" /> Unduh bukti DP &amp; SPK
            </button>
            <a href="https://wa.me/6281251316106" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-2 text-[9px] font-bold text-white hover:bg-navy-800">
              <Phone className="h-3.5 w-3.5" /> Hubungi PIC Produksi
            </a>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl bg-navy-900 p-4 text-white shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-amber-300 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-navy-900">
                {activeOrder.status}
              </span>
              <span className="rounded-md bg-white/10 px-2 py-1 font-mono text-[9px] font-bold text-white/80">
                {activeOrder.id}
              </span>
            </div>
            <h3 className="mt-2 text-base font-extrabold sm:text-lg">{activeOrder.title}</h3>
            <p className="mt-1 text-[10px] text-white/65">
              {customer?.school || activeOrder.school || 'Pelanggan'} · Koordinator:{' '}
              {customer?.contactName || customer?.name || '-'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[9px]">
            <div><p className="text-white/45">Tanggal Pesan</p><p className="mt-1 font-bold">{activeOrder.date}</p></div>
            <div><p className="text-white/45">Jumlah Item</p><p className="mt-1 font-bold">{activeOrder.items}</p></div>
            <div><p className="text-white/45">Status</p><p className="mt-1 font-bold text-amber-300">{activeOrder.status}</p></div>
            <div><p className="text-white/45">PIC Produksi</p><p className="mt-1 font-bold">Tim Workshop</p></div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-navy-900">Status Pengerjaan &amp; Progres</h3>
            <p className="mt-1 text-[10px] text-slate-500">Tahapan pesanan akan diperbarui setiap kali ada perkembangan dari workshop.</p>
          </div>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-extrabold text-amber-800">
            Status saat ini · {activeOrder.status}
          </span>
        </div>
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-[9px] font-bold">
            <span className="text-slate-500">Progres produksi</span>
            <span className="text-gold-700">{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-navy-800 via-blue-700 to-gold-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="customer-status-progress mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {progressSteps.map((step, index) => (
            <article
              key={step.label}
              className={`rounded-xl border p-3 ${
                step.state === 'current' ? 'border-gold-300 bg-gold-50/50 ring-1 ring-gold-200' : 'border-slate-100 bg-slate-50/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full ${
                  step.state === 'complete' ? 'bg-emerald-100 text-emerald-700' : step.state === 'current' ? 'bg-gold-100 text-gold-800' : 'bg-slate-200 text-slate-500'
                }`}>
                  {step.state === 'complete' ? <Check className="h-3.5 w-3.5" /> : <span className="text-[9px] font-black">{String(index + 1).padStart(2, '0')}</span>}
                </span>
                <span className={`text-[8px] font-extrabold uppercase ${
                  step.state === 'current' ? 'text-gold-800' : step.state === 'complete' ? 'text-emerald-700' : 'text-slate-400'
                }`}>
                  {step.state === 'current' ? 'Sedang berjalan' : step.state === 'complete' ? 'Selesai' : 'Berikutnya'}
                </span>
              </div>
              <h4 className="mt-3 text-[11px] font-extrabold text-navy-900">{step.label}</h4>
              <p className="mt-1 text-[8px] font-semibold text-slate-400">{step.date}</p>
              <p className="mt-2 text-[9px] leading-relaxed text-slate-500">{step.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">Ringkasan Pesanan</h3>
              <p className="mt-1 text-[10px] text-slate-500">Informasi utama pesanan yang sedang dipantau.</p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[8px] font-bold text-slate-500">{activeOrder.id}</span>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[10px] font-bold text-slate-500">Rincian</p>
              <p className="mt-1 text-xs font-bold text-navy-900">{activeOrder.description}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[10px] font-bold text-slate-500">Tanggal Dibuat</p>
              <p className="mt-1 text-xs font-bold text-navy-900">{activeOrder.date}</p>
            </div>
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold text-navy-900">Tujuan Pengiriman</h3>
            <div className="mt-3 flex gap-3 rounded-xl bg-slate-50 p-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-navy-800 shadow-sm">
                <Truck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold text-slate-700">Armada workshop</p>
                <p className="mt-1 flex items-start gap-1 text-[9px] leading-relaxed text-slate-500">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {customer?.address || 'Alamat belum diisi di profil'}
                </p>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[9px] text-slate-500">
              <CalendarDays className="h-3 w-3" /> Tanggal pesanan: <strong className="text-navy-900">{activeOrder.date}</strong>
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-500">
              <Clock3 className="h-3 w-3" /> Jadwal pengiriman mengikuti penyelesaian produksi.
            </p>
          </section>

          <a href="https://wa.me/6281251316106" target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-navy-900 p-4 text-white shadow-sm hover:bg-navy-800">
            <span>
              <span className="flex items-center gap-1.5 text-xs font-extrabold"><CircleHelp className="h-4 w-4 text-amber-300" /> Perlu bantuan?</span>
              <span className="mt-1 block text-[9px] text-white/65">Tanyakan progres pesanan kepada tim kami.</span>
            </span>
            <span className="rounded-lg bg-amber-300 px-2.5 py-2 text-[9px] font-extrabold text-navy-900">Hubungi PIC</span>
          </a>
        </div>
      </div>
    </div>
  );
}
