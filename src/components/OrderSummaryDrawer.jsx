import React, { useState } from 'react';
import {
  Building2,
  Clock3,
  CreditCard,
  Info,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

function getRentalTotal(product, quantity, duration) {
  return product.price * quantity * (/hari/i.test(product.priceUnit) ? duration : 1);
}

const PAYMENT_METHODS = [
  { id: 'QRIS', label: 'QRIS', desc: 'Scan QRIS semua e-wallet & mobile banking', icon: QrCode },
  { id: 'BCA', label: 'Bank BCA', desc: 'Transfer Virtual / Rekening BCA', icon: Building2 },
  { id: 'BRI', label: 'Bank BRI', desc: 'Transfer Virtual / Rekening BRI', icon: Building2 },
];

/**
 * Modal popup for Ringkasan Pesanan triggered from the top-right header icon.
 */
export default function OrderSummaryDrawer({
  isOpen,
  onClose,
  cartItems,
  itemCount,
  deliveryAddress,
  onDeliveryAddressChange,
  onUpdateQuantity,
  onRemoveItem,
  onSubmitOrder,
  onNotice,
}) {
  const [orderType, setOrderType] = useState('sewa');
  const [paymentPlan, setPaymentPlan] = useState('dp');
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [duration, setDuration] = useState(1);
  const [eventDate, setEventDate] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const rentalTotal = cartItems.reduce(
    (total, item) => total + getRentalTotal(item.product, item.quantity, duration),
    0
  );
  const dpAmount = Math.round(rentalTotal * 0.5);
  const hasDummyPrice = cartItems.some((item) => item.product.isDummyPrice);

  const sendOrderRequest = (event) => {
    event.preventDefault();
    if (!cartItems.length) return;

    const productsMessage = cartItems
      .map(({ product, quantity }) => {
        const dummyLabel = product.isDummyPrice ? ' - harga dummy' : '';
        return `- ${product.title} (${quantity} ${product.priceUnit})${dummyLabel}`;
      })
      .join('\n');

    const selectedMethodObj = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
    const paymentMethodLabel = selectedMethodObj ? selectedMethodObj.label : paymentMethod;

    const message = [
      'Halo Marching Pose Yogyakarta, saya ingin mengajukan pesanan melalui Marketplace Pelanggan.',
      '',
      `*Jenis pesanan:* ${orderType === 'sewa' ? 'Sewa' : 'Permintaan pembelian / penawaran harga'}`,
      '*Daftar produk:*',
      productsMessage,
      orderType === 'sewa' ? `*Durasi sewa:* ${duration} hari` : null,
      `*Tanggal kegiatan:* ${eventDate || 'Belum ditentukan'}`,
      `*Skema pembayaran:* ${paymentPlan === 'dp' ? 'DP 50%' : 'Pelunasan (Full 100%)'}`,
      `*Metode pembayaran:* ${paymentMethodLabel}`,
      orderType === 'sewa'
        ? `*Biaya Full${hasDummyPrice ? ' (termasuk harga dummy)' : ''}:* ${formatRupiah(rentalTotal)}`
        : '*Harga pembelian:* Mohon penawaran',
      orderType === 'sewa' && paymentPlan === 'dp'
        ? `*Biaya DP (50%):* ${formatRupiah(dpAmount)}`
        : null,
      `*Alamat pengiriman:* ${deliveryAddress}`,
      `*Catatan spesifikasi/kebutuhan:* ${notes.trim() || 'Tidak ada catatan tambahan'}`,
      '',
      'Mohon konfirmasi ketersediaan, rincian harga, dan persetujuan pesanan. Terima kasih.',
    ]
      .filter(Boolean)
      .join('\n');

    window.open(
      `https://wa.me/${WORKSHOP_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );

    if (onSubmitOrder) {
      onSubmitOrder({
        cartItems,
        itemCount,
        orderType,
        paymentPlan,
        paymentMethod: paymentMethodLabel,
        duration,
        eventDate,
        notes: notes.trim(),
        rentalTotal,
        dpAmount,
      });
    } else if (onNotice) {
      onNotice('Permintaan dibuka di WhatsApp dan menunggu persetujuan admin.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-summary-drawer-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between bg-navy-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-4 w-4 text-amber-300" />
            <div>
              <h3 id="order-summary-drawer-title" className="text-xs font-extrabold">
                Ringkasan Pesanan
              </h3>
              <p className="mt-0.5 text-[9px] text-white/65">{itemCount} produk dipilih</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup ringkasan pesanan"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={sendOrderRequest}
          className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[1.15fr_0.85fr] md:overflow-hidden"
        >
          {/* Left: Form Detail Pesanan */}
          <div className="space-y-4 p-5 md:overflow-y-auto">
            <fieldset>
              <legend className="mb-2 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                Jenis pesanan
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['sewa', 'Sewa'],
                  ['pembelian', 'Pembelian'],
                ].map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-[9px] font-bold ${
                      orderType === value ? 'border-navy-900 bg-blue-50 text-navy-900' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <input
                      type="radio"
                      name="orderType"
                      value={value}
                      checked={orderType === value}
                      onChange={() => setOrderType(value)}
                      className="accent-[#0f2744]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            {orderType === 'sewa' && (
              <label className="block text-[9px] font-bold text-slate-600">
                Durasi sewa (hari)
                <span className="mt-1 flex items-center gap-2">
                  <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={duration}
                    onChange={(event) => setDuration(Math.max(1, Number(event.target.value) || 1))}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] outline-none focus:border-navy-700"
                  />
                </span>
              </label>
            )}

            <label className="block text-[9px] font-bold text-slate-600">
              Tanggal kegiatan / kebutuhan
              <input
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] outline-none focus:border-navy-700"
              />
            </label>

            <label className="block text-[9px] font-bold text-slate-600">
              Alamat tujuan pengiriman *
              <span className="mt-1 flex items-start gap-2 rounded-lg border border-slate-200 px-2.5 py-2">
                <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <textarea
                  required
                  rows="3"
                  value={deliveryAddress}
                  onChange={(event) => onDeliveryAddressChange(event.target.value)}
                  placeholder="Alamat akan terisi dari profil pelanggan"
                  className="w-full resize-y text-[10px] font-normal outline-none"
                />
              </span>
            </label>

            <fieldset>
              <legend className="mb-2 flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                <CreditCard className="h-3 w-3" /> Skema pembayaran
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['dp', 'DP 50%'],
                  ['lunas', 'Pelunasan (Full)'],
                ].map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-[9px] font-bold ${
                      paymentPlan === value ? 'border-navy-900 bg-blue-50 text-navy-900' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentPlan"
                      value={value}
                      checked={paymentPlan === value}
                      onChange={() => setPaymentPlan(value)}
                      className="accent-[#0f2744]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                Metode pembayaran
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-lg border p-2.5 text-[9px] font-bold transition ${
                      paymentMethod === id
                        ? 'border-navy-900 bg-blue-50 text-navy-900 shadow-2xs'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[8px] text-slate-400">
                {PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.desc}
              </p>
            </fieldset>

            <label className="block text-[9px] font-bold text-slate-600">
              Spesifikasi / catatan khusus
              <textarea
                rows="3"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Ukuran, pilihan warna, kebutuhan acara, atau catatan lainnya"
                className="mt-1 w-full resize-y rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-normal outline-none focus:border-navy-700"
              />
            </label>
          </div>

          {/* Right: Barang Dipilih & Estimasi */}
          <div className="flex flex-col border-t border-slate-200 bg-slate-50/70 md:min-h-0 md:border-l md:border-t-0">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                Barang Dipilih
              </span>
              <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[9px] font-bold text-white">
                {itemCount} item
              </span>
            </div>

            <div className="flex-1 space-y-2.5 p-4 md:overflow-y-auto">
              {cartItems.length ? (
                cartItems.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-2.5 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-2xs"
                  >
                    <img src={product.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[10px] font-extrabold leading-snug text-navy-900">
                        {product.title}
                      </p>
                      <p className="mt-0.5 text-[9px] text-slate-400">
                        {formatRupiah(product.price)} / {product.priceUnit}
                        {product.isDummyPrice && <span className="ml-1 font-bold text-amber-700">(dummy)</span>}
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
                        <span className="min-w-5 text-center text-[10px] font-bold text-slate-700">{quantity}</span>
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
                ))
              ) : (
                <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/80 p-4 text-center">
                  <ShoppingBag className="h-7 w-7 text-slate-300" />
                  <p className="mt-2 text-[10px] font-semibold text-slate-500">Belum ada produk dipilih</p>
                  <p className="mt-1 text-[9px] text-slate-400">
                    Tambahkan produk dari Marketplace untuk menyusun permintaan.
                  </p>
                </div>
              )}
            </div>

            <div className="shrink-0 space-y-3 border-t border-slate-200 bg-white p-4">
              <div className="space-y-1.5 rounded-xl bg-[#f7f9fc] p-3">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="font-semibold text-slate-500">
                    {orderType === 'sewa'
                      ? hasDummyPrice
                        ? 'Biaya Full (termasuk harga dummy)'
                        : 'Biaya Full (Total)'
                      : 'Harga pembelian'}
                  </span>
                  <strong className="text-xs font-black text-navy-900">
                    {orderType === 'sewa' ? formatRupiah(rentalTotal) : 'Konfirmasi'}
                  </strong>
                </div>
                {orderType === 'sewa' && paymentPlan === 'dp' && (
                  <div className="flex items-center justify-between border-t border-slate-200/70 pt-1.5 text-[9px]">
                    <span className="font-bold text-amber-800">
                      Biaya DP (50%)
                    </span>
                    <strong className="text-xs font-black text-[#996515]">
                      {formatRupiah(dpAmount)}
                    </strong>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-slate-200/70 pt-1.5 text-[9px]">
                  <span className="font-semibold text-slate-500">Metode Pembayaran</span>
                  <span className="font-bold text-navy-900">
                    {PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label}
                  </span>
                </div>
                <p className="mt-1 flex items-start gap-1.5 pt-1 text-[8px] leading-relaxed text-slate-400">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" />
                  {orderType === 'sewa'
                    ? hasDummyPrice
                      ? 'Total ini memakai harga dummy untuk produk baru, bukan harga resmi. Harga final dan ongkir dikonfirmasi tim Marching Pose.'
                      : 'Estimasi belum termasuk ongkir dan akan dikonfirmasi tim Marching Pose.'
                    : 'Harga pembelian akan dikonfirmasi tim Marching Pose melalui WhatsApp.'}
                </p>
              </div>

              <button
                type="submit"
                disabled={!cartItems.length}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#996515] px-4 py-3 text-[10px] font-extrabold text-white transition hover:bg-[#805310] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <MessageCircle className="h-4 w-4" /> Konfirmasi via WhatsApp
              </button>
              <p className="text-center text-[8px] leading-relaxed text-slate-400">
                Setelah konfirmasi WhatsApp, pesanan masuk ke riwayat dengan status menunggu persetujuan admin.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
