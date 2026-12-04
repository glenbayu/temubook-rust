import { useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { formatDecimalInput } from '@/lib/format';
import type { Business, DpType, TimezoneOption } from '@/types';

interface BusinessSettingsProps {
    business: Business;
    timezones: TimezoneOption[];
}

export default function BusinessSettings({ business, timezones }: BusinessSettingsProps) {
    const [copied, setCopied] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        name: business.name ?? '',
        slug: business.slug ?? '',
        email: business.email ?? '',
        phone: business.phone ?? '',
        timezone: business.timezone ?? 'Asia/Jakarta',
        booking_interval: business.booking_interval ?? 30,
        description: business.description ?? '',
        address: business.address ?? '',
        google_maps_url: business.google_maps_url ?? '',
        require_dp: Boolean(business.require_dp),
        dp_type: (business.dp_type ?? 'fixed') as DpType,
        dp_amount: formatDecimalInput(business.dp_amount),
        payment_instructions: business.payment_instructions ?? '',
    });

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const bookingUrl = `${origin}/book/${data.slug || business.slug}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(bookingUrl);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2500);
        } catch {
            setCopied(false);
        }
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        post('/app/settings/business');
    };

    return (
        <AppLayout title="Pengaturan Bisnis">
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Pengaturan Bisnis</h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Kelola identitas toko, zona waktu operasional, link booking pelanggan, dan kebijakan uang muka
                        (DP).
                    </p>
                </div>

                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-sm font-semibold text-slate-900">Link Booking Publik</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Bagikan tautan ini ke Instagram Bio, WhatsApp, atau Google Maps bisnis Anda.
                            </p>
                            <p className="mt-2 font-mono text-sm font-medium text-[#3525cd]">{bookingUrl}</p>
                        </div>

                        <button
                            type="button"
                            onClick={handleCopy}
                            className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-[#fafbfc] px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                            {copied ? 'Tersalin!' : 'Salin Link'}
                        </button>
                    </div>
                </section>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                        <h2 className="text-base font-bold text-slate-900">Profil & Operasional Bisnis</h2>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                                    Nama Bisnis
                                </label>
                                <input
                                    id="name"
                                    type="text"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    required
                                />
                                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                            </div>

                            <div>
                                <label htmlFor="slug" className="block text-sm font-medium text-slate-700">
                                    Slug URL Booking
                                </label>
                                <input
                                    id="slug"
                                    type="text"
                                    value={data.slug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    required
                                />
                                {errors.slug && <p className="mt-1 text-xs text-rose-600">{errors.slug}</p>}
                            </div>

                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                                    Email Bisnis
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                />
                                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                            </div>

                            <div>
                                <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                                    Nomor WhatsApp / Telepon
                                </label>
                                <input
                                    id="phone"
                                    type="text"
                                    value={data.phone}
                                    onChange={(e) => setData('phone', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                />
                                {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
                            </div>

                            <div>
                                <label htmlFor="timezone" className="block text-sm font-medium text-slate-700">
                                    Zona Waktu
                                </label>
                                <select
                                    id="timezone"
                                    value={data.timezone}
                                    onChange={(e) => setData('timezone', e.target.value as TimezoneOption)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                >
                                    {timezones.map((tz) => (
                                        <option key={tz} value={tz}>
                                            {tz === 'Asia/Jakarta'
                                                ? 'WIB — Asia/Jakarta'
                                                : tz === 'Asia/Makassar'
                                                  ? 'WITA — Asia/Makassar'
                                                  : 'WIT — Asia/Jayapura'}
                                        </option>
                                    ))}
                                </select>
                                {errors.timezone && <p className="mt-1 text-xs text-rose-600">{errors.timezone}</p>}
                            </div>

                            <div>
                                <label htmlFor="booking_interval" className="block text-sm font-medium text-slate-700">
                                    Interval Slot Booking (menit)
                                </label>
                                <select
                                    id="booking_interval"
                                    value={data.booking_interval}
                                    onChange={(e) => setData('booking_interval', Number(e.target.value))}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                >
                                    {[15, 20, 30, 45, 60, 90, 120].map((minutes) => (
                                        <option key={minutes} value={minutes}>
                                            {minutes} menit
                                        </option>
                                    ))}
                                </select>
                                {errors.booking_interval && (
                                    <p className="mt-1 text-xs text-rose-600">{errors.booking_interval}</p>
                                )}
                            </div>

                            <div className="sm:col-span-2">
                                <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                                    Deskripsi Singkat Bisnis
                                </label>
                                <textarea
                                    id="description"
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                />
                                {errors.description && (
                                    <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
                                )}
                            </div>

                            <div className="sm:col-span-2">
                                <label htmlFor="address" className="block text-sm font-medium text-slate-700">
                                    Alamat Lengkap
                                </label>
                                <textarea
                                    id="address"
                                    rows={2}
                                    value={data.address}
                                    onChange={(e) => setData('address', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                />
                                {errors.address && <p className="mt-1 text-xs text-rose-600">{errors.address}</p>}
                            </div>

                            <div className="sm:col-span-2">
                                <label htmlFor="google_maps_url" className="block text-sm font-medium text-slate-700">
                                    Tautan Google Maps
                                </label>
                                <input
                                    id="google_maps_url"
                                    type="url"
                                    value={data.google_maps_url}
                                    onChange={(e) => setData('google_maps_url', e.target.value)}
                                    placeholder="https://maps.google.com/..."
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                />
                                {errors.google_maps_url && (
                                    <p className="mt-1 text-xs text-rose-600">{errors.google_maps_url}</p>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Kebijakan Uang Muka (DP) & QRIS</h2>
                                <p className="mt-1 text-sm text-slate-600">
                                    Aktifkan DP jika pelanggan wajib membayar uang muka saat membuat reservasi online.
                                </p>
                            </div>

                            <div className="flex items-center gap-3">
                                <label htmlFor="require_dp_toggle" className="text-sm font-medium text-slate-700">
                                    Wajib DP
                                </label>
                                <button
                                    id="require_dp_toggle"
                                    type="button"
                                    role="switch"
                                    aria-checked={data.require_dp}
                                    onClick={() => setData('require_dp', !data.require_dp)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                                        data.require_dp ? 'bg-[#3525cd]' : 'bg-slate-200'
                                    }`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-sm transition ${
                                            data.require_dp ? 'translate-x-5' : 'translate-x-0'
                                        }`}
                                    />
                                </button>
                            </div>
                        </div>

                        {data.require_dp && (
                            <div className="mt-6 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="dp_type" className="block text-sm font-medium text-slate-700">
                                        Tipe DP
                                    </label>
                                    <select
                                        id="dp_type"
                                        value={data.dp_type}
                                        onChange={(e) => setData('dp_type', e.target.value as DpType)}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    >
                                        <option value="fixed">Nominal Tetap (Rp)</option>
                                        <option value="percentage">Persentase dari Harga Layanan (%)</option>
                                    </select>
                                    {errors.dp_type && <p className="mt-1 text-xs text-rose-600">{errors.dp_type}</p>}
                                </div>

                                <div>
                                    <label htmlFor="dp_amount" className="block text-sm font-medium text-slate-700">
                                        {data.dp_type === 'percentage' ? 'Persentase DP (1-100%)' : 'Nominal DP (Rp)'}
                                    </label>
                                    <input
                                        id="dp_amount"
                                        type="number"
                                        min="0"
                                        step={data.dp_type === 'percentage' ? '1' : '1000'}
                                        value={data.dp_amount}
                                        onChange={(e) => setData('dp_amount', e.target.value)}
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    />
                                    {errors.dp_amount && (
                                        <p className="mt-1 text-xs text-rose-600">{errors.dp_amount}</p>
                                    )}
                                </div>

                                <div className="sm:col-span-2">
                                    <label
                                        htmlFor="payment_instructions"
                                        className="block text-sm font-medium text-slate-700"
                                    >
                                        Instruksi Pembayaran DP untuk Pelanggan
                                    </label>
                                    <textarea
                                        id="payment_instructions"
                                        rows={3}
                                        value={data.payment_instructions}
                                        onChange={(e) => setData('payment_instructions', e.target.value)}
                                        placeholder="Contoh: Scan QRIS yang muncul setelah booking, lalu selesaikan pembayaran dalam 15 menit."
                                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    />
                                    {errors.payment_instructions && (
                                        <p className="mt-1 text-xs text-rose-600">{errors.payment_instructions}</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </section>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded-xl bg-[#3525cd] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a1da8] disabled:opacity-60"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
