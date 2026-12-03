# Database Schema Specification
## PostgreSQL 18 + SQLx — TemuBook (Laravel Rust Edition)

**Database Engine:** PostgreSQL 18  
**Default Schema:** `public`  
**Local Dev Database:** `temubook_rust` (terpisah dari `saas_umkm` milik versi CI4 agar bisa dibandingkan side-by-side)  

---

## 1. Prinsip Desain Skema Database

1. **Migrasi Terkelola:** Seluruh perubahan skema wajib melalui SQL migrations (`migrations/*.sql`) yang kompatibel dengan SQLx / `laravel migrate`.
2. **Multi-Tenancy Ketat (`business_id`):** Semua tabel operasional bisnis menyimpan `business_id` beserta foreign key & index komposit yang diawali `business_id`.
3. **Presisi Finansial:** Nilai uang wajib menggunakan tipe PostgreSQL `NUMERIC(12,2)` (atau `BIGINT` satuan Rupiah bulat untuk alokasi mutasi payment), **dilarang keras** menggunakan `FLOAT`/`DOUBLE`. Di Rust dipetakan ke `rust_decimal::Decimal` atau `i64`.
4. **Timezone-Aware Timestamps:** Seluruh waktu jadwal janji temu, *blocked times*, dan kedaluwarsa pembayaran wajib menggunakan `TIMESTAMPTZ` (di Rust: `chrono::DateTime<chrono::Utc>`).
5. **Conservative Deletion:** Data bisnis yang sudah terikat ke riwayat booking (`services`, `staff`, `customers`, `businesses`) menggunakan soft deactivation (`is_active = false`) dan `ON DELETE RESTRICT`.

---

## 2. Pemetaan Tipe PostgreSQL &rarr; Rust (SQLx)

| Tipe PostgreSQL | Tipe Rust (SQLx) | Penggunaan |
| :--- | :--- | :--- |
| `BIGINT` / `BIGSERIAL` | `i64` | Primary Key (`id`) & Foreign Key domain booking. |
| `UUID` | `uuid::Uuid` | Primary Key domain pembayaran (`merchants`, `payments`, `webhooks`). |
| `INTEGER` / `SMALLINT` | `i32` / `i16` | `duration_minutes`, `day_of_week`, `booking_interval`, `attempts`. |
| `NUMERIC(12,2)` | `rust_decimal::Decimal` | `price`, `dp_amount`, `price_snapshot`, `dp_amount_required`. |
| `BOOLEAN` | `bool` | `is_active`, `require_dp`. |
| `TIMESTAMPTZ` | `chrono::DateTime<chrono::Utc>` | `start_at`, `end_at`, `expires_at`, `paid_at`, `last_login_at`. |
| `TIME` | `chrono::NaiveTime` | `start_time`, `end_time` pada `staff_schedules`. |
| `JSONB` | `serde_json::Value` | `raw_data` mutasi provider, `payload` webhook. |
| Custom PostgreSQL `ENUM` | Rust `#[derive(sqlx::Type)]` Enum | `merchant_status`, `payment_status`, `transaction_status`. |

---

## 3. Entity Relationship Overview

```text
users <--------> businesses (owner_user_id / business_id)
                     |
                     +----< services
                     |
                     +----< staff ----< staff_schedules
                     |        |
                     |        +----< staff_services >---- services
                     |        |
                     |        +----< blocked_times
                     |
                     +----< customers
                     |
                     +----< bookings >---- customers / services / staff
                     |         |
                     |         +---- (optional link via payment_id) ----> payments
                     |
                     +---- (1:1 / 1:N) merchants ----< merchant_qris
                                              |
                                              +----< payments ----< webhooks
                                              +----< payment_transactions
                                              +----< provider_configs / credentials
```

---

## 4. Skema Domain Inti (Booking & Tenant Management)

### 4.1 `businesses`
Menyimpan profil tenant/bisnis dan kebijakan DP.

