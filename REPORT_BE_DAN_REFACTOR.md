# Laporan Penyelarasan Frontend (MVP), Kekurangan Backend (BE), dan Daftar Refactor

Dokumen ini merangkum hasil penyelarasan Frontend (**FE**) terhadap **Dokumen Spesifikasi dan Rincian Fitur Sistem (MVP)** serta kontrak **Backend REST API v1** (`https://marching-pose-be.vercel.app/api/v1`), daftar kekurangan/gap pada **Backend (BE)** yang masih dibutuhkan agar seluruh fitur MVP berjalan penuh, serta daftar halaman/komponen yang dihapus dan dipertahankan setelah proses refactor.

---

## 1. Ringkasan Eksekutif

- Seluruh alur utama FE telah disesuaikan dari konsep lama (*rental/sewa harian*) menjadi **sistem manajemen pengadaan, pemesanan, dan laporan penjualan** alat drumband serta seragam sesuai Dokumen Spesifikasi MVP dan API BE.
- Seluruh payload dan field formulir di FE (Autentikasi, Profil Pelanggan, Pemesanan & Generator WhatsApp, Pelacakan Status, Repeat Order, serta Manajemen Pelanggan/Pesanan/Pembayaran/Laporan Admin) telah disinkronkan 1:1 dengan skema Backend API v1.
- Seluruh halaman duplikat, modal di luar MVP, dan *mock store* berbasis `localStorage` telah dihapus agar aplikasi menggunakan sumber data tunggal dari BE (dengan fallback aset statis yang aman apabila endpoint publik BE belum terisi data).

---

## 2. Laporan Kekurangan / Gap Backend (BE) terhadap MVP

Berikut adalah daftar kekurangan pada Backend yang ditemukan berdasarkan pengecekan langsung terhadap API produksi dan `collection.json` dibandingkan dengan kebutuhan **Dokumen Spesifikasi MVP**:

### Prioritas Tinggi (Wajib untuk Kelengkapan MVP)

1. **Upload & Field Foto Profil Customer (`avatar_url`) — MVP C.5**
   - **Kebutuhan MVP (C.5 — Pengaturan Profil):** *"Edit nama dan foto profil."*
   - **Kondisi BE Saat Ini:** Endpoint `GET /auth/me` dan `PATCH /auth/me` hanya mendukung field `name`, `phone_wa`, `institution_name`, dan `address`. Belum ada field `avatar_url` maupun endpoint upload file/gambar profil.
   - **Saran Perbaikan BE:**
     - Tambahkan kolom `avatar_url` pada tabel `users` dan kembalikan pada `GET /auth/me` & `POST /auth/login`.
     - Sediakan endpoint `PATCH /auth/me` (mendukung `multipart/form-data` atau `avatar_url`) atau endpoint terpisah `POST /auth/me/avatar` yang mengunggah gambar ke Supabase Storage.
   - **Kondisi FE Saat Ini:** Menampilkan avatar inisial akun beserta keterangan bahwa unggah foto profil menunggu dukungan endpoint upload dari BE.

2. **Data Asli `/store-info` Masih Placeholder `[TODO]` & Belum Ada Field Lokasi Peta — MVP A.1, A.2, A.3**
   - **Kebutuhan MVP (A.1 & A.3):** Menampilkan profil singkat usaha (*About Us*), jam operasional, kontak, serta peta lokasi toko fisik Marching Pose di Yogyakarta.
   - **Kondisi BE Saat Ini (`GET /store-info`):**
     - `description`: `"[TODO: minta data asli ke owner] Layanan pemesanan peralatan drumband..."`
     - `address`: `"[TODO: minta data asli ke owner] Alamat workshop dan toko Marching Pose"`
     - `operating_hours`: `"[TODO: minta data asli ke owner] Senin-Sabtu, jam operasional menunggu konfirmasi owner"`
     - `payment_info`: `"[TODO: minta data asli ke owner] Mendukung pembayaran DP 50%..."`
     - Belum terdapat field `maps_url`, `latitude`, dan `longitude` untuk men-render peta lokasi toko dari BE.
   - **Saran Perbaikan BE:** Lengkapi data asli profil usaha Ibu Nur Herwiyanti pada response `GET /store-info` dan tambahkan field `maps_url`, `latitude`, `longitude`, serta `email`.
   - **Kondisi FE Saat Ini:** Mendeteksi prefix `[TODO` dan menggunakan fallback sementara dari `WORKSHOP_INFO` di `src/data/mockData.js`.

