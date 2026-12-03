# Product Requirements Document (PRD)
## TemuBook — Platform Reservasi & Pembayaran QRIS UMKM (Laravel Rust Edition)

**Versi:** 2.0 (Unified Laravel Rust Architecture)  
**Status:** Siap untuk Implementasi Migrasi  
**Tanggal:** 3 Desember 2026  

---

## 1. Ringkasan Produk

**TemuBook** adalah aplikasi web SaaS *multi-tenant* untuk membantu pelaku UMKM berbasis jasa menerima, mengelola, dan mengonfirmasi janji temu (*booking/appointment*) secara mandiri tanpa bergantung pada penjadwalan manual via chat WhatsApp atau DM.

Pada edisi **Laravel Rust**, dua aplikasi yang sebelumnya terpisah (`booking-app` CodeIgniter 4 + `payment-service` Node.js/TypeScript) disatukan menjadi **satu unified modular monolith berbasis Laravel Rust (Tokio + Axum + SQLx)** di atas PostgreSQL 18.

Setiap bisnis mendapatkan halaman booking publik yang bisa langsung dibagikan di bio media sosial atau WhatsApp:
```text
https://temubook.id/b/barbershop-alpha
```
Pelanggan dapat memilih layanan, staf, tanggal, jam kosong, melakukan konfirmasi pembayaran DP (Transfer Manual / QRIS), dan menerima tiket digital **tanpa harus membuat akun atau login**.

---

## 2. Target Segmen UMKM

Aplikasi tetap dirancang generik dan fleksibel agar melayani beragam sektor jasa:
- Barbershop & Hair Studio
- Salon Kecantikan, Spa & Nail Art
- Studio Foto & Video
- Car Detailing & Bengkel Perawatan
- Tutor, Kursus Privat & Bimbingan Belajar
- Konsultan (Hukum, Pajak, Karier, Bisnis)
- Klinik Non-Klinis / Wellness & Terapi
- Penyewaan Lapangan Olahraga / Studio Musik per jam

---

## 3. Masalah yang Diselesaikan

1. **Chat berulang:** Pemilik toko tidak perlu terus-menerus membalas pertanyaan *"jam berapa yang kosong?"*.
2. **Jadwal bentrok (Double-Booking):** Slot yang sedang dipilih pelanggan dikunci secara transaksional di PostgreSQL sehingga mustahil dua orang memesan staf & jam yang sama.
3. **No-Show / Pelanggan PHP:** Kebijakan **Uang Muka (Down Payment / DP)** per bisnis membuat pelanggan lebih berkomitmen hadir.
4. **Verifikasi Pembayaran Manual yang Lambat:** Dukungan **Static QRIS (kode nominal unik) & Dynamic QRIS (DANA SNAP)** mempercepat status booking dari *Menunggu DP* menjadi *Terkonfirmasi* otomatis.
5. **Riwayat & Omset Berantakan:** Seluruh jadwal staf, data pelanggan per tenant, catatan internal, dan estimasi omset tercatat rapi dalam satu dashboard.

---

## 4. Tujuan Produk (Product Goals)

Sistem Laravel Rust harus mampu melayani seluruh kapabilitas MVP yang sudah teruji pada versi sebelumnya ditambah peningkatan hasil audit E2E:

