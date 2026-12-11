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

const PROGRESS_STEPS = [
  {
    label: 'DP Diterima',
    state: 'complete',
    date: '10 Okt 2024 · 09:14 WIB',
    detail: 'DP 40% sebesar Rp 11.400.000 diterima dan pesanan dikonfirmasi.',
  },
  {
    label: 'Dalam Produksi',
    state: 'current',
    date: '14 Okt 2024 · 13:20 WIB',
    detail: 'Perakitan instrumen dan penjahitan seragam sedang berlangsung.',
  },
  {
    label: 'Pelunasan',
    state: 'upcoming',
    date: 'Setelah produksi selesai',
    detail: 'Sisa pembayaran dilunasi sebelum pesanan dikirim.',
  },
  {
    label: 'Siap Kirim',
    state: 'upcoming',
    date: 'Perkiraan 18 Okt 2024',
    detail: 'Pemeriksaan akhir, pengemasan, dan penjadwalan armada.',
  },
  {
    label: 'Selesai',
    state: 'upcoming',
    date: 'Perkiraan 19 Okt 2024',
    detail: 'Pesanan diterima oleh sekolah dan dokumen serah terima ditandatangani.',
  },
];

const MANIFEST = [
  ['Snare Drum High-Tension', '12 unit'],
  ['Bass Drum Tonal Parade', '6 unit'],
  ['Marching Bell Lyra', '6 unit'],
  ['Seragam Pasukan Drumband', '24 set'],
  ['Paket aksesori & perlengkapan', '1 paket'],
];

export default function OrderTrackingPage() {
  const progress = 75;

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
              <span className="rounded-md bg-amber-300 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-navy-900">Pesanan Aktif</span>
              <span className="rounded-md bg-white/10 px-2 py-1 font-mono text-[9px] font-bold text-white/80">HRM-2024-089</span>
            </div>
            <h3 className="mt-2 text-base font-extrabold sm:text-lg">Paket Drumband Standar Lomba</h3>
            <p className="mt-1 text-[10px] text-white/65">SMP Negeri 1 Sleman · Koordinator: Bpk. Hendra Gunawan</p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[9px]">
            <div><p className="text-white/45">Tanggal Pesan</p><p className="mt-1 font-bold">10 Okt 2024</p></div>
            <div><p className="text-white/45">Target Kirim</p><p className="mt-1 font-bold">19 Okt 2024</p></div>
            <div><p className="text-white/45">Status</p><p className="mt-1 font-bold text-amber-300">75% Produksi</p></div>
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
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-extrabold text-amber-800">Pembaruan terakhir · 14 Okt 2024, 13:20 WIB</span>
        </div>
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-[9px] font-bold">
            <span className="text-slate-500">Progres produksi</span>
            <span className="text-gold-700">75% PRODUKSI</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-[#996515]" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="customer-status-progress mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {PROGRESS_STEPS.map((step, index) => (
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
              <h3 className="text-sm font-extrabold text-navy-900">Log Harian Produksi</h3>
              <p className="mt-1 text-[10px] text-slate-500">Catatan tahapan pengerjaan oleh tim workshop.</p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[8px] font-bold text-slate-500">HRM-2024-089</span>
          </div>
          <div className="mt-4 space-y-4">
            {[
              ['14 Okt, 13:20', 'Pemeriksaan kualitas & pengecekan nada', 'Penyetelan instrumen utama selesai. Tim melakukan pengecekan kondisi dan kelengkapan sebelum proses pengemasan.'],
              ['12 Okt, 10:45', 'Perakitan instrumen dimulai', 'Rangkaian snare, bass drum, dan bell lyra mulai dirakit serta disesuaikan dengan spesifikasi paket.'],
              ['10 Okt, 09:14', 'Pesanan dikonfirmasi', 'DP telah diterima. Pesanan masuk ke jadwal produksi dan spesifikasi disetujui bersama pelanggan.'],
            ].map(([date, title, detail], index) => (
              <div key={date} className="relative flex gap-3">
                {index < 2 && <span className="absolute bottom-[-18px] left-[7px] top-4 w-px bg-slate-200" />}
                <span className={`z-10 mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${index === 0 ? 'border-gold-500 bg-gold-100' : 'border-slate-300 bg-white'}`} />
                <div className="min-w-0 flex-1 border-b border-slate-100 pb-3 last:border-0">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <h4 className="text-[10px] font-extrabold text-navy-900">{title}</h4>
                    <span className="text-[8px] font-semibold text-slate-400">{date}</span>
                  </div>
                  <p className="mt-1 text-[9px] leading-relaxed text-slate-500">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-navy-900">Daftar Manifest Pesanan</h3>
              <span className="text-[8px] font-bold text-slate-400">5 kategori · 49 item</span>
            </div>
            <div className="mt-3 divide-y divide-slate-100">
              {MANIFEST.map(([name, count]) => (
                <div key={name} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-start gap-2">
                    <Package className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-700" />
                    <span className="text-[9px] font-semibold text-slate-600">{name}</span>
                  </div>
                  <span className="shrink-0 text-[9px] font-extrabold text-navy-900">{count}</span>
                </div>
              ))}
            </div>
            <button type="button" className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold text-navy-800 hover:text-gold-700">
              Lihat detail item <ArrowUpRight className="h-3 w-3" />
            </button>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-extrabold text-navy-900">Estimasi Pengiriman</h3>
            <div className="mt-3 flex gap-3 rounded-xl bg-slate-50 p-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-navy-800 shadow-sm">
                <Truck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold text-slate-700">Armada workshop</p>
                <p className="mt-1 flex items-start gap-1 text-[9px] leading-relaxed text-slate-500">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> SMP Negeri 1 Sleman, Kabupaten Sleman
                </p>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[9px] text-slate-500">
              <CalendarDays className="h-3 w-3" /> Perkiraan tiba: <strong className="text-navy-900">19 Oktober 2024</strong>
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-500">
              <Clock3 className="h-3 w-3" /> Jadwal dapat berubah mengikuti penyelesaian produksi.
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
