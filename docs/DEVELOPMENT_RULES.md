# Development Rules & Security Guardrails
## TemuBook — Laravel for Rust (`0.1.x`)

Dokumen ini berisi aturan rekayasa keras (*non-negotiable*) bagi developer dan coding agent selama membangun serta memelihara **TemuBook** pada stack **Laravel for Rust**.

---

## 1. Stack Lock (Dilarang Mengganti Diam-Diam)

- **Bahasa & Toolchain:** Rust `1.99+` (edition 2024).
- **Framework:** Laravel for Rust (`laravel-rust 0.1.x`) di atas **Tokio + Axum + SQLx**.
- **Database:** PostgreSQL 18 (`database-postgres` feature).
- **Frontend:** Inertia v3 + React 19 + TypeScript + Tailwind CSS v4 + Vite Plus (`resources/js/pages/`).
- **Arsitektur:** Unified Modular Monolith + Resource Handlers + Models (`#[policy]`) + Cohesive Domain Services (`src/services/`).
- **Multi-Tenancy:** Single PostgreSQL database, isolasi logis via kolom `business_id`.

---

## 2. Aturan Keselamatan Kode Rust (Rust Safety & Idioms)

1. **Dilarang `.unwrap()` dan `.expect()` pada jalur runtime HTTP / Service / Worker:**
   - Selalu propagasi error menggunakan operator `?` dan error handling framework (`laravel::abort(...)` / `Result<_, Error>`).
   - `.expect()` hanya diizinkan pada inisialisasi test (`#[laravel::test]`) atau saat startup konfigurasi eksplisit.
2. **Keuangan Wajib Presisi (`rust_decimal::Decimal` / `i64`):**
   - **Dilarang keras** menggunakan `f32` atau `f64` untuk harga layanan, DP, pelunasan, omset, maupun nominal QRIS.
   - Gunakan `rust_decimal::Decimal` untuk kolom `NUMERIC(12,2)` dan `i64` untuk nominal integer Rupiah pada tabel `payments`/`payment_transactions`.
3. **Ikuti Konvensi Resmi Laravel Rust (`.agents/skills/`):**
   - Gunakan skill di `.agents/skills/` (`writing-laravel-rust-apps`, `database-and-models`, `validation-and-input`, `auth-and-authorization`, `queues-and-workflows`, `testing-laravel-rust-apps`, `inertia-frontend`) sebelum menulis kode baru agar API sesuai versi `laravel-rust` yang terpasang.
   - Jangan membuat lapisan abstraksi/repository spekulatif jika Model Laravel Rust sudah mencukupi; fokuskan `src/services/` pada logika bisnis sejati (Availability, Booking Transaction, DP Calculation, Payment Reconciliation).

---

## 3. Batasan Layer (Separation of Concerns)

