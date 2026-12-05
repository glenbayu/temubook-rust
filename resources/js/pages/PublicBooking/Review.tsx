import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { formatBusinessDateTime, formatRupiah } from '@/lib/format';
import type { Business, DpStatus, ServiceItem, StaffItem } from '@/types';

interface BookingIntent {
    service: ServiceItem;
    staff: StaffItem | null;
    is_any_staff: boolean;
    staff_id: number | null;
    date: string;
    start_at: string;
    end_at: string;
    formatted_time: string;
    dp_amount_required: string;
    dp_status: DpStatus;
    remaining_at_location: string;
    customer: {
        name: string;
        phone: string;
        email: string;
        notes: string;
    };
}

interface ReviewProps {
    business: Business;
    bookingIntent: BookingIntent;
}

export default function PublicBookingReview({ business, bookingIntent }: ReviewProps) {
    const { post, processing } = useForm({
        service_id: String(bookingIntent.service.id),
        staff_id: bookingIntent.staff_id ? String(bookingIntent.staff_id) : 'any',
        date: bookingIntent.date,
        start_at: bookingIntent.start_at,
        end_at: bookingIntent.end_at,
        customer_name: bookingIntent.customer.name,
        customer_phone: bookingIntent.customer.phone,
        customer_email: bookingIntent.customer.email,
        customer_notes: bookingIntent.customer.notes,
    });

    const handleConfirm = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post(`/b/${business.slug}/book`);
    };

    const requiresDp = Number(bookingIntent.dp_amount_required) > 0;

    return (
        <div className="min-h-screen bg-[#fafbfc] px-4 py-10 text-slate-900 sm:px-6">
            <Head title={`Review Booking - ${business.name}`} />

            <div className="mx-auto max-w-2xl space-y-6">
                <div>
                    <Link href={`/b/${business.slug}`} className="text-sm font-semibold text-[#3525cd] hover:underline">
                        &larr; Ubah Jadwal atau Layanan
                    </Link>
                    <h1 className="mt-2 text-2xl font-bold text-slate-900">Review Detail Reservasi</h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Periksa kembali jadwal dan rincian biaya sebelum mengonfirmasi booking di{' '}
                        <span className="font-semibold text-slate-800">{business.name}</span>.
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                    <dl className="divide-y divide-slate-100 text-sm">
                        <div className="flex justify-between py-3">
                            <dt className="text-slate-500">Layanan</dt>
                            <dd className="font-semibold text-slate-900">
                                {bookingIntent.service.name} ({bookingIntent.service.duration_minutes} menit)
                            </dd>
                        </div>
                        <div className="flex justify-between py-3">
                            <dt className="text-slate-500">Staf</dt>
                            <dd className="font-semibold text-slate-900">
                                {bookingIntent.staff ? bookingIntent.staff.name : 'Siapa Saja'}
                            </dd>
                        </div>
                        <div className="flex justify-between py-3">
                            <dt className="text-slate-500">Waktu Kunjungan</dt>
                            <dd className="font-semibold text-slate-900">
                                {formatBusinessDateTime(bookingIntent.start_at, business.timezone)}
                            </dd>
                        </div>
                        <div className="flex justify-between py-3">
                            <dt className="text-slate-500">Nama Pemesan</dt>
                            <dd className="font-semibold text-slate-900">{bookingIntent.customer.name}</dd>
                        </div>
                        <div className="flex justify-between py-3">
                            <dt className="text-slate-500">Nomor WhatsApp</dt>
                            <dd className="font-mono font-medium text-slate-900">{bookingIntent.customer.phone}</dd>
                        </div>
                    </dl>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                    <h2 className="text-base font-bold text-slate-900">Rincian Biaya &amp; DP</h2>
                    <dl className="mt-4 space-y-2.5 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-slate-600">Total Biaya Layanan</dt>
                            <dd className="font-mono font-semibold text-slate-900">
                                {formatRupiah(bookingIntent.service.price)}
                            </dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-slate-600">Nominal DP Wajib</dt>
                            <dd className="font-mono font-bold text-[#3525cd]">
                                {requiresDp ? formatRupiah(bookingIntent.dp_amount_required) : 'Rp 0 (Tanpa DP)'}
                            </dd>
                        </div>
                        <div className="flex justify-between border-t border-slate-100 pt-2.5">
                            <dt className="font-semibold text-slate-800">Pelunasan di Lokasi</dt>
                            <dd className="font-mono font-bold text-slate-900">
                                {formatRupiah(bookingIntent.remaining_at_location)}
                            </dd>
                        </div>
                    </dl>
                    {requiresDp && (
                        <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                            Setelah konfirmasi, silakan selesaikan pembayaran DP sesuai instruksi toko. Sisa pelunasan
                            dibayar di lokasi saat kunjungan.
                        </p>
                    )}
                </div>

                <form onSubmit={handleConfirm} className="flex items-center justify-end gap-3">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex w-full items-center justify-center rounded-xl bg-[#3525cd] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50 sm:w-auto"
                    >
                        {processing ? 'Menyimpan Booking...' : 'Konfirmasi & Buat Booking'}
                    </button>
                </form>
            </div>
        </div>
    );
}
