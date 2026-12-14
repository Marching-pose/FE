import React, { useMemo } from 'react';
import { PRODUCTS } from '../data/mockData';
import { resolveProductFallbackImage } from '../utils/mappers';
import { useLanguage } from '../context/LanguageContext';
import { localizeProduct } from '../data/translations';
import ScrollReveal from './ScrollReveal';
import {
  Sparkles,
  ChevronRight,
  CheckCircle2,
  Lock,
  Unlock,
  ArrowRight,
} from 'lucide-react';

const PREVIEW_LIMIT_ALL = 8;

export default function Catalog({
  products = PRODUCTS,
  currentUser = null,
  onSelectProduct,
  onRequireLogin,
  onOpenMarketplace,
}) {
  const { lang, t } = useLanguage();
  const isLoggedIn = Boolean(currentUser);

  const localizedProducts = useMemo(
    () => products.map((p) => localizeProduct(p, lang)),
    [products, lang]
  );

  const displayedProducts = useMemo(() => {
    const curated = localizedProducts.filter((p) => p.featuredPreview);
    if (curated.length >= PREVIEW_LIMIT_ALL) {
      return curated.slice(0, PREVIEW_LIMIT_ALL);
    }
    return localizedProducts.slice(0, PREVIEW_LIMIT_ALL);
  }, [localizedProducts]);

  const formatRupiah = (number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number);

  const handleViewAllProducts = () => {
    if (!isLoggedIn) {
      if (onRequireLogin) onRequireLogin();
      return;
    }
    if (onOpenMarketplace) {
      onOpenMarketplace();
    }
  };

  return (
    <div className="w-full bg-white px-2 sm:px-4">
      <section
        id="katalog"
        className="py-16 sm:py-20 w-full rounded-[32px] sm:rounded-[44px] bg-gradient-to-b from-[#f6f8fb] via-[#f8fafc] to-[#f6f8fb] border border-slate-200/45 scroll-mt-24"
      >
      <div className="site-container">
        <ScrollReveal variant="up" className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="space-y-3.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800 bg-amber-50 border border-amber-200/80 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>{t.catalog.badge}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-[38px] font-extrabold text-slate-900 tracking-tight leading-[1.16] [text-wrap:balance]">
              {t.catalog.headlinePart1}{' '}
              <span className="text-[#996515]">{t.catalog.headlinePart2}</span>
            </h2>

            <p className="text-slate-600 text-sm sm:text-[15px] leading-[1.78]">
              {t.catalog.subtitle}
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleViewAllProducts}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold bg-[#0f2744] hover:bg-[#071527] text-white shadow-sm transition-all"
            >
              {isLoggedIn ? (
                <Unlock className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{t.catalog.viewAllCta}</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
            </button>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {displayedProducts.map((product, idx) => {
            const isKostum = product.category === 'kostum';
            const hasPrice = product.price !== null && product.price !== undefined;
            const hasMultipleVariants =
              Array.isArray(product.variants) && product.variants.length > 1;

            return (
              <ScrollReveal
                key={product.id}
                variant="up"
                delay={(idx % 4) * 75}
                className="h-full"
              >
              <div
                className="h-full bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg hover:border-amber-400/80 transition-all duration-300 flex flex-col group justify-between"
              >
                <div>
                  <div
                    onClick={() => onSelectProduct(product.id)}
                    className="relative aspect-[4/3] bg-[#1f2228] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = resolveProductFallbackImage(
                          product.title,
                          product.category
                        );
                      }}
                      className={`w-full h-full ${product.imageClass || 'object-cover object-center'} group-hover:scale-105 transition-transform duration-500`}
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20 opacity-80 group-hover:opacity-90 transition-opacity"></div>

                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md backdrop-blur-md shadow-xs truncate max-w-[54%] ${
                          isKostum
                            ? 'bg-amber-600/95 text-white border border-amber-400/40'
                            : 'bg-[#071527]/95 text-white border border-white/20'
                        }`}
                      >
                        {product.categoryLabel || product.categoryName || product.tagPrimary}
                      </span>

                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-white/95 text-slate-900 shadow-xs backdrop-blur-md border border-slate-200 truncate max-w-[44%]">
                        {product.tagSecondary || product.default_material}
                      </span>
                    </div>

                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-[10px]">
                      <span className="inline-flex items-center gap-1 font-semibold drop-shadow-sm">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className="truncate">
                          {product.is_available !== false
                            ? t.catalog.available
                            : t.catalog.outOfStock}
                        </span>
                      </span>
                      {product.default_size_info && (
                        <span className="text-[9px] bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded text-amber-300 font-bold border border-white/10 truncate max-w-[44%]">
                          {product.default_size_info}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                        {product.categoryName || product.categoryLabel}
                      </span>
                      {hasMultipleVariants && (
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          {t.catalog.variantCount(product.variants.length)}
                        </span>
                      )}
                    </div>

                    <h3
                      onClick={() => onSelectProduct(product.id)}
                      className="text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-amber-800 transition-colors leading-snug cursor-pointer line-clamp-1"
                    >
                      {product.title}
                    </h3>

                    <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                      {product.desc}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3.5 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-400 font-medium leading-none">
                      {hasMultipleVariants ? t.catalog.startingFrom : t.catalog.priceLabel}
                    </span>
                    {hasPrice ? (
                      <div className="flex items-baseline gap-0.5 mt-1">
                        <span className="text-sm sm:text-[15px] font-black text-slate-900 truncate">
                          {formatRupiah(product.price)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium shrink-0">
                          /{product.priceUnit}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs sm:text-sm font-extrabold text-amber-800">
                        {t.catalog.negotiable}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product.id)}
                    className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-3 py-2 rounded-lg bg-[#0f2744] hover:bg-[#071527] text-white transition-all duration-200 shadow-xs hover:shadow-sm group/btn"
                  >
                    <span>{t.catalog.detailBtn}</span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
      </section>
    </div>
  );
}
