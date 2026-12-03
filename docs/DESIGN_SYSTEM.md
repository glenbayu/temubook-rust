# Design System
## TemuBook — Inertia v3 + React 19 + TypeScript + Tailwind CSS v4

---

## 1. Arah Desain & Identitas Brand

- **Nama Brand:** **TemuBook** (*"Kelola reservasi & jadwal staf lebih rapi"*)
- **Karakter Produk:** Modern, bersih (*clean*), terpercaya, operasional cepat, mobile-first, dan netral untuk berbagai niche UMKM (Barbershop, Salon, Studio Foto, Kursus, Klinik Non-Klinis, Konsultan, Lapangan Olahraga).
- **Stack Frontend:** **Inertia v3 + React 19 + TypeScript + Tailwind CSS v4 + Vite Plus** (`resources/js/pages/**/*.tsx` & `resources/js/components/**/*.tsx`).

---

## 2. Sistem Warna, Tipografi & Ikon

### Palet Warna Utama
- **Primary Brand:** Indigo (`#3525cd` / `indigo-600`, hover `indigo-700`, soft background `#eff4ff` / `indigo-50`).
- **Neutral Surface & Teks:** Latar kanvas `#fafbfc`, kartu `bg-white` dengan border tipis `border-slate-200/80`, teks utama `slate-900`, teks sekunder `slate-600`/`slate-500`.
- **Semantic Status Badges:**
  - `confirmed` (Terkonfirmasi): Biru (`bg-blue-50 text-blue-700 ring-blue-600/20`)
  - `pending` (Menunggu): Amber (`bg-amber-50 text-amber-700 ring-amber-600/20`)
  - `completed` (Selesai): Emerald (`bg-emerald-50 text-emerald-700 ring-emerald-600/20`)
  - `cancelled` (Dibatalkan): Rose (`bg-rose-50 text-rose-700 ring-rose-600/20`)
  - `no_show` (Tidak Hadir): Slate (`bg-slate-100 text-slate-700 ring-slate-600/20`)

### Tipografi & Ikon
- **Font Utama:** `Plus Jakarta Sans` (untuk heading & body UI Indonesia) + font monospace (`font-mono`) khusus untuk kode referensi booking (`#BK-...`), nominal pembayaran exact, dan nomor rekening.
- **Ikon:** **Material Symbols Outlined** atau **Lucide React** yang konsisten untuk tombol aksi, stepper, dan badge.

---

## 3. Standar UI/UX Hasil Audit E2E (Wajib Dipertahankan Saat Migrasi)

Seluruh penyempurnaan UX yang telah lolos pengujian browser di versi CI4 wajib dipertahankan pada komponen React + Inertia:

### 3.1 Halaman Konfirmasi Pelanggan (`pages/PublicBooking/Confirmation.tsx`)
1. **Visual Stepper Status Reservasi (3 Tahap):**
   - `1. Dipesan` (*Centang Hijau — Data tersimpan*)
   - `2. Menunggu DP / DP Diverifikasi` (*Jam pasir pulse amber atau Centang Hijau*)
   - `3. Jadwal Siap / Tiket Terkunci` (*Gembok abu saat menunggu DP, atau Event Available Indigo saat siap hadir*)
2. **Transparansi Rincian Biaya & DP:**
   - Memisahkan tegas:
     - `Total Biaya Layanan`
     - `Nominal DP Wajib` + Badge Status (`BELUM DIBAYAR` / `✓ LUNAS` / `TIDAK DIBAYAR / BATAL`)
     - `Pelunasan di Lokasi` = `max(0, price_snapshot - dp_amount_required)` disertai catatan edukasi bahwa sisa pelunasan baru dibayar di lokasi setelah DP diverifikasi.
3. **Tombol "Salin Rekening" (One-Click Copy):**
   - Tersedia di kotak **Petunjuk Transfer Bank Manual** dan di **QRIS Card** (untuk nominal unik), dengan state React `copied` selama 2,5 detik (`Tersalin!`).
