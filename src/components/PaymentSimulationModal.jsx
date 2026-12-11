import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

const BANK_ACCOUNTS = [
  {
    id: 'Bank BCA',
    name: 'Bank BCA',
    accountNumber: '8021-4455-9910',
    rawNumber: '802144559910',
    holder: 'Marching Pose / Nur Herwiyanti',
    branch: 'KCU Yogyakarta',
    accent: 'border-blue-200 bg-blue-50 text-blue-900',
  },
  {
    id: 'Bank BRI',
    name: 'Bank BRI',
    accountNumber: '0029-0100-4455-508',
    rawNumber: '002901004455508',
    holder: 'Marching Pose / Nur Herwiyanti',
    branch: 'KC Cik Ditiro Yogyakarta',
    accent: 'border-sky-200 bg-sky-50 text-sky-900',
  },
  {
    id: 'Bank Mandiri',
    name: 'Bank Mandiri',
    accountNumber: '137-00-1122-3344',
    rawNumber: '1370011223344',
    holder: 'Marching Pose / Nur Herwiyanti',
    branch: 'KC Sudirman Yogyakarta',
    accent: 'border-amber-200 bg-amber-50 text-amber-900',
  },
];

/**
 * Generates a deterministic 25x25 QR-like matrix for visual QRIS simulation.
 */
function buildSimulatedQrMatrix(seedText) {
  const size = 25;
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (startR, startC) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[startR + r][startC + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      if (r === 6 || c === 6) {
        matrix[r][c] = (r + c) % 2 === 0;
        continue;
      }

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      matrix[r][c] = (hash >>> 0) % 100 < 48;
    }
  }

  return matrix;
}

