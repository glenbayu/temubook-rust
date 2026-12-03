# Architecture Blueprint
## TemuBook — Unified Modular Monolith (Laravel for Rust `0.1.x`)

**Framework:** Laravel for Rust (`laravel-rust 0.1.x` — Tokio + Axum + SQLx)  
**Database:** PostgreSQL 18 (`temubook_rust`)  
**Frontend:** Inertia v3 + React 19 + TypeScript + Tailwind CSS v4 + Vite Plus (`resources/js/pages/`)  

---

## 1. Tujuan Arsitektur

Menggabungkan dua service pada arsitektur lama (`booking-app` CodeIgniter 4 + `payment-service` Node.js/Express) menjadi **satu Unified Modular Monolith berbasis Laravel for Rust** yang:
1. Memberikan performa tinggi dan penggunaan memori minimal via native compiled Rust binary di atas **Tokio + Axum**.
2. Mempertahankan isolasi tenant `business_id` yang ketat menggunakan *compile-time type safety*, `Valid<T>`, middleware tenant, dan `#[policy]` otorisasi bawaan Laravel Rust.
3. Menghapus kebutuhan menjalankan dua server & dua runtime terpisah (PHP + Node.js) untuk background worker QRIS/rekonsiliasi, karena **Laravel Rust Queues, Scheduler, dan Durable Workflows** berjalan langsung di runtime Tokio yang sama.
4. Menggunakan stack frontend resmi bawaan `laravel/rust v0.1.3`: **Inertia v3 + React 19 + TypeScript + Tailwind CSS v4 + Vite Plus** (tanpa REST/GraphQL boilerplate terpisah).
5. Menyediakan *end-to-end observability* bawaan via **OpenTelemetry** (`OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`).

---

## 2. Diagram Alur Arsitektur Sistem

```mermaid
flowchart TB
    Client["Browser / Mobile Pelanggan & Owner<br/>(Inertia v3 + React 19 + Tailwind v4)"] --> Edge["Laravel dev / Reverse Proxy / Laravel Cloud"]
    Edge --> MW["Web Middleware Pipeline<br/>(HandleInertiaRequests, CSRF, Session, RateLimiter, TenantAuth)"]

    subgraph LaravelRust["TemuBook Unified App (src/app.rs — Tokio + Axum)"]
        MW --> PubRoutes["Public Routes (/b/:slug/*)"]
        MW --> AuthRoutes["Auth Routes (/auth/*)"]
        MW --> AppRoutes["Protected Routes (/app/*)<br/>+ Auth + TenantContext + OwnerPolicy"]

        PubRoutes --> Handlers["Resource Handlers (src/http/handlers/)<br/>+ Valid<T> / Query<T>"]
        AuthRoutes --> Handlers
        AppRoutes --> Handlers

        Handlers --> Services["Domain Services (src/services/)<br/>(Availability, Booking, BusinessSettings, Payment, Reconciliation)"]
        Handlers --> Models["Models, Factories & Policies (src/models/)"]
        Services --> Models

        subgraph Workers["Background Runtime (Queues, Scheduler & Durable Workflows)"]
            Q1["QRIS Mutation Polling Job"]
            Q2["Payment Auto-Expire & Slot Release"]
            Q3["Outbound Webhook / WA Notification Hook"]
        end

        Services --> Workers
        Workers --> Models
    end

    Models --> PG[("PostgreSQL 18<br/>(temubook_rust)")]
    Q1 --> ExtAPI["External Payment Providers<br/>(DANA SNAP / Static QRIS Feed)"]
```

---

## 3. Pemetaan Komponen (CI4 + Node.js &rarr; Laravel for Rust `0.1.3`)

| Layer / Komponen Lama | Komponen di Laravel Rust `0.1.3` | Tanggung Jawab |
| :--- | :--- | :--- |
| `app/Config/Routes.php` & `Filters.php` | `src/app.rs` & `src/routes/{web,api,channels}.rs` | Konfigurasi `Application::configure()`, rute `/auth/*`, `/app/*`, `/b/:slug/*`, dan middleware pipeline. |
| `AuthFilter`, `TenantFilter`, `OwnerOnlyFilter`, `RateLimitFilter` | `src/http/middleware/` + `#[policy]` pada `src/models/` | Session auth, resolusi `business_id` dari user terautentikasi (anti-IDOR), proteksi role `owner` vs `staff`, dan rate limiter. |
| `Controllers/` (CI4) | `src/http/handlers/` (Resource-oriented: `index`, `show`, `create`, `store`, `edit`, `update`, `destroy`) | Validasi input via `Valid<T>` / `Query<T>`, panggil Service/Model, kembalikan `inertia::render(...)`, redirect, atau JSON. |
| `Services/` (CI4 & Node.js) | `src/services/` (`availability.rs`, `booking.rs`, `business_settings.rs`, `payment.rs`, `reconciliation.rs`) | Logika domain kohesif: slot deterministik, kalkulasi DP, transaksi `FOR UPDATE`, alokasi nominal unik QRIS. |
| `Models/` (CI4) | `src/models/` (Model + Factory + Policy dalam satu file per domain) | Query bertipe aman, relasi tenant-scoped, dan policy otorisasi `#[policy]`. |
| `app/Database/Migrations/` & `payment-service/database/` | `database/migrations/*.rs` | Migrasi Rust forward-only yang terintegrasi ke `laravel migrate`. |
| `payment-service/src/worker/` | **Laravel Rust Queues, Scheduler & Durable Workflows** (`src/jobs/`, `src/events/`, `src/listeners/`) | Polling mutasi provider, rekonsiliasi otomatis, pembatalan booking/payment kadaluarsa, retry backoff. |
| `app/Views/*.php` (Tailwind + Alpine) | `resources/js/pages/**/*.tsx` (**Inertia v3 + React 19 + TS + Tailwind v4**) | Halaman interaktif modern dengan shared props (`HandleInertiaRequests`), tanpa API terpisah, build via Vite Plus (`vp`). |
| `tests/` (PHPUnit) | `tests/` (**`#[laravel::test]`**) | Feature tests (`app.get`, `app.post`) in-memory dengan `queue::fake` / `mail::fake` serta concurrency tests. |

