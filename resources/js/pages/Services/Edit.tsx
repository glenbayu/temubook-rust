import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { formatDecimalInput } from '@/lib/format';
import type { ServiceItem } from '@/types';

interface EditServiceProps {
    service: ServiceItem;
}

export default function EditService({ service }: EditServiceProps) {
    const { data, setData, post, processing, errors } = useForm({
        name: service.name ?? '',
        description: service.description ?? '',
        duration_minutes: service.duration_minutes ?? 30,
        price: formatDecimalInput(service.price),
        is_active: Boolean(service.is_active),
    });

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        post(`/app/services/${service.id}`);
    };

    return (
        <AppLayout title={`Edit ${service.name}`}>
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Edit Layanan</h1>
                        <p className="mt-1 text-sm text-slate-600">{service.name}</p>
                    </div>
                    <Link
                        href="/app/services"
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
                            Nama Layanan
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
                        <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                            Deskripsi (opsional)
                        </label>
                        <textarea
                            id="description"
                            rows={3}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                        />
                        {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="duration_minutes" className="block text-sm font-medium text-slate-700">
                                Durasi (menit)
                            </label>
                            <input
                                id="duration_minutes"
                                type="number"
                                min={1}
                                max={1440}
                                value={data.duration_minutes}
                                onChange={(e) => setData('duration_minutes', Number(e.target.value))}
                                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                required
                            />
                            {errors.duration_minutes && (
                                <p className="mt-1 text-xs text-rose-600">{errors.duration_minutes}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="price" className="block text-sm font-medium text-slate-700">
                                Harga (Rp)
                            </label>
                            <input
                                id="price"
                                type="number"
                                min={0}
                                step="1000"
                                value={data.price}
                                onChange={(e) => setData('price', e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                required
                            />
                            {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price}</p>}
                        </div>
                    </div>

                    <label className="flex items-center gap-2.5 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="size-4 rounded border-slate-300 text-[#3525cd] focus:ring-[#3525cd]"
                        />
                        <span>Aktifkan layanan di halaman booking pelanggan</span>
                    </label>

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                        <Link
                            href="/app/services"
                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded-xl bg-[#3525cd] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8] disabled:opacity-60"
                        >
                            {processing ? 'Menyimpan...' : 'Perbarui Layanan'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