- **Handlers (`src/http/handlers/`):**
  - Ramping dan *resource-oriented* (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`), plus sub-resource modules untuk aksi khusus.
  - Validasi payload lewat `Valid<T>` / `Query<T>` dan cek otorisasi lewat `#[policy]`.
  - Panggil `src/services/` untuk logika bisnis kompleks (penjadwalan & transaksi booking).
- **Domain Services (`src/services/`):**
  - Menampung seluruh aturan domain: resolusi tenant, kalkulasi slot deterministik, pengecekan konflik, locking `FOR UPDATE`, perhitungan DP, dan rekonsiliasi QRIS.
- **Models & Policies (`src/models/`):**
  - Simpan Model, Factory, dan `#[policy]` dalam satu file per entitas domain sesuai konvensi Laravel Rust.
  - Query tenant-owned wajib ter-scope oleh `business_id`.
- **Frontend (`resources/js/pages/`):**
  - Komponen React/TypeScript hanya menampilkan props dari Inertia dan mengirim form tervalidasi; tidak pernah mengambil keputusan otorisasi lintas tenant di browser.

---

## 4. Aturan Isolasi Multi-Tenant (Non-Negotiable)

1. **Rute Terautentikasi (`/app/*`):**
   - Identitas tenant (`business_id`) **wajib** diekstrak server-side dari user/session terautentikasi.
   - **Abaikan/tolak** `business_id` yang dikirim lewat form, query parameter, atau JSON body.
2. **Rute Publik (`/b/{slug}/*`):**
   - Tenant di-resolve dari `{slug}` bisnis yang berstatus `is_active = true`.
   - Setiap `service_id` dan `staff_id` yang dikirim pelanggan wajib diverifikasi berada di bawah `business_id` yang sama dan berstatus aktif.
3. **Akses Lintas Tenant (Anti-IDOR):**
   - Jika pengguna Bisnis A meminta ID resource milik Bisnis B (`/app/bookings/999`), sistem wajib mengembalikan `404 Not Found` (atau `403` sesuai semantik policy) tanpa membocorkan keberadaan data Bisnis B.
4. **Role-Based Access Control (RBAC):**
   - Rute pengaturan bisnis, layanan, manajemen staf, dan konfigurasi pembayaran wajib dibatasi hanya untuk `role == "owner"`.
   - Akun `staff` hanya boleh membaca dan memproses booking dengan `booking.staff_id == staff_profile.id`.

---

## 5. Aturan Keamanan & Privasi

- **Password Hashing:** Gunakan hashing standar bawaan Auth Laravel Rust (Argon2 / Bcrypt terkonfigurasi aman). Jangan pernah menyimpan password plaintext.
- **Sesi & Cookie:**
  - Regenerasi session ID setiap kali login berhasil; invalidasi penuh saat logout.
  - Flag cookie aman (`HttpOnly`, `SameSite=Lax`, dan `Secure` di production).
- **CSRF & Security Headers:**
  - `PreventRequestForgery` (CSRF middleware) aktif pada rute web state-changing.
  - Terapkan header keamanan (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).
- **Rate Limiting:**
  - `POST /auth/login`: maks 5 percobaan/menit per IP.
  - `POST /b/:slug/book`: maks 6 request/menit per IP.
  - `POST /b/:slug/review`: maks 15 request/menit per IP.
- **Sanitasi & XSS:**
  - Jangan gunakan `dangerouslySetInnerHTML` di React untuk data input pelanggan (`customer_name`, `customer_notes`, `internal_notes`, `payment_instructions`).
- **Secrets & Logs:**
  - Jangan pernah commit `.env`, private key RSA DANA, token GoBiz, atau string koneksi database ke Git.
  - Jangan pernah mencetak password, session token, atau API key ke `tracing` logs atau OpenTelemetry spans.

---

## 6. Aturan Integritas Booking & Pembayaran

1. **Booking Creation Transaction:**
   - Wajib membungkus pengecekan konflik jadwal dan penyisipan booking dalam satu transaksi PostgreSQL dengan row locking (`SELECT ... FOR UPDATE`).
   - Waktu selesai (`end_at`) selalu dihitung di server dari `start_at + service.duration_minutes`.
2. **Webhook & Idempotency:**
   - Verifikasi signature HMAC/RSA sebelum memproses webhook pembayaran.
   - Catat `event_id` ke `processed_webhook_events` dalam transaksi yang sama dengan update `bookings.dp_status = 'paid'`.
3. **Production Provider Guardrail:**
   - Provider non-resmi (`PRIVATE_WEB_DASHBOARD_API` & `MOCK`) dilarang aktif di `APP_ENV=production` kecuali opt-in eksplisit `ALLOW_UNOFFICIAL_PROVIDER_IN_PRODUCTION=true`.

---

## 7. Standar Pengujian Wajib

Setiap fase implementasi dianggap selesai **hanya jika** seluruh pemeriksaan berikut lulus:
- `cargo clippy --all-targets`
- `npm run types:check` (TypeScript React tanpa error)
- `cargo test` (`#[laravel::test]`) mencakup:
  - Cross-tenant isolation tests (Owner A ditolak saat mengakses Booking/Service/Staff milik Bisnis B).
  - Role guard tests (Staff ditolak membuka pengaturan owner dan booking staf lain).
  - Deterministic availability tests (split shift, timezone WIT/WITA/WIB, blocked time, buffer jam berjalan hari ini).
  - Concurrency test: dua request booking paralel pada slot & staf yang sama persis &rarr; tepat 1 sukses dan 1 ditolak.
  - DP calculation & status transition tests (`fixed`, `percentage`, `unpaid` -> `paid`).