---

## 4. Tanggung Jawab Tiap Layer (Mengikuti Konvensi Resmi Laravel Rust)

### 4.1 Handlers (`src/http/handlers/`)
Handlers mengikuti konvensi resource-oriented yang ramping:
- Aksi standar CRUD (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`); sub-aksi khusus (misal update status DP atau notes) ditempatkan di modul handler sub-resource yang fokus (misal `booking_dp_status::update`, `booking_status::update`).
- Input divalidasi dengan `Valid<T>` / `Query<T>` + `#[policy]` authorization checks.
- Untuk operasi domain kompleks (slot availability, transaksi booking anti double-booking, alokasi QRIS), handler memanggil fungsi kohesif di `src/services/`.
- **Dilarang:** menaruh kalkulasi jadwal atau multi-step SQL locking langsung di handler atau komponen React.

### 4.2 Domain Services (`src/services/`)
Diadakan khusus untuk logika bisnis lintas-entitas dan berisiko tinggi (hindari membuat wrapper abstrak/repository spekulatif untuk CRUD sederhana — gunakan model Laravel Rust secara langsung):
- `availability.rs`: Hitung slot tersedia deterministik dalam timezone bisnis (`Asia/Jakarta`, `Asia/Makassar`, `Asia/Jayapura`).
- `booking.rs`: Re-validasi slot di server, pembuatan booking dalam transaksi PostgreSQL dengan `SELECT ... FOR UPDATE`, snapshot harga/durasi, kalkulasi DP.
- `business_settings.rs`: Validasi profil toko, slug unik, Google Maps URL, dan kebijakan DP (`require_dp`, `dp_type`, `dp_amount`, `payment_instructions`).
- `payment.rs` & `reconciliation.rs`: Alokasi nominal unik (offset `1..500`), generate QRIS payload, pencocokan mutasi bank/e-wallet, dan pelunasan otomatis DP secara idempoten.

### 4.3 Provider Guardrails & Policy
Mengikuti kebijakan `PROVIDER_STRATEGY.md`:
- `OFFICIAL_PARTNER_API` (**DANA SNAP QRMPM RSA-SHA256**): Layak untuk production setelah sertifikasi kredensial sandbox.
- `STATIC_QRIS_RECONCILIATION`: Core agnostik (mutasi bank, manual record fallback, atau feed yang diizinkan).
- `PRIVATE_WEB_DASHBOARD_API` (**GoPay / GoBiz Feed**): **Nonaktif secara default di `APP_ENV=production`** kecuali `ALLOW_UNOFFICIAL_PROVIDER_IN_PRODUCTION=true` diaktifkan eksplisit.
- Jika provider upstream gangguan atau `AUTH_EXPIRED`, worker menerapkan *exponential backoff* / cooldown 15 menit dan **tidak pernah** membatalkan pembayaran pending atau membuat transaksi palsu.

---

## 5. Struktur Direktori (`C:\laragon\www\temubook-rust\`)

```text
temubook-rust/
├── Cargo.toml                  # Package "temubook-rust", lib "app", laravel-rust 0.1
├── package.json                # Inertia v3, React 19, Tailwind v4, Vite Plus (vp)
├── .env.example
├── AGENTS.md                   # Konvensi resmi Laravel Rust + aturan TemuBook
├── docs/                       # Dokumentasi source-of-truth TemuBook
├── database/
│   ├── migrations/             # Rust forward-only migrations (*.rs)
│   └── seeders/                # DevelopmentSeeder (3 tenant dummy)
├── resources/
│   ├── css/app.css             # Tailwind CSS v4 entry
│   ├── views/app.html          # Root shell HTML Inertia
│   └── js/
│       ├── app.tsx             # Inertia React bootstrap
│       ├── components/         # UI components reusable (Badge, Stepper, Modal, Layout)
│       └── pages/              # Inertia React pages (.tsx)
│           ├── Home.tsx
│           ├── Auth/
│           ├── PublicBooking/
│           ├── Dashboard/
│           ├── Bookings/
│           ├── Services/
│           ├── Staff/
│           ├── Settings/
│           └── Payments/
├── src/
│   ├── main.rs & lib.rs
│   ├── app.rs                  # Application::configure()
│   ├── config/                 # cors.rs, database.rs, services.rs
│   ├── console/                # CLI commands
│   ├── events/ & listeners/
│   ├── jobs/                   # QRIS polling, auto-expire, webhook delivery
│   ├── models/                 # Business, User, Service, Staff, Booking, Payment (+ Factory & Policy)
│   ├── services/               # Availability, Booking, BusinessSettings, Payment, Reconciliation
│   ├── routes/                 # web.rs, api.rs, channels.rs
│   └── http/
│       ├── middleware/         # HandleInertiaRequests, TenantContext, RateLimiter
│       └── handlers/           # Resource & sub-resource handlers
└── tests/                      # Feature & concurrency tests (#[laravel::test])
```
