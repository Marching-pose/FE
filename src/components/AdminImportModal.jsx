import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Info,
  Loader2,
  Play,
  Upload,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { formatApiError, validateImportFile } from '../utils/upload';

const IMPORT_ENTITY_CONFIG = {
  customers: {
    label: 'Pelanggan',
    supportsUpsert: true,
    limitLabel: 'Maks. 100 baris/upload',
    note: 'Jika kolom password dikosongkan, sistem otomatis membuat password sementara yang ditampilkan pada hasil import.',
  },
  categories: {
    label: 'Kategori Produk',
    supportsUpsert: true,
    limitLabel: 'Maks. 500 baris/upload',
    note: 'Gunakan mode Skip untuk melewati kategori duplikat atau Upsert untuk memperbarui kategori yang sudah ada.',
  },
  products: {
    label: 'Produk Katalog',
    supportsUpsert: true,
    limitLabel: 'Maks. 500 baris/upload',
    note: 'Kolom category menerima ID, slug, atau nama kategori yang sudah terdaftar.',
  },
  testimonials: {
    label: 'Testimoni',
    supportsUpsert: true,
    limitLabel: 'Maks. 4 MB (.xlsx / .csv)',
    note: 'Mendukung mode Skip atau Upsert untuk memperbarui testimoni eksisting.',
  },
  orders: {
    label: 'Pesanan & Rekap Penjualan Terpadu',
    supportsUpsert: false,
    limitLabel: 'Maks. 4 MB (.xlsx / .csv)',
    note: 'Data otomatis masuk dan ter-tracking ke Pelanggan, Kategori, Produk, Pesanan, Pembayaran (sesuai Tanggal), Log Status, serta Dashboard & Laporan Penjualan. Mode duplikat khusus Skip.',
    dualFormats: [
      {
        title: '1. Format Standar',
        fields:
          'customer_email, order_code, product_name, quantity, unit_price, order_status, paid_amount, payment_scheme',
      },
      {
        title: '2. Format Rekap Penjualan Gabungan (seperti data_asli.csv)',
        fields:
          'ID_Pesanan, Tanggal, Nama_Pelanggan, Kategori_Pelanggan, Alamat, No_HP (termasuk nomor ter-masking XXXX), Kategori_Produk, Item_Pesanan, Jumlah, Detail_Custom, Harga_Satuan, Total_Harga, Status_Pembayaran (Lunas/DP/Belum Lunas), Keterangan_Order, Momen_Kebutuhan, Wilayah, Sumber_Data',
      },
    ],
  },
};