| Kolom | Tipe | Null | Constraint / Default / Catatan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGSERIAL` | no | `PRIMARY KEY` |
| `owner_user_id` | `BIGINT` | yes | FK &rarr; `users.id` (ditambahkan via FK lanjutan untuk menghindari circular dependency) |
| `name` | `VARCHAR(150)` | no | Nama bisnis |
| `slug` | `VARCHAR(160)` | no | `UNIQUE`, huruf kecil kebab-case |
| `description` | `TEXT` | yes | Deskripsi singkat |
| `email` | `VARCHAR(150)` | yes | |
| `phone` | `VARCHAR(30)` | yes | Nomor WhatsApp toko |
| `address` | `TEXT` | yes | Alamat fisik |
| `google_maps_url` | `TEXT` | yes | Link titik lokasi Google Maps |
| `timezone` | `VARCHAR(64)` | no | Default `'Asia/Jakarta'`; CHECK `IN ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura')` |
| `booking_interval` | `INTEGER` | no | Default `30`; CHECK `> 0` |
| `is_active` | `BOOLEAN` | no | Default `TRUE` |
| `require_dp` | `BOOLEAN` | no | Default `FALSE` |
| `dp_type` | `VARCHAR(20)` | no | Default `'fixed'`; CHECK `IN ('fixed', 'percentage')` |
| `dp_amount` | `NUMERIC(12,2)` | no | Default `0.00`; CHECK `>= 0` |
| `payment_instructions` | `TEXT` | yes | Nomor rekening bank / e-wallet manual |
| `created_at` | `TIMESTAMPTZ` | no | Default `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | no | Default `NOW()` |

### 4.2 `users`
Menyimpan akun login `owner` dan `staff`.

| Kolom | Tipe | Null | Constraint / Catatan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGSERIAL` | no | `PRIMARY KEY` |
| `business_id` | `BIGINT` | yes | FK &rarr; `businesses.id` (`ON DELETE RESTRICT`) |
| `name` | `VARCHAR(150)` | no | |
| `email` | `VARCHAR(190)` | no | `UNIQUE` (disimpan lowercase) |
| `password_hash` | `VARCHAR(255)` | no | Argon2id hash (never plaintext) |
| `role` | `VARCHAR(30)` | no | CHECK `IN ('owner', 'staff')` |
| `is_active` | `BOOLEAN` | no | Default `TRUE` |
| `last_login_at` | `TIMESTAMPTZ` | yes | |
| `created_at` | `TIMESTAMPTZ` | no | Default `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | no | Default `NOW()` |

### 4.3 `services`
| Kolom | Tipe | Null | Constraint / Catatan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGSERIAL` | no | `PRIMARY KEY` |
| `business_id` | `BIGINT` | no | FK &rarr; `businesses.id` (`ON DELETE RESTRICT`) |
| `name` | `VARCHAR(150)` | no | |
| `description` | `TEXT` | yes | |
| `duration_minutes` | `INTEGER` | no | CHECK `duration_minutes > 0` |
| `price` | `NUMERIC(12,2)` | no | Default `0.00`; CHECK `price >= 0` |
| `is_active` | `BOOLEAN` | no | Default `TRUE` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | no | Default `NOW()` |

Index: `(business_id, is_active)`, `(business_id, name)`.

### 4.4 `staff` & `staff_services`
- **`staff`**: `id (PK)`, `business_id (FK)`, `user_id (BIGINT NULL, UNIQUE partial index WHERE user_id IS NOT NULL)`, `name (VARCHAR 150)`, `email`, `phone`, `is_active (BOOLEAN DEFAULT TRUE)`, `created_at`, `updated_at`.
- **`staff_services`**: `id (PK)`, `business_id (FK)`, `staff_id (FK ON DELETE CASCADE)`, `service_id (FK ON DELETE CASCADE)`, `created_at`. `UNIQUE (staff_id, service_id)`.