1. **Onboarding & Manajemen Profil Bisnis:** Registrasi owner, pembuatan profil toko + slug unik + link Google Maps, timezone (`Asia/Jakarta`, `Asia/Makassar`, `Asia/Jayapura`), dan interval booking.
2. **Kebijakan Down Payment (DP) Fleksibel:** Owner dapat mengaktifkan/menonaktifkan wajib DP, memilih tipe (`fixed` nominal tetap atau `percentage` persentase), serta mengatur instruksi transfer bank/e-wallet manual.
3. **Katalog Layanan & Penugasan Staf:** CRUD layanan (durasi > 0, harga >= 0, status aktif/nonaktif), CRUD staf (dengan atau tanpa akun login staf), spesialisasi layanan per staf (hanya menampilkan layanan aktif), jadwal kerja mingguan (*split shift*), dan *blocked times* (cuti/istirahat/tutup toko).
4. **Availability Engine Deterministik:** Menghitung slot kosong secara akurat berdasarkan jadwal kerja staf, waktu terblokir, booking aktif yang menghalangi (`pending`, `confirmed`, `completed`, `no_show`), durasi layanan, interval booking, timezone bisnis, dan jam berjalan (*same-day buffer*).
5. **Public Booking Tanpa Login (*Zero-Friction*):** Alur pilih layanan &rarr; staf (atau "Siapa Saja") &rarr; tanggal & jam &rarr; isi data diri (validasi ketat nama & nomor WA Indonesia) &rarr; Review rincian biaya &rarr; Konfirmasi.
6. **Tiket Konfirmasi Transparan & Stepper Visual:** Menampilkan stepper 3 tahap (`1. Dipesan` &rarr; `2. Menunggu DP / DP Diverifikasi` &rarr; `3. Jadwal Siap`), pemisahan jelas antara `Nominal DP Wajib` dan `Pelunasan di Lokasi`, serta tombol *one-click* **Salin Rekening**.
7. **Manajemen Booking & Aksi WhatsApp Cerdas:** Filter booking (tanggal, staf, status, pencarian), highlight baris `Menunggu DP`, pembuatan booking manual (walk-in/POS), update status booking & status DP (`unpaid`, `paid`, `waived`), catatan internal, serta template WhatsApp otomatis multi-kondisi (Pengingat DP, Tiket Resmi + Maps, Ucapan Terima Kasih, Chat Bebas).
8. **Unified Payment & QRIS Reconciliation:** Dukungan mode manual transfer, Static QRIS (*unique offset 1..500* + auto-reconcile feed mutasi/manual fallback), dan Dynamic QRIS (DANA SNAP Acquirer), dengan background worker & idempotency di dalam runtime Tokio Laravel Rust.
9. **Keamanan & Isolasi Multi-Tenant:** `business_id` selalu diambil dari konteks server-side terautentikasi; nol celah IDOR lintas tenant; proteksi CSRF; Rate Limiting pada login & booking publik.

---

## 5. Non-Goals (Di Luar Ruang Lingkup Migrasi Awal)

Untuk menjaga migrasi tetap fokus dan cepat selesai, fitur berikut **tidak** dimasukkan pada tahap awal migrasi (disimpan untuk roadmap V2.1+):
- Aplikasi mobile native (iOS/Android)
- Direktori marketplace publik antar toko
- Akun login untuk pelanggan publik
- Sinkronisasi dua arah Google Calendar
- Multi-cabang (*multi-branch*) dalam satu akun bisnis
- Mesin langganan/billing SaaS otomatis (*SaaS subscription billing*)
- Custom domain per tenant

---

## 6. Peran Pengguna (User Roles)

### 6.1 Owner (`owner`)
Akun administrator utama untuk satu tenant bisnis:
- Mengelola profil bisnis, Google Maps URL, kebijakan DP, & jam operasional.
- Mengelola layanan, profil staf, akun login staf, spesialisasi layanan, jadwal mingguan, dan *blocked times*.
- Mengakses seluruh booking bisnis, membuat booking manual, memverifikasi DP lunas, mengubah status booking, dan mengirim notifikasi WhatsApp.
- Melihat metrik dashboard (hari ini, minggu ini, menunggu, selesai, omset).
- Mengelola konfigurasi pembayaran / QRIS / rekonsiliasi manual (disederhanakan agar mudah dipakai UMKM non-teknis).

### 6.2 Staff (`staff`)
Akun operasional opsional yang tertaut ke satu profil `staff` dalam bisnis yang sama:
- Login ke dashboard operasional.
- Hanya dapat melihat dan memperbarui status booking milik dirinya sendiri (`staff_id` terkait).
- **Dilarang** mengakses pengaturan bisnis, katalog layanan, manajemen staf lain, rekap omset penuh, atau pengaturan pembayaran/API.