4. **Tombol WhatsApp Pre-Filled:**
   - Otomatis mengisi pesan WA sesuai kondisi (Kirim Bukti Transfer DP / Hubungi Toko / Konfirmasi Kedatangan).

### 3.2 Pengaturan Bisnis & Toggle DP (`pages/Settings/Business.tsx`)
- Switch toggle wajib DP memiliki atribut aksesibilitas lengkap (`id="require_dp_toggle"`, `htmlFor="require_dp_toggle"`, `role="switch"`, `aria-checked={form.data.require_dp}`).

### 3.3 Form Edit Staf (`pages/Staff/Edit.tsx`)
- Daftar checkbox spesialisasi layanan **hanya menampilkan layanan aktif (`is_active === true`)** atau layanan nonaktif yang sedang tertaut ke staf tersebut, menghindari duplikasi item usang.

### 3.4 Daftar Booking & Detail Booking Merchant (`pages/Bookings/Index.tsx` & `Show.tsx`)
- **Highlight Baris:** Baris tabel reservasi yang statusnya `pending` dan masih menunggu pembayaran DP diberi warna latar amber lembut (`bg-amber-50/30`) serta badge ber-ikon tajam (`⏳ Menunggu DP` / `✓ DP Lunas`).
- **Template WhatsApp Cerdas Multi-Kondisi (`Show.tsx`):**
  - Jika menunggu DP &rarr; Tombol utama amber: **Kirim Pengingat DP via WhatsApp** + opsi sekunder *Kirim Info Tiket Lengkap*.
  - Jika selesai (`completed`) &rarr; Tombol utama indigo: **Kirim Ucapan Terima Kasih**.
  - Jika terkonfirmasi &rarr; Tombol utama emerald: **Kirim Tiket & Info via WhatsApp** (otomatis memuat staf, waktu, link Google Maps, dan URL tiket digital).
  - Selalu sediakan link cepat **Buka Chat Bebas WhatsApp**.

### 3.5 Penyederhanaan Pengaturan Pembayaran untuk UMKM
- Dibandingkan 4 halaman teknis terpisah (API Keys, Webhooks, Providers, QRIS), pada versi Laravel Rust menu **Metode Pembayaran Toko** disederhanakan untuk owner awam teknis dengan mode tab jelas:
  1. **Transfer Bank Manual** (Default paling mudah untuk UMKM).
  2. **QRIS Toko** (Upload Static QRIS / Hubungkan Acquirer DANA).
  *(Menu teknis developer seperti API Keys & Webhook log ditempatkan di sub-tab "Pengaturan Lanjutan / Developer".)*

---

## 4. Panduan Konversi Cepat: PHP CI4 View &rarr; Inertia React TSX

| Pola di CodeIgniter 4 (PHP + Alpine) | Pola di Laravel Rust (Inertia v3 + React 19 TSX) | Catatan |
| :--- | :--- | :--- |
| `<?= $this->extend('layouts/owner') ?>` | `<OwnerLayout title="...">...</OwnerLayout>` | Layout React wrapper + shared props dari `HandleInertiaRequests`. |
| `<?= esc($booking['customer_name']) ?>` | `{booking.customer_name}` | React otomatis escape string JSX; terhindar dari XSS. |
| `<form method="post">` + `csrf_field()` | Inertia `<Form>` atau `useForm(...)` | Token CSRF & validation errors ditangani otomatis oleh Inertia v3. |
| `x-data="{ open: false }"` (Alpine.js) | `const [open, setOpen] = useState(false)` | Interaktivitas lokal dikelola oleh React state & hooks. |
| `fetch('/b/slug/availability?...')` | `router.reload({ only: ['slots'] })` atau `fetch(...)` | Manfaatkan Inertia partial reload untuk sinkronisasi jadwal real-time. |
| `number_format($val, 0, ',', '.')` | Helper TypeScript `formatRupiah(val)` | Buat utility di `resources/js/lib/format.ts` agar konsisten di seluruh page. |
| Tailwind CSS class di PHP View | Class Tailwind CSS v4 sama persis di `className="..."` | Hampir 100% styling utility class dapat dipakai ulang langsung. |
