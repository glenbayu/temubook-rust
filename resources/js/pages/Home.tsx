import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

import type { SharedPageProps } from '@/types';

interface IndustryPreset {
    id: string;
    label: string;
    businessName: string;
    slug: string;
    timezone: string;
    services: Array<{ name: string; duration: string; price: string }>;
    staffNames: string[];
    dpRule: string;
    sampleSlots: string[];
}

const INDUSTRY_PRESETS: IndustryPreset[] = [
    {
        id: 'barbershop',
        label: 'Barbershop',
        businessName: 'Barbershop Alpha',
        slug: 'barbershop-alpha',
        timezone: 'WIB',
        services: [
            { name: 'Haircut & Wash', duration: '45 menit', price: 'Rp 75.000' },
            { name: 'Beard Trim & Hot Towel', duration: '30 menit', price: 'Rp 45.000' },
        ],
        staffNames: ['Budi Santoso', 'Rian Prakoso'],
        dpRule: 'DP Tetap Rp 25.000',
        sampleSlots: ['09:00', '10:30', '13:00', '15:30', '17:00'],
    },
    {
        id: 'salon',
        label: 'Salon & Kecantikan',
        businessName: 'Salon Beta Beauty',
        slug: 'salon-beta-beauty',
        timezone: 'WITA',
        services: [
            { name: 'Hair Spa & Blow Dry', duration: '60 menit', price: 'Rp 150.000' },
            { name: 'Gel Nail Art Studio', duration: '90 menit', price: 'Rp 200.000' },
        ],
        staffNames: ['Sinta Dewi', 'Nadia Putri'],
        dpRule: 'DP 30% per Reservasi',
        sampleSlots: ['10:00', '11:30', '14:00', '16:00', '18:30'],
    },
    {
        id: 'studio',
        label: 'Studio & Klinik',
        businessName: 'Studio Gamma Creative',
        slug: 'studio-gamma-creative',
        timezone: 'WIT',
        services: [
            { name: 'Foto Studio Keluarga', duration: '60 menit', price: 'Rp 350.000' },
            { name: 'Konsultasi & Sesi Privat', duration: '45 menit', price: 'Rp 250.000' },
        ],
        staffNames: ['Kevin Pratama'],
        dpRule: 'DP Tetap Rp 100.000',
        sampleSlots: ['09:30', '11:00', '13:30', '15:00'],
    },
];

const FAQS = [
    {
        q: 'Apakah pelanggan harus instal aplikasi atau buat akun dulu?',
        a: 'Tidak perlu. Pelanggan cukup buka link booking bisnis Anda dari Instagram Bio, WhatsApp, atau Google Maps, pilih layanan dan jam kosong, lalu selesaikan reservasi dalam hitungan detik.',
    },
    {
        q: 'Bagaimana TemuBook mencegah jadwal bentrok atau double-booking?',
        a: 'Setiap reservasi yang masuk memvalidasi jadwal kerja staff, waktu libur, serta booking yang sudah ada dengan penguncian baris transaksi PostgreSQL sehingga dua pelanggan tidak pernah bisa mengambil slot yang sama.',
    },
    {
        q: 'Apakah saya bisa mewajibkan DP QRIS agar pelanggan tidak batal sepihak?',
        a: 'Ya. Di Pengaturan Bisnis, Anda dapat mengaktifkan kebijakan DP nominal tetap (misalnya Rp 25.000) atau persentase (misalnya 30%) beserta instruksi pembayaran QRIS untuk setiap reservasi baru.',
    },
    {
        q: 'Bagaimana jika bisnis saya punya beberapa staff dengan keahlian berbeda?',
        a: 'Setiap staff dapat ditugaskan hanya ke layanan tertentu yang mereka kuasai, dilengkapi jam kerja mingguan per hari (termasuk shift terpisah) dan catatan waktu libur tersendiri.',
    },
];

