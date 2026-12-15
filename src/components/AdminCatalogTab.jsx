import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { resolveProductFallbackImage } from '../utils/mappers';
import { formatApiError, validateImageFile } from '../utils/upload';
import AdminImportModal from './AdminImportModal';
import PaginationBar from './PaginationBar';
import CustomSelect from './CustomSelect';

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
  const { lang, t } = useLanguage();
  const tc = t.admin.catalogTab;
  const [subTab, setSubTab] = useState('products'); // 'products' | 'categories'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [productsPage, setProductsPage] = useState(1);
  const [categoriesPage, setCategoriesPage] = useState(1);
  const [importEntity, setImportEntity] = useState(null); // null | 'products' | 'categories'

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
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const imageInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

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

  const PRODUCTS_PER_PAGE = 10;
  const safeProductsPage = Math.min(
    productsPage,
    Math.max(1, Math.ceil(visibleProducts.length / PRODUCTS_PER_PAGE))
  );
  const paginatedProducts = useMemo(() => {
    const start = (safeProductsPage - 1) * PRODUCTS_PER_PAGE;
    return visibleProducts.slice(start, start + PRODUCTS_PER_PAGE);
  }, [visibleProducts, safeProductsPage]);

  const CATEGORIES_PER_PAGE = 10;
  const safeCategoriesPage = Math.min(
    categoriesPage,
    Math.max(1, Math.ceil(categories.length / CATEGORIES_PER_PAGE))
  );
  const paginatedCategories = useMemo(() => {
    const start = (safeCategoriesPage - 1) * CATEGORIES_PER_PAGE;
    return categories.slice(start, start + CATEGORIES_PER_PAGE);
  }, [categories, safeCategoriesPage]);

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
  const resetImageSelection = () => {
    setSelectedImageFile(null);
    setImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    setImageError('');
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const openCreateProductModal = () => {
    setEditingProduct(null);
    resetImageSelection();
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
    resetImageSelection();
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

  const handleSelectProductImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setImageError(validation.error);
      onToast?.(validation.error);
      e.target.value = '';
      return;
    }

    setSelectedImageFile(file);
    setImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.category_id || !productForm.name.trim()) {
      alert('Kategori dan nama produk wajib diisi.');
      return;
    }

    setIsSavingProduct(true);
    setImageError('');
    try {
      const payload = {
        category_id: Number(productForm.category_id),
        name: productForm.name.trim(),
        description: productForm.description.trim() || undefined,
        base_price: productForm.base_price !== '' ? Number(productForm.base_price) : null,
        default_material: productForm.default_material.trim() || undefined,
        default_size_info: productForm.default_size_info.trim() || undefined,
        is_available: Boolean(productForm.is_available),
      };
      if (!selectedImageFile) {
        payload.image_url = productForm.image_url.trim() || null;
      }

      let savedId = editingProduct?.id;
      let createdRecord = null;
      if (editingProduct) {
        const res = await adminApi.updateProduct(editingProduct.id, payload);
        savedId = res?.data?.id ?? res?.data?.product?.id ?? editingProduct.id;
      } else {
        const res = await adminApi.createProduct(payload);
        createdRecord = res?.data?.product || res?.data;
        savedId = createdRecord?.id;
      }

      if (selectedImageFile && savedId) {
        setIsUploadingImage(true);
        try {
          const imgRes = await adminApi.uploadProductImage(savedId, selectedImageFile);
          const uploadedUrl = imgRes?.data?.image_url || imgRes?.data?.product?.image_url || '';
          if (uploadedUrl) {
            setProductForm((prev) => ({ ...prev, image_url: uploadedUrl }));
          }
          resetImageSelection();
        } catch (uploadErr) {
          const msg = formatApiError(uploadErr, 'Produk tersimpan, tetapi gagal mengunggah foto.');
          setImageError(msg);
          onToast?.(msg);
          if (!editingProduct && createdRecord) {
            setEditingProduct({ id: savedId, title: payload.name, raw: createdRecord });
          }
          await onRefresh?.();
          return;
        } finally {
          setIsUploadingImage(false);
        }
      }

      onToast?.(
        editingProduct
          ? `Produk "${payload.name}" berhasil diperbarui.`
          : `Produk "${payload.name}" berhasil ditambahkan ke katalog.`
      );
      setIsProductModalOpen(false);
      await onRefresh?.();
    } catch (err) {
      alert(formatApiError(err, 'Gagal menyimpan produk.'));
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
    <div className="flex flex-1 min-h-0 flex-col animate-fadeIn">
      {/* Header & Sub-Tab Switcher */}
      <div className="flex flex-1 min-h-0 flex-col bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 overflow-hidden">
        <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
              {tc.badge}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              {tc.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tc.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {subTab === 'products' ? (
              <>
                <button
                  type="button"
                  onClick={() => setImportEntity('products')}
                  className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0f2744] text-xs font-bold rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#996515]" />
                  <span>Import Produk</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateProductModal}
                  className="px-4 py-2.5 bg-[#996515] hover:bg-[#7c5010] text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{tc.addProductBtn}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setImportEntity('categories')}
                  className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0f2744] text-xs font-bold rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#996515]" />
                  <span>Import Kategori</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateCategoryModal}
                  className="px-4 py-2.5 bg-[#0f2744] hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{tc.addCategoryBtn}</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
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
              <span>{tc.productsSubTab} ({products.length})</span>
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
              <span>{tc.categoriesSubTab} ({categories.length})</span>
            </button>
          </div>

          {subTab === 'products' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#996515]/75 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setProductsPage(1);
                  }}
                  placeholder={tc.searchPh}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#996515]/35 hover:border-[#996515]/60 rounded-xl bg-white shadow-[0_6px_16px_-6px_rgba(153,101,21,0.22),0_2px_6px_-2px_rgba(7,21,39,0.06)] hover:shadow-[0_10px_22px_-6px_rgba(153,101,21,0.28)] outline-none transition-all duration-200 focus:border-[#996515] focus:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.32)] focus:ring-2 focus:ring-[#996515]/20"
                />
              </div>
              <CustomSelect
                ariaLabel={tc.allCategories}
                value={categoryFilter}
                onChange={(val) => {
                  setCategoryFilter(val);
                  setProductsPage(1);
                }}
                align="right"
                className="w-full sm:w-52"
                options={[
                  { value: 'all', label: tc.allCategories },
                  ...categories.map((c) => ({ value: String(c.id), label: c.name })),
                ]}
                triggerClassName="px-3.5 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white text-slate-700 hover:border-slate-300 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          )}
        </div>

        {/* SUB-TAB 1: PRODUCTS TABLE */}
        {subTab === 'products' && (
          <>
          <div className="flex-1 min-h-0 overflow-auto border border-slate-200 rounded-2xl">
            <table className="admin-hover-table w-full min-w-[720px] text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                <tr>
                  <th className="py-3.5 px-4">{lang === 'en' ? 'Product' : 'Produk'}</th>
                  <th className="py-3.5 px-4">{lang === 'en' ? 'Category' : 'Kategori'}</th>
                  <th className="py-3.5 px-4">{lang === 'en' ? 'Material & Size' : 'Material & Ukuran'}</th>
                  <th className="py-3.5 px-4 text-right">{lang === 'en' ? 'Base Price' : 'Harga Dasar'}</th>
                  <th className="py-3.5 px-4 text-center">{lang === 'en' ? 'Availability' : 'Ketersediaan'}</th>
                  <th className="py-3.5 px-4 text-center">{lang === 'en' ? 'Actions' : 'Aksi'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {paginatedProducts.length > 0 ? (
                  paginatedProducts.map((prod) => {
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
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = resolveProductFallbackImage(
                                  prod.title,
                                  prod.category
                                );
                              }}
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
          <div className="shrink-0">
            <PaginationBar
              currentPage={safeProductsPage}
              totalItems={visibleProducts.length}
              itemsPerPage={PRODUCTS_PER_PAGE}
              onPageChange={setProductsPage}
              itemLabelId="produk"
              itemLabelEn="products"
            />
          </div>
          </>
        )}

        {/* SUB-TAB 2: CATEGORIES TABLE */}
        {subTab === 'categories' && (
          <>
          <div className="flex-1 min-h-0 overflow-auto border border-slate-200 rounded-2xl">
            <table className="admin-hover-table w-full min-w-[680px] text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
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
                {paginatedCategories.length > 0 ? (
                  paginatedCategories.map((cat) => (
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
          <div className="shrink-0">
            <PaginationBar
              currentPage={safeCategoriesPage}
              totalItems={categories.length}
              itemsPerPage={CATEGORIES_PER_PAGE}
              onPageChange={setCategoriesPage}
              itemLabelId="kategori"
              itemLabelEn="categories"
            />
          </div>
          </>
        )}
      </div>

      {/* MODAL FORM PRODUK (CREATE / UPDATE) */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsProductModalOpen(false);
          }}
        >
          <div className="flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-hidden">
            <div className="shrink-0 bg-[#071527] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                  Katalog Produk
                </span>
                <h3 className="text-lg font-extrabold text-white mt-0.5">
                  {editingProduct ? 'Edit Produk Katalog' : 'Tambah Produk Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="p-2 rounded-full text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Produk *
                  </label>
                  <CustomSelect
                    ariaLabel="Kategori Produk"
                    value={productForm.category_id}
                    onChange={(val) =>
                      setProductForm({ ...productForm, category_id: String(val) })
                    }
                    placeholder="-- Pilih Kategori --"
                    className="w-full"
                    options={[
                      { value: '', label: '-- Pilih Kategori --' },
                      ...categories.map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      })),
                    ]}
                    triggerClassName="px-3.5 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-amber-300 focus:ring-2 focus:ring-amber-500"
                  />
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

              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Foto Produk <span className="font-normal text-slate-400">(JPG/PNG/WebP, maks. 4 MB)</span>
                </label>

                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3">
                  {(imagePreviewUrl || productForm.image_url.trim()) ? (
                    <img
                      src={imagePreviewUrl || productForm.image_url}
                      alt="Preview Foto Produk"
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-400 shrink-0">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-slate-800 truncate">
                      {selectedImageFile ? selectedImageFile.name : 'Unggah file foto produk'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {selectedImageFile
                        ? `${(selectedImageFile.size / 1024 / 1024).toFixed(2)} MB · Akan diunggah ke Supabase Storage`
                        : 'Pilih foto dari perangkat atau isi URL gambar di bawah.'}
                    </p>
                  </div>

                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectProductImage}
                    className="hidden"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-navy-900 hover:bg-slate-100"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-600" />
                      <span>{selectedImageFile ? 'Ganti File' : 'Pilih Foto'}</span>
                    </button>
                    {selectedImageFile && (
                      <button
                        type="button"
                        onClick={resetImageSelection}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>

                {imageError && (
                  <p className="text-[11px] font-semibold text-rose-600">{imageError}</p>
                )}

                <div className="relative">
                  <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    disabled={Boolean(selectedImageFile)}
                    placeholder="Atau tempel URL gambar eksternal (https://...) - opsional"
                    value={productForm.image_url}
                    onChange={(e) =>
                      setProductForm({ ...productForm, image_url: e.target.value })
                    }
                    className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-slate-100 disabled:text-slate-400"
                  />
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
                  disabled={isSavingProduct || isUploadingImage}
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {(isSavingProduct || isUploadingImage) && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>
                    {isUploadingImage
                      ? 'Mengunggah Foto...'
                      : isSavingProduct
                        ? 'Menyimpan...'
                        : editingProduct
                          ? 'Simpan Perubahan'
                          : 'Simpan Produk'}
                  </span>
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
            <div className="bg-[#071527] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                  Kategori Katalog
                </span>
                <h3 className="text-lg font-extrabold text-white mt-0.5">
                  {editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-2 rounded-full text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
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
      <AdminImportModal
        isOpen={Boolean(importEntity)}
        entity={importEntity || 'products'}
        onClose={() => setImportEntity(null)}
        onImportSuccess={onRefresh}
        onToast={onToast}
      />
    </div>
  );
}
