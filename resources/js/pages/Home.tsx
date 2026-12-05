import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

import type { SharedPageProps } from '@/types';

interface IndustryPreset {
    id: string;
    label: string;
    businessName: string;
    slug: string;
    location: string;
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
        location: 'Jakarta Selatan · Barbershop',
        timezone: 'WIB',
        services: [
            { name: 'Haircut & Wash', duration: '45 menit', price: 'Rp 75.000' },
            { name: 'Beard Trim & Hot Towel', duration: '30 menit', price: 'Rp 45.000' },
        ],
        staffNames: ['Dimas Barber', 'Rian Prakoso'],
        dpRule: 'DP Tetap Rp 25.000',
        sampleSlots: ['09:00', '10:30', '13:00', '15:30', '17:00'],
    },
    {
        id: 'salon',
        label: 'Salon & Kecantikan',
        businessName: 'Salon Beta Beauty',
        slug: 'salon-beta-beauty',
        location: 'Badung, Bali · Salon',
        timezone: 'WITA',
        services: [
            { name: 'Creambath & Blow', duration: '60 menit', price: 'Rp 150.000' },
            { name: 'Gel Manicure', duration: '60 menit', price: 'Rp 180.000' },
        ],
        staffNames: ['Nadia Stylist', 'Sinta Dewi'],
        dpRule: 'DP QRIS 50%',
        sampleSlots: ['10:00', '11:30', '14:00', '16:00', '18:30'],
    },
    {
        id: 'studio',
        label: 'Studio & Klinik',
        businessName: 'Studio Gamma Creative',
        slug: 'studio-gamma-creative',
        location: 'Jayapura · Studio Foto',
        timezone: 'WIT',
        services: [
            { name: 'Portrait Session 30m', duration: '30 menit', price: 'Rp 200.000' },
            { name: 'Product Shoot 60m', duration: '60 menit', price: 'Rp 450.000' },
        ],
        staffNames: ['Fajar Photographer', 'Kevin Pratama'],
        dpRule: 'Tanpa DP',
        sampleSlots: ['09:30', '11:00', '13:30', '15:00'],
    },
];

const FAQS = [
    {
        q: 'Apakah data pelanggan bisnis saya terpisah dari bisnis lain?',
        a: 'Ya. TemuBook menggunakan arsitektur multi-tenant dengan isolasi data 100% per bisnis. Daftar pelanggan, riwayat transaksi, dan jadwal staf Anda tidak pernah bercampur dengan tenant lain.',
    },
    {
        q: 'Bagaimana proses pencairan & verifikasi DP QRIS?',
        a: 'Setiap pembayaran DP via QRIS memakai nominal unik atau callback resmi sehingga terverifikasi otomatis dan langsung mengonfirmasi status booking tanpa cek mutasi manual.',
    },
    {
        q: 'Apakah mendukung zona waktu WIB, WITA, dan WIT?',
        a: 'Tentu. Anda dapat mengatur zona waktu utama bisnis (Asia/Jakarta, Asia/Makassar, atau Asia/Jayapura) di pengaturan toko dan seluruh slot jam tampil akurat sesuai lokasi cabang.',
    },
    {
        q: 'Bagaimana cara TemuBook mencegah double-booking?',
        a: 'Sistem menerapkan Row Lock SQL (SELECT ... FOR UPDATE) dalam transaksi PostgreSQL. Jika dua pelanggan menekan konfirmasi di jam dan staf yang sama secara bersamaan, hanya satu booking yang berhasil.',
    },
];

