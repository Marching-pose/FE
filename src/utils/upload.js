export const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMPORT_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
export const ALLOWED_IMPORT_EXTENSIONS = ['.xlsx', '.csv'];

export const INDONESIA_PROVINCES = [
  'Aceh',
  'Sumatera Utara',
  'Sumatera Barat',
  'Riau',
  'Kepulauan Riau',
  'Jambi',
  'Sumatera Selatan',
  'Kepulauan Bangka Belitung',
  'Bengkulu',
  'Lampung',
  'DKI Jakarta',
  'Jawa Barat',
  'Banten',
  'Jawa Tengah',
  'D.I. Yogyakarta',
  'Jawa Timur',
  'Bali',
  'Nusa Tenggara Barat',
  'Nusa Tenggara Timur',
  'Kalimantan Barat',
  'Kalimantan Tengah',
  'Kalimantan Selatan',
  'Kalimantan Timur',
  'Kalimantan Utara',
  'Sulawesi Utara',
  'Gorontalo',
  'Sulawesi Tengah',
  'Sulawesi Barat',
  'Sulawesi Selatan',
  'Sulawesi Tenggara',
  'Maluku',
  'Maluku Utara',
  'Papua Barat',
  'Papua Barat Daya',
  'Papua',
  'Papua Tengah',
  'Papua Pegunungan',
  'Papua Selatan',
];

/**
 * Validate an image file before sending multipart/form-data to the backend.
 * Allowed formats: JPG, PNG, WebP. Maximum size: 4 MB.
 */
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'Pilih file gambar terlebih dahulu.' };
  }
  const type = String(file.type || '').toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.includes(type)) {
    return {
      valid: false,
      error: 'Format gambar harus JPG, PNG, atau WebP.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'File gambar tidak boleh kosong.',
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Ukuran gambar maksimal 4 MB.',
    };
  }
  return { valid: true, error: '' };
}

/**
 * Validate an Excel (.xlsx) or CSV (.csv) file before sending multipart/form-data to import endpoints.
 * Old binary .xls format is rejected explicitly. Maximum size: 4 MB.
 */
export function validateImportFile(file) {
  if (!file) {
    return { valid: false, error: 'Pilih file Excel (.xlsx) atau CSV (.csv) terlebih dahulu.' };
  }
  const fileName = String(file.name || '').trim().toLowerCase();
  if (fileName.endsWith('.xls')) {
    return {
      valid: false,
      error: 'Format .xls biner lama tidak didukung. Simpan ulang file sebagai .xlsx atau .csv.',
    };
  }
  const hasAllowedExt = ALLOWED_IMPORT_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      valid: false,
      error: 'Format file tidak didukung. Gunakan file Excel (.xlsx) atau CSV (.csv).',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'File import tidak boleh kosong.',
    };
  }
  if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Ukuran file import maksimal 4 MB.',
    };
  }
  return { valid: true, error: '' };
}

/**
 * Format ApiError or generic Error into user-friendly Indonesian messages,
 * covering 400 VALIDATION_ERROR, 413 PAYLOAD_TOO_LARGE, 422 ORDER_LOCKED, and 503 SERVICE_UNAVAILABLE.
 */
export function formatApiError(err, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
  if (!err) return fallback;
  const status = err.status;
  const code = err.code;
  const firstValidation = err.errors?.[0]?.message;

  if (status === 503 || code === 'SERVICE_UNAVAILABLE') {
    return err.message || 'Layanan penyimpanan foto belum siap atau sedang gangguan. Data teks tetap tersimpan.';
  }
  if (status === 413 || code === 'PAYLOAD_TOO_LARGE') {
    return err.message || 'Ukuran payload terlalu besar (maks. 100 KB untuk JSON). Gunakan unggah file langsung.';
  }
  if (status === 422 || code === 'ORDER_LOCKED') {
    return err.message || 'Pesanan sudah terkunci (Siap Kirim / Selesai / Dibatalkan) dan item tidak dapat diedit lagi.';
  }
  if (status === 400 || code === 'VALIDATION_ERROR') {
    return firstValidation || err.message || 'Data atau file tidak valid. Periksa kembali format dan ukuran file (maks. 4 MB).';
  }

  return firstValidation || err.message || fallback;
}
