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
  ShoppingCart,
  X,
} from 'lucide-react';
import { PRODUCTS } from '../data/mockData';
import { CUSTOMER_MARKETPLACE_PRODUCTS } from '../data/customerMarketplaceProducts';

const MARKETPLACE_PRODUCTS = [...PRODUCTS, ...CUSTOMER_MARKETPLACE_PRODUCTS];

const CATEGORIES = [
  { id: 'all', label: 'Semua Produk', icon: ShoppingBag },
  { id: 'kostum', label: 'Kostum & Seragam', icon: Shirt },
  { id: 'alat', label: 'Alat Musik', icon: Music2 },
  { id: 'aksesori', label: 'Aksesori', icon: Package },
];

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

export default function CustomerMarketplace({
  products = MARKETPLACE_PRODUCTS,
  cartItemCount = 0,
  onAddToCart,
  onOpenOrderSummary,
}) {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === 'all' || product.category === category;
      const searchableText = [
        product.title,
        product.categoryLabel,
        product.desc,
        product.tagPrimary,
        product.tagSecondary,
      ]
        .join(' ')
        .toLowerCase();
      return matchesCategory && searchableText.includes(query);
    });
  }, [category, search, products]);

  const addToCart = (product) => {
    if (onAddToCart) onAddToCart(product);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-gold-700">
              Portal Pelanggan / Marketplace
            </p>
            <h2 className="mt-1 text-lg font-black text-navy-900 sm:text-xl">
              Katalog Produk Marching Pose
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
              Jelajahi kostum, seragam, dan peralatan drumband. Tambahkan kebutuhan ke ringkasan lalu
              kirim permintaan melalui WhatsApp.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenOrderSummary}
            className="flex items-center gap-2 rounded-xl bg-[#f8faff] px-3 py-2 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-navy-900"
          >
            <ShoppingCart className="h-4 w-4 text-navy-800" />
            {cartItemCount} item dalam pesanan
          </button>
        </div>

        <label className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari nama produk, kategori, atau kebutuhan..."
            className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </label>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold transition ${
                category === id
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {id === 'all' && <span className="opacity-70">({products.length})</span>}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h3 className="text-sm font-extrabold text-navy-900">Produk untuk kebutuhan Anda</h3>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Menampilkan {visibleProducts.length} dari {MARKETPLACE_PRODUCTS.length} produk
          </p>
        </div>

        {visibleProducts.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {visibleProducts.map((product) => (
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
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-1 text-[8px] font-extrabold uppercase tracking-wide text-navy-900">
                      {product.categoryLabel}
                    </span>
                    <span className="absolute bottom-3 left-3 rounded-md bg-navy-900/90 px-2 py-1 text-[8px] font-bold text-white">
                      {product.tagSecondary}
                    </span>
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
                        <p className={`text-[8px] font-bold uppercase tracking-wider ${product.isDummyPrice ? 'text-amber-700' : 'text-slate-400'}`}>
                          {product.isDummyPrice ? 'Harga dummy' : 'Tarif katalog'}
                        </p>
                        <p className="mt-0.5 text-sm font-black text-navy-900">{formatRupiah(product.price)}</p>
                        <p className="text-[9px] text-slate-400">/{product.priceUnit}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-2 text-[9px] font-bold text-white transition hover:bg-navy-800"
                      >
                        <Plus className="h-3 w-3" /> Tambahkan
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
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Package className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2 text-xs font-bold text-slate-600">Produk tidak ditemukan</p>
              <p className="mt-1 text-[10px] text-slate-400">Coba kata kunci atau kategori yang berbeda.</p>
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
              <img src={selectedProduct.image} alt={selectedProduct.title} className="h-full w-full object-cover" />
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
                  {selectedProduct.categoryLabel} · {selectedProduct.tagPrimary}
                </p>
                <h3 id="marketplace-product-title" className="mt-1 text-base font-black text-navy-900">
                  {selectedProduct.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">{selectedProduct.desc}</p>
                <p className="mt-3 text-sm font-black text-navy-900">
                  {formatRupiah(selectedProduct.price)}
                  <span className="ml-1 text-[10px] font-semibold text-slate-400">
                    /{selectedProduct.priceUnit}
                  </span>
                  {selectedProduct.isDummyPrice && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 py-1 text-[8px] font-extrabold uppercase text-amber-800">
                      Harga dummy
                    </span>
                  )}
                </p>
              </div>

              {selectedProduct.details?.specs?.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Spesifikasi</h4>
                  <ul className="mt-2 space-y-1.5">
                    {selectedProduct.details.specs.map((spec) => (
                      <li key={spec} className="flex items-start gap-2 text-[10px] leading-relaxed text-slate-600">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        {spec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedProduct.details?.packageIncludes?.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Isi paket</h4>
                  <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {selectedProduct.details.packageIncludes.map((item) => (
                      <li key={item} className="rounded-lg bg-slate-50 px-2.5 py-2 text-[9px] text-slate-600">
                        {item}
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
                  onClick={() => {
                    addToCart(selectedProduct);
                    setSelectedProduct(null);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-[10px] font-bold text-white hover:bg-navy-800"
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
