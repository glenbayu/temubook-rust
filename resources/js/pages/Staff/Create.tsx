import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '@/layouts/AppLayout';

export default function CreateStaff() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone: '',
        is_active: true,
    });

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        post('/app/staff');
    };

    return (
        <AppLayout title="Tambah Staff">
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tambah Staff Baru</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Setelah disimpan, Anda dapat langsung mengatur layanan yang dikuasai serta jadwal kerjanya.
                        </p>
                    </div>
                    <Link
                        href="/app/staff"
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        Kembali
                    </Link>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
                >
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                            Nama Lengkap Staff
                        </label>
                        <input
                            id="name"
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Contoh: Budi Santoso"
                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                            required
                        />
                        {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                                Email Kontak (opsional)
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
                                Nomor WhatsApp (opsional)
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
                    </div>

                    <label className="flex items-center gap-2.5 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="size-4 rounded border-slate-300 text-[#3525cd] focus:ring-[#3525cd]"
                        />
                        <span>Aktifkan staff ini untuk menerima reservasi</span>
                    </label>

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                        <Link
                            href="/app/staff"
                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded-xl bg-[#3525cd] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8] disabled:opacity-60"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan & Atur Jadwal'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