export default function PaymentSimulationModal({ order, isOpen, onClose, onConfirmPayment }) {
  const initialMode = order?.paymentMethod && /bank|bca|bri|mandiri/i.test(order.paymentMethod) ? 'bank' : 'qris';
  const initialBank =
    BANK_ACCOUNTS.find((b) => order?.paymentMethod?.toLowerCase().includes(b.id.toLowerCase()))?.id || 'Bank BCA';

  const [mode, setMode] = useState(initialMode); // 'qris' | 'bank'
  const [selectedBank, setSelectedBank] = useState(initialBank);
  const [copiedField, setCopiedField] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [isProcessing, setIsProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (!isOpen || !order) return;
    const nextMode = order.paymentMethod && /bank|bca|bri|mandiri/i.test(order.paymentMethod) ? 'bank' : 'qris';
    const nextBank =
      BANK_ACCOUNTS.find((b) => order.paymentMethod?.toLowerCase().includes(b.id.toLowerCase()))?.id || 'Bank BCA';
    setMode(nextMode);
    setSelectedBank(nextBank);
    setSecondsLeft(900);
    setIsProcessing(false);
    setReceipt(null);
    setCopiedField('');
  }, [isOpen, order]);

  useEffect(() => {
    if (!isOpen || receipt) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, receipt]);

  const payableAmount = useMemo(() => {
    if (!order) return 0;
    if (order.paymentPlan === 'dp' && order.dpAmount > 0) return order.dpAmount;
    return order.total || 0;
  }, [order]);

  const qrMatrix = useMemo(() => {
    if (!order) return [];
    return buildSimulatedQrMatrix(`${order.id}-${payableAmount}-MARCHING-POSE`);
  }, [order, payableAmount]);

  if (!isOpen || !order) return null;

  const activeBank = BANK_ACCOUNTS.find((b) => b.id === selectedBank) || BANK_ACCOUNTS[0];
  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const handleCopy = async (value, fieldName) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldName);
      window.setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSimulatePay = () => {
    setIsProcessing(true);
    const chosenMethod = mode === 'qris' ? 'QRIS' : activeBank.name;
    const paymentReference = `PAY-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;

    window.setTimeout(() => {
      setIsProcessing(false);
      setReceipt({
        reference: paymentReference,
        method: chosenMethod,
        amount: payableAmount,
        paidAt: new Date().toLocaleString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      onConfirmPayment?.(order.id, {
        paymentMethod: chosenMethod,
        paymentReference,
        paidAmount: payableAmount,
      });
    }, 750);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isProcessing) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-sim-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between bg-navy-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {mode === 'qris' ? (
              <QrCode className="h-4 w-4 text-amber-300" />
            ) : (
              <Building2 className="h-4 w-4 text-amber-300" />
            )}
            <div>
              <h3 id="payment-sim-title" className="text-xs font-extrabold">
                Pembayaran Pesanan (Simulasi)
              </h3>
              <p className="mt-0.5 text-[9px] text-white/65">
                {order.id}{order.origin ? ` · Asal: ${order.origin}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            aria-label="Tutup jendela pembayaran"
            className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {receipt ? (
            <div className="space-y-4 py-2 text-center">
              <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
                <span
                  aria-hidden="true"
                  className="animate-payment-ring absolute inset-0 rounded-full bg-emerald-400/35"
                />
                <div className="animate-payment-pop relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 shadow-sm">
                  <svg
                    viewBox="0 0 52 52"
                    className="h-12 w-12"
                    fill="none"
                    aria-label="Pembayaran berhasil"
                  >
                    <circle
                      cx="26"
                      cy="26"
                      r="23"
                      stroke="#10b981"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      className="animate-payment-circle"
                    />
                    <path
                      d="M15.5 26.5l7 7 14-14"
                      stroke="#059669"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-payment-check"
                    />
                  </svg>
                </div>
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-700">
                  <Sparkles className="h-3 w-3" /> Simulasi Pembayaran Berhasil
                </span>
                <h4 className="mt-2 text-base font-black text-navy-900">
                  {formatRupiah(receipt.amount)} Telah Diterima!
                </h4>
                <p className="mt-1 text-[10px] text-slate-500">
                  Status pesanan Anda otomatis diperbarui dan diteruskan ke workshop untuk diproses.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-[10px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Nomor Referensi</span>
                  <span className="font-mono font-bold text-navy-900">{receipt.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Nomor Pesanan</span>
                  <span className="font-mono font-bold text-navy-900">{order.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Metode Pembayaran</span>
                  <span className="font-bold text-navy-900">{receipt.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Waktu Bayar</span>
                  <span className="font-semibold text-slate-700">{receipt.paidAt}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-navy-900 py-3 text-xs font-extrabold text-white transition hover:bg-navy-800"
              >
                Kembali ke Riwayat Pesanan
              </button>
            </div>
          ) : (
            <>
              {/* Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-wider text-amber-800">
                    {order.paymentPlan === 'dp' ? 'Tagihan DP 50%' : 'Total Tagihan (Full)'}
                  </p>
                  <p className="mt-0.5 text-lg font-black text-navy-900">{formatRupiah(payableAmount)}</p>
                  <p className="text-[9px] text-slate-600">{order.title}</p>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-bold text-amber-800 shadow-2xs">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {minutes}:{seconds}
                  </span>
                </div>
              </div>

              {/* Payment Method Tabs */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setMode('qris')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[10px] font-extrabold transition ${
                    mode === 'qris' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5" /> QRIS (Barcode)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('bank')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[10px] font-extrabold transition ${
                    mode === 'bank' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" /> Transfer Rekening Bank
                </button>
              </div>

              {/* QRIS Mode */}
              {mode === 'qris' ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="rounded bg-rose-600 px-2 py-0.5 text-[9px] font-black tracking-wider text-white">
                      QRIS
                    </span>
                    <span className="text-[9px] font-bold text-slate-500">NMID: ID1024009812345</span>
                  </div>

                  <p className="mt-3 text-xs font-extrabold text-navy-900">MARCHING POSE YOGYAKARTA</p>
                  <p className="text-[9px] text-slate-400">Scan menggunakan GoPay, OVO, DANA, ShopeePay, atau M-Banking</p>

                  <div className="mx-auto my-4 inline-block rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm">
                    <svg
                      viewBox="0 0 25 25"
                      className="h-44 w-44 text-slate-900"
                      shapeRendering="crispEdges"
                      aria-label="Barcode QRIS Simulasi"
                    >
                      <rect width="25" height="25" fill="#ffffff" />
                      {qrMatrix.map((row, rIdx) =>
                        row.map((filled, cIdx) =>
                          filled ? (
                            <rect
                              key={`${rIdx}-${cIdx}`}
                              x={cIdx}
                              y={rIdx}
                              width="1"
                              height="1"
                              fill="#0f2744"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  </div>

                  <p className="text-[10px] font-bold text-navy-900">
                    Nominal: <span className="text-amber-700">{formatRupiah(payableAmount)}</span>
                  </p>
                  <p className="mt-1 text-[9px] text-slate-400">
                    Ini adalah barcode QRIS simulasi. Klik tombol di bawah untuk mensimulasikan pembayaran berhasil.
                  </p>
                </div>
              ) : (
                /* Bank Transfer Mode */
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <div className="grid grid-cols-3 gap-2">
                    {BANK_ACCOUNTS.map((bank) => (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setSelectedBank(bank.id)}
                        className={`rounded-xl border px-2 py-2 text-[10px] font-extrabold transition ${
                          selectedBank === bank.id
                            ? 'border-navy-900 bg-blue-50 text-navy-900'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {bank.name}
                      </button>
                    ))}
                  </div>

                  <div className={`rounded-xl border p-3.5 ${activeBank.accent}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider">{activeBank.name}</span>
                      <span className="text-[9px] font-semibold opacity-75">{activeBank.branch}</span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-white/90 px-3 py-2.5">
                      <div>
                        <p className="text-[8px] font-bold uppercase text-slate-400">Nomor Rekening Tujuan</p>
                        <p className="font-mono text-sm font-black tracking-wide text-navy-900">
                          {activeBank.accountNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(activeBank.rawNumber, 'rek')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        {copiedField === 'rek' ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" /> Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Salin
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span className="opacity-80">Atas Nama</span>
                      <span className="font-extrabold">{activeBank.holder}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <div>
                      <p className="text-[8px] font-bold uppercase text-slate-400">Nominal Transfer Tepat</p>
                      <p className="text-xs font-black text-navy-900">{formatRupiah(payableAmount)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(String(payableAmount), 'nominal')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {copiedField === 'nominal' ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Salin Nominal
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[9px] text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Mode Simulasi: Klik tombol konfirmasi di bawah untuk mensimulasikan pembayaran berhasil dan langsung memperbarui status pesanan.
                </span>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSimulatePay}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#996515] px-4 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-[#805310] disabled:opacity-60"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Memverifikasi Pembayaran...
                  </>
                ) : mode === 'qris' ? (
                  <>
                    <QrCode className="h-4 w-4" /> Simulasi Scan &amp; Bayar QRIS
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Simulasi Transfer Berhasil
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