export default function Home() {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth?.user;
    const dashboardHref = user?.business_id ? '/app/dashboard' : '/app/onboarding';

    const [selectedIndustry, setSelectedIndustry] = useState<string>('barbershop');
    const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

    const activePreset = INDUSTRY_PRESETS.find((item) => item.id === selectedIndustry) ?? INDUSTRY_PRESETS[0];

    return (
        <div className="min-h-screen bg-[#fafbfc] text-slate-900">
            <Head title="TemuBook — Sistem Booking & Pembayaran DP QRIS untuk Bisnis Jasa" />

            <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-[#3525cd] text-xs font-bold text-white">
                            TB
                        </span>
                        <span className="text-base font-bold tracking-tight text-slate-900">TemuBook</span>
                    </Link>

                    <nav
                        aria-label="Navigasi beranda"
                        className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
                    >
                        <a href="#solusi" className="transition hover:text-slate-900">
                            Masalah & Solusi
                        </a>
                        <a href="#demo-industri" className="transition hover:text-slate-900">
                            Simulasi Industri
                        </a>
                        <a href="#faq" className="transition hover:text-slate-900">
                            FAQ
                        </a>
                    </nav>

                    <div className="flex items-center gap-3">
                        {user ? (
                            <Link
                                href={dashboardHref}
                                className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8]"
                            >
                                Buka Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/auth/login"
                                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/auth/register"
                                    className="rounded-lg bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8]"
                                >
                                    Daftar Bisnis
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main>
                <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pt-20">
                    <div className="grid items-center gap-12 lg:grid-cols-12">
                        <div className="lg:col-span-6">
                            <span className="inline-flex items-center rounded-full border border-[#3525cd]/20 bg-[#3525cd]/5 px-3 py-1 text-xs font-semibold text-[#3525cd]">
                                Platform Booking SaaS untuk UMKM Jasa Indonesia
                            </span>
                            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                                Jadwal rapi, DP QRIS terkonfirmasi, tanpa chat manual berulang.
                            </h1>
                            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                                TemuBook memberi setiap barbershop, salon, klinik, dan studio halaman booking instan
                                dengan ketersediaan staff real-time serta aturan uang muka (DP) yang melindungi waktu
                                tim Anda.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <Link
                                    href={user ? dashboardHref : '/auth/register'}
                                    className="rounded-xl bg-[#3525cd] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2a1da8]"
                                >
                                    {user ? 'Kelola Bisnis Anda' : 'Buat Halaman Booking Gratis'}
                                </Link>
                                <a
                                    href="#demo-industri"
                                    className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Lihat Simulasi Alur
                                </a>
                            </div>

                            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
                                <div>
                                    <dt className="text-xs font-medium text-slate-500">Isolasi Tenant</dt>
                                    <dd className="mt-1 text-sm font-semibold text-slate-900">100% Terpisah</dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium text-slate-500">Zona Waktu</dt>
                                    <dd className="mt-1 text-sm font-semibold text-slate-900">WIB · WITA · WIT</dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium text-slate-500">Anti Double-Book</dt>
                                    <dd className="mt-1 text-sm font-semibold text-slate-900">Row Lock SQL</dd>
                                </div>
                            </dl>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                    <div>
                                        <p className="text-xs font-medium text-slate-500">
                                            Pratinjau Halaman Pelanggan
                                        </p>
                                        <p className="mt-0.5 text-base font-bold text-slate-900">
                                            {activePreset.businessName}
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-xs font-medium text-emerald-700">
                                        /book/{activePreset.slug}
                                    </span>
                                </div>

                                <div className="mt-5 space-y-4">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            1. Layanan Tersedia
                                        </p>
                                        <div className="mt-2 space-y-2">
                                            {activePreset.services.map((service) => (
                                                <div
                                                    key={service.name}
                                                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-[#fafbfc] px-3.5 py-2.5"
                                                >
                                                    <div>
                                                        <p className="text-sm font-semibold text-slate-900">
                                                            {service.name}
                                                        </p>
                                                        <p className="text-xs text-slate-500">{service.duration}</p>
                                                    </div>
                                                    <span className="font-mono text-sm font-semibold text-[#3525cd]">
                                                        {service.price}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                2. Staff Bertugas
                                            </p>
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {activePreset.staffNames.map((staff) => (
                                                    <span
                                                        key={staff}
                                                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                                                    >
                                                        {staff}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                3. Kebijakan DP
                                            </p>
                                            <p className="mt-2 text-sm font-semibold text-slate-900">
                                                {activePreset.dpRule}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                Zona: {activePreset.timezone}
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            4. Slot Waktu Kosong
                                        </p>
                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {activePreset.sampleSlots.map((slot, index) => (
                                                <span
                                                    key={slot}
                                                    className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold ${
                                                        index === 1
                                                            ? 'bg-[#3525cd] text-white'
                                                            : 'border border-slate-200 bg-white text-slate-700'
                                                    }`}
                                                >
                                                    {slot}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="solusi" className="border-y border-slate-200/80 bg-white py-16">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                        <div className="max-w-2xl">
                            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                Dirancang untuk operasional harian, bukan sekadar kalender statis
                            </h2>
                            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                                Kelola profil bisnis, katalog layanan, penugasan staff, dan akun login tim dalam satu
                                panel terpusat.
                            </p>
                        </div>

                        <div className="mt-10 grid gap-6 md:grid-cols-3">
                            <div className="rounded-2xl border border-slate-200/80 bg-[#fafbfc] p-6">
                                <span className="font-mono text-xs font-semibold text-[#3525cd]">01 · KATALOG</span>
                                <h3 className="mt-2 text-lg font-bold text-slate-900">Layanan & Durasi Akurat</h3>
                                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                                    Atur harga dalam Rupiah presisi, durasi layanan hingga menit, dan status
                                    aktif/nonaktif tanpa menghapus riwayat transaksi lama.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-slate-200/80 bg-[#fafbfc] p-6">
                                <span className="font-mono text-xs font-semibold text-[#3525cd]">
                                    02 · TIM & JADWAL
                                </span>
                                <h3 className="mt-2 text-lg font-bold text-slate-900">Shift Terpisah & Waktu Libur</h3>
                                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                                    Dukung beberapa shift dalam sehari untuk tiap staff, validasi anti-tumpang tindih
                                    otomatis, dan blokir jam istirahat atau cuti dadakan.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-slate-200/80 bg-[#fafbfc] p-6">
                                <span className="font-mono text-xs font-semibold text-[#3525cd]">03 · KOMITMEN DP</span>
                                <h3 className="mt-2 text-lg font-bold text-slate-900">Kebijakan Uang Muka QRIS</h3>
                                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                                    Kurangi no-show pelanggan dengan mewajibkan DP nominal tetap atau persentase beserta
                                    instruksi pembayaran yang jelas sebelum slot dikunci.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="demo-industri" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                Cocok untuk berbagai jenis usaha jasa
                            </h2>
                            <p className="mt-2 text-sm text-slate-600">
                                Pilih kategori usaha di bawah untuk melihat konfigurasi layanan dan kebijakan DP di
                                kartu pratinjau.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih simulasi industri">
                            {INDUSTRY_PRESETS.map((preset) => {
                                const active = preset.id === activePreset.id;

                                return (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setSelectedIndustry(preset.id)}
                                        className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${
                                            active
                                                ? 'bg-[#3525cd] text-white'
                                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                        <div className="grid gap-6 md:grid-cols-3">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Profil Tenant
                                </p>
                                <p className="mt-2 text-lg font-bold text-slate-900">{activePreset.businessName}</p>
                                <p className="mt-1 font-mono text-xs text-slate-500">/book/{activePreset.slug}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Layanan Unggulan
                                </p>
                                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                                    {activePreset.services.map((service) => (
                                        <li key={service.name} className="flex items-center justify-between gap-4">
                                            <span>{service.name}</span>
                                            <span className="font-mono font-semibold text-slate-900">
                                                {service.price}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Aturan Operasional
                                </p>
                                <p className="mt-2 text-sm font-semibold text-slate-900">{activePreset.dpRule}</p>
                                <p className="mt-1 text-sm text-slate-600">
                                    {activePreset.staffNames.length} staff aktif · Zona {activePreset.timezone}
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="faq" className="border-t border-slate-200/80 bg-white py-16">
                    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
                        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Pertanyaan yang sering diajukan
                        </h2>

                        <div className="mt-8 space-y-3">
                            {FAQS.map((item, index) => {
                                const isOpen = openFaqIndex === index;

                                return (
                                    <div key={item.q} className="rounded-xl border border-slate-200 bg-[#fafbfc]">
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                                            className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900"
                                        >
                                            <span>{item.q}</span>
                                            <span className="font-mono text-base text-[#3525cd]">
                                                {isOpen ? '−' : '+'}
                                            </span>
                                        </button>
                                        {isOpen && (
                                            <p className="border-t border-slate-200/80 px-5 py-4 text-sm leading-relaxed text-slate-600">
                                                {item.a}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="border-t border-slate-200 bg-[#fafbfc] py-10">
                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
                    <div>
                        <p className="text-sm font-bold text-slate-900">TemuBook</p>
                        <p className="mt-1 text-xs text-slate-500">
                            Sistem reservasi multi-tenant dan pembayaran DP QRIS untuk bisnis jasa Indonesia.
                        </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                        <Link href="/auth/login" className="hover:text-slate-900">
                            Masuk
                        </Link>
                        <Link href="/auth/register" className="hover:text-slate-900">
                            Daftar Bisnis
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
