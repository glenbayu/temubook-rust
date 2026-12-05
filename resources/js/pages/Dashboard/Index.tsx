import { Link } from '@inertiajs/react';

import AppLayout from '@/layouts/AppLayout';
import { formatBusinessDateTime, formatRupiah } from '@/lib/format';
import type { BookingStatus, Business, DpStatus } from '@/types';

interface UpcomingBooking {
    id: number;
    booking_reference: string;
    start_at: string;
    status: BookingStatus;
    dp_status: DpStatus;
    dp_amount_required: string;
    service_name_snapshot: string;
    price_snapshot: string;
    customer_name: string;
    customer_phone: string;
    staff_name: string;
}

interface Props {
    business: Business;
    metrics: {
        activeServices: number;
        activeStaff: number;
        totalBookings: number;
        todayBookings: number;
        weekBookings: number;
        pendingBookings: number;
        completedBookings: number;
        estimatedRevenue: string;
    };
    upcomingBookings: UpcomingBooking[];
}

export default function DashboardIndex({ business, metrics, upcomingBookings }: Props) {
    return (
        <AppLayout title="Dashboard">
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{business.name}</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Link booking publik:{' '}
                            <Link
                                href={`/b/${business.slug}`}
                                className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-[#3525cd] hover:underline"
                            >
                                /b/{business.slug}
                            </Link>{' '}
                            · Zona waktu <span className="font-medium text-slate-800">{business.timezone}</span>
                        </p>
                    </div>
                    <Link
                        href="/app/bookings"
                        className="inline-flex items-center justify-center rounded-xl bg-[#3525cd] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
                    >
                        Kelola Booking
                    </Link>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Hari Ini</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-slate-900">{metrics.todayBookings}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Minggu Ini</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-slate-900">{metrics.weekBookings}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Menunggu</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-amber-600">{metrics.pendingBookings}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Selesai</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-emerald-600">
                            {metrics.completedBookings}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#3525cd]">Estimasi Omset</p>
                        <p className="mt-2 font-mono text-xl font-bold text-[#3525cd]">
                            {formatRupiah(metrics.estimatedRevenue)}
                        </p>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-slate-900">Janji Temu Mendatang</h2>
                        <Link href="/app/bookings" className="text-xs font-semibold text-[#3525cd] hover:underline">
                            Lihat Semua &rarr;
                        </Link>
                    </div>

                    {upcomingBookings.length === 0 ? (
                        <p className="mt-4 text-sm text-slate-500">Belum ada janji temu mendatang.</p>
                    ) : (
                        <div className="mt-4 divide-y divide-slate-100">
                            {upcomingBookings.map((item) => (
                                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <div>
                                        <Link
                                            href={`/app/bookings/${item.id}`}
                                            className="font-mono text-xs font-bold text-[#3525cd] hover:underline"
                                        >
                                            {item.booking_reference}
                                        </Link>
                                        <p className="text-sm font-semibold text-slate-900">
                                            {item.customer_name} · {item.service_name_snapshot}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {formatBusinessDateTime(item.start_at, business.timezone)} · Staf:{' '}
                                            {item.staff_name}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/app/bookings/${item.id}`}
                                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                        Detail
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
