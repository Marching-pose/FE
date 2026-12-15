import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Minus,
  Music2,
  Package,
  Plus,
  Search,
  Shirt,
  ShoppingBag,
  X,
  ZoomIn,
} from 'lucide-react';
import { CATALOG_CATEGORIES, PRODUCTS } from '../data/mockData';
import { localizeProduct } from '../data/translations';
import { useLanguage } from '../context/LanguageContext';
import { resolveProductFallbackImage } from '../utils/mappers';
import ImageLightbox from './ImageLightbox';

const DEFAULT_CATEGORIES = [
  { slug: 'all', name: 'Semua Produk', shortName: 'Semua Produk' },
  ...CATALOG_CATEGORIES,
];

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

export default function CustomerMarketplace({
  products = PRODUCTS,
  categories = [],
  onAddToCart,
}) {
  const { lang, t } = useLanguage();
  const tm = t.customer.marketplace;
  const catTranslations = t.catalog?.categories || {};

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [modalQty, setModalQty] = useState(1);
  const [isImageZoomOpen, setIsImageZoomOpen] = useState(false);

  const openProductModal = (product) => {
    setSelectedProduct(product);
    setSelectedVariantIdx(0);
    setSelectedColor(Array.isArray(product?.colors) && product.colors.length > 0 ? product.colors[0] : '');
    setModalQty(1);
    setIsImageZoomOpen(false);
  };

  const localizedProducts = useMemo(
    () => products.map((product) => localizeProduct(product, lang)),
    [products, lang]
  );

  const categoryTabs = useMemo(() => {
    const baseCats =
      Array.isArray(categories) && categories.length > 0 ? categories : CATALOG_CATEGORIES;
    const activeCats =
      localizedProducts.length > 0
        ? baseCats.filter((cat) =>
            localizedProducts.some(
              (p) =>
                p.categorySlug === cat.slug ||
                (cat.id !== undefined &&
                  cat.id !== null &&
                  String(p.categoryId) === String(cat.id))
            )
          )
        : baseCats;
    return [
      { slug: 'all', name: tm.allProducts, shortName: tm.allProducts },
      ...activeCats.map((cat) => {
        const tr = catTranslations[cat.slug];
        return {
          ...cat,
          name: tr?.name || cat.name,
          shortName: tr?.shortName || cat.shortName || tr?.name || cat.name,
        };
      }),
    ];
  }, [categories, localizedProducts, tm.allProducts, catTranslations]);

  const getCategoryIcon = (slug = '') => {
    if (slug === 'all') return ShoppingBag;
    if (slug.includes('seragam') || slug.includes('kostum')) return Shirt;
    if (slug.includes('aksesori')) return Package;
    return Music2;
  };

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return localizedProducts.filter((product) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        product.categorySlug === selectedCategory ||
        product.category === selectedCategory;
      const searchableText = [
        product.title,
        product.categoryName,
        product.categoryLabel,
        product.desc,
        product.default_material,
        product.default_size_info,
        product.tagSecondary,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesCategory && searchableText.includes(query);
    });
  }, [selectedCategory, search, localizedProducts]);

  const activeModalProduct = useMemo(() => {
    if (!selectedProduct) return null;
    return (
      localizedProducts.find((p) => String(p.id) === String(selectedProduct.id)) ||
      localizeProduct(selectedProduct, lang)
    );
  }, [selectedProduct, localizedProducts, lang]);

  const addToCart = (product, options = {}) => {
    if (onAddToCart) onAddToCart(product, options);
  };

  const handleCardAddClick = (product) => {
    const hasChoices =
      (Array.isArray(product.variants) && product.variants.length > 1) ||
      (Array.isArray(product.colors) && product.colors.length > 0);
    if (hasChoices) {
      openProductModal(product);
      return;
    }
    const defaultVariant = Array.isArray(product.variants) && product.variants.length === 1
      ? product.variants[0]
      : null;
    addToCart(product, {
      variant: defaultVariant,
      color: null,
      quantity: 1,
    });
  };

  const activeVariants = Array.isArray(activeModalProduct?.variants)
    ? activeModalProduct.variants
    : [];
  const activeVariant =
    activeVariants[selectedVariantIdx] || activeVariants[0] || null;
  const activeUnitPrice = activeVariant
    ? activeVariant.price
    : activeModalProduct?.price ?? null;
  const activeColors = Array.isArray(activeModalProduct?.colors)
    ? activeModalProduct.colors
    : [];
  const activeModalImage = activeVariant?.image || activeModalProduct?.image;
  const activeModalDesc = activeVariant?.desc || activeModalProduct?.desc;
  const activeModalSpecs =
    Array.isArray(activeVariant?.specs) && activeVariant.specs.length > 0
      ? activeVariant.specs
      : activeModalProduct?.details?.specs || [];
  const isSelectedVariantUnavailable = activeVariant
    ? activeVariant.is_available === false
    : activeModalProduct?.is_available === false;

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
            {tm.eyebrow}
          </span>
          <h2 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
            {tm.title}
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-500">
            {tm.subtitle}
          </p>
        </div>

        <label className="mt-4 flex items-center gap-2 rounded-xl border border-[#996515]/35 bg-white px-3.5 py-2.5 shadow-[0_6px_16px_-6px_rgba(153,101,21,0.22),0_2px_6px_-2px_rgba(7,21,39,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#996515]/60 hover:shadow-[0_10px_22px_-6px_rgba(153,101,21,0.28)] focus-within:-translate-y-0.5 focus-within:border-[#996515] focus-within:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.32)] focus-within:ring-2 focus-within:ring-[#996515]/20">
          <Search className="h-4 w-4 text-[#996515]/75" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={tm.searchPlaceholder}
            className="w-full bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400"
          />
        </label>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {categoryTabs.map((cat) => {
            const Icon = getCategoryIcon(cat.slug);
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold transition ${
                  selectedCategory === cat.slug
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {cat.shortName || cat.name}
                {cat.slug === 'all' && <span className="opacity-70">({products.length})</span>}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h3 className="text-sm font-extrabold text-navy-900">{tm.availableListTitle}</h3>
          <p className="mt-0.5 text-[10px] text-slate-500">
            {tm.showingCount(visibleProducts.length, products.length)}
          </p>
        </div>

        {visibleProducts.length ? (
          <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 min-[1060px]:grid-cols-3 2xl:grid-cols-4">
            {visibleProducts.map((product) => {
              const hasPrice = product.price !== null && product.price !== undefined;
              const isAvailable = product.is_available !== false;
              const variantCount = Array.isArray(product.variants) ? product.variants.length : 0;
              const hasMultipleVariants = variantCount > 1;
              const hasChoices =
                hasMultipleVariants || (Array.isArray(product.colors) && product.colors.length > 0);
              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#996515]/70 hover:shadow-[0_12px_28px_-8px_rgba(153,101,21,0.22)]"
                >
                  <button
                    type="button"
                    onClick={() => openProductModal(product)}
                    className="group relative block h-44 w-full overflow-hidden bg-slate-100 text-left"
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = resolveProductFallbackImage(product.title, product.category);
                      }}
                      className={`h-full w-full ${product.imageClass || 'object-cover object-center'} transition duration-300 group-hover:scale-105`}
                    />
                    <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-1 text-[8px] font-extrabold uppercase tracking-wide text-navy-900">
                      {product.categoryName || product.categoryLabel}
                    </span>
                    <span className="absolute bottom-3 left-3 rounded-md bg-navy-900/90 px-2 py-1 text-[8px] font-bold text-white">
                      {product.tagSecondary || product.default_material}
                    </span>
                    {hasMultipleVariants && isAvailable && (
                      <span className="absolute bottom-3 right-3 rounded-md border border-white/15 bg-black/60 px-2 py-1 text-[8px] font-bold text-amber-300 backdrop-blur-sm shadow-xs">
                        {tm.variantsCount(variantCount)}
                      </span>
                    )}
                    {!isAvailable && (
                      <span className="absolute right-3 top-3 rounded-md bg-rose-600 px-2 py-1 text-[8px] font-extrabold uppercase text-white">
                        {tm.unavailableBadge}
                      </span>
                    )}
                  </button>
                  <div className="p-3.5">
                    <h4 className="line-clamp-2 min-h-9 text-xs font-extrabold leading-relaxed text-navy-900">
                      {product.title}
                    </h4>
                    <p className="customer-product-description mt-1.5 line-clamp-2 min-h-8 text-[9px] leading-relaxed text-slate-500">
                      {product.desc}
                    </p>
                    <div className="mt-3 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                          {hasPrice
                            ? hasMultipleVariants
                              ? tm.startingFromLabel
                              : tm.estPriceLabel
                            : tm.priceAgreementLabel}
                        </p>
                        {hasPrice ? (
                          <>
                            <p className="mt-0.5 text-sm font-black text-navy-900">
                              {formatRupiah(product.price)}
                            </p>
                            <p className="text-[9px] text-slate-400">/{product.priceUnit}</p>
                          </>
                        ) : (
                          <p className="mt-0.5 text-xs font-extrabold text-amber-800">
                            {tm.negotiable}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => handleCardAddClick(product)}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-2 text-[9px] font-bold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        <Plus className="h-3 w-3" />{' '}
                        {!isAvailable
                          ? tm.outOfStockBtn
                          : hasChoices
                            ? tm.addBtn
                            : tm.addBtn}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => openProductModal(product)}
                      className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold text-gold-700 hover:text-gold-800"
                    >
                      {tm.viewSpecs} <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Package className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-xs font-bold text-slate-600">{tm.emptyTitle}</p>
            <p className="mt-1 text-[10px] text-slate-400">
              {tm.emptyDesc}
            </p>
          </div>
        )}
      </section>

      {activeModalProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedProduct(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="marketplace-product-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
          >
            <div className="group relative h-52 shrink-0 overflow-hidden bg-slate-100 sm:h-64">
              <button
                type="button"
                onClick={() => setIsImageZoomOpen(true)}
                aria-label={lang === 'en' ? 'Zoom product photo' : 'Perbesar foto produk'}
                className="block h-full w-full cursor-zoom-in text-left"
              >
                <img
                  src={activeModalImage}
                  alt={activeModalProduct.title}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = resolveProductFallbackImage(
                      activeModalProduct.title,
                      activeModalProduct.category
                    );
                  }}
                  className={`h-full w-full ${activeModalProduct.imageClass || 'object-cover object-center'} transition duration-300 group-hover:scale-[1.03]`}
                />
                <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/70 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur-sm transition group-hover:bg-slate-950/90">
                  <ZoomIn className="h-3.5 w-3.5 text-amber-300" />
                  {lang === 'en' ? 'Zoom photo' : 'Perbesar foto'}
                </span>
              </button>
              <button
                type="button"
                aria-label={tm.modalCloseAria}
                onClick={() => setSelectedProduct(null)}
                className="absolute right-3.5 top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-md transition hover:bg-white hover:text-navy-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-gold-700">
                  {activeModalProduct.categoryName || activeModalProduct.categoryLabel}
                </p>
                <h3 id="marketplace-product-title" className="mt-1 text-base font-black text-navy-900">
                  {activeModalProduct.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">{activeModalDesc}</p>
                <div className="mt-3 flex flex-wrap items-baseline gap-2">
                  {activeUnitPrice !== null && activeUnitPrice !== undefined ? (
                    <p className="text-base font-black text-navy-900">
                      {formatRupiah(activeUnitPrice)}
                      <span className="ml-1 text-[10px] font-semibold text-slate-400">
                        /{activeModalProduct.priceUnit}
                      </span>
                    </p>
                  ) : (
                    <span className="inline-block rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800">
                      {activeVariant?.note || tm.modalNegotiable}
                    </span>
                  )}
                  {activeVariant?.label && activeVariants.length > 1 && (
                    <span className="rounded-full bg-navy-900/5 px-2.5 py-0.5 text-[10px] font-bold text-navy-900">
                      {activeVariant.label}
                    </span>
                  )}
                </div>
              </div>

              {activeVariants.length > 1 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    {tm.variantsTitle}
                  </h4>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeVariants.map((v, idx) => {
                      const isSelected = idx === selectedVariantIdx;
                      return (
                        <button
                          key={v.label || idx}
                          type="button"
                          onClick={() => setSelectedVariantIdx(idx)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-[10px] transition ${
                            isSelected
                              ? 'border-navy-900 bg-navy-900/[0.04] ring-2 ring-navy-900/15'
                              : 'border-slate-200 bg-slate-50/80 hover:border-slate-300 hover:bg-white'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? 'border-navy-900 bg-navy-900 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </span>
                            <span
                              className={`truncate font-bold ${
                                isSelected ? 'text-navy-900' : 'text-slate-700'
                              }`}
                            >
                              {v.label}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 font-extrabold ${
                              isSelected ? 'text-[#996515]' : 'text-navy-900'
                            }`}
                          >
                            {v.price !== null && v.price !== undefined
                              ? formatRupiah(v.price)
                              : v.note || tm.contactAdmin}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeColors.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    {tm.optionsTitle}
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeColors.map((color) => {
                      const isSelected = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] font-bold transition ${
                            isSelected
                              ? 'border-navy-900 bg-navy-900 text-white shadow-xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeModalSpecs.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    {tm.specsTitle}
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {activeModalSpecs.map((spec) => (
                      <li
                        key={spec}
                        className="flex items-start gap-2 text-[10px] leading-relaxed text-slate-600"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        {spec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center justify-between gap-4 sm:justify-start">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      {tm.quantityLabel}
                    </p>
                    <div className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                        className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-slate-600 shadow-2xs hover:bg-slate-100"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-6 text-center text-xs font-extrabold text-navy-900">
                        {modalQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => q + 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-slate-600 shadow-2xs hover:bg-slate-100"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  {activeUnitPrice !== null && activeUnitPrice !== undefined && (
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        {tm.subtotalLabel}
                      </p>
                      <p className="mt-1 text-sm font-black text-[#996515]">
                        {formatRupiah(activeUnitPrice * modalQty)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                  >
                    {tm.closeBtn}
                  </button>
                  <button
                    type="button"
                    disabled={isSelectedVariantUnavailable}
                    onClick={() => {
                      addToCart(activeModalProduct, {
                        variant: activeVariant,
                        color: selectedColor || null,
                        quantity: modalQty,
                      });
                      setSelectedProduct(null);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-[10px] font-bold text-white shadow-sm hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    <Plus className="h-3.5 w-3.5" /> {tm.addToOrderBtn}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      <ImageLightbox
        isOpen={isImageZoomOpen && Boolean(activeModalProduct)}
        src={activeModalImage}
        alt={activeModalProduct?.title}
        fallbackSrc={
          activeModalProduct
            ? resolveProductFallbackImage(activeModalProduct.title, activeModalProduct.category)
            : undefined
        }
        onClose={() => setIsImageZoomOpen(false)}
      />
    </div>
  );
}
