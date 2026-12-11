import React, { useState } from 'react';
import { PRODUCTS } from '../data/mockData';
import {
  Sparkles,
  ChevronRight,
  CheckCircle2,
  Crown,
  Music2,
} from 'lucide-react';

export default function Catalog({ products = PRODUCTS, onSelectProduct }) {
  const [activeTab, setActiveTab] = useState('kostum'); // Default to 'kostum' so the newly uploaded costume collection is immediately showcased!
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = products.filter((item) => {
    const matchesTab = activeTab === 'all' ? true : item.category === activeTab;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tagSecondary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number);
  };

  return (
    <section id="katalog" className="py-20 w-full px-6 sm:px-10 md:px-14 lg:px-18 xl:px-24 2xl:px-28 bg-[#f8fafd] border-t border-slate-200/70">
      
      {/* ================= SECTION HEADER ================= */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="space-y-2.5 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200/80 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Katalog Resmi Marching Pose Jogja</span>
          </div>
          
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Koleksi Kostum Karnaval, Mayoret &amp; Alat Drumband
          </h2>
          
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            Foto riil dokumentasi stok workshop Marching Pose Yogyakarta. Seluruh busana dicuci higienis, disetrika uap wangi, dan dapat difitting langsung di workshop kami di Sewon, Bantul.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-200/70 p-1.5 rounded-2xl border border-slate-300/60 shadow-2xs self-start md:self-auto">
          <button
            onClick={() => setActiveTab('kostum')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'kostum'
                ? 'bg-[#0f2744] text-white shadow-md'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>Kostum &amp; Busana</span>
          </button>

          <button
            onClick={() => setActiveTab('alat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'alat'
                ? 'bg-[#0f2744] text-white shadow-md'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Music2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Alat Musik</span>
          </button>

          <button
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'all'
                ? 'bg-[#0f2744] text-white shadow-md'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            Semua
          </button>
        </div>
      </div>

      {/* ================= PRODUCT CARDS GRID ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filteredProducts.map((product) => {
          const isKostum = product.category === 'kostum';

          return (
            <div
              key={product.id}
              className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl hover:border-amber-400/80 transition-all duration-300 flex flex-col group justify-between"
            >
              <div>
                {/* Product Image Box */}
                <div
                  onClick={() => onSelectProduct(product.id)}
                  className="relative aspect-[4/3] bg-slate-950 overflow-hidden cursor-pointer"
                >
                  <img
                    src={product.image}
                    alt={product.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20 opacity-80 group-hover:opacity-90 transition-opacity"></div>

                  {/* Badges on top of card */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
                    {/* Left Tag */}
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg backdrop-blur-md shadow-xs ${
                        isKostum
                          ? 'bg-amber-600/95 text-white border border-amber-400/40'
                          : 'bg-[#071527]/95 text-white border border-white/20'
                      }`}
                    >
                      {product.tagPrimary}
                    </span>

                    {/* Right Tag */}
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white/95 text-slate-900 shadow-xs backdrop-blur-md border border-slate-200">
                      {product.tagSecondary}
                    </span>
                  </div>

                  {/* Bottom Image Callout */}
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold drop-shadow-sm">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {isKostum ? 'Higienis & Setrika Uap' : 'Akurasi Stem Siap Pakai'}
                    </span>
                    <span className="text-[10px] bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded text-amber-300 font-bold border border-white/10">
                      Fitting Ready
                    </span>
                  </div>
                </div>

                {/* Product Info */}
                <div className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      {product.categoryLabel}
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

              {/* Price and Action Button */}
              <div className="px-6 pb-6 pt-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <span className="block text-[11px] text-slate-400 font-medium">Tarif Sewa:</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-base sm:text-lg font-black text-slate-900">
                      {formatRupiah(product.price)}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      /{product.priceUnit}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProduct(product.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl bg-[#0f2744] hover:bg-[#071527] text-white transition-all duration-200 shadow-sm hover:shadow-md group/btn"
                >
                  <span>Detail &amp; Fitting</span>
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
            onClick={() => {
              setActiveTab('all');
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
