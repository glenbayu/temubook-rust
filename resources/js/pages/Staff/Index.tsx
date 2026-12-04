import { Link } from '@inertiajs/react';

import AppLayout from '@/layouts/AppLayout';
import type { StaffListItem } from '@/types';

interface StaffIndexProps {
    staffList: StaffListItem[];
}

export default function StaffIndex({ staffList }: StaffIndexProps) {
    return (
        <AppLayout title="Tim & Staff">
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tim & Staff</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Kelola anggota tim, layanan yang ditangani, jam kerja mingguan, dan akses akun login staff.
                        </p>
                    </div>

                    <Link
                        href="/app/staff/create"
                        className="inline-flex items-center justify-center rounded-xl bg-[#3525cd] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a1da8]"
                    >
                        + Tambah Staff
                    </Link>
                </div>

                {staffList.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                        <p className="text-base font-semibold text-slate-900">Belum ada anggota staff</p>
                        <p className="mt-1 text-sm text-slate-500">
                            Tambahkan anggota tim agar pelanggan dapat memilih staff dan slot waktu reservasi.
                        </p>
                        <Link
                            href="/app/staff/create"
                            className="mt-5 inline-flex rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8]"
                        >
                            Tambah Staff Pertama
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                                <thead className="bg-[#fafbfc] text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3.5">Nama Staff</th>
                                        <th className="px-5 py-3.5">Kontak</th>
                                        <th className="px-5 py-3.5">Penugasan</th>
                                        <th className="px-5 py-3.5">Akses & Status</th>
                                        <th className="px-5 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {staffList.map((member) => (
                                        <tr key={member.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">{member.name}</p>
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600">
                                                <p>{member.email || '—'}</p>
                                                <p className="mt-0.5 font-mono text-slate-500">{member.phone || '—'}</p>
                                            </td>
                                            <td className="px-5 py-4 font-mono text-xs text-slate-700">
                                                {member.service_count} layanan · {member.schedule_count} shift
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                            member.is_active
                                                                ? 'bg-emerald-50 text-emerald-700'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {member.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                    {member.has_login_account && (
                                                        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-[#3525cd]">
                                                            Login Aktif
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <Link
                                                        href={`/app/staff/${member.id}/edit`}
                                                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                    >
                                                        Kelola
                                                    </Link>
                                                    <Link
                                                        href={`/app/staff/${member.id}/activation`}
                                                        method={member.is_active ? 'delete' : 'post'}
                                                        as="button"
                                                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                                            member.is_active
                                                                ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                                                : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                                        }`}
                                                    >
                                                        {member.is_active ? 'Nonaktifkan' : 'Aktifkan'}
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