function formatFileSize(bytes = 0) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminImportModal({
  isOpen,
  entity = 'customers',
  onClose,
  onImportSuccess,
  onToast,
}) {
  const config = IMPORT_ENTITY_CONFIG[entity] || IMPORT_ENTITY_CONFIG.customers;

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [apiError, setApiError] = useState('');
  const [mode, setMode] = useState('skip');
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingKind, setProcessingKind] = useState(null); // 'dry_run' | 'import'
  const [result, setResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setSelectedFile(null);
    setFileError('');
    setApiError('');
    setResult(null);
    setMode('skip');
    setCopiedIdx(null);
    setIsDragging(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [isOpen, entity]);

  if (!isOpen) return null;

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFileError('');
    setApiError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const acceptPickedFile = (file) => {
    if (!file) return;
    setFileError('');
    setApiError('');
    const validation = validateImportFile(file);
    if (!validation.valid) {
      setFileError(validation.error);
      onToast?.(validation.error);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }
    setSelectedFile(file);
    setResult(null);
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    acceptPickedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isProcessing) return;
    const file = e.dataTransfer?.files?.[0];
    acceptPickedFile(file);
  };

  const handleDownloadTemplate = async () => {
    if (isDownloadingTemplate) return;
    setIsDownloadingTemplate(true);
    setApiError('');
    try {
      const { text, filename } = await adminApi.downloadImportTemplate(entity);
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onToast?.(`Template CSV ${config.label} berhasil diunduh.`);
    } catch (err) {
      const msg = formatApiError(err, `Gagal mengunduh template CSV ${config.label}.`);
      setApiError(msg);
      onToast?.(msg);
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const runImport = async (isDryRun) => {
    if (!selectedFile) {
      setFileError('Pilih file Excel (.xlsx) atau CSV (.csv) terlebih dahulu.');
      return;
    }
    const validation = validateImportFile(selectedFile);
    if (!validation.valid) {
      setFileError(validation.error);
      return;
    }

    const effectiveMode = config.supportsUpsert ? mode : 'skip';
    setIsProcessing(true);
    setProcessingKind(isDryRun ? 'dry_run' : 'import');
    setApiError('');
    setFileError('');

    try {
      const res = await adminApi.importEntityData(entity, selectedFile, {
        mode: effectiveMode,
        dry_run: isDryRun,
      });
      const data = res?.data || null;
      setResult(data);

      if (isDryRun) {
        onToast?.('Simulasi validasi selesai. Belum ada data disimpan ke database.');
      } else {
        const createdCount = Number(data?.created || 0);
        const updatedCount = Number(data?.updated || 0);
        const relatedCreated =
          Number(data?.customers_created || 0) +
          Number(data?.categories_created || 0) +
          Number(data?.products_created || 0) +
          Number(data?.payments_created || 0);
        if (createdCount > 0 || updatedCount > 0 || relatedCreated > 0) {
          await onImportSuccess?.(data);
          if (entity === 'orders' && relatedCreated > 0) {
            onToast?.(
              `Import ${config.label} selesai: ${createdCount} pesanan, ${Number(
                data?.customers_created || 0
              )} pelanggan, ${Number(data?.products_created || 0)} produk, ${Number(
                data?.payments_created || 0
              )} pembayaran.`
            );
          } else {
            onToast?.(
              `Import ${config.label} selesai: ${createdCount} dibuat, ${updatedCount} diperbarui.`
            );
          }
        } else {
          onToast?.(`Import ${config.label} diproses tanpa penambahan atau pembaruan baris.`);
        }
      }
    } catch (err) {
      const msg = formatApiError(err, 'Gagal memproses file import.');
      setApiError(msg);
      onToast?.(msg);
    } finally {
      setIsProcessing(false);
      setProcessingKind(null);
    }
  };

  const handleDownloadCreatedAccountsCsv = () => {
    const accounts = Array.isArray(result?.created_accounts) ? result.created_accounts : [];
    if (accounts.length === 0) return;
    const header = ['row', 'email', 'temporary_password'];
    const lines = [
      header.join(','),
      ...accounts.map((acc) =>
        [acc.row ?? '', acc.email ?? '', acc.temporary_password ?? '']
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `akun_baru_pelanggan_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyPassword = async (password, idx) => {
    try {
      await navigator.clipboard.writeText(String(password || ''));
      setCopiedIdx(idx);
      window.setTimeout(() => {
        setCopiedIdx((prev) => (prev === idx ? null : prev));
      }, 2000);
    } catch {
      onToast?.('Gagal menyalin password ke clipboard.');
    }
  };

  const resultErrors = Array.isArray(result?.errors) ? result.errors : [];
  const createdAccounts = Array.isArray(result?.created_accounts) ? result.created_accounts : [];
  const hasOrderSyncStats =
    result &&
    (entity === 'orders' ||
      result.customers_created !== undefined ||
      result.categories_created !== undefined ||
      result.products_created !== undefined ||
      result.payments_created !== undefined);
  const relatedCreatedCount =
    Number(result?.customers_created || 0) +
    Number(result?.categories_created || 0) +
    Number(result?.products_created || 0) +
    Number(result?.payments_created || 0);
  const canContinueFromDryRun =
    Boolean(result?.dry_run) &&
    (Number(result?.created || 0) + Number(result?.updated || 0) + relatedCreatedCount > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-import-modal-title"
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-3xl">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
              Import Massal Excel &amp; CSV
            </span>
            <h3 id="admin-import-modal-title" className="text-lg font-extrabold text-slate-900 mt-1">
              Import Data {config.label}
            </h3>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            aria-label="Tutup modal import"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs">
          {/* Bagian 1: Unduh Template & Panduan */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0f2744]">
                    <FileSpreadsheet className="w-4 h-4 text-[#996515]" />
                    <span>1. Unduh Template &amp; Panduan Format</span>
                  </span>
                  <span className="rounded-full bg-amber-100/80 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {config.limitLabel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Format didukung: <strong>.xlsx</strong> dan <strong>.csv</strong> (pemisah koma{' '}
                  <code>,</code> maupun titik koma <code>;</code> hasil ekspor Excel regional Indonesia), ukuran maks.{' '}
                  <strong>4 MB</strong>. Format <strong>.xls</strong> biner lama tidak didukung.
                </p>
              </div>

              <button
                type="button"
                disabled={isDownloadingTemplate || isProcessing}
                onClick={handleDownloadTemplate}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                {isDownloadingTemplate ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                ) : (
                  <Download className="w-4 h-4 text-amber-300" />
                )}
                <span>{isDownloadingTemplate ? 'Mengunduh...' : 'Unduh Template CSV'}</span>
              </button>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3 py-2 text-[11px] text-blue-900">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-700" />
              <span>{config.note}</span>
            </div>

            {Array.isArray(config.dualFormats) && config.dualFormats.length > 0 && (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 space-y-2 text-[11px] text-slate-700">
                <p className="font-extrabold text-amber-950">
                  Mendukung Dua Format Kolom Sekaligus:
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {config.dualFormats.map((fmt) => (
                    <div
                      key={fmt.title}
                      className="rounded-lg border border-amber-200/70 bg-white/90 px-3 py-2"
                    >
                      <p className="font-bold text-[#0f2744]">{fmt.title}</p>
                      <p className="mt-0.5 font-mono text-[10px] leading-relaxed text-slate-600 break-words">
                        {fmt.fields}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Bagian 2: Unggah File & Opsi Import */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-[#0f2744]">
                2. Unggah File &amp; Opsi Import
              </h4>
              <span className="text-[10px] font-semibold text-slate-400">
                Field multipart: <code>file</code>
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isProcessing) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              onClick={() => {
                if (!isProcessing) fileInputRef.current?.click();
              }}
              className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-[#996515] bg-amber-50/70'
                  : selectedFile
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : 'border-slate-300 bg-slate-50/60 hover:border-amber-400 hover:bg-amber-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileInputChange}
                className="hidden"
              />

              {selectedFile ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatFileSize(selectedFile.size)} &middot; Siap divalidasi atau diimport
                      </p>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-[#0f2744] hover:bg-slate-100 disabled:opacity-50"
                    >
                      Ganti File
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={clearSelectedFile}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-2">
                  <div className="mx-auto w-11 h-11 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center text-[#996515]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    Klik untuk memilih file atau seret &amp; lepas ke area ini
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Excel (.xlsx) atau CSV (.csv) &middot; Maksimal 4 MB
                  </p>
                </div>
              )}
            </div>

            {fileError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fileError}</span>
              </div>
            )}

            {apiError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{apiError}</span>
              </div>
            )}

            {/* Mode Duplikat */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Mode Penanganan Data Duplikat
              </p>

              {config.supportsUpsert ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition ${
                      mode === 'skip'
                        ? 'border-[#0f2744] bg-blue-50/60 text-slate-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`import-mode-${entity}`}
                      value="skip"
                      checked={mode === 'skip'}
                      disabled={isProcessing}
                      onChange={() => setMode('skip')}
                      className="mt-0.5 accent-[#0f2744]"
                    />
                    <span>
                      <strong className="block text-xs font-bold text-slate-900">
                        Lewati Duplikat (Skip)
                      </strong>
                      <span className="block text-[10px] text-slate-500 mt-0.5">
                        Default. Baris yang sudah ada di database dilewati tanpa ditimpa.
                      </span>
                    </span>
                  </label>

                  <label
                    className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition ${
                      mode === 'upsert'
                        ? 'border-[#996515] bg-amber-50/60 text-slate-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`import-mode-${entity}`}
                      value="upsert"
                      checked={mode === 'upsert'}
                      disabled={isProcessing}
                      onChange={() => setMode('upsert')}
                      className="mt-0.5 accent-[#996515]"
                    />
                    <span>
                      <strong className="block text-xs font-bold text-slate-900">
                        Perbarui Data Eksisting (Upsert)
                      </strong>
                      <span className="block text-[10px] text-slate-500 mt-0.5">
                        Membuat data baru sekaligus memperbarui data yang cocok jika sudah ada.
                      </span>
                    </span>
                  </label>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-700">
                  Entitas <strong>Pesanan</strong> hanya menggunakan mode{' '}
                  <strong>Lewati Duplikat (Skip)</strong> untuk menjaga konsistensi pembayaran &amp; log status.
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={!selectedFile || isProcessing}
                onClick={() => runImport(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0f2744]/25 bg-white hover:bg-slate-50 text-[#0f2744] px-4 py-2.5 text-xs font-bold transition-colors disabled:opacity-50"
              >
                {isProcessing && processingKind === 'dry_run' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-[#996515]" />
                )}
                <span>Simulasi Validasi (Dry Run)</span>
              </button>

              <button
                type="button"
                disabled={!selectedFile || isProcessing}
                onClick={() => runImport(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#996515] hover:bg-[#7c5010] text-white px-5 py-2.5 text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                {isProcessing && processingKind === 'import' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Import ke Database</span>
              </button>
            </div>
          </section>

          {/* Bagian 3: Laporan Hasil Import / Simulasi */}
          {result && (
            <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                <div className="flex flex-wrap items-center gap-2">
                  {result.dry_run ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-extrabold text-amber-900">
                      <Play className="w-3 h-3" />
                      Simulasi (Dry Run &mdash; tidak disimpan)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-900">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Import Selesai
                    </span>
                  )}

                  <span className="text-[11px] font-semibold text-slate-500">
                    Format: <strong className="text-slate-800">{String(result.format || '-').toUpperCase()}</strong>
                    {' · '}Mode: <strong className="text-slate-800">{result.mode || mode}</strong>
                    {' · '}Entitas: <strong className="text-slate-800">{result.entity || entity}</strong>
                  </span>
                </div>

                {canContinueFromDryRun && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => runImport(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-[11px] font-bold shadow-xs disabled:opacity-50"
                  >
                    {isProcessing && processingKind === 'import' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Lanjutkan Import Sekarang</span>
                  </button>
                )}
              </div>

              {/* 5 Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  ['Total Baris', result.total_rows ?? 0, 'border-slate-200 bg-white text-slate-900'],
                  ['Dibuat', result.created ?? 0, 'border-emerald-200 bg-emerald-50 text-emerald-900'],
                  ['Diperbarui', result.updated ?? 0, 'border-blue-200 bg-blue-50 text-blue-900'],
                  ['Dilewati', result.skipped ?? 0, 'border-amber-200 bg-amber-50 text-amber-900'],
                  ['Gagal', result.failed ?? 0, 'border-rose-200 bg-rose-50 text-rose-900'],
                ].map(([label, val, tone]) => (
                  <div key={label} className={`rounded-xl border p-3 ${tone}`}>
                    <span className="block text-[10px] font-bold uppercase tracking-wider opacity-75">
                      {label}
                    </span>
                    <strong className="mt-1 block text-lg font-black">{Number(val)}</strong>
                  </div>
                ))}
              </div>

              {hasOrderSyncStats && (
                <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5">
                  <p className="text-[11px] font-extrabold text-[#0f2744]">
                    {result.dry_run
                      ? 'Simulasi Entitas Terkait (Akan Dibuat Otomatis)'
                      : 'Sinkronisasi Data Terpadu (Otomatis Dibuat / Dicatat)'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      ['Pelanggan Dibuat', result.customers_created ?? 0, 'border-indigo-200 bg-indigo-50/70 text-indigo-900'],
                      ['Kategori Dibuat', result.categories_created ?? 0, 'border-purple-200 bg-purple-50/70 text-purple-900'],
                      ['Produk Dibuat', result.products_created ?? 0, 'border-amber-200 bg-amber-50/70 text-amber-900'],
                      ['Pembayaran Dicatat', result.payments_created ?? 0, 'border-emerald-200 bg-emerald-50/70 text-emerald-900'],
                    ].map(([label, val, tone]) => (
                      <div key={label} className={`rounded-xl border p-3 ${tone}`}>
                        <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">
                          {label}
                        </span>
                        <strong className="mt-1 block text-base font-black">{Number(val)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Errors Table */}
              {resultErrors.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Daftar Baris Bermasalah ({resultErrors.length})</span>
                  </p>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-rose-200 bg-white">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-rose-50 text-rose-900 uppercase text-[10px] font-bold sticky top-0 border-b border-rose-200">
                        <tr>
                          <th className="py-2 px-3 w-16">Baris</th>
                          <th className="py-2 px-3 w-36">Kolom</th>
                          <th className="py-2 px-3">Keterangan Error</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-rose-100 text-slate-700">
                        {resultErrors.map((errItem, idx) => (
                          <tr key={`${errItem.row}-${idx}`}>
                            <td className="py-2 px-3 font-mono font-bold text-rose-700">
                              #{errItem.row ?? '-'}
                            </td>
                            <td className="py-2 px-3 font-mono text-slate-600">
                              {errItem.field || '-'}
                            </td>
                            <td className="py-2 px-3 text-slate-800">{errItem.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Created Accounts Table (customers import) */}
              {createdAccounts.length > 0 && (
                <div className="space-y-2.5 rounded-2xl border border-amber-300 bg-amber-50/70 p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-amber-950">
                        Akun Pelanggan Baru &amp; Password Sementara ({createdAccounts.length})
                      </p>
                      <p className="text-[11px] text-amber-900 mt-0.5">
                        Password sementara hanya tampil sekali pada hasil import ini. Unduh atau salin sekarang sebelum menutup jendela.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadCreatedAccountsCsv}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white px-3.5 py-2 text-[11px] font-bold"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-300" />
                      <span>Unduh CSV Akun</span>
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-xl border border-amber-200 bg-white">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-amber-50 text-amber-950 uppercase text-[10px] font-bold sticky top-0 border-b border-amber-200">
                        <tr>
                          <th className="py-2 px-3 w-16">Baris</th>
                          <th className="py-2 px-3">Email</th>
                          <th className="py-2 px-3">Password Sementara</th>
                          <th className="py-2 px-3 text-right w-24">Salin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-100 text-slate-700">
                        {createdAccounts.map((acc, idx) => (
                          <tr key={`${acc.email}-${idx}`}>
                            <td className="py-2 px-3 font-mono font-bold text-slate-600">
                              #{acc.row ?? '-'}
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-900">{acc.email}</td>
                            <td className="py-2 px-3 font-mono font-bold text-[#0f2744]">
                              {acc.temporary_password}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleCopyPassword(acc.temporary_password, idx)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
                              >
                                {copiedIdx === idx ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>Disalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-white rounded-b-3xl flex justify-end">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs disabled:opacity-50"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