3. **Foto Produk (`image_url`) Masih `null` di Seluruh 13 Produk — MVP A.1 & C.2**
   - **Kebutuhan MVP (A.1 & C.2):** Menampilkan galeri foto katalog produk (peralatan drumband & seragam) dan katalog lengkap di Marketplace Pelanggan.
   - **Kondisi BE Saat Ini (`GET /products`):** Seluruh 13 produk pada database produksi memiliki `image_url: null`, dan pada endpoint `POST /admin/products` / `PUT /admin/products/:id` belum tersedia alur upload gambar (hanya menerima string `image_url` jika diisi manual).
   - **Saran Perbaikan BE:** Isi `image_url` untuk 13 produk di database (hosting di Supabase Storage / CDN) serta tambahkan dukungan upload gambar produk pada endpoint Admin Catalog.
   - **Kondisi FE Saat Ini:** Memetakan produk BE ke aset foto lokal di `public/products/` dan `public/costumes/` melalui helper `resolveProductFallbackImage()` di `src/utils/mappers.js`.

4. **Data Testimoni Kosong (`[]`) & Belum Ada Field Foto Dokumentasi — MVP A.3**
   - **Kebutuhan MVP (A.3):** Menampilkan ulasan/testimoni pelanggan terdahulu pada Landing Page.
   - **Kondisi BE Saat Ini (`GET /testimonials`):** Mengembalikan array kosong (`"data": []`), serta belum tersedia endpoint Admin untuk mengelola testimoni.
   - **Saran Perbaikan BE:** Isi data seed testimoni asli di tabel `testimonials` (beserta field opsional `image_url`, `role`, dan `event_date` jika ingin menampilkan dokumentasi foto asli dari server) dan sediakan endpoint CRUD testimoni di sisi Admin.
   - **Kondisi FE Saat Ini:** Melakukan fallback ke `TESTIMONIALS` di `src/data/mockData.js` apabila `GET /testimonials` mengembalikan array kosong.

---

### Prioritas Sedang (Kelancaran Alur Bisnis & Pengalaman Pengguna)

5. **Endpoint Notifikasi Pesanan Masuk Persisten (`GET /admin/notifications`) — MVP E.1**
   - **Kebutuhan MVP (E.1 — Ringkasan Performa Bisnis):** *"Visualisasi grafik penjualan bulanan, jumlah pesanan aktif yang sedang diproduksi, dan notifikasi pesanan masuk."*
   - **Kondisi BE Saat Ini:** Belum ada endpoint khusus notifikasi pesanan masuk maupun status dibaca (`is_read`) yang persisten di database.
   - **Saran Perbaikan BE:** Tambahkan `GET /admin/notifications` dan `PATCH /admin/notifications/:id/read` (atau `PATCH /admin/notifications/read-all`).
   - **Kondisi FE Saat Ini:** Menurunkan daftar notifikasi dari pesanan BE berstatus `menunggu_dp` dengan state dibaca sementara di sesi browser.

6. **Sertakan Ringkasan `items` pada Response `GET /orders` (List Customer) — MVP C.4**
   - **Kebutuhan MVP (C.4 — Riwayat Pesanan):** Menampilkan daftar riwayat transaksi lengkap beserta rincian produk yang dipesan.
   - **Kondisi BE Saat Ini:** Endpoint list `GET /orders` hanya menyertakan `items_count` tanpa array `items` (berbeda dengan `GET /orders/:id`), sehingga kartu riwayat di daftar hanya bisa menampilkan `"Pesanan MPxxxx"` sebelum user membuka detail.
   - **Saran Perbaikan BE:** Sertakan ringkasan `items` (`product_name_snapshot`, `quantity`, `material_spec`, `size_spec`) pada response `GET /orders`.

