import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { formatApiError, validateImageFile } from '../utils/upload';
import AdminImportModal from './AdminImportModal';
import PaginationBar from './PaginationBar';
import CustomSelect from './CustomSelect';

const EMPTY_FORM = {
  author_name: '',
  author_role: '',
  institution_name: '',
  rating: 5,
  event_date: '',
  content: '',
  image_url: '',
  is_published: true,
};

export default function AdminTestimonialsTab({ onToast }) {
  const { lang, t } = useLanguage();
  const tt = t.admin.testimonialsTab;
  const [testimonials, setTestimonials] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [testimonialsPage, setTestimonialsPage] = useState(1);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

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

  const loadTestimonials = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await adminApi.getTestimonials({ page: 1, limit: 100 });
      const items = Array.isArray(res?.data) ? res.data : [];
      setTestimonials(items);
    } catch (err) {
      setErrorMsg(formatApiError(err, 'Gagal memuat data testimoni.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTestimonials();
  }, [loadTestimonials]);

  const visibleTestimonials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return testimonials;
    return testimonials.filter((t) =>
      [t.author_name, t.author_role, t.institution_name, t.content, t.event_date]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [testimonials, searchQuery]);

  const TESTIMONIALS_PER_PAGE = 10;
  const safeTestimonialsPage = Math.min(
    testimonialsPage,
    Math.max(1, Math.ceil(visibleTestimonials.length / TESTIMONIALS_PER_PAGE))
  );
  const paginatedTestimonials = useMemo(() => {
    const start = (safeTestimonialsPage - 1) * TESTIMONIALS_PER_PAGE;
    return visibleTestimonials.slice(start, start + TESTIMONIALS_PER_PAGE);
  }, [visibleTestimonials, safeTestimonialsPage]);

  const resetImageSelection = () => {
    setSelectedImageFile(null);
    setImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    setImageError('');
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const openCreateModal = () => {
    setEditingItem(null);
    resetImageSelection();
    setForm(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    resetImageSelection();
    setForm({
      author_name: item.author_name || '',
      author_role: item.author_role || '',
      institution_name: item.institution_name || '',
      rating: Number(item.rating || 5),
      event_date: item.event_date || '',
      content: item.content || '',
      image_url: item.image_url || '',
      is_published: item.is_published !== false,
    });
    setIsModalOpen(true);
  };

  const handleSelectImage = (e) => {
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

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.author_name.trim() || !form.content.trim()) {
      alert('Nama pemberi testimoni dan isi ulasan wajib diisi.');
      return;
    }

    setIsSaving(true);
    setImageError('');
    try {
      const payload = {
        author_name: form.author_name.trim(),
        author_role: form.author_role.trim() || undefined,
        institution_name: form.institution_name.trim() || undefined,
        rating: Math.min(5, Math.max(1, Number(form.rating || 5))),
        event_date: form.event_date.trim() || undefined,
        content: form.content.trim(),
        is_published: Boolean(form.is_published),
      };
      if (!selectedImageFile) {
        payload.image_url = form.image_url.trim() || null;
      }

      let savedId = editingItem?.id;
      let createdRecord = null;
      if (editingItem) {
        const res = await adminApi.updateTestimonial(editingItem.id, payload);
        savedId = res?.data?.id ?? res?.data?.testimonial?.id ?? editingItem.id;
      } else {
        const res = await adminApi.createTestimonial(payload);
        createdRecord = res?.data?.testimonial || res?.data;
        savedId = createdRecord?.id;
      }

      if (selectedImageFile && savedId) {
        setIsUploadingImage(true);
        try {
          const imgRes = await adminApi.uploadTestimonialImage(savedId, selectedImageFile);
          const uploadedUrl =
            imgRes?.data?.image_url || imgRes?.data?.testimonial?.image_url || '';
          if (uploadedUrl) {
            setForm((prev) => ({ ...prev, image_url: uploadedUrl }));
          }
          resetImageSelection();
        } catch (uploadErr) {
          const msg = formatApiError(
            uploadErr,
            'Testimoni tersimpan, tetapi gagal mengunggah foto dokumentasi.'
          );
          setImageError(msg);
          onToast?.(msg);
          if (!editingItem && createdRecord) {
            setEditingItem({ ...createdRecord, id: savedId });
          }
          await loadTestimonials();
          return;
        } finally {
          setIsUploadingImage(false);
        }
      }

      onToast?.(
        editingItem
          ? `Testimoni "${payload.author_name}" berhasil diperbarui.`
          : `Testimoni "${payload.author_name}" berhasil ditambahkan.`
      );
      setIsModalOpen(false);
      await loadTestimonials();
    } catch (err) {
      alert(formatApiError(err, 'Gagal menyimpan testimoni.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Hapus testimoni dari "${item.author_name}"?`)) return;
    try {
      await adminApi.deleteTestimonial(item.id);
      onToast?.(`Testimoni "${item.author_name}" berhasil dihapus.`);
      await loadTestimonials();
    } catch (err) {
      alert(formatApiError(err, 'Gagal menghapus testimoni.'));
    }
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 overflow-hidden animate-fadeIn">
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
            {tt.badge}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
            {tt.title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tt.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0f2744] text-xs font-bold rounded-xl border border-slate-200 shadow-2xs inline-flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-4 h-4 text-[#996515]" />
            <span>Import Excel / CSV</span>
          </button>
          <button
            type="button"
            onClick={loadTestimonials}
            disabled={isLoading}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{tt.refreshBtn}</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-[#996515] hover:bg-[#7c5010] text-white text-xs font-bold rounded-xl shadow-sm inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{tt.addBtn}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      <div className="shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-[#996515]/75 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setTestimonialsPage(1);
            }}
            placeholder={tt.searchPh}
            className="w-full pl-9 pr-3.5 py-2.5 border border-[#996515]/35 hover:border-[#996515]/60 rounded-xl bg-white shadow-[0_6px_16px_-6px_rgba(153,101,21,0.22),0_2px_6px_-2px_rgba(7,21,39,0.06)] hover:shadow-[0_10px_22px_-6px_rgba(153,101,21,0.28)] outline-none transition-all duration-200 focus:border-[#996515] focus:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.32)] focus:ring-2 focus:ring-[#996515]/20"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {visibleTestimonials.length} {lang === 'en' ? 'Testimonials' : 'Testimoni Terdata'}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-auto border border-slate-200 rounded-2xl">
        <table className="admin-hover-table w-full min-w-[720px] text-left text-xs">
          <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
            <tr>
              <th className="py-3.5 px-4">{lang === 'en' ? 'Photo & Author' : 'Dokumentasi & Penulis'}</th>
              <th className="py-3.5 px-4">{lang === 'en' ? 'Institution & Role' : 'Instansi & Jabatan'}</th>
              <th className="py-3.5 px-4">{lang === 'en' ? 'Review & Event' : 'Ulasan & Event'}</th>
              <th className="py-3.5 px-4 text-center">Rating</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 text-center">{lang === 'en' ? 'Actions' : 'Aksi'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {isLoading && testimonials.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-600" />
                  Memuat daftar testimoni...
                </td>
              </tr>
            ) : paginatedTestimonials.length > 0 ? (
              paginatedTestimonials.map((item) => {
                const isPublished = item.is_published !== false;
                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.author_name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = '/testimonials/testi-aba-karanganyar.jpg';
                            }}
                            className="w-14 h-11 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                          />
                        ) : (
                          <div className="w-14 h-11 rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                            <Camera className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] text-slate-400 block">
                            ID #{item.id}
                          </span>
                          <strong className="text-sm text-slate-900 block">
                            {item.author_name}
                          </strong>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[11px]">
                      <span className="block font-semibold text-slate-800">
                        {item.institution_name || '-'}
                      </span>
                      <span className="block text-slate-500">{item.author_role || '-'}</span>
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <p className="line-clamp-2 text-slate-700 leading-relaxed">{item.content}</p>
                      {item.event_date && (
                        <span className="inline-block mt-1 text-[10px] font-semibold text-amber-800">
                          Event: {item.event_date}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {item.rating || 5}/5
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border ${
                          isPublished
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {isPublished && <CheckCircle2 className="w-3 h-3" />}
                        <span>{isPublished ? 'Tayang' : 'Draf'}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit Testimoni"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          title="Hapus Testimoni"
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
                  Belum ada data testimoni ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="shrink-0">
        <PaginationBar
          currentPage={safeTestimonialsPage}
          totalItems={visibleTestimonials.length}
          itemsPerPage={TESTIMONIALS_PER_PAGE}
          onPageChange={setTestimonialsPage}
          itemLabelId="testimoni"
          itemLabelEn="testimonials"
        />
      </div>

      {/* MODAL FORM TESTIMONI (CREATE / UPDATE + UPLOAD FOTO) */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-hidden">
            <div className="shrink-0 bg-[#071527] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                  CMS Testimoni
                </span>
                <h3 className="text-lg font-extrabold text-white mt-0.5">
                  {editingItem ? 'Edit Testimoni Pelanggan' : 'Tambah Testimoni Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Pelanggan *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ibu Sri Wahyuni, S.Pd"
                    value={form.author_name}
                    onChange={(e) => setForm({ ...form, author_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jabatan / Peran
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Kepala Sekolah & Pembina"
                    value={form.author_role}
                    onChange={(e) => setForm({ ...form, author_role: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Sekolah / Instansi
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: TK ABA Karanganyar"
                    value={form.institution_name}
                    onChange={(e) => setForm({ ...form, institution_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Rating
                  </label>
                  <CustomSelect
                    ariaLabel="Rating"
                    value={form.rating}
                    onChange={(val) => setForm({ ...form, rating: Number(val) })}
                    className="w-full"
                    options={[5, 4, 3, 2, 1].map((val) => ({
                      value: val,
                      label: `${val} Bintang`,
                      dotClass: 'bg-amber-400',
                    }))}
                    triggerClassName="px-3.5 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-amber-300 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Waktu / Tanggal Kegiatan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Agustus 2025"
                  value={form.event_date}
                  onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Isi Ulasan / Testimoni *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Tuliskan ulasan atau pengalaman pelanggan..."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Foto Dokumentasi <span className="font-normal text-slate-400">(JPG/PNG/WebP, maks. 4 MB)</span>
                </label>
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3">
                  {imagePreviewUrl || form.image_url.trim() ? (
                    <img
                      src={imagePreviewUrl || form.image_url}
                      alt="Preview Dokumentasi"
                      className="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                    />
                  ) : (
                    <div className="w-16 h-12 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-400 shrink-0">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-slate-800 truncate">
                      {selectedImageFile ? selectedImageFile.name : 'Unggah foto dokumentasi kegiatan'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {selectedImageFile
                        ? `${(selectedImageFile.size / 1024 / 1024).toFixed(2)} MB · Disimpan ke Supabase Storage`
                        : 'Pilih foto dari perangkat atau isi URL gambar di bawah.'}
                    </p>
                  </div>

                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectImage}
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

                <input
                  type="url"
                  disabled={Boolean(selectedImageFile)}
                  placeholder="Atau tempel URL foto dokumentasi (https://...) - opsional"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                  className="w-4 h-4 rounded text-[#0f2744]"
                />
                <span>Tayangkan testimoni ini di Landing Page</span>
              </label>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isUploadingImage}
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {(isSaving || isUploadingImage) && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>
                    {isUploadingImage
                      ? 'Mengunggah Foto...'
                      : isSaving
                        ? 'Menyimpan...'
                        : editingItem
                          ? 'Simpan Perubahan'
                          : 'Simpan Testimoni'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <AdminImportModal
        isOpen={isImportModalOpen}
        entity="testimonials"
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={loadTestimonials}
        onToast={onToast}
      />
    </div>
  );
}
