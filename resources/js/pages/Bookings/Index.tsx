import { Link, router } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { formatBusinessDateTime, formatRupiah } from '@/lib/format';
import type { BookingSource, BookingStatus, Business, DpStatus, StaffItem } from '@/types';

interface BookingRow {
    id: number;
    booking_reference: string;
    start_at: string;
    end_at: string;
    status: BookingStatus;
    dp_status: DpStatus;
    dp_amount_required: string;
    price_snapshot: string;
    service_name_snapshot: string;
    duration_minutes_snapshot: number;
    source: BookingSource;
    customer_name: string;
    customer_phone: string;
    staff_id: number;
    staff_name: string;
}

interface BookingsIndexProps {
    business: Business;
    bookings: BookingRow[];
    staffList: StaffItem[];
    filters: {
        date_from: string;
        date_to: string;
        staff_id: number | null;
        status: string;
        search: string;
    };
    canCreateManual: boolean;
}

const STATUS_BADGES: Record<BookingStatus, { label: string; cls: string }> = {
    pending: { label: 'Menunggu', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
    confirmed: { label: 'Terkonfirmasi', cls: 'bg-blue-50 text-blue-700 ring-blue-600/20' },
    completed: { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
    cancelled: { label: 'Dibatalkan', cls: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
    no_show: { label: 'Tidak Hadir', cls: 'bg-slate-100 text-slate-700 ring-slate-600/20' },
};

export default function BookingsIndex({ business, bookings, staffList, filters, canCreateManual }: BookingsIndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState(filters.status);
    const [staffId, setStaffId] = useState(filters.staff_id ? String(filters.staff_id) : '');
    const [dateFrom, setDateFrom] = useState(filters.date_from);
    const [dateTo, setDateTo] = useState(filters.date_to);

    const handleFilter = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(
            '/app/bookings',
            {
                search: search || undefined,
                status: status || undefined,
                staff_id: staffId || undefined,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
            },
            { preserveState: true },
        );
    };

    return (
        <AppLayout title="Daftar Booking">
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Daftar Booking</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Pantau janji temu, status DP, dan proses konfirmasi pelanggan.
                        </p>
                    </div>
                    {canCreateManual && (
                        <Link
                            href="/app/bookings/new"
                            className="inline-flex items-center justify-center rounded-xl bg-[#3525cd] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
                        >
                            + Booking Manual
                        </Link>
                    )}
                </div>

                <form
                    onSubmit={handleFilter}
                    className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:grid-cols-6"
                >
                    <input
                        type="text"
                        placeholder="Cari kode / nama / WA..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
                    />
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                        <option value="">Semua Status</option>
                        <option value="pending">Menunggu</option>
                        <option value="confirmed">Terkonfirmasi</option>
                        <option value="completed">Selesai</option>
                        <option value="cancelled">Dibatalkan</option>
                        <option value="no_show">Tidak Hadir</option>
                    </select>
                    {canCreateManual && (
                        <select
                            value={staffId}
                            onChange={(e) => setStaffId(e.target.value)}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                            <option value="">Semua Staf</option>
                            {staffList.map((member) => (
                                <option key={member.id} value={String(member.id)}>
                                    {member.name}
                                </option>
                            ))}
                        </select>
                    )}
                    <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                        <button
                            type="submit"
                            className="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            Filter
                        </button>
                    </div>
                </form>

                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                    {bookings.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-500">
                            Belum ada data booking yang sesuai filter.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-sm">
                                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-4 py-3">Referensi</th>
                                        <th className="px-4 py-3">Pelanggan</th>
                                        <th className="px-4 py-3">Layanan &amp; Staf</th>
                                        <th className="px-4 py-3">Waktu</th>
                                        <th className="px-4 py-3">Status &amp; DP</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {bookings.map((row) => {
                                        const isWaitingDp =
                                            row.status === 'pending' &&
                                            row.dp_status === 'unpaid' &&
                                            Number(row.dp_amount_required) > 0;
                                        const badge = STATUS_BADGES[row.status];

                                        return (
                                            <tr
                                                key={row.id}
                                                className={
                                                    isWaitingDp
                                                        ? 'bg-amber-50/30 hover:bg-amber-50/50'
                                                        : 'hover:bg-slate-50/70'
                                                }
                                            >
                                                <td className="px-4 py-3 font-mono text-xs font-bold text-[#3525cd]">
                                                    {row.booking_reference}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-semibold text-slate-900">{row.customer_name}</p>
                                                    <p className="font-mono text-xs text-slate-500">
                                                        {row.customer_phone}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-medium text-slate-900">
                                                        {row.service_name_snapshot}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        Staf: {row.staff_name} · {formatRupiah(row.price_snapshot)}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-700">
                                                    {formatBusinessDateTime(row.start_at, business.timezone)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span
                                                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${badge.cls}`}
                                                        >
                                                            {badge.label}
                                                        </span>
                                                        {isWaitingDp && (
                                                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                                                                ⏳ Menunggu DP
                                                            </span>
                                                        )}
                                                        {row.dp_status === 'paid' && (
                                                            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                                                ✓ DP Lunas
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Link
                                                        href={`/app/bookings/${row.id}`}
                                                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                    >
                                                        Detail
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
