import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FolderTree,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../services/api';

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

export default function AdminCatalogTab({
  products = [],
  categories = [],
  isLoading = false,
  onRefresh,
  onToast,
}) {
  const [subTab, setSubTab] = useState('products'); // 'products' | 'categories'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    category_id: '',
    name: '',
    description: '',
    base_price: '',
    default_material: '',
    default_size_info: '',
    image_url: '',
    is_available: true,
  });
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [togglingProductId, setTogglingProductId] = useState(null);

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((prod) => {
      const matchesCat =
        categoryFilter === 'all' || String(prod.categoryId) === String(categoryFilter);
      const searchable = [
        prod.title,
        prod.categoryName,
        prod.desc,
        prod.default_material,
        prod.default_size_info,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesCat && searchable.includes(q);
    });
  }, [products, searchQuery, categoryFilter]);

  const productCountByCategory = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (p.categoryId !== null && p.categoryId !== undefined) {
        const key = String(p.categoryId);
        map.set(key, (map.get(key) || 0) + 1);
      }
    });
    return map;
  }, [products]);

  // ================= PRODUCT HANDLERS =================
  const openCreateProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      category_id: categories[0] ? String(categories[0].id) : '',
      name: '',
      description: '',
      base_price: '',
      default_material: '',
      default_size_info: '',
      image_url: '',
      is_available: true,
    });
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      category_id: prod.categoryId ? String(prod.categoryId) : categories[0] ? String(categories[0].id) : '',
      name: prod.title || '',
      description: prod.raw?.description ?? prod.desc ?? '',
      base_price:
        prod.price !== null && prod.price !== undefined ? String(prod.price) : '',
      default_material: prod.default_material || '',
      default_size_info: prod.default_size_info || '',
      image_url: prod.raw?.image_url || '',
      is_available: prod.is_available !== false,
    });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.category_id || !productForm.name.trim()) {
      alert('Kategori dan nama produk wajib diisi.');
      return;
    }

    setIsSavingProduct(true);
    try {
      const payload = {
        category_id: Number(productForm.category_id),
        name: productForm.name.trim(),
        description: productForm.description.trim() || undefined,
        base_price: productForm.base_price !== '' ? Number(productForm.base_price) : null,
        default_material: productForm.default_material.trim() || undefined,
        default_size_info: productForm.default_size_info.trim() || undefined,
        image_url: productForm.image_url.trim() || null,
        is_available: Boolean(productForm.is_available),
      };

      if (editingProduct) {
        await adminApi.updateProduct(editingProduct.id, payload);
        onToast?.(`Produk "${payload.name}" berhasil diperbarui.`);
      } else {
        await adminApi.createProduct(payload);
        onToast?.(`Produk "${payload.name}" berhasil ditambahkan ke katalog.`);
      }
      setIsProductModalOpen(false);
      await onRefresh?.();
    } catch (err) {
      alert(err.errors?.[0]?.message || err.message || 'Gagal menyimpan produk.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleToggleProductAvailability = async (prod) => {
    setTogglingProductId(prod.id);
    try {
      const nextAvailable = prod.is_available === false;
      await adminApi.updateProduct(prod.id, { is_available: nextAvailable });
      onToast?.(
        `Status "${prod.title}" diubah menjadi ${nextAvailable ? 'Tersedia' : 'Tidak Tersedia'}.`
      );
      await onRefresh?.();
    } catch (err) {
      alert(err.message || 'Gagal mengubah ketersediaan produk.');
    } finally {
      setTogglingProductId(null);
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Hapus produk "${prod.title}" dari katalog?`)) return;
    try {
      await adminApi.deleteProduct(prod.id);
      onToast?.(`Produk "${prod.title}" berhasil dihapus.`);
      await onRefresh?.();
    } catch (err) {
      alert(err.message || 'Gagal menghapus produk. Pastikan produk tidak terkait pesanan aktif.');
    }
  };

  // ================= CATEGORY HANDLERS =================
  const openCreateCategoryModal = () => {
    setEditingCategory(null);
    setCategoryForm({ name: '', description: '' });
    setIsCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat) => {
    setEditingCategory(cat);
    setCategoryForm({ name: cat.name || '', description: cat.description || '' });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      alert('Nama kategori wajib diisi.');
      return;
    }

    setIsSavingCategory(true);
    try {
      const payload = {
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim() || undefined,
      };
      if (editingCategory) {
        await adminApi.updateCategory(editingCategory.id, payload);
        onToast?.(`Kategori "${payload.name}" berhasil diperbarui.`);
      } else {
        await adminApi.createCategory(payload);
        onToast?.(`Kategori "${payload.name}" berhasil ditambahkan.`);
      }
      setIsCategoryModalOpen(false);
      await onRefresh?.();
    } catch (err) {
      alert(err.errors?.[0]?.message || err.message || 'Gagal menyimpan kategori.');
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
    try {
      await adminApi.deleteCategory(cat.id);
      onToast?.(`Kategori "${cat.name}" berhasil dihapus.`);
      await onRefresh?.();
    } catch (err) {
      alert(err.message || 'Gagal menghapus kategori. Pastikan tidak ada produk di kategori ini.');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header & Sub-Tab Switcher */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
              Manajemen Katalog &amp; Kategori
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              Kelola Katalog Produk &amp; Kategori
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambah, ubah, atur ketersediaan, atau hapus produk serta kategori yang tampil di Landing Page dan Marketplace Pelanggan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {subTab === 'products' ? (
              <button
                type="button"
                onClick={openCreateProductModal}
                className="px-4 py-2.5 bg-[#996515] hover:bg-[#7c5010] text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Produk</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateCategoryModal}
                className="px-4 py-2.5 bg-[#0f2744] hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Kategori</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setSubTab('products')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                subTab === 'products'
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Package className="w-3.5 h-3.5 text-amber-600" />
              <span>Produk Katalog ({products.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('categories')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                subTab === 'categories'
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FolderTree className="w-3.5 h-3.5 text-amber-600" />
              <span>Kategori Produk ({categories.length})</span>
            </button>
          </div>

          {subTab === 'products' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama produk, bahan, ukuran..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <select
                aria-label="Filter Kategori Produk"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white text-slate-700 outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* SUB-TAB 1: PRODUCTS TABLE */}
        {subTab === 'products' && (
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Produk</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Material &amp; Ukuran</th>
                  <th className="py-3.5 px-4 text-right">Harga Dasar</th>
                  <th className="py-3.5 px-4 text-center">Ketersediaan</th>
                  <th className="py-3.5 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {visibleProducts.length > 0 ? (
                  visibleProducts.map((prod) => {
                    const hasPrice = prod.price !== null && prod.price !== undefined;
                    const isAvailable = prod.is_available !== false;
                    const isToggling = togglingProductId === prod.id;
                    return (
                      <tr key={prod.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={prod.image}
                              alt={prod.title}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                            />
                            <div className="min-w-0 max-w-xs">
                              <span className="font-mono text-[10px] text-slate-400 block">
                                ID #{prod.id}
                              </span>
                              <strong className="text-sm text-slate-900 block truncate">
                                {prod.title}
                              </strong>
                              <p className="text-[11px] text-slate-500 line-clamp-1">{prod.desc}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-block rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                            {prod.categoryName}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[11px]">
                          <span className="block font-semibold text-slate-800">
                            {prod.default_material || '-'}
                          </span>
                          <span className="block text-slate-500">
                            {prod.default_size_info || '-'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          {hasPrice ? (
                            formatRupiah(prod.price)
                          ) : (
                            <span className="text-amber-700 font-bold">Harga Negosiasi</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => handleToggleProductAvailability(prod)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border transition ${
                              isAvailable
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {isToggling ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : isAvailable ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            <span>{isAvailable ? 'Tersedia' : 'Habis'}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditProductModal(prod)}
                              title="Edit Produk"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod)}
                              title="Hapus Produk"
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                      {isLoading ? 'Memuat katalog produk...' : 'Tidak ada produk yang cocok.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* SUB-TAB 2: CATEGORIES TABLE */}
        {subTab === 'categories' && (
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Nama Kategori</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Deskripsi</th>
                  <th className="py-3.5 px-4 text-center">Jumlah Produk</th>
                  <th className="py-3.5 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {categories.length > 0 ? (
                  categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-slate-500">#{cat.id}</td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-900">{cat.name}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                        {cat.slug}
                      </td>
                      <td className="py-3.5 px-4 max-w-md text-slate-600">
                        {cat.description || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 font-bold text-slate-800">
                          {productCountByCategory.get(String(cat.id)) || 0} produk
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCategoryModal(cat)}
                            title="Edit Kategori"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            title="Hapus Kategori"
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                      {isLoading ? 'Memuat daftar kategori...' : 'Belum ada kategori produk.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL FORM PRODUK (CREATE / UPDATE) */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-3xl">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Katalog Produk
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                  {editingProduct ? 'Edit Produk Katalog' : 'Tambah Produk Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Produk *
                  </label>
                  <select
                    required
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm({ ...productForm, category_id: e.target.value })
                    }
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Harga Dasar (Rp) <span className="font-normal text-slate-400">(Kosong = Negosiasi)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Contoh: 1500000"
                    value={productForm.base_price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, base_price: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Produk *
                </label>
                <input
                  type="text"
                  required
                  placeholder='Contoh: Snare Drum 13"'
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={2}
                  placeholder="Deskripsi singkat spesifikasi produk..."
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Material Standar
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Stainless steel"
                    value={productForm.default_material}
                    onChange={(e) =>
                      setProductForm({ ...productForm, default_material: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Informasi Ukuran Standar
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 13 inch / S, M, L, XL"
                    value={productForm.default_size_info}
                    onChange={(e) =>
                      setProductForm({ ...productForm, default_size_info: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL Gambar Produk <span className="font-normal text-slate-400">(Opsional)</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={productForm.image_url}
                      onChange={(e) =>
                        setProductForm({ ...productForm, image_url: e.target.value })
                      }
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  {productForm.image_url.trim() && (
                    <img
                      src={productForm.image_url}
                      alt="Preview"
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={productForm.is_available}
                  onChange={(e) =>
                    setProductForm({ ...productForm, is_available: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-[#0f2744]"
                />
                <span>Produk tersedia untuk dipesan</span>
              </label>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {isSavingProduct && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingProduct ? 'Simpan Perubahan' : 'Simpan Produk'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL FORM KATEGORI (CREATE / UPDATE) */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Kategori Katalog
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                  {editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Kategori *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bendera Colour Guard"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deskripsi Kategori
                </label>
                <textarea
                  rows={3}
                  placeholder="Keterangan singkat jenis produk dalam kategori ini..."
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingCategory}
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {isSavingCategory && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingCategory ? 'Simpan Perubahan' : 'Simpan Kategori'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
