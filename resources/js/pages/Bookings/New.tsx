import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { formatRupiah } from '@/lib/format';
import type { Business, ServiceItem, StaffItem } from '@/types';

interface NewBookingProps {
    business: Business;
    services: ServiceItem[];
    staffList: StaffItem[];
    today: string;
}

export default function BookingsNew({ services, staffList, today }: NewBookingProps) {
    const { data, setData, post, processing, errors } = useForm({
        service_id: services[0]?.id ? String(services[0].id) : '',
        staff_id: 'any',
        date: today,
        start_at: '09:00',
        status: 'confirmed',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        customer_notes: '',
        internal_notes: '',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/app/bookings');
    };

    return (
        <AppLayout title="Tambah Booking Manual">
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <Link href="/app/bookings" className="text-xs font-semibold text-[#3525cd] hover:underline">
                            &larr; Kembali ke Daftar Booking
                        </Link>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900">Tambah Booking Manual</h1>
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700">Layanan</label>
                            <select
                                value={data.service_id}
                                onChange={(e) => setData('service_id', e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            >
                                {services.map((svc) => (
                                    <option key={svc.id} value={String(svc.id)}>
                                        {svc.name} ({formatRupiah(svc.price)})
                                    </option>
                                ))}
                            </select>
                            {errors.service_id && <p className="mt-1 text-xs text-rose-600">{errors.service_id}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700">Staf</label>
                            <select
                                value={data.staff_id}
                                onChange={(e) => setData('staff_id', e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            >
                                <option value="any">Siapa Saja Tersedia</option>
                                {staffList.map((member) => (
                                    <option key={member.id} value={String(member.id)}>
                                        {member.name}
                                    </option>
                                ))}
                            </select>
                            {errors.staff_id && <p className="mt-1 text-xs text-rose-600">{errors.staff_id}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700">Tanggal</label>
                            <input
                                type="date"
                                value={data.date}
                                onChange={(e) => setData('date', e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700">Jam Mulai (HH:MM)</label>
                            <input
                                type="time"
                                value={data.start_at}
                                onChange={(e) => setData('start_at', e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            {errors.start_at && <p className="mt-1 text-xs text-rose-600">{errors.start_at}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700">Nama Pelanggan</label>
                            <input
                                type="text"
                                required
                                value={data.customer_name}
                                onChange={(e) => setData('customer_name', e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            {errors.customer_name && (
                                <p className="mt-1 text-xs text-rose-600">{errors.customer_name}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700">Nomor WhatsApp</label>
                            <input
                                type="tel"
                                required
                                placeholder="081234567890"
                                value={data.customer_phone}
                                onChange={(e) => setData('customer_phone', e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                            {errors.customer_phone && (
                                <p className="mt-1 text-xs text-rose-600">{errors.customer_phone}</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700">Catatan Internal Staf</label>
                        <textarea
                            rows={2}
                            value={data.internal_notes}
                            onChange={(e) => setData('internal_notes', e.target.value)}
                            className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-xl bg-[#3525cd] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan Booking Manual'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
