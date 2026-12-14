import React, { useEffect, useState } from 'react';
import {
  Building2,
  CreditCard,
  Eye,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { ordersApi } from '../services/api';
import { INDONESIA_PROVINCES } from '../utils/upload';

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function OrderSummaryDrawer({
  isOpen,
  onClose,
  cartItems,
  itemCount,
  profile,
  onUpdateQuantity,
  onUpdateItemNotes,
  onRemoveItem,
  onSubmitOrder,
  onNotice,
}) {
  const [recipientName, setRecipientName] = useState(profile?.name || '');
  const [recipientPhone, setRecipientPhone] = useState(profile?.phone_wa || '');
  const [institutionName, setInstitutionName] = useState(profile?.institution_name || '');
  const [shippingAddress, setShippingAddress] = useState(profile?.address || '');
  const [shippingProvince, setShippingProvince] = useState(profile?.province || '');
  const [paymentScheme, setPaymentScheme] = useState('dp_50'); // 'dp_50' | 'full_payment'
  const [generalNotes, setGeneralNotes] = useState('');
  const [waPreview, setWaPreview] = useState(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setRecipientName((prev) => prev || profile?.name || '');
    setRecipientPhone((prev) => prev || profile?.phone_wa || '');
    setInstitutionName((prev) => prev || profile?.institution_name || '');
    setShippingProvince((prev) => prev || profile?.province || '');
    setShippingAddress((prev) => prev || profile?.address || '');
    setFormError('');
  }, [isOpen, profile]);

  useEffect(() => {
    setWaPreview(null);
  }, [
    cartItems,
    paymentScheme,
    institutionName,
    shippingProvince,
    shippingAddress,
    recipientName,
    recipientPhone,
    generalNotes,
  ]);

  if (!isOpen) return null;

  const hasNegotiableItem = cartItems.some(
    (item) => item.product.price === null || item.product.price === undefined
  );
  const estimatedTotal = cartItems.reduce(
    (total, item) => total + Number(item.product.price || 0) * item.quantity,
    0
  );
  const estimatedDp = Math.round(estimatedTotal * 0.5);

  const buildOrderPayload = () => {
    const trimmedGeneral = generalNotes.trim();
    const items = cartItems.map(({ product, quantity, customer_notes }) => {
      const itemNote = String(customer_notes || '').trim();
      const combinedNote =
        itemNote && trimmedGeneral
          ? `${itemNote} | ${trimmedGeneral}`
          : itemNote || trimmedGeneral || undefined;

      const entry = {
        product_id: Number(product.id),
        quantity,
      };
      if (combinedNote) {
        entry.customer_notes = combinedNote;
      }
      return entry;
    });

    const payload = {
      recipient_name: recipientName.trim(),
      recipient_phone: recipientPhone.trim(),
      shipping_address: shippingAddress.trim(),
      payment_scheme: paymentScheme,
      items,
    };
    if (institutionName.trim()) {
      payload.institution_name = institutionName.trim();
    }
    if (shippingProvince.trim()) {
      payload.shipping_province = shippingProvince.trim();
    }
    return payload;
  };

  const validateFields = () => {
    if (!cartItems.length) {
      setFormError('Pilih minimal 1 produk dari Marketplace.');
      return false;
    }
    if (!recipientName.trim() || !recipientPhone.trim() || !shippingAddress.trim()) {
      setFormError('Nama penerima, nomor WhatsApp penerima, dan alamat pengiriman wajib diisi.');
      return false;
    }
    const invalidId = cartItems.some(
      ({ product }) => !Number.isInteger(Number(product.id)) || Number(product.id) <= 0
    );
    if (invalidId) {
      setFormError('Terdapat produk yang belum sinkron dengan database katalog.');
      return false;
    }
    return true;
  };

  const handlePreviewWhatsApp = async () => {
    setFormError('');
    if (!validateFields()) return;
    setIsPreviewLoading(true);
    try {
      const res = await ordersApi.whatsappPreview(buildOrderPayload());
      setWaPreview(res?.data || null);
    } catch (err) {
      setFormError(err.errors?.[0]?.message || err.message || 'Gagal membuat pratinjau pesan WhatsApp.');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validateFields()) return;

    setIsSubmitting(true);
    try {
      await onSubmitOrder(buildOrderPayload());
      setGeneralNotes('');
      setWaPreview(null);
    } catch (err) {
      const msg =
        err.errors?.[0]?.message || err.message || 'Gagal membuat pesanan. Silakan periksa kembali data Anda.';
      setFormError(msg);
      onNotice?.(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-summary-drawer-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between bg-navy-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-4 w-4 text-amber-300" />
            <div>
              <h3 id="order-summary-drawer-title" className="text-xs font-extrabold">
                Formulir &amp; Ringkasan Pemesanan
              </h3>
              <p className="mt-0.5 text-[9px] text-white/65">{itemCount} item dipilih</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            aria-label="Tutup ringkasan pesanan"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[1.15fr_0.85fr] md:overflow-hidden"
        >
          {/* Left: Shipping & Payment Scheme Form (aligned 100% to BE POST /orders) */}
          <div className="space-y-4 p-5 md:overflow-y-auto">
            {formError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-semibold text-rose-700">
                {formError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[9px] font-bold text-slate-600">
                Nama Penerima *
                <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
                  <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Nama lengkap penerima"
                    className="w-full text-[10px] font-normal outline-none"
                  />
                </span>
              </label>

              <label className="block text-[9px] font-bold text-slate-600">
                No. WhatsApp / Telepon Penerima *
                <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    required
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full text-[10px] font-normal outline-none"
                  />
                </span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[9px] font-bold text-slate-600">
                Nama Sekolah / Instansi <span className="font-normal text-slate-400">(Opsional)</span>
                <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder="Contoh: SMAN 1 Sleman"
                    className="w-full text-[10px] font-normal outline-none"
                  />
                </span>
              </label>

              <label className="block text-[9px] font-bold text-slate-600">
                Provinsi Tujuan Pengiriman <span className="font-normal text-slate-400">(Opsional)</span>
                <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    list="order-province-options"
                    value={shippingProvince}
                    onChange={(e) => setShippingProvince(e.target.value)}
                    placeholder="Contoh: D.I. Yogyakarta"
                    className="w-full text-[10px] font-normal outline-none"
                  />
                </span>
                <datalist id="order-province-options">
                  {INDONESIA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov} />
                  ))}
                </datalist>
              </label>
            </div>

            <label className="block text-[9px] font-bold text-slate-600">
              Alamat Tujuan Pengiriman *
              <span className="mt-1 flex items-start gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
                <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <textarea
                  required
                  rows="3"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Terisi otomatis dari profil pelanggan, dapat diperbarui jika berbeda"
                  className="w-full resize-y text-[10px] font-normal outline-none"
                />
              </span>
            </label>

            <fieldset>
              <legend className="mb-2 flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                <CreditCard className="h-3 w-3" /> Skema Pembayaran *
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['dp_50', 'DP 50% (Pembayaran Awal)'],
                  ['full_payment', 'Pelunasan Penuh'],
                ].map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-[9px] font-bold ${
                      paymentScheme === value
                        ? 'border-navy-900 bg-blue-50 text-navy-900'
                        : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentScheme"
                      value={value}
                      checked={paymentScheme === value}
                      onChange={() => setPaymentScheme(value)}
                      className="accent-[#0f2744]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block text-[9px] font-bold text-slate-600">
              Catatan Umum Pesanan <span className="font-normal text-slate-400">(Opsional)</span>
              <textarea
                rows="2"
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                placeholder="Contoh: Warna dominan merah-emas, ukuran seragam S (5), M (10), L (5)"
                className="mt-1 w-full resize-y rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-normal outline-none focus:border-navy-700"
              />
            </label>

            {/* Preview WhatsApp Message generated by Backend */}
            {waPreview?.message && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-800">
                  Pratinjau Redaksi WhatsApp Otomatis (Dari Server)
                </p>
                <pre className="mt-1.5 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-white p-2.5 font-sans text-[10px] leading-relaxed text-slate-700 border border-emerald-100">
                  {waPreview.message}
                </pre>
              </div>
            )}
          </div>

          {/* Right: Selected Items & Action */}
          <div className="flex flex-col border-t border-slate-200 bg-slate-50/70 md:min-h-0 md:border-l md:border-t-0">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                Rincian Produk Dipilih
              </span>
              <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[9px] font-bold text-white">
                {itemCount} item
              </span>
            </div>

            <div className="flex-1 space-y-2.5 p-4 md:overflow-y-auto">
              {cartItems.length ? (
                cartItems.map(({ product, quantity, customer_notes }) => (
                  <div
                    key={product.id}
                    className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-2xs"
                  >
                    <div className="flex gap-2.5">
                      <img src={product.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[10px] font-extrabold leading-snug text-navy-900">
                          {product.title}
                        </p>
                        <p className="mt-0.5 text-[9px] text-slate-400">
                          {product.price !== null && product.price !== undefined
                            ? `${formatRupiah(product.price)} / ${product.priceUnit}`
                            : 'Harga Negosiasi'}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Kurangi jumlah ${product.title}`}
                            onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                            className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
                          >
                            <Minus className="h-2.5 w-2.5" />
                          </button>
                          <span className="min-w-5 text-center text-[10px] font-bold text-slate-700">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Tambah jumlah ${product.title}`}
                            onClick={() => onUpdateQuantity(product.id, quantity + 1)}
                            className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
                          >
                            <Plus className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${product.title}`}
                            onClick={() => onRemoveItem(product.id)}
                            className="ml-auto rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={customer_notes || ''}
                      onChange={(e) => onUpdateItemNotes?.(product.id, e.target.value)}
                      placeholder="Catatan item (warna, ukuran, dll) - opsional"
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[9px] text-slate-700 outline-none focus:border-navy-700 focus:bg-white"
                    />
                  </div>
                ))
              ) : (
                <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/80 p-4 text-center">
                  <ShoppingBag className="h-7 w-7 text-slate-300" />
                  <p className="mt-2 text-[10px] font-semibold text-slate-500">Belum ada produk dipilih</p>
                  <p className="mt-1 text-[9px] text-slate-400">
                    Tambahkan produk dari Marketplace untuk menyusun pesanan.
                  </p>
                </div>
              )}
            </div>

            <div className="shrink-0 space-y-2.5 border-t border-slate-200 bg-white p-4">
              <div className="space-y-1.5 rounded-xl bg-[#f7f9fc] p-3">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="font-semibold text-slate-500">Estimasi Awal</span>
                  <strong className="text-xs font-black text-navy-900">
                    {estimatedTotal > 0 ? formatRupiah(waPreview?.estimated_total ?? estimatedTotal) : 'Negosiasi'}
                  </strong>
                </div>
                {paymentScheme === 'dp_50' && estimatedTotal > 0 && (
                  <div className="flex items-center justify-between border-t border-slate-200/70 pt-1.5 text-[9px]">
                    <span className="font-bold text-amber-800">Estimasi DP (50%)</span>
                    <strong className="text-xs font-black text-[#996515]">
                      {formatRupiah(waPreview?.estimated_dp_amount ?? estimatedDp)}
                    </strong>
                  </div>
                )}
                <p className="mt-1 flex items-start gap-1.5 pt-1 text-[8px] leading-relaxed text-slate-400">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" />
                  {hasNegotiableItem
                    ? 'Terdapat produk dengan harga negosiasi. Harga final disepakati langsung bersama owner via WhatsApp.'
                    : 'Harga final dan ongkos kirim disepakati bersama owner melalui pesan WhatsApp otomatis.'}
                </p>
              </div>

              <button
                type="button"
                disabled={!cartItems.length || isPreviewLoading || isSubmitting}
                onClick={handlePreviewWhatsApp}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-[10px] font-bold text-navy-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPreviewLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                <span>Pratinjau Redaksi WA</span>
              </button>

              <button
                type="submit"
                disabled={!cartItems.length || isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#996515] px-4 py-3 text-[10px] font-extrabold text-white transition hover:bg-[#805310] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyimpan &amp; Membuat Pesan WA...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-4 w-4" />
                    <span>Buat Pesanan &amp; Lanjut ke WhatsApp</span>
                  </>
                )}
              </button>
              <p className="text-center text-[8px] leading-relaxed text-slate-400">
                Sistem akan menyimpan pesanan (Order ID) lalu membuka WhatsApp dengan format pesan otomatis.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
