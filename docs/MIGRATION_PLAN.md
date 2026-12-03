# Migration Implementation Plan
## TemuBook — Migrasi Bertahap dari CI4 + Node.js ke Laravel for Rust (`0.1.x`)

**Strategi Migrasi:** *Side-by-Side Strangler Pattern*  
Proyek lama (`C:\laragon\www\booking-saas\`) **tetap dipertahankan dan tidak dihapus** selama proses migrasi hingga seluruh fase pada `C:\laragon\www\temubook-rust\` lulus uji kesetaraan fitur (*feature parity*) dan E2E browser testing.

---

## ⚠️ Mitigasi Risiko Status Public Beta (`0.1.x`)

Karena Laravel for Rust masih berada pada rilis *public beta* (`0.1.x`), seluruh implementasi wajib menerapkan pengaman berikut:
1. **Pin Toolchain & Dependencies:** Selalu simpan `rust-toolchain.toml` / `rust-version = "1.99"` dan commit `Cargo.lock` + `package-lock.json` ke Git agar build tetap deterministik.
2. **Isolasi Logika Domain:** Taruh logika bisnis inti (kalkulasi slot, DP, parsing QRIS, kriptografi SNAP) di fungsi-fungsi kohesif dalam `src/services/` agar mudah dipelihara saat ada pembaruan API menuju `1.0`.
3. **Database Terpisah Selama Development:** Gunakan database `temubook_rust` (jangan menyentuh `saas_umkm` milik CI4 sebelum tahap cutover).

---

## 📋 Tahapan Migrasi (Phase 0 – Phase 6)

### Phase 0: Environment Setup, Scaffold & Dokumentasi
- [x] Pasang & verifikasi seluruh prasyarat sesuai [`ENVIRONMENT_CHECKLIST.md`](file:///c:/laragon/www/temubook-rust/docs/ENVIRONMENT_CHECKLIST.md) (MSVC C++ Build Tools `link.exe`, Windows 11 SDK, Rust `1.100.1`, Cargo `1.100.1`, Laravel CLI `0.4.0`, PostgreSQL `18.6`, Node `v24.14.0`).
- [x] Scaffold project resmi `laravel/rust v0.1.3` ke `C:\laragon\www\temubook-rust\` dan rename package `Cargo.toml` menjadi `temubook-rust`.
- [x] Pindahkan seluruh dokumen blueprint ke `C:\laragon\www\temubook-rust\docs\`, selaraskan dengan arsitektur resmi Inertia v3 + React 19 + TypeScript + Tailwind v4, dan gabungkan aturan TemuBook ke `AGENTS.md`.
- [ ] *(Langkah User)* Buat database PostgreSQL `temubook_rust`, salin `.env.example` &rarr; `.env`, isi kredensial DB + generate `APP_KEY`, dan jalankan `npm install`.
- [ ] **Verifikasi:** `cargo check` lolos tanpa error dan `laravel dev` / `npm run dev` menyala normal.

---

### Phase 1: Database Migrations, Seeders, Auth & Multi-Tenant Core
- [ ] Buat Rust migrations (`database/migrations/*.rs`) untuk seluruh tabel core (`businesses`, `users`, `services`, `staff`, `staff_services`, `staff_schedules`, `blocked_times`, `customers`, `bookings`, `processed_webhook_events`) lengkap dengan check constraints & indexes.
- [ ] Buat `DevelopmentSeeder` (3 tenant dummy: *Barbershop Alpha*, *Salon Beta Beauty*, *Studio Gamma Creative* + owner, staff login, services, dan jadwal mingguan).
- [ ] Implementasikan Autentikasi (`/auth/register`, `/auth/login`, `/auth/logout` + regenerasi session ID) dan Inertia Auth pages (`resources/js/pages/Auth/`).
- [ ] Implementasikan `HandleInertiaRequests` shared props, `TenantContext` / `#[policy]` guards (`OwnerOnly`, granular Staff), `PreventRequestForgery` (CSRF), Security Headers, dan Rate Limiting (`POST /auth/login` 5/mnt).
- [ ] Implementasikan Business Onboarding (`/app/onboarding`).
- [ ] **Verifikasi (`#[laravel::test]`):** Registrasi, login, logout, akun nonaktif ditolak, rate limiter login aktif, dan akses `/app/*` tanpa sesi redirect ke `/auth/login`.

---

### Phase 2: Master Data Management (Business, Services, Staff, Schedules)
- [ ] Migrasi halaman Landing Page (`resources/js/pages/Home.tsx`) beserta interactive industry switcher & FAQ accordion.
- [ ] Implementasikan `business_settings` service & handler `/app/settings/business` + `pages/Settings/Business.tsx`:
  - Profil toko, slug unik, Google Maps URL, timezone (`Asia/Jakarta` / `Asia/Makassar` / `Asia/Jayapura`), `booking_interval`.
  - Kebijakan DP (`require_dp`, `dp_type`, `dp_amount`, `payment_instructions`) dengan switch toggle aksesibel (`id`/`htmlFor`/`role="switch"`).
- [ ] Implementasikan Services CRUD (`/app/services/*` + `pages/Services/`): aktivasi/nonaktif layanan tanpa merusak snapshot histori.
- [ ] Implementasikan Staff CRUD, jadwal mingguan (split shift), dan *blocked times* (`/app/staff/*` + `pages/Staff/Edit.tsx`):
  - Filter daftar layanan pada form edit staf agar hanya menampilkan layanan aktif + layanan yang sedang ditugaskan (bebas item duplikat/nonaktif berulang).
- [ ] **Verifikasi (`#[laravel::test]`):** Owner A tidak dapat membaca/mengubah Service atau Staff milik Owner B (`404`); role `staff` ditolak mengakses `/app/services`, `/app/staff`, dan `/app/settings/business` (`403`).

---

### Phase 3: Deterministic Availability Engine & Public Booking Flow
- [ ] Implementasikan `services::availability` di Rust (`chrono` + `chrono-tz`):
  - Hitung kandidat slot berdasarkan `staff_schedules`, `booking_interval`, `duration_minutes`.
  - Kurangi `blocked_times` dan `bookings` aktif (`pending`, `confirmed`, `completed`, `no_show`).
  - Terapkan buffer waktu berjalan untuk booking hari ini (*same-day*).
  - Mendukung pemilihan staf spesifik maupun *"Siapa Saja"* (any available staff).
- [ ] Implementasikan Public Routes `/b/{slug}/*` + Inertia pages (`pages/PublicBooking/`):
  - `GET /b/{slug}`: Halaman profil & pemilih layanan/staf/tanggal.
  - `GET /b/{slug}/availability`: Endpoint JSON slot tersedia.
  - `POST /b/{slug}/review` (RateLimit 15/mnt): Validasi nama & format nomor WA Indonesia (`^(\+?62|08)[0-9]{8,13}$`), tampilkan rincian DP vs pelunasan tanpa menulis ke DB.
  - `POST /b/{slug}/book` (RateLimit 6/mnt): Implementasikan `services::booking::create_booking` dalam transaksi PostgreSQL dengan `SELECT ... FOR UPDATE` locking + kalkulasi `dp_amount_required`.
- [ ] Migrasi halaman Konfirmasi Tiket (`pages/PublicBooking/Confirmation.tsx`) dengan:
  - Stepper Visual 3 Tahap (`1. Dipesan` &rarr; `2. Menunggu DP / DP Diverifikasi` &rarr; `3. Jadwal Siap`).
  - Rincian transparan `Pelunasan di Lokasi` + catatan edukasi.
  - Tombol **Salin Rekening** (one-click clipboard) & tombol WhatsApp pre-filled.
- [ ] **Verifikasi (`#[laravel::test]`):** Test deterministik jadwal, validasi lintas tenant (`service_id`/`staff_id` toko lain ditolak), dan `tokio::join!` concurrency test (2 booking paralel di slot yang sama &rarr; tepat 1 sukses, 1 ditolak).

---

### Phase 4: Owner & Staff Operational Dashboard
- [ ] Implementasikan Dashboard (`/app/dashboard` + `pages/Dashboard/Index.tsx`): metrik hari ini, minggu ini, menunggu, selesai, estimasi omset (`rust_decimal::Decimal`), dan daftar janji temu mendatang dengan aksi cepat.
- [ ] Implementasikan Manajemen Booking (`/app/bookings/*` + `pages/Bookings/{Index,New,Show}.tsx`):
  - Filter berdasarkan rentang tanggal, staf, status, dan pencarian referensi/nama/WA.
  - Highlight baris `Menunggu DP` (`bg-amber-50/30`) & badge DP ber-ikon tajam.
  - Buat booking manual (`source = 'manual'`).
  - Update status booking, catatan internal, dan status DP (`Tandai DP Lunas` yang otomatis mengonfirmasi booking pending).
  - Implementasikan **Template WhatsApp Cerdas Multi-Kondisi** pada detail booking (Pengingat DP, Tiket Resmi + Maps, Ucapan Terima Kasih, Chat Bebas).
- [ ] Terapkan granular policy pada `staff`: staf hanya melihat & memproses booking yang ditugaskan padanya (`staff_id == staff.id`).
- [ ] **Verifikasi (`#[laravel::test]`):** Isolasi metrik dashboard antar tenant, staf A ditolak membuka detail booking staf B, dan tombol aksi DP lunas mengubah status dengan benar.

---

### Phase 5: Unified Payment Engine & Background Workers (Pengganti Node.js `payment-service`)
- [ ] Tambahkan migrasi Rust untuk tabel pembayaran (`merchants`, `merchant_qris`, `payments`, `payment_transactions`, `webhooks`, `provider_configs`, `provider_credentials`, `worker_heartbeats`, `audit_logs`).
- [ ] Implementasikan `services::payment` & Static QRIS generator:
  - Alokasi nominal unik (`base_amount + offset 1..500`) tanpa tabrakan pada pembayaran `PENDING`.
  - Generate QRIS string payload (CRC16) dan endpoint polling `/b/{slug}/payment-status/{reference}`.
- [ ] Implementasikan Provider Adapters & Guardrails:
  - `DanaSnapProvider` (`OFFICIAL_PARTNER_API`, RSA-SHA256 asymmetric signature + callback handler).
  - `GopayFeedProvider` (`PRIVATE_WEB_DASHBOARD_API`, wajib terblokir di `APP_ENV=production` kecuali `ALLOW_UNOFFICIAL_PROVIDER_IN_PRODUCTION=true`).
- [ ] Implementasikan Background Workers menggunakan **Laravel Rust Queues / Scheduler / Durable Workflows** (`src/jobs/`):
  - Job polling transaksi mutasi & rekonsiliasi otomatis ke `bookings.dp_status = 'paid'` + `status = 'confirmed'` secara idempoten (`processed_webhook_events`).
  - Job auto-expire pembayaran kedaluwarsa yang melepaskan slot booking kembali.
  - Exponential backoff / cooldown 15 menit saat `AUTH_EXPIRED`.
- [ ] Bangun UI **Metode Pembayaran Toko** (`/app/payments` + `pages/Payments/`) yang ramah UMKM (Tab Transfer Manual & QRIS di depan, opsi teknis API Key/Webhook di sub-tab Lanjutan).
- [ ] **Verifikasi (`#[laravel::test]`):** Test alokasi nominal unik, rekonsiliasi idempoten, guard policy production provider non-resmi, dan auto-expire.

---

### Phase 6: Final QA, Data Migration & Cutover
- [ ] Jalankan seluruh test suite (`cargo test`), `cargo clippy --all-targets`, `npm run types:check`, dan `npm run build`.
- [ ] Jalankan Browser Agent E2E Audit penuh terhadap aplikasi Laravel Rust (`http://localhost:8000`), pastikan seluruh alur pelanggan, owner, staf, DP, QRIS, dan rate limiting lulus 100%.
- [ ] Siapkan script migrasi data (`pg_dump` / ETL SQL) dari database lama `saas_umkm` + `payment_service` ke skema terpadu `temubook_rust` jika sudah ada data merchant uji.
- [ ] Konfigurasi reverse proxy / Laravel Cloud deployment dan OpenTelemetry endpoint.
- [ ] Setelah stabil di staging/pilot, arsipkan proyek lama `booking-saas` ke tag Git historis.