7. **Riwayat Timestamp Status (`status_logs`) pada `GET /orders/:id` — MVP C.3**
   - **Kebutuhan MVP (C.3 — Pelacakan Status Pesanan):** Pemantauan progres pengerjaan barang secara *real-time* (*Menunggu DP -> Dalam Produksi -> Siap Kirim -> Selesai*).
   - **Kondisi BE Saat Ini:** `OrderTrackingPage` siap membaca `status_logs` dari detail order apabila tersedia; jika tidak ada, tahapan selain langkah pertama hanya menampilkan keterangan generik tanpa tanggal pembaruan tiap tahap.
   - **Saran Perbaikan BE:** Pastikan `GET /orders/:id` dan `GET /admin/orders/:id` selalu menyertakan array `status_logs` (`from_status`, `to_status`, `note`, `created_at`).

8. **Eksplisitkan `institution_name` pada Template Pesan WhatsApp Generator — MVP D.1**
   - **Kebutuhan MVP (D.1 — Template Message Generator):** Format pesan WhatsApp otomatis mencakup data: **Nama Pelanggan / Sekolah / Instansi**, **ID Pesanan (Order ID)**, **Rincian Produk & Spesifikasi**, dan **Status Skema Pembayaran (DP / Pelunasan)**.
   - **Kondisi BE Saat Ini (`POST /whatsapp/preview` & `POST /orders`):** Template pesan saat ini mencantumkan `*Pemesan:*` (nama user) dan `*Penerima:*`, namun belum menampilkan `institution_name` secara eksplisit apabila pelanggan berasal dari sekolah/instansi.
   - **Saran Perbaikan BE:** Sertakan `institution_name` milik user pada baris `*Pemesan / Instansi:*` di generator pesan WA `POST /whatsapp/preview` dan `POST /orders`.

9. **Dukungan Penuh Edit Spesifikasi Item pada `PATCH /admin/orders/:id` — MVP E.3**
   - **Kebutuhan MVP (E.3 — Pencatatan & Manajemen Pesanan):** Admin dapat mencatat dan memperbarui spesifikasi produk, detail bahan, ukuran, dan nominal harga final yang disepakati.
   - **Kondisi BE Saat Ini:** `POST /admin/orders` sudah menerima `items[]` lengkap (`unit_price`, `material_spec`, `size_spec`, `customer_notes`), namun pada `PATCH /admin/orders/:id` di dokumentasi baru tercatat `final_total` dan `admin_notes`.
   - **Saran Perbaikan BE:** Pastikan `PATCH /admin/orders/:id` juga mengizinkan pembaruan `items[]` (`unit_price`, `material_spec`, `size_spec`, `quantity`, `customer_notes`) apabila terjadi perubahan spesifikasi setelah diskusi WhatsApp.

---

### Prioritas Rendah (Peningkatan Pengalaman Pengguna)

10. **Simpan Provinsi (`province`) di Profil Pelanggan (`PATCH /auth/me`)**
    - Agar field `shipping_province` di formulir pemesanan dapat terisi otomatis (*auto-fill*) bersamaan dengan `address`.
11. **Endpoint Ringkasan Akun Pelanggan (`GET /orders/summary`)**
    - Agar statistik pada *Ringkasan Akun (Overview Dashboard)* tetap akurat walaupun jumlah transaksi pelanggan melebihi batas paginasi `limit=50`.

---

## 3. Ringkasan Penyesuaian Field Frontend terhadap Backend

