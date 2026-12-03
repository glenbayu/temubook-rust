# Checklist Kesiapan Environment PC (Windows) — TemuBook Laravel Rust

**Tanggal Audit:** 3 Desember 2026  
**Target Stack:** Laravel Rust (`0.x` Beta / `1.0`), Rust `1.99+`, Cargo, PostgreSQL 18, Node.js (Vite + Tailwind + Alpine.js)  
**OS Mesin:** Windows (dengan Laragon terpasang)

---

## 1. Hasil Audit Environment PC Saat Ini

Berikut hasil pengecekan langsung terhadap driver, runtime, dan tools pada PC ini:

| Komponen | Status | Detail Hasil Pengecekan | Keterangan |
| :--- | :---: | :--- | :--- |
| **PostgreSQL 18.6** | ✅ **READY** | Terpasang di `C:\Program Files\PostgreSQL\18\bin\psql.exe`. Port `127.0.0.1:5432` aktif (`accepting connections`). | Belum masuk ke global Windows `PATH` (`psql` langsung belum dikenali di terminal). Ada juga folder lama PostgreSQL 9.5. |
| **Node.js & npm** | ✅ **READY** | Node `v24.14.0` (`C:\Program Files\nodejs\node.exe`) & `npm.ps1` terpasang. | Siap untuk build aset Vite, Tailwind CSS, dan Alpine.js. |
| **Git** | ✅ **READY** | `git version 2.37.3.windows.1` (`C:\laragon\bin\git\bin\git.exe`). | Siap untuk manajemen branch & repository. |
| **winget** | ✅ **READY** | Terpasang (`...\WindowsApps\winget.exe`). | Bisa dipakai untuk install package secara cepat via PowerShell. |
| **PHP & Composer** | ✅ **READY** | PHP `8.5.12` (PATH), PHP `8.2.0` (Laragon), `composer.bat`. | Tetap dipertahankan untuk proyek CI4 yang sedang berjalan (`booking-app`). |
| **Visual Studio C++ Build Tools (MSVC)** | ❌ **MISSING** | `vswhere.exe` tidak ditemukan. | **Wajib di Windows** agar Rust punya MSVC linker (`link.exe`) untuk compile binary. |
| **Rust, Cargo & Rustup** | ❌ **MISSING** | `rustc`, `cargo`, `rustup` tidak ditemukan (`%USERPROFILE%\.cargo\bin` belum ada). | **Wajib.** Laravel Rust mensyaratkan **Rust 1.99 atau lebih baru**. |
| **Laravel CLI (`laravel`)** | ❌ **MISSING** | Command `laravel` tidak ditemukan di PATH. | **Wajib** untuk menjalankan `laravel new --rust`, `laravel migrate`, dan `laravel dev`. |
| **Laravel Herd** | ⚪ **OPTIONAL** | Tidak terpasang. | Opsional jika ingin domain `.test` otomatis untuk Rust; tanpa Herd bisa tetap pakai `laravel dev` di `http://127.0.0.1:8000`. |
| **Docker** | ⚪ **OPTIONAL** | Tidak terpasang. | Opsional untuk development lokal, sangat disarankan saat tahap deployment production. |

---

## 2. Urutan Instalasi Wajib (Windows PowerShell)

Jalankan langkah-langkah berikut **secara berurutan** agar tidak terjadi error linker saat instalasi Rust atau kompilasi pertama.

### Langkah 1: Install Microsoft C++ Build Tools (MSVC)
Rust di Windows membutuhkan linker MSVC (`link.exe`) dan Windows SDK.

Via `winget` (atau download installer resmi Visual Studio Build Tools):
```powershell
winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```
> **Catatan:** Pastikan workload **"Desktop development with C++"** (MSVC v143+ build tools & Windows 10/11 SDK) tercentang jika menggunakan GUI installer. Setelah selesai, **restart terminal PowerShell**.

---

### Langkah 2: Install Rustup, Cargo & Toolchain Rust 1.99+
```powershell
winget install Rustlang.Rustup
```
Setelah instalasi selesai, **tutup dan buka ulang PowerShell** agar `%USERPROFILE%\.cargo\bin` masuk ke `PATH`, lalu set toolchain stable:
```powershell
rustup default stable
rustup update stable
rustc --version
cargo --version
```
Pastikan output `rustc --version` menampilkan versi **`1.99.0` atau lebih baru**.

*(Opsional)* Cek apakah linker MSVC terdeteksi dengan benar oleh Rust:
```powershell
rustup show
```

---