export default function Home() {
    const { auth } = usePage<SharedPageProps>().props;
    const isAuthenticated = Boolean(auth?.user);

    const [activeIndustryId, setActiveIndustryId] = useState<string>('barbershop');
    const [selectedServiceIdx, setSelectedServiceIdx] = useState<number>(0);
    const [selectedStaffIdx, setSelectedStaffIdx] = useState<number>(0);
    const [selectedSlot, setSelectedSlot] = useState<string>('10:30');
    const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

    const preset = INDUSTRY_PRESETS.find((item) => item.id === activeIndustryId) ?? INDUSTRY_PRESETS[0];

    const handleIndustrySwitch = (next: IndustryPreset) => {
        setActiveIndustryId(next.id);
        setSelectedServiceIdx(0);
        setSelectedStaffIdx(0);
        setSelectedSlot(next.sampleSlots[1] ?? next.sampleSlots[0] ?? '09:00');
    };

    return (
        <div className="min-h-screen scroll-smooth bg-[#fafbfc] text-slate-900">
            <Head title="TemuBook — Jadwal Rapi & DP QRIS Terkonfirmasi untuk Bisnis Jasa" />

            {/* Top Navbar */}
            <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-[#3525cd] font-mono text-xs font-bold text-white">
                            TB
                        </span>
                        <span className="text-lg font-bold tracking-tight text-slate-900">TemuBook</span>
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex"
                    >
                        <a href="#masalah-solusi" className="transition hover:text-slate-900">
                            Masalah &amp; Solusi
                        </a>
                        <a href="#simulasi-industri" className="transition hover:text-slate-900">
                            Simulasi Industri
                        </a>
                        <a href="#faq" className="transition hover:text-slate-900">
                            FAQ
                        </a>
                    </nav>

                    <div className="flex items-center gap-3">
                        {isAuthenticated ? (
                            <Link
                                href="/app/dashboard"
                                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#3525cd] px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                            >
                                Buka Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/auth/login"
                                    className="hidden px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-slate-900 sm:inline-flex"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/auth/register"
                                    className="inline-flex h-10 items-center justify-center rounded-lg bg-[#3525cd] px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                >
                                    Daftar Bisnis
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main>
                {/* Asymmetric Split Hero */}
                <section
                    id="simulasi-industri"
                    className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-20"
                >
                    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
                        {/* Left Column (~58%) */}
                        <div className="flex flex-col justify-center lg:col-span-7 lg:pt-4">
                            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1">
                                <span className="size-2 rounded-full bg-[#3525cd]" />
                                <span className="font-mono text-xs font-medium text-slate-600">
                                    Platform Booking Multi-Tenant &amp; DP QRIS
                                </span>
                            </div>

                            <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.16]">
                                Jadwal rapi, DP QRIS terkonfirmasi, tanpa chat manual berulang.
                            </h1>

                            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                                Satu tautan booking profesional untuk barbershop, salon, klinik, dan studio foto.
                                Pelanggan pilih layanan, kunci jam staf secara real-time, dan selesaikan DP tanpa admin
                                perlu membalas chat satu per satu.
                            </p>

                            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                                <Link
                                    href={isAuthenticated ? '/app/dashboard' : '/auth/register'}
                                    className="inline-flex h-12 items-center justify-center rounded-lg bg-[#3525cd] px-6 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                >
                                    Buat Halaman Booking Gratis &rarr;
                                </Link>
                                <a
                                    href="#masalah-solusi"
                                    className="inline-flex h-12 items-center justify-center rounded-lg border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-800 transition hover:border-slate-300"
                                >
                                    Lihat Simulasi Alur
                                </a>
                            </div>

                            {/* 3 Inline Trust Metrics */}
                            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
                                <div className="sm:pr-4">
                                    <div className="font-mono text-sm font-semibold text-slate-900">100% Terpisah</div>
                                    <div className="mt-0.5 text-xs text-slate-500">Data tenant terisolasi</div>
                                </div>
                                <div className="sm:border-l sm:border-slate-200 sm:px-4">
                                    <div className="font-mono text-sm font-semibold text-slate-900">
                                        WIB / WITA / WIT
                                    </div>
                                    <div className="mt-0.5 text-xs text-slate-500">Zona waktu otomatis</div>
                                </div>
                                <div className="sm:border-l sm:border-slate-200 sm:pl-4">
                                    <div className="font-mono text-sm font-semibold text-slate-900">Row Lock SQL</div>
                                    <div className="mt-0.5 text-xs text-slate-500">Anti double-booking</div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column (~42%): Interactive Storefront Preview */}
                        <div className="lg:col-span-5">
                            <div className="mb-3 flex flex-wrap gap-1.5">
                                {INDUSTRY_PRESETS.map((item) => {
                                    const active = item.id === preset.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => handleIndustrySwitch(item)}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                active
                                                    ? 'bg-[#3525cd] text-white'
                                                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-white p-6">
                                <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-900">{preset.businessName}</h2>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {preset.location} · <span className="font-mono">/b/{preset.slug}</span>
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-xs font-semibold text-[#3525cd]">
                                        {preset.dpRule}
                                    </span>
                                </div>

                                <div className="mt-4">
                                    <p className="mb-2 text-xs font-semibold text-slate-700">1. Pilih Layanan</p>
                                    <div className="space-y-2">
                                        {preset.services.map((svc, idx) => {
                                            const active = idx === selectedServiceIdx;
                                            return (
                                                <button
                                                    key={svc.name}
                                                    type="button"
                                                    onClick={() => setSelectedServiceIdx(idx)}
                                                    className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition ${
                                                        active
                                                            ? 'border-[#3525cd] bg-[#eff4ff]'
                                                            : 'border-slate-200 bg-white hover:border-slate-300'
                                                    }`}
                                                >
                                                    <div>
                                                        <p className="text-sm font-medium text-slate-900">{svc.name}</p>
                                                        <p className="text-xs text-slate-500">{svc.duration}</p>
                                                    </div>
                                                    <span
                                                        className={`font-mono text-sm font-semibold ${
                                                            active ? 'text-[#3525cd]' : 'text-slate-700'
                                                        }`}
                                                    >
                                                        {svc.price}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <p className="mb-2 text-xs font-semibold text-slate-700">2. Pilih Staf</p>
                                    <div className="grid grid-cols-2 gap-2">
                                        {preset.staffNames.map((name, idx) => {
                                            const active = idx === selectedStaffIdx;
                                            return (
                                                <button
                                                    key={name}
                                                    type="button"
                                                    onClick={() => setSelectedStaffIdx(idx)}
                                                    className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                                                        active
                                                            ? 'border-[#3525cd] bg-[#eff4ff] text-[#3525cd]'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                                    }`}
                                                >
                                                    {name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="text-xs font-semibold text-slate-700">
                                            3. Pilih Jam ({preset.timezone})
                                        </span>
                                        <span className="font-mono text-xs text-slate-500">Slot Real-Time</span>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        {preset.sampleSlots.map((slot) => {
                                            const active = slot === selectedSlot;
                                            return (
                                                <button
                                                    key={slot}
                                                    type="button"
                                                    onClick={() => setSelectedSlot(slot)}
                                                    className={`rounded-lg border py-2 font-mono text-xs font-semibold transition ${
                                                        active
                                                            ? 'border-[#3525cd] bg-[#3525cd] text-white'
                                                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                                                    }`}
                                                >
                                                    {slot}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
                                    <div>
                                        <p className="font-mono text-xs font-semibold text-slate-900">
                                            {preset.services[selectedServiceIdx]?.price}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Jam {selectedSlot} {preset.timezone}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/b/${preset.slug}`}
                                        className="rounded-lg bg-[#3525cd] px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                                    >
                                        Coba Booking Langsung &rarr;
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Editorial Problem-Solution Comparison */}
                <section id="masalah-solusi" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                            Tinggalkan cara lama yang rawan bentrok jadwal
                        </h2>
                        <p className="mt-1.5 text-sm text-slate-600">
                            Bandingkan alur operasional harian sebelum dan sesudah menggunakan TemuBook.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
                                <span className="inline-flex size-6 items-center justify-center rounded-full bg-rose-50 text-xs font-bold text-rose-700">
                                    ✕
                                </span>
                                <h3 className="text-base font-semibold text-slate-900">Tanpa TemuBook</h3>
                            </div>
                            <ul className="mt-4 space-y-3 text-sm text-slate-600">
                                <li>
                                    Admin harus membalas chat WhatsApp satu per satu hanya untuk mengecek jam kosong
                                    staf.
                                </li>
                                <li>
                                    Risiko double-booking tinggi saat dua pelanggan memesan jam yang sama secara
                                    bersamaan.
                                </li>
                                <li>Cek mutasi rekening manual untuk memastikan DP benar-benar sudah masuk.</li>
                            </ul>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6">
                            <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
                                <span className="inline-flex size-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-[#3525cd]">
                                    ✓
                                </span>
                                <h3 className="text-base font-semibold text-slate-900">Dengan TemuBook</h3>
                            </div>
                            <ul className="mt-4 space-y-3 text-sm text-slate-800">
                                <li>
                                    Pelanggan langsung melihat ketersediaan staf &amp; jam real-time lewat satu tautan
                                    tanpa login.
                                </li>
                                <li>
                                    Row Lock SQL mengunci slot otomatis saat checkout agar jadwal staf tidak pernah
                                    bentrok.
                                </li>
                                <li>
                                    DP QRIS terverifikasi otomatis dengan nominal unik atau webhook dan langsung
                                    tercatat di kalender.
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* FAQ Accordion */}
                <section id="faq" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
                    <div className="max-w-3xl">
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                            Pertanyaan yang Sering Diajukan
                        </h2>
                        <p className="mt-1.5 mb-6 text-sm text-slate-600">
                            Informasi singkat seputar isolasi data, DP QRIS, dan pengelolaan jadwal.
                        </p>

                        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                            {FAQS.map((item, idx) => {
                                const isOpen = openFaqIdx === idx;
                                return (
                                    <div key={item.q}>
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                                            className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition hover:bg-slate-50/70"
                                        >
                                            <span className="text-sm font-semibold text-slate-900 sm:text-base">
                                                {item.q}
                                            </span>
                                            <span className="shrink-0 font-mono text-sm text-slate-500">
                                                {isOpen ? '−' : '+'}
                                            </span>
                                        </button>
                                        {isOpen && (
                                            <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600">
                                                {item.a}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="border-t border-slate-200 bg-white">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
                    <div className="flex items-center gap-3">
                        <span className="text-base font-bold text-slate-900">TemuBook</span>
                        <span className="text-xs text-slate-500">
                            &copy; 2026 TemuBook. Seluruh hak cipta dilindungi.
                        </span>
                    </div>
                    <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
                        <a href="#masalah-solusi" className="hover:text-slate-900">
                            Masalah &amp; Solusi
                        </a>
                        <a href="#simulasi-industri" className="hover:text-slate-900">
                            Simulasi Industri
                        </a>
                        <a href="#faq" className="hover:text-slate-900">
                            FAQ
                        </a>
                    </nav>
                </div>
            </footer>
        </div>
    );
}
