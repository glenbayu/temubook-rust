import { Link } from '@inertiajs/react';

import AppLayout from '@/layouts/AppLayout';
import { formatRupiah } from '@/lib/format';
import type { ServiceItem } from '@/types';

interface ServicesIndexProps {
    services: ServiceItem[];
}

export default function ServicesIndex({ services }: ServicesIndexProps) {
    return (
        <AppLayout title="Layanan">
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Katalog Layanan</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Daftar layanan, durasi sesi, serta tarif yang dapat dipilih pelanggan saat booking.
                        </p>
                    </div>

                    <Link
                        href="/app/services/create"
                        className="inline-flex items-center justify-center rounded-xl bg-[#3525cd] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a1da8]"
                    >
                        + Tambah Layanan
                    </Link>
                </div>

                {services.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                        <p className="text-base font-semibold text-slate-900">Belum ada layanan</p>
                        <p className="mt-1 text-sm text-slate-500">
                            Tambahkan layanan pertama Anda agar pelanggan bisa mulai memilih paket reservasi.
                        </p>
                        <Link
                            href="/app/services/create"
                            className="mt-5 inline-flex rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8]"
                        >
                            Tambah Layanan Pertama
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                                <thead className="bg-[#fafbfc] text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3.5">Layanan</th>
                                        <th className="px-5 py-3.5">Durasi</th>
                                        <th className="px-5 py-3.5">Harga</th>
                                        <th className="px-5 py-3.5">Status</th>
                                        <th className="px-5 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {services.map((service) => (
                                        <tr key={service.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">{service.name}</p>
                                                {service.description && (
                                                    <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500">
                                                        {service.description}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-5 py-4 font-mono text-xs text-slate-700">
                                                {service.duration_minutes} menit
                                            </td>
                                            <td className="px-5 py-4 font-mono text-sm font-semibold text-slate-900">
                                                {formatRupiah(service.price)}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                        service.is_active
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {service.is_active ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <Link
                                                        href={`/app/services/${service.id}/edit`}
                                                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <Link
                                                        href={`/app/services/${service.id}/activation`}
                                                        method={service.is_active ? 'delete' : 'post'}
                                                        as="button"
                                                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                            service.is_active
                                                                ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                                                : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                                        }`}
                                                    >
                                                        {service.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
