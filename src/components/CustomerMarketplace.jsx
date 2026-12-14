import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Music2,
  Package,
  Plus,
  Search,
  Shirt,
  ShoppingBag,
  X,
} from 'lucide-react';
import { PRODUCTS } from '../data/mockData';
import { resolveProductFallbackImage } from '../utils/mappers';

const DEFAULT_CATEGORIES = [
  { slug: 'all', name: 'Semua Produk' },
  { slug: 'seragam-drumband', name: 'Seragam Drumband' },
  { slug: 'alat-musik-drumband', name: 'Alat Musik Drumband' },
  { slug: 'aksesoris', name: 'Aksesoris' },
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
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const categoryTabs = useMemo(() => {
    if (Array.isArray(categories) && categories.length > 0) {
      return [{ slug: 'all', name: 'Semua Produk' }, ...categories];
    }
    return DEFAULT_CATEGORIES;
  }, [categories]);

  const getCategoryIcon = (slug = '') => {
    if (slug === 'all') return ShoppingBag;
    if (slug.includes('seragam') || slug.includes('kostum')) return Shirt;
    if (slug.includes('aksesori')) return Package;
    return Music2;
  };

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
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
  }, [selectedCategory, search, products]);

  const addToCart = (product) => {
    if (onAddToCart) onAddToCart(product);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-700">
            Portal Pelanggan / Marketplace Produk
          </p>
          <h2 className="mt-1 text-lg font-black text-navy-900 sm:text-xl">
            Katalog Pemesanan Marching Pose
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
            Pilih seragam pasukan, kostum mayoret, peralatan drumband, atau aksesoris. Tambahkan ke
            ringkasan pesanan untuk mengisi alamat pengiriman, skema pembayaran (DP 50% / Pelunasan),
            dan membuat pesan WhatsApp otomatis ke owner.
          </p>
        </div>

        <label className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama produk, kategori, material, atau ukuran..."
            className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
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
                {cat.name}
                {cat.slug === 'all' && <span className="opacity-70">({products.length})</span>}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h3 className="text-sm font-extrabold text-navy-900">Daftar Produk Tersedia</h3>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Menampilkan {visibleProducts.length} dari {products.length} produk
          </p>
        </div>

        {visibleProducts.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {visibleProducts.map((product) => {
              const hasPrice = product.price !== null && product.price !== undefined;
              const isAvailable = product.is_available !== false;
              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                    className="group relative block h-44 w-full overflow-hidden bg-slate-100 text-left"
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = resolveProductFallbackImage(product.title, product.category);
                      }}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-1 text-[8px] font-extrabold uppercase tracking-wide text-navy-900">
                      {product.categoryName || product.categoryLabel}
                    </span>
                    <span className="absolute bottom-3 left-3 rounded-md bg-navy-900/90 px-2 py-1 text-[8px] font-bold text-white">
                      {product.default_material || product.tagSecondary}
                    </span>
                    {!isAvailable && (
                      <span className="absolute right-3 top-3 rounded-md bg-rose-600 px-2 py-1 text-[8px] font-extrabold uppercase text-white">
                        Tidak Tersedia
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
                          {hasPrice ? 'Estimasi Harga' : 'Kesepakatan Harga'}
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
                            Harga Negosiasi
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-2 text-[9px] font-bold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        <Plus className="h-3 w-3" /> {isAvailable ? 'Tambahkan' : 'Habis'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold text-gold-700 hover:text-gold-800"
                    >
                      Lihat spesifikasi <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Package className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-xs font-bold text-slate-600">Produk tidak ditemukan</p>
            <p className="mt-1 text-[10px] text-slate-400">
              Coba kata kunci atau kategori yang berbeda.
            </p>
          </div>
        )}
      </section>

      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedProduct(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="marketplace-product-title"
            className="my-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="relative h-52 bg-slate-100 sm:h-64">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = resolveProductFallbackImage(
                    selectedProduct.title,
                    selectedProduct.category
                  );
                }}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                aria-label="Tutup detail produk"
                onClick={() => setSelectedProduct(null)}
                className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-slate-700 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-4 sm:p-6">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-gold-700">
                  {selectedProduct.categoryName || selectedProduct.categoryLabel}
                </p>
                <h3 id="marketplace-product-title" className="mt-1 text-base font-black text-navy-900">
                  {selectedProduct.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">{selectedProduct.desc}</p>
                <div className="mt-3">
                  {selectedProduct.price !== null && selectedProduct.price !== undefined ? (
                    <p className="text-sm font-black text-navy-900">
                      {formatRupiah(selectedProduct.price)}
                      <span className="ml-1 text-[10px] font-semibold text-slate-400">
                        /{selectedProduct.priceUnit}
                      </span>
                    </p>
                  ) : (
                    <span className="inline-block rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800 border border-amber-200">
                      Harga Negosiasi (Diskusi dengan Owner via WhatsApp)
                    </span>
                  )}
                </div>
              </div>

              {selectedProduct.details?.specs?.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Spesifikasi &amp; Keterangan
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {selectedProduct.details.specs.map((spec) => (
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

              <div className="flex flex-col-reverse justify-between gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={selectedProduct.is_available === false}
                  onClick={() => {
                    addToCart(selectedProduct);
                    setSelectedProduct(null);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-[10px] font-bold text-white hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambahkan ke pesanan
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
