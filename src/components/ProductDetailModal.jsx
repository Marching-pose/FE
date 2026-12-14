import React, { useEffect, useState } from 'react';
import { X, CheckCircle, MessageCircle, ShieldCheck, ArrowRight, Layers, Ruler } from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { catalogApi } from '../services/api';
import { mapBackendProduct, resolveProductFallbackImage } from '../utils/mappers';

export default function ProductDetailModal({
  product,
  storeInfo = WORKSHOP_INFO,
  onClose,
  onStartOrder,
}) {
  const [liveProduct, setLiveProduct] = useState(null);

  useEffect(() => {
    setLiveProduct(null);
    const numericId = Number(product?.id);
    if (!Number.isInteger(numericId) || numericId <= 0) return undefined;

    let active = true;
    catalogApi
      .getProduct(numericId)
      .then((res) => {
        if (!active || !res?.data) return;
        setLiveProduct(mapBackendProduct(res.data));
      })
      .catch(() => {
        // Keep initial product data
      });

    return () => {
      active = false;
    };
  }, [product?.id]);

  if (!product) return null;

  const displayProduct =
    liveProduct && String(liveProduct.id) === String(product.id) ? liveProduct : product;

  const formatRupiah = (number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(number);

  const hasPrice = displayProduct.price !== null && displayProduct.price !== undefined;

  const handleAskViaWhatsApp = () => {
    const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
    const priceText = hasPrice
      ? `${formatRupiah(displayProduct.price)} / ${displayProduct.priceUnit}`
      : 'Harga Negosiasi';
    const message = encodeURIComponent(
      `Halo Marching Pose Yogyakarta, saya ingin bertanya lebih lanjut mengenai produk berikut:\n\n` +
        `*Produk:* ${displayProduct.title}\n` +
        `*Kategori:* ${displayProduct.categoryName || displayProduct.categoryLabel}\n` +
        `*Estimasi Harga:* ${priceText}\n` +
        (displayProduct.default_material ? `*Material:* ${displayProduct.default_material}\n` : '') +
        (displayProduct.default_size_info ? `*Ukuran:* ${displayProduct.default_size_info}\n` : '') +
        `\nMohon informasi detail spesifikasi dan alur pemesanannya. Terima kasih.`
    );
    window.open(`https://wa.me/${waNumber}?text=${message}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeIn"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white transition-colors backdrop-blur-sm"
          aria-label="Tutup modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative h-64 sm:h-72 w-full bg-slate-900 overflow-hidden">
          <img
            src={displayProduct.image}
            alt={displayProduct.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = resolveProductFallbackImage(
                displayProduct.title,
                displayProduct.category
              );
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent"></div>

          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 uppercase tracking-wide">
                {displayProduct.categoryName || displayProduct.tagPrimary}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded bg-white/20 text-white backdrop-blur-sm">
                {displayProduct.is_available !== false ? 'Tersedia' : 'Stok Tidak Tersedia'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">{displayProduct.title}</h2>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6 max-h-[60vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/60">
            <div>
              <span className="text-xs text-amber-900/70 font-semibold uppercase">
                Estimasi Harga Katalog
              </span>
              {hasPrice ? (
                <div className="text-2xl font-black text-amber-950">
                  {formatRupiah(displayProduct.price)}{' '}
                  <span className="text-xs font-semibold text-amber-800">
                    /{displayProduct.priceUnit}
                  </span>
                </div>
              ) : (
                <div className="text-xl font-black text-amber-950">Harga Negosiasi</div>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-100/80 px-3 py-1.5 rounded-xl border border-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Mendukung DP 50% / Pelunasan</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Deskripsi Produk
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {displayProduct.desc}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <Layers className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Material Standar
                </p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {displayProduct.default_material || 'Standar Workshop'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <Ruler className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Informasi Ukuran
                </p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {displayProduct.default_size_info || 'Custom / Menyesuaikan'}
                </p>
              </div>
            </div>
          </div>

          {displayProduct.details?.specs?.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Rincian Spesifikasi
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {displayProduct.details.specs.map((spec, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleAskViaWhatsApp}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold px-4 py-3 rounded-xl transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Tanya via WhatsApp</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Tutup
            </button>
            {onStartOrder && (
              <button
                type="button"
                onClick={onStartOrder}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-[#0f2744] hover:bg-[#071527] text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-xl shadow-md transition-all duration-200"
              >
                <span>Pesan di Portal Pelanggan</span>
                <ArrowRight className="w-4 h-4 text-amber-300" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