### 6.3 Customer (Publik — Tanpa Login)
- Mengakses `/b/{business-slug}`.
- Memilih layanan aktif, staf (atau "Siapa Saja"), tanggal, dan jam tersedia.
- Mengisi Nama, No. WhatsApp (`08...` / `+62...`), Email (opsional), dan Catatan (opsional).
- Melihat halaman Review, melakukan submit booking, membayar DP (jika diwajibkan), dan membuka halaman Tiket Konfirmasi Digital.

---

## 7. Alur Pengguna Utama (Core User Flows)

### 7.1 Onboarding Pemilik Bisnis
```text
Daftar (/auth/register) -> Login (/auth/login) -> Setup Profil Bisnis (/app/onboarding)
  -> Tambah Layanan (/app/services)
  -> Tambah Staf, Spesialisasi & Jadwal (/app/staff)
  -> Atur Kebijakan DP & Pembayaran (/app/settings/business)
  -> Halaman Publik /b/{slug} Siap Dibagikan
```

### 7.2 Booking Pelanggan Publik
```text
Buka /b/{slug}
  -> Pilih Layanan & Staf
  -> Pilih Tanggal -> Fetch Slot Tersedia (/b/{slug}/availability)
  -> Pilih Slot Jam & Isi Data Pelanggan
  -> Review Biaya & Rincian DP (POST /b/{slug}/review)
  -> Submit Booking (POST /b/{slug}/book + RateLimit + FOR UPDATE Lock)
  -> Redirect ke Tiket Konfirmasi (/b/{slug}/confirmation/{booking_reference})
     ├── Jika Tanpa DP -> Status Konfirmasi / Menunggu Verifikasi Toko
     └── Jika Wajib DP -> Stepper "Menunggu DP" + QRIS / Salin Rekening + Tombol Kirim Bukti WA
```

### 7.3 Operasional Merchant & Verifikasi DP
```text
Login (/auth/login) -> Dashboard (/app/dashboard)
  -> Buka Daftar Booking (/app/bookings) [Baris "Menunggu DP" ter-highlight]
  -> Buka Detail Booking (/app/bookings/{id})
     ├── Jika DP Transfer Manual -> Cek Mutasi -> Klik "Tandai DP Lunas" (otomatis confirm jika pending)
     ├── Jika DP QRIS -> Polling / Worker otomatis menandai DP Lunas & Confirm
     └── Klik Template WhatsApp Sesuai Kondisi (Pengingat DP / Tiket Resmi + Maps / Terima Kasih)
  -> Pelanggan Hadir -> Klik "Tandai Selesai" -> Omset Dashboard Ter-update
```

---

## 8. Kebutuhan Fungsional Detail

### 8.1 Autentikasi & Keamanan Sesi
- Registrasi owner, login, logout.
- Hashing password menggunakan **Argon2id** (standar aman Rust).
- Regenerasi session ID setiap login berhasil; invalidasi penuh saat logout.
- Akun dengan `is_active = false` ditolak saat login.
- Token CSRF pada semua form `POST/PUT/PATCH/DELETE`.
- **Rate Limiting:**
  - `POST /auth/login`: maks 5 percobaan/menit per IP.
  - `POST /b/{slug}/book`: maks 6 permintaan/menit per IP.
  - `POST /b/{slug}/review`: maks 15 permintaan/menit per IP.

### 8.2 Pengaturan Bisnis & Kebijakan DP
- Field: `name`, `slug` (kebab-case unik), `phone`, `address`, `google_maps_url`, `timezone`, `booking_interval` (> 0, default 30 menit), `is_active`.
- Field DP: `require_dp` (bool), `dp_type` (`fixed` | `percentage`), `dp_amount` (`NUMERIC(12,2) >= 0`; jika persentase harus `<= 100`), `payment_instructions` (teks rekening/e-wallet).

