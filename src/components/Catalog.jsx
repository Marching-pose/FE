import React, { useMemo, useState } from 'react';
import { PRODUCTS } from '../data/mockData';
import { resolveProductFallbackImage } from '../utils/mappers';
import {
  Sparkles,
  ChevronRight,
  CheckCircle2,
  Crown,
  Music2,
  Package,
  Search,
} from 'lucide-react';

const DEFAULT_CATEGORY_TABS = [
  { slug: 'all', name: 'Semua' },
  { slug: 'seragam-drumband', name: 'Seragam Drumband' },
  { slug: 'alat-musik-drumband', name: 'Alat Musik Drumband' },
  { slug: 'aksesoris', name: 'Aksesoris' },
];

export default function Catalog({ products = PRODUCTS, categories = [], onSelectProduct }) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categoryTabs = useMemo(() => {
    if (Array.isArray(categories) && categories.length > 0) {
      return [{ slug: 'all', name: 'Semua' }, ...categories];
    }
    return DEFAULT_CATEGORY_TABS;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCat =
        activeCategory === 'all' ||
        item.categorySlug === activeCategory ||
        item.category === activeCategory;
      const searchable = [
        item.title,
        item.desc,
        item.categoryName,
        item.default_material,
        item.default_size_info,
        item.tagSecondary,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesCat && searchable.includes(q);
    });
  }, [products, activeCategory, searchQuery]);

  const formatRupiah = (number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number);

  const getTabIcon = (slug = '') => {
    if (slug.includes('seragam') || slug.includes('kostum')) return Crown;
    if (slug.includes('aksesori')) return Package;
    return Music2;
  };

  return (
    <section
      id="katalog"
      className="py-20 w-full px-6 sm:px-10 md:px-14 lg:px-18 xl:px-24 2xl:px-28 bg-[#f8fafd] border-t border-slate-200/70"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="space-y-2.5 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200/80 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Katalog Resmi Marching Pose Yogyakarta</span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Katalog Peralatan Drumband, Seragam &amp; Aksesoris
          </h2>

          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            Pilihan produk peralatan marching band, seragam pasukan, kostum mayoret, dan aksesoris workshop Marching Pose. Login ke Portal Pelanggan untuk melakukan pemesanan dan diskusi harga bersama owner via WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-200/70 p-1.5 rounded-2xl border border-slate-300/60 shadow-2xs self-start lg:self-auto">
          {categoryTabs.map((cat) => {
            const Icon = getTabIcon(cat.slug);
            const isActive = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-[#0f2744] text-white shadow-md'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                {cat.slug !== 'all' && <Icon className="w-3.5 h-3.5 text-amber-400" />}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search bar */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari snare drum, bass drum, seragam, ukuran, bahan..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 outline-none focus:border-[#0f2744] focus:ring-2 focus:ring-amber-500/20"
          />
        </label>
        <p className="text-xs font-semibold text-slate-500">
          Menampilkan {filteredProducts.length} dari {products.length} produk katalog
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filteredProducts.map((product) => {
          const isKostum = product.category === 'kostum';
          const hasPrice = product.price !== null && product.price !== undefined;

          return (
            <div
              key={product.id}
              className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl hover:border-amber-400/80 transition-all duration-300 flex flex-col group justify-between"
            >
              <div>
                <div
                  onClick={() => onSelectProduct(product.id)}
                  className="relative aspect-[4/3] bg-slate-950 overflow-hidden cursor-pointer"
                >
                  <img
                    src={product.image}
                    alt={product.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = resolveProductFallbackImage(product.title, product.category);
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20 opacity-80 group-hover:opacity-90 transition-opacity"></div>

                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg backdrop-blur-md shadow-xs ${
                        isKostum
                          ? 'bg-amber-600/95 text-white border border-amber-400/40'
                          : 'bg-[#071527]/95 text-white border border-white/20'
                      }`}
                    >
                      {product.categoryName || product.tagPrimary}
                    </span>

                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white/95 text-slate-900 shadow-xs backdrop-blur-md border border-slate-200 truncate max-w-[48%]">
                      {product.default_material || product.tagSecondary}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold drop-shadow-sm">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {product.is_available !== false ? 'Tersedia di Workshop' : 'Stok Habis'}
                    </span>
                    {product.default_size_info && (
                      <span className="text-[10px] bg-black/45 backdrop-blur-sm px-2 py-0.5 rounded text-amber-300 font-bold border border-white/10 truncate max-w-[45%]">
                        {product.default_size_info}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      {product.categoryName || product.categoryLabel}
                    </span>
                  </div>

                  <h3
                    onClick={() => onSelectProduct(product.id)}
                    className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-amber-800 transition-colors leading-snug cursor-pointer"
                  >
                    {product.title}
                  </h3>

                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                    {product.desc}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <span className="block text-[11px] text-slate-400 font-medium">Estimasi Harga:</span>
                  {hasPrice ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-base sm:text-lg font-black text-slate-900">
                        {formatRupiah(product.price)}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">/{product.priceUnit}</span>
                    </div>
                  ) : (
                    <span className="text-sm sm:text-base font-extrabold text-amber-800">
                      Harga Negosiasi
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProduct(product.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl bg-[#0f2744] hover:bg-[#071527] text-white transition-all duration-200 shadow-sm hover:shadow-md group/btn"
                >
                  <span>Detail Produk</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200">
          <p className="text-slate-500 text-sm">Tidak ada produk yang cocok dengan pencarian Anda.</p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setSearchQuery('');
            }}
            className="mt-3 text-xs font-bold text-amber-600 hover:underline"
          >
            Reset Filter
          </button>
        </div>
      )}
    </section>
  );
}
