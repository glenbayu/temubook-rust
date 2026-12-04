import AppLayout from '@/layouts/AppLayout';
import type { Business } from '@/types';

interface Props {
    business: Business;
    metrics: {
        activeServices: number;
        activeStaff: number;
        totalBookings: number;
    };
}

export default function DashboardIndex({ business, metrics }: Props) {
    return (
        <AppLayout title="Dashboard">
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{business.name}</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Link booking publik:{' '}
                            <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-[#3525cd]">
                                /b/{business.slug}
                            </span>{' '}
                            · Zona waktu <span className="font-medium text-slate-800">{business.timezone}</span>
                        </p>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">Layanan Aktif</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-slate-900">{metrics.activeServices}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">Staf Aktif</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-slate-900">{metrics.activeStaff}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">Total Reservasi</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-slate-900">{metrics.totalBookings}</p>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
