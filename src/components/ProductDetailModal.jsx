import React, { useEffect, useState } from 'react';
import { X, CheckCircle, MessageCircle, ShieldCheck, ArrowRight, Layers, Ruler, ZoomIn } from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { catalogApi } from '../services/api';
import { mapBackendProduct, resolveProductFallbackImage } from '../utils/mappers';
import { useLanguage } from '../context/LanguageContext';
import { localizeProduct } from '../data/translations';
import ImageLightbox from './ImageLightbox';

export default function ProductDetailModal({
  product,
  storeInfo = WORKSHOP_INFO,
  onClose,
  onStartOrder,
}) {
  const { lang, t } = useLanguage();
  const [liveProduct, setLiveProduct] = useState(null);
  const [isImageZoomOpen, setIsImageZoomOpen] = useState(false);

  useEffect(() => {
    setLiveProduct(null);
    if (
      product?.isCurated ||
      product?.isGrouped ||
      (Array.isArray(product?.variants) && product.variants.length > 1)
    ) {
      return undefined;
    }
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

  const rawDisplayProduct =
    liveProduct && String(liveProduct.id) === String(product.id) ? liveProduct : product;
  const displayProduct = localizeProduct(rawDisplayProduct, lang);

  const formatRupiah = (number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(number);

  const hasPrice = displayProduct.price !== null && displayProduct.price !== undefined;
  const hasMultipleVariants =
    Array.isArray(displayProduct.variants) && displayProduct.variants.length > 1;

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

        <div className="group relative h-64 sm:h-72 w-full bg-[#1f2228] overflow-hidden">
          <button
            type="button"
            onClick={() => setIsImageZoomOpen(true)}
            aria-label={lang === 'en' ? 'Zoom product photo' : 'Perbesar foto produk'}
            className="block h-full w-full cursor-zoom-in text-left"
          >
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
              className={`w-full h-full ${displayProduct.imageClass || 'object-cover object-center'} transition duration-300 group-hover:scale-[1.03]`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent"></div>
            <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-slate-950/65 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm transition group-hover:bg-slate-950/90">
              <ZoomIn className="h-3.5 w-3.5 text-amber-300" />
              {lang === 'en' ? 'Zoom photo' : 'Perbesar foto'}
            </span>
          </button>

          <div className="pointer-events-none absolute bottom-4 left-6 right-6">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 uppercase tracking-wide">
                {displayProduct.categoryName || displayProduct.tagPrimary}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded bg-white/20 text-white backdrop-blur-sm">
                {displayProduct.is_available !== false ? t.modal.available : t.modal.outOfStock}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">{displayProduct.title}</h2>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6 max-h-[60vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/60">
            <div>
              <span className="text-xs text-amber-900/70 font-semibold uppercase">
                {hasMultipleVariants ? t.modal.priceStart : t.modal.priceCatalog}
              </span>
              {hasPrice ? (
                <div className="text-2xl font-black text-amber-950">
                  {formatRupiah(displayProduct.price)}{' '}
                  <span className="text-xs font-semibold text-amber-800">
                    /{displayProduct.priceUnit}
                  </span>
                </div>
              ) : (
                <div className="text-xl font-black text-amber-950">{t.modal.negotiable}</div>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-100/80 px-3 py-1.5 rounded-xl border border-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>{t.modal.paymentBadge}</span>
            </div>
          </div>

          {hasMultipleVariants && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                {t.modal.variantsTitle}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {displayProduct.variants.map((variant, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-slate-700">{variant.label}</span>
                    <span className="font-extrabold text-slate-900 shrink-0">
                      {variant.price !== null && variant.price !== undefined
                        ? formatRupiah(variant.price)
                        : variant.note || t.modal.contactAdmin}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(displayProduct.colors) && displayProduct.colors.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                {t.modal.colorsTitle}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {displayProduct.colors.map((c) => (
                  <span
                    key={c}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              {t.modal.descTitle}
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
                  {t.modal.materialTitle}
                </p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {displayProduct.default_material || t.modal.materialFallback}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
              <Ruler className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t.modal.sizeTitle}
                </p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {displayProduct.default_size_info || t.modal.sizeFallback}
                </p>
              </div>
            </div>
          </div>

          {displayProduct.details?.specs?.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                {t.modal.specsTitle}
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
            <span>{t.modal.askWa}</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
            >
              {t.modal.close}
            </button>
            {onStartOrder && (
              <button
                type="button"
                onClick={onStartOrder}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-[#0f2744] hover:bg-[#071527] text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-xl shadow-md transition-all duration-200"
              >
                <span>{t.modal.orderPortal}</span>
                <ArrowRight className="w-4 h-4 text-amber-300" />
              </button>
            )}
          </div>
        </div>
      </div>

      <ImageLightbox
        isOpen={isImageZoomOpen}
        src={displayProduct.image}
        alt={displayProduct.title}
        fallbackSrc={resolveProductFallbackImage(displayProduct.title, displayProduct.category)}
        onClose={() => setIsImageZoomOpen(false)}
      />
    </div>
  );
}
