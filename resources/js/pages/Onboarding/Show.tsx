import { Form } from '@inertiajs/react';

import AppLayout from '@/layouts/AppLayout';

interface Props {
    defaultName: string;
}

export default function OnboardingShow({ defaultName }: Props) {
    return (
        <AppLayout title="Setup Bisnis">
            <div className="mx-auto max-w-2xl">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 border-b border-slate-100 pb-5">
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-[#3525cd]">
                            Langkah Awal
                        </span>
                        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                            Lengkapi Profil Bisnis Anda
                        </h1>
                        <p className="mt-1.5 text-sm text-slate-600">
                            Informasi ini digunakan untuk membuat halaman booking publik{' '}
                            <span className="font-mono text-xs text-slate-700">/b/slug-toko</span> dan menentukan zona
                            waktu jadwal staf.
                        </p>
                    </div>

                    <Form action="/app/onboarding" method="post" className="space-y-5">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                                        Nama Bisnis / Toko
                                    </label>
                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        required
                                        defaultValue={defaultName}
                                        placeholder="Contoh: Barbershop Alpha"
                                        className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                    />
                                    {errors.name && (
                                        <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.name}</p>
                                    )}
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="slug" className="block text-sm font-medium text-slate-700">
                                            Slug Link Booking (Opsional)
                                        </label>
                                        <input
                                            id="slug"
                                            name="slug"
                                            type="text"
                                            placeholder="otomatis-dari-nama"
                                            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 shadow-xs outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                        />
                                        {errors.slug && (
                                            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.slug}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="timezone" className="block text-sm font-medium text-slate-700">
                                            Zona Waktu Operasional
                                        </label>
                                        <select
                                            id="timezone"
                                            name="timezone"
                                            defaultValue="Asia/Jakarta"
                                            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                        >
                                            <option value="Asia/Jakarta">WIB — Asia/Jakarta</option>
                                            <option value="Asia/Makassar">WITA — Asia/Makassar</option>
                                            <option value="Asia/Jayapura">WIT — Asia/Jayapura</option>
                                        </select>
                                        {errors.timezone && (
                                            <p className="mt-1.5 text-xs font-medium text-rose-600">
                                                {errors.timezone}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                                            Nomor WhatsApp Toko
                                        </label>
                                        <input
                                            id="phone"
                                            name="phone"
                                            type="text"
                                            placeholder="081234567890"
                                            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                        />
                                        {errors.phone && (
                                            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.phone}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="google_maps_url"
                                            className="block text-sm font-medium text-slate-700"
                                        >
                                            Link Google Maps (Opsional)
                                        </label>
                                        <input
                                            id="google_maps_url"
                                            name="google_maps_url"
                                            type="url"
                                            placeholder="https://maps.google.com/..."
                                            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                        />
                                        {errors.google_maps_url && (
                                            <p className="mt-1.5 text-xs font-medium text-rose-600">
                                                {errors.google_maps_url}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="address" className="block text-sm font-medium text-slate-700">
                                        Alamat Lengkap
                                    </label>
                                    <textarea
                                        id="address"
                                        name="address"
                                        rows={2}
                                        placeholder="Jl. Kemang Raya No. 18, Jakarta Selatan"
                                        className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                    />
                                    {errors.address && (
                                        <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.address}</p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                                        Deskripsi Singkat (Opsional)
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        rows={2}
                                        placeholder="Layanan unggulan dan jam buka toko Anda."
                                        className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                    />
                                    {errors.description && (
                                        <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.description}</p>
                                    )}
                                </div>

                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="w-full cursor-pointer rounded-xl bg-[#3525cd] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {processing ? 'Menyimpan...' : 'Simpan & Masuk ke Dashboard'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </div>
            </div>
        </AppLayout>
    );
}