### 4.5 `staff_schedules` & `blocked_times`
- **`staff_schedules`**: `id (PK)`, `business_id (FK)`, `staff_id (FK ON DELETE CASCADE)`, `day_of_week (SMALLINT CHECK 0..6, 0=Minggu..6=Sabtu)`, `start_time (TIME)`, `end_time (TIME)`, `is_active (BOOLEAN DEFAULT TRUE)`, `created_at`, `updated_at`. Constraint: `start_time < end_time`.
- **`blocked_times`**: `id (PK)`, `business_id (FK)`, `staff_id (BIGINT NULL FK)`, `start_at (TIMESTAMPTZ)`, `end_at (TIMESTAMPTZ)`, `reason (VARCHAR 255)`, `created_at`, `updated_at`. Constraint: `start_at < end_at`.

### 4.6 `customers`
`id (PK)`, `business_id (FK)`, `name (VARCHAR 150)`, `phone (VARCHAR 30)`, `email (VARCHAR 190 NULL)`, `notes (TEXT NULL)`, `created_at`, `updated_at`.  
Index: `(business_id, phone)`. Pencocokan pelanggan berulang selalu di-scope per `business_id` dan tidak pernah digabung lintas tenant.

### 4.7 `bookings`
| Kolom | Tipe | Null | Constraint / Catatan |
| :--- | :--- | :---: | :--- |
| `id` | `BIGSERIAL` | no | `PRIMARY KEY` |
| `business_id` | `BIGINT` | no | FK &rarr; `businesses.id` (`ON DELETE RESTRICT`) |
| `customer_id` | `BIGINT` | no | FK &rarr; `customers.id` (`ON DELETE RESTRICT`) |
| `service_id` | `BIGINT` | no | FK &rarr; `services.id` (`ON DELETE RESTRICT`) |
| `staff_id` | `BIGINT` | no | FK &rarr; `staff.id` (`ON DELETE RESTRICT`) |
| `booking_reference` | `VARCHAR(40)` | no | `UNIQUE` |
| `start_at` | `TIMESTAMPTZ` | no | CHECK `start_at < end_at` |
| `end_at` | `TIMESTAMPTZ` | no | |
| `status` | `VARCHAR(30)` | no | CHECK `IN ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')` |
| `service_name_snapshot` | `VARCHAR(150)` | no | Menjaga histori jika layanan diubah |
| `duration_minutes_snapshot` | `INTEGER` | no | CHECK `> 0` |
| `price_snapshot` | `NUMERIC(12,2)` | no | CHECK `>= 0` |
| `dp_amount_required` | `NUMERIC(12,2)` | no | Default `0.00` |
| `dp_status` | `VARCHAR(20)` | no | Default `'unpaid'`; CHECK `IN ('unpaid', 'paid', 'waived')` |
| `payment_id` | `VARCHAR(64)` | yes | UUID pembayaran tertaut |
| `payment_reference` | `VARCHAR(100)` | yes | Referensi eksternal / internal |
| `payment_status` | `VARCHAR(30)` | yes | Default `'PENDING'` |
| `payment_qris_payload` | `TEXT` | yes | Payload string QRIS dinamis / statis |
| `paid_at` | `TIMESTAMPTZ` | yes | Waktu verifikasi lunas |
| `customer_notes` | `TEXT` | yes | Catatan dari pelanggan |
| `internal_notes` | `TEXT` | yes | Catatan internal staf/owner (tidak diekspos publik) |
| `source` | `VARCHAR(30)` | no | Default `'public'` (`'public'` \| `'manual'`) |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | no | Default `NOW()` |

Index kunci: `(business_id, start_at)`, `(business_id, staff_id, start_at)`, `(business_id, status, start_at)`, `(payment_id)`.