### 8.3 Validasi Input Publik & Snapshot Data
- Nama pelanggan: wajib, hanya huruf, spasi, apostrof/titik wajar (mencegah injeksi HTML/XSS).
- Nomor WhatsApp: wajib, format Indonesia valid (`^(\+?62|08)[0-9]{8,13}$`).
- Saat booking dibuat, sistem menyimpan **snapshot** `service_name_snapshot`, `duration_minutes_snapshot`, `price_snapshot`, serta `dp_amount_required` dan `dp_status` agar perubahan tarif di masa depan tidak merusak histori booking lama.

### 8.4 Format Kode Referensi Booking
- Unik secara global: format `BK-YYYYMMDD-XXXXXX` atau `BK-XXXXXXXX` (alfanumerik kapital acak kriptografis).
- Aman tampil di URL publik, tetapi tidak pernah dijadikan satu-satunya mekanisme otorisasi admin.

---

## 9. Persyaratan Multi-Tenant (Non-Negotiable)

- Satu database PostgreSQL (`temubook_rust`), skema terisolasi berdasarkan kolom `business_id`.
- **Aturan Emas:** Pengguna yang login pada Bisnis A **tidak boleh pernah** bisa membaca, mengubah, atau menghapus resource milik Bisnis B.
- Nilai `business_id` pada rute `/app/*` wajib diekstrak dari server-side session extractor (`TenantContext`), **bukan** dari payload form, query string, atau JSON body.
- Pada rute publik `/b/{slug}/*`, seluruh `service_id` dan `staff_id` yang dikirim browser wajib diverifikasi kepemilikannya terhadap bisnis dari `{slug}` tersebut.

---

## 10. Kriteria Penerimaan Migrasi (Acceptance Criteria)

Migrasi ke **Laravel Rust** dinyatakan **Selesai & Setara Produksi (Feature Parity)** apabila seluruh poin berikut tercapai dan lolos uji otomatis (`#[laravel::test]`) maupun uji browser E2E:

1. Owner dapat mendaftar, login, onboarding bisnis, dan logout dengan aman.
2. Owner dapat mengelola layanan, staf, spesialisasi (hanya layanan aktif), jadwal mingguan, dan *blocked times*.
3. Owner dapat mengaktifkan kebijakan DP (Nominal tetap & Persentase) dan instruksi rekening.
4. Halaman publik `/b/{slug}` dapat diakses tanpa login, responsif di mobile (`360px–430px`), dan menampilkan slot valid sesuai timezone.
5. Dua request booking konkuren pada slot & staf yang sama dijamin hanya meloloskan 1 transaksi lewat PostgreSQL `FOR UPDATE` locking.
6. Tiket konfirmasi menampilkan Stepper 3 tahap, rincian transparan `Pelunasan di Lokasi`, dan tombol `Salin Rekening`.
7. Dashboard & detail booking mendukung verifikasi DP lunas, pergantian status (`pending` &rarr; `confirmed` &rarr; `completed`/`cancelled`/`no_show`), serta tombol WhatsApp multi-kondisi.
8. Rate limiter memblokir spam request dengan HTTP `429` / pesan error ramah Bahasa Indonesia.
9. Semua test isolasi lintas tenant (`Business A` vs `Business B`) dan kontrol akses `staff` vs `owner` lulus 100%.
10. Background worker / queue payment & auto-expire berjalan stabil di dalam runtime Tokio tanpa memory leak.

---

## 11. Roadmap Pasca-Migrasi (V2.1+)

- **Auto-Reminder WhatsApp H-1 & H-2 Jam** menggunakan Laravel Rust Scheduler + Queue Job.
- **Tampilan Kalender Timeline / Grid Harian per Staf** untuk operasional kasir cepat.
- **Ekspor Laporan Keuangan & Komisi Staf** (CSV / Excel / PDF).
- **Reschedule & Pembatalan Mandiri** oleh pelanggan via link bertoken aman.