### Langkah 3: Install Laravel CLI Terbaru
Install Laravel CLI yang mendukung opsi `--rust`:
```powershell
# Opsi resmi via PowerShell / installer Laravel terbaru
# Cek panduan terbaru di https://laravel.com/docs atau jalankan script resmi:
irm https://laravel.com/install.ps1 | iex
```
*(Jika menggunakan `composer global require laravel/installer`, pastikan versinya adalah versi terbaru yang mendukung Laravel Rust `--rust` dan `laravel dev`.)*

Verifikasi instalasi:
```powershell
laravel --version
```

---

### Langkah 4: Tambahkan PostgreSQL 18 ke `PATH` & Buat Database Khusus Migrasi
Agar perintah `psql` bisa dipanggil langsung dari PowerShell tanpa path penuh, tambahkan `C:\Program Files\PostgreSQL\18\bin` ke **User/System Environment Variable `Path`**, atau jalankan sementara di sesi PowerShell:
```powershell
$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
psql --version
```
Buat database baru **`temubook_rust`** agar tidak menabrak database produksi/dev CI4 (`saas_umkm` & `payment_service`):
```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h 127.0.0.1 -p 5432 -c "CREATE DATABASE temubook_rust;"
```

---

### Langkah 5 (Opsional): Laravel Herd / Reverse Proxy
- **Tanpa Herd (Default):** Jalankan aplikasi lewat `laravel dev` &rarr; akses di `http://127.0.0.1:8000`.
- **Dengan Herd:** Install Laravel Herd untuk Windows, buka **Settings &rarr; Runtimes &rarr; Rust &rarr; Install**, lalu taruh folder project di path yang di-park agar otomatis bisa diakses melalui `.test`.

---

## 3. Script Verifikasi Satu-Per-Satu (Copy-Paste di PowerShell)

Setelah Anda menginstall komponen di atas, jalankan script berikut di jendela PowerShell baru untuk mengecek kesiapan semua driver/tools sekaligus:

```powershell
Write-Host "=== VERIFIKASI ENVIRONMENT TEMUBOOK LARAVEL RUST ===" -ForegroundColor Cyan

$checks = @(
    @{ Name = "Git"; Cmd = "git"; Args = "--version" },
    @{ Name = "Node.js"; Cmd = "node"; Args = "-v" },
    @{ Name = "npm"; Cmd = "npm.cmd"; Args = "-v" },
    @{ Name = "Rustc (>= 1.99)"; Cmd = "rustc"; Args = "--version" },
    @{ Name = "Cargo"; Cmd = "cargo"; Args = "--version" },
    @{ Name = "Rustup"; Cmd = "rustup"; Args = "--version" },
    @{ Name = "Laravel CLI"; Cmd = "laravel"; Args = "--version" }
)

foreach ($item in $checks) {
    $found = Get-Command $item.Cmd -ErrorAction SilentlyContinue
    if ($found) {
        $ver = & $item.Cmd $item.Args 2>&1
        Write-Host "[OK]   $($item.Name): $ver" -ForegroundColor Green
    } else {
        Write-Host "[MISS] $($item.Name): belum terpasang / belum masuk PATH" -ForegroundColor Red
    }
}

$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
if (Test-Path $vswhere) {
    $vc = & $vswhere -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property displayName
    if ($vc) {
        Write-Host "[OK]   MSVC C++ Build Tools: $vc" -ForegroundColor Green
    } else {
        Write-Host "[WARN] Visual Studio terpasang, tapi komponen C++ Build Tools belum ada" -ForegroundColor Yellow
    }
} else {
    Write-Host "[MISS] MSVC C++ Build Tools (vswhere.exe tidak ditemukan)" -ForegroundColor Red
}

$pgReady = & "C:\Program Files\PostgreSQL\18\bin\pg_isready.exe" -h 127.0.0.1 -p 5432 2>&1
Write-Host "[INFO] PostgreSQL 18: $pgReady" -ForegroundColor Cyan
```

---

## 4. Uji Coba Cepat Scaffold Project (Smoke Test)

Jika semua cek di atas sudah `[OK]`, uji pembuatan project Laravel Rust di folder terpisah (bukan menimpa `booking-app/`):
```powershell
cd c:\laragon\www\booking-saas
laravel new temubook-rust --rust
cd temubook-rust
laravel dev
```
Jika server menyala di `http://127.0.0.1:8000` tanpa error kompilasi MSVC/Cargo, environment PC Anda dinyatakan **100% Siap untuk Migrasi**.