### 4.8 `processed_webhook_events`
Menjamin *idempotency* pemrosesan event pembayaran agar status booking tidak diproses ganda:
- `id (BIGSERIAL PK)`, `event_id (VARCHAR 100 UNIQUE)`, `event_type (VARCHAR 50)`, `payload_hash (VARCHAR 64)`, `status (VARCHAR 30)`, `received_at`, `processed_at`, `created_at`.

---

## 5. Skema Domain Pembayaran & Rekonsiliasi QRIS (Unified Payment Tables)

Seluruh tabel dari `payment-service/database/migrations/001..009` digabungkan ke database `temubook_rust` (dapat ditautkan via `merchants.business_id` opsional):

1. **PostgreSQL Enums:**
   - `merchant_status`: `'ACTIVE' | 'INACTIVE' | 'SUSPENDED'`
   - `payment_status`: `'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED'`
   - `transaction_status`: `'UNMATCHED' | 'MATCHED' | 'IGNORED'`
2. **`merchants`**: `id (UUID PK)`, `business_id (BIGINT NULL FK -> businesses.id)`, `name`, `provider`, `status (merchant_status)`, `collection_mode`, `created_at`, `updated_at`.
3. **`merchant_qris`**: `id (UUID PK)`, `merchant_id (UUID FK)`, `static_qris (TEXT)`, `is_active (BOOLEAN)`, `UNIQUE (merchant_id, is_active)`.
4. **`payments`**: `id (UUID PK)`, `merchant_id (UUID FK)`, `order_id (VARCHAR 150)`, `base_amount (BIGINT > 0)`, `unique_amount (BIGINT > 0)`, `status (payment_status)`, `qr_payload (TEXT)`, `idempotency_key`, `expires_at (TIMESTAMPTZ)`, `paid_at (TIMESTAMPTZ)`, `created_at`, `updated_at`.
5. **`payment_transactions`**: `id (UUID PK)`, `merchant_id (UUID FK)`, `payment_id (UUID NULL FK)`, `provider`, `provider_transaction_id`, `amount (BIGINT > 0)`, `transaction_time (TIMESTAMPTZ)`, `status (transaction_status)`, `raw_data (JSONB)`.
6. **`webhooks` & `merchant_webhooks`**: Antrean & riwayat pengiriman webhook internal/eksternal (`event`, `endpoint`, `payload JSONB`, `attempts`, `delivered_at`).
7. **`provider_configs` & `provider_credentials`**: Konfigurasi provider terenkripsi (DANA SNAP RSA key/client ID, GoPay feed opt-in) dan status kesehatan/backoff.
8. **`worker_heartbeats` & `audit_logs`**: Telemetry worker dan jejak audit aksi sensitif (rekonsiliasi manual, perubahan API key, konfirmasi DP).

---

## 6. Aturan Konkurensi & Pessimistic Locking

### Aturan Overlap Jadwal
Dua interval booking bentrok apabila:
```sql
existing.start_at < requested_end_at
AND existing.end_at > requested_start_at
```
Status booking yang **memblokir slot baru**: `pending`, `confirmed`, `completed`, `no_show`. Status `cancelled` **tidak memblokir** slot.

### Strategi Transaksi Anti Double-Booking di SQLx (Rust)
Saat `BookingService::create_booking` berjalan:
1. Mulai transaksi PostgreSQL (`let mut tx = pool.begin().await?;`).
2. Kunci baris `staff` (atau lock advisory per `(business_id, staff_id)`) dengan `SELECT id FROM staff WHERE id = $1 AND business_id = $2 FOR UPDATE` agar dua request paralel untuk staf yang sama **antri secara serial**.
3. Di dalam transaksi yang sama, re-validasi `staff_schedules`, `blocked_times`, dan query overlap `bookings`.
4. Jika ada konflik &rarr; rollback otomatis dan kembalikan error ramah (`SlotConflict`).
5. Jika aman &rarr; insert `customers` (find-or-create dalam `business_id`), insert `bookings`, commit transaksi (`tx.commit().await?;`).