| Modul / Halaman | Penyesuaian Field & Alur yang Dilakukan di FE |
| :--- | :--- |
| **Landing Page** (`Hero`, `WhyChooseUs`, `Catalog`, `ProductDetailModal`, `Testimonials`, `WorkshopLocation`, `CtaBanner`, `Footer`, `AiChatbot`) | - Mengambil data live dari `GET /store-info`, `GET /categories`, `GET /products`, `GET /products/:id` (di `ProductDetailModal`), dan `GET /testimonials`.<br>- Menangani `base_price: null` sebagai **"Harga Negosiasi"**.<br>- Mengganti seluruh copy *sewa/rental harian* menjadi *pengadaan & pemesanan produk*.<br>- Mengganti peta SVG statis di `WorkshopLocation` menjadi embed Google Maps.<br>- Menyelaraskan quick replies `AiChatbot` customer dengan katalog, jam operasional, dan alur pemesanan. |
| **Autentikasi** (`LoginPage`, `AdminLoginPage`) | - `LoginPage` Tab Masuk: mengubah input menjadi `email` (`type="email"`) dan menghapus tombol mock *Lanjutkan dengan Google*.<br>- `LoginPage` Tab Daftar: menggunakan field persis BE `POST /auth/register`: `name` (wajib), `phone_wa` (wajib), `email` (wajib), `institution_name` (opsional), `address` (opsional), `password` & konfirmasi.<br>- `AdminLoginPage`: memperbaiki tombol kembali ke `landing`, mengosongkan default email hardcode, dan menghapus alert master key hardcode. |
| **Portal Pelanggan** (`CustomerOverview`, `CustomerDashboard`, `CustomerMarketplace`, `OrderSummaryDrawer`, `OrderTrackingPage`, `OrderHistory`, `RepeatOrder`, `ProfilePage`) | - Menambahkan **Ringkasan Akun (`CustomerOverview.jsx`)** sebagai halaman default setelah login (`#customer/overview`).<br>- Mengunci rute `#customer/*` jika belum memiliki token JWT.<br>- `OrderSummaryDrawer`: field disesuaikan 100% ke `POST /orders` & `POST /whatsapp/preview` (`recipient_name`, `recipient_phone`, `shipping_address`, `shipping_province`, `payment_scheme: 'dp_50' \| 'full_payment'`, `items[].customer_notes`), tombol **Pratinjau Redaksi WA**, dan membuka `wa_url` resmi dari BE sekali saja setelah order tersimpan.<br>- `OrderTrackingPage`: 4 tahap status BE (`menunggu_dp` -> `dalam_produksi` -> `siap_kirim` -> `selesai`) + `dibatalkan`, mengambil detail dari `GET /orders/:id`.<br>- `OrderHistory` & `RepeatOrder`: menggunakan filter status BE, modal detail pesanan, dan `POST /orders/:id/repeat`.<br>- `ProfilePage`: `email` dibuat `readOnly` & `disabled` (permanen/terkunci), field `name`, `institution_name`, `phone_wa`, `address` dikirim ke `PATCH /auth/me`, serta form ubah password (`PATCH /auth/me/password`). |
| **Dashboard Admin** (`AdminDashboard`, `AdminCatalogTab`, `AdminChatbotLogsTab`) | - Menghapus ketergantungan pada `adminData.js` & `orderStore.js`; memuat data live dari `GET /health`, `GET /admin/dashboard`, `/admin/customers`, `/admin/orders`, `/admin/payments`, `/admin/reports/sales/*`, `/categories`, `/products`, dan `/admin/chatbot/logs`.<br>- Ringkasan Bisnis: indikator koneksi server/DB (`GET /health`), grafik bulanan, serta switch Produk Terlaris (`by=quantity` vs `by=revenue`).<br>- Profil Pelanggan: Tambah (`POST /admin/customers`), Edit (`PATCH /admin/customers/:id`), dan Modal Detail (`GET /admin/customers/:id`).<br>- **Manajemen Katalog** (`AdminCatalogTab`): CRUD Produk (`POST/PUT/DELETE /admin/products`) + toggle ketersediaan & CRUD Kategori (`POST/PUT/DELETE /admin/categories`), sekaligus menyinkronkan katalog publik.<br>- Manajemen Pesanan: Catat Pesanan Baru (`POST /admin/orders`), Edit Harga Final (`PATCH /admin/orders/:id`), Ubah Status (`PATCH /admin/orders/:id/status`), Repeat Order Admin (`POST /admin/orders/:id/repeat`), serta Catat/Lihat/Hapus Pembayaran (`/admin/orders/:id/payments` & `DELETE /admin/payments/:id`).<br>- Rekap Penjualan: Total Omzet, Total Pembayaran Diterima, Sisa Tagihan Belum Lunas + ekspor CSV server (`/admin/reports/export/orders.csv`) & Excel (`.xlsx`).<br>- **Log Chatbot AI** (`AdminChatbotLogsTab`): daftar riwayat percakapan Customer & Owner AI (`GET /admin/chatbot/logs`) dengan filter mode, pencarian, modal detail, dan paginasi server. |

---

## 4. Daftar Page, Komponen, & File yang Dihapus Setelah Refactor

Berikut adalah **10 file** yang dihapus karena berada di luar cakupan MVP, merupakan duplikat halaman, atau berisi data/simulasi mock yang bertentangan dengan Backend:

| No | Path File yang Dihapus | Alasan Penghapusan |
| :--- | :--- | :--- |
| 1 | `src/components/RegisterPage.jsx` | Halaman duplikat (*dead code* — tidak pernah di-render); alur pendaftaran sudah menyatu di tab Daftar pada `LoginPage.jsx`. |
| 2 | `src/components/AuthModal.jsx` | Komponen modal login/register mock yang tidak pernah dipakai dan berisi tombol demo login palsu. |
| 3 | `src/components/LoginBackgroundDrift.jsx` | Komponen dekorasi SVG yang tidak digunakan (*unused component*). |
| 4 | `src/components/RentalEstimatorModal.jsx` | Kalkulator simulasi **sewa harian** & diskon sewa — berada di luar MVP dan bertentangan dengan model pemesanan BE. |
| 5 | `src/components/WhatsAppConsultModal.jsx` | Modal konsultasi **sewa alat** statis — di luar MVP; template pesan WA resmi kini dihasilkan oleh BE melalui formulir pemesanan (`OrderSummaryDrawer`). |
| 6 | `src/components/PaymentSimulationModal.jsx` | Simulasi pembayaran QRIS/VA di sisi pelanggan — di luar MVP dan tidak memiliki endpoint pembayaran pelanggan di BE (pencatatan pembayaran dilakukan oleh Admin). |
| 7 | `src/data/orderStore.js` | Penyimpanan pesanan/notifikasi mock di `localStorage` yang menggantikan/mengaburkan data BE. |
| 8 | `src/data/customerData.js` | Data profil pelanggan dan pesanan dummy statis. |
| 9 | `src/data/customerMarketplaceProducts.js` | Daftar produk statis bertanda `Harga dummy` yang tidak sinkron dengan ID produk di database BE. |
| 10 | `src/data/adminData.js` | File data statis 5.500+ baris yang sebelumnya menimpa data live BE pada `AdminDashboard`. |

---

## 5. Daftar Page & Komponen Aktif Setelah Refactor (Pemetaan ke MVP)

| Kategori MVP | File / Komponen Aktif | Peran dalam Sistem |
| :--- | :--- | :--- |
| **Root & API** | `src/App.jsx`, `src/services/api.js`, `src/utils/mappers.js`, `src/data/mockData.js` | Routing tampilan, validasi sesi JWT, pemanggilan API v1, mapping DTO BE, dan aset fallback publik. |
| **A. Landing Page** | `Navbar.jsx`, `Hero.jsx`, `WhyChooseUs.jsx`, `Catalog.jsx`, `ProductDetailModal.jsx`, `Testimonials.jsx`, `WorkshopLocation.jsx`, `CtaBanner.jsx`, `Footer.jsx`, `AiChatbot.jsx` | Pengenalan usaha, galeri katalog & filter kategori, detail produk, chatbot AI pelanggan, testimoni, dan peta lokasi toko. |
| **B. Autentikasi** | `LoginPage.jsx`, `AdminLoginPage.jsx` | Login & Register pelanggan (`#login`, `#register`) serta pintu masuk khusus Owner/Admin (`#admin`). |
| **C & D. Portal Pelanggan & Generator WA** | `CustomerDashboard.jsx`, `CustomerOverview.jsx`, `CustomerMarketplace.jsx`, `OrderSummaryDrawer.jsx`, `OrderTrackingPage.jsx`, `OrderHistory.jsx`, `RepeatOrder.jsx`, `ProfilePage.jsx` | Ringkasan akun, marketplace & form pemesanan + pratinjau/generator pesan WA otomatis, pelacakan status 4 tahap, riwayat & repeat order 1-klik, dan pengaturan profil + ubah kata sandi. |
| **E. Dashboard Admin & API Lengkap BE** | `AdminDashboard.jsx`, `AdminCatalogTab.jsx`, `AdminChatbotLogsTab.jsx`, `AiChatbot.jsx` (`mode="owner"`) | Ringkasan performa bisnis (grafik bulanan, produk terlaris by unit/omzet, status server/DB, notifikasi pesanan masuk), database pelanggan + detail, manajemen katalog (CRUD produk & kategori), manajemen pesanan + repeat order + pembayaran, rekapitulasi penjualan otomatis, log chatbot AI, dan Owner AI Assistant (mencakup seluruh 38 endpoint API v1). |
