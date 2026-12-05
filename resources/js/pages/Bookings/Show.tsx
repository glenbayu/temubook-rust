import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { formatBusinessDateTime, formatRupiah } from '@/lib/format';
import type { BookingItem, Business, CustomerItem, StaffItem } from '@/types';

interface BookingShowProps {
    business: Business;
    booking: BookingItem;
    customer: CustomerItem | null;
    staff: StaffItem | null;
    remainingAtLocation: string;
}

function toWaNumber(rawPhone: string | null | undefined): string | null {
    if (!rawPhone) return null;
    const digits = rawPhone.replace(/[^0-9]/g, '');
    if (!digits) return null;
    return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
}

export default function BookingsShow({ business, booking, customer, staff, remainingAtLocation }: BookingShowProps) {
    const statusForm = useForm({
        status: booking.status,
        internal_notes: booking.internal_notes ?? '',
    });

    const dpForm = useForm({
        dp_status: 'paid',
    });

    const handleStatusSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        statusForm.patch(`/app/bookings/${booking.id}/status`);
    };

    const handleMarkDpPaid = () => {
        dpForm.patch(`/app/bookings/${booking.id}/dp-status`);
    };

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const ticketUrl = `${origin}/b/${business.slug}/confirmation/${booking.booking_reference}`;
    const formattedDateTime = formatBusinessDateTime(booking.start_at, business.timezone);
    const waTarget = toWaNumber(customer?.phone);

    const isWaitingDp =
        booking.status === 'pending' && booking.dp_status === 'unpaid' && Number(booking.dp_amount_required) > 0;

    const dpReminderUrl = waTarget
        ? `https://wa.me/${waTarget}?text=${encodeURIComponent(
              `Halo ${customer?.name ?? 'Kak'}, ini pengingat pembayaran DP untuk reservasi *${booking.booking_reference}* di *${business.name}* (${booking.service_name_snapshot}, ${formattedDateTime}) sebesar ${formatRupiah(booking.dp_amount_required)}. Detail tiket: ${ticketUrl}`,
          )}`
        : null;

    const ticketInfoUrl = waTarget
        ? `https://wa.me/${waTarget}?text=${encodeURIComponent(
              `Halo ${customer?.name ?? 'Kak'}, berikut detail tiket reservasi Anda di *${business.name}*:\n- Kode: ${booking.booking_reference}\n- Layanan: ${booking.service_name_snapshot}\n- Staf: ${staff?.name ?? '-'}\n- Waktu: ${formattedDateTime}${business.google_maps_url ? `\n- Lokasi: ${business.google_maps_url}` : ''}\n- Tiket Digital: ${ticketUrl}`,
          )}`
        : null;

    const thankYouUrl = waTarget
        ? `https://wa.me/${waTarget}?text=${encodeURIComponent(
              `Terima kasih ${customer?.name ?? 'Kak'} sudah berkunjung ke *${business.name}* untuk layanan ${booking.service_name_snapshot}. Sampai jumpa di kunjungan berikutnya!`,
          )}`
        : null;

    const freeChatUrl = waTarget ? `https://wa.me/${waTarget}` : null;

    return (
        <AppLayout title={`Booking ${booking.booking_reference}`}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link href="/app/bookings" className="text-xs font-semibold text-[#3525cd] hover:underline">
                            &larr; Kembali ke Daftar Booking
                        </Link>
                        <h1 className="mt-1 font-mono text-2xl font-bold text-slate-900">
                            {booking.booking_reference}
                        </h1>
                    </div>

                    {isWaitingDp && (
                        <button
                            type="button"
                            onClick={handleMarkDpPaid}
                            disabled={dpForm.processing}
                            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
                        >
                            {dpForm.processing ? 'Memproses...' : '✓ Tandai DP Lunas'}
                        </button>
                    )}
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                            <h2 className="text-base font-bold text-slate-900">Informasi Reservasi</h2>
                            <dl className="mt-4 divide-y divide-slate-100 text-sm">
                                <div className="flex justify-between py-2.5">
                                    <dt className="text-slate-500">Pelanggan</dt>
                                    <dd className="font-semibold text-slate-900">
                                        {customer?.name ?? '-'} ({customer?.phone ?? '-'})
                                    </dd>
                                </div>
                                <div className="flex justify-between py-2.5">
                                    <dt className="text-slate-500">Layanan</dt>
                                    <dd className="font-semibold text-slate-900">
                                        {booking.service_name_snapshot} ({booking.duration_minutes_snapshot} menit)
                                    </dd>
                                </div>
                                <div className="flex justify-between py-2.5">
                                    <dt className="text-slate-500">Staf</dt>
                                    <dd className="font-semibold text-slate-900">{staff?.name ?? '-'}</dd>
                                </div>
                                <div className="flex justify-between py-2.5">
                                    <dt className="text-slate-500">Jadwal</dt>
                                    <dd className="font-semibold text-slate-900">{formattedDateTime}</dd>
                                </div>
                                <div className="flex justify-between py-2.5">
                                    <dt className="text-slate-500">Total Biaya</dt>
                                    <dd className="font-mono font-semibold text-slate-900">
                                        {formatRupiah(booking.price_snapshot)}
                                    </dd>
                                </div>
                                <div className="flex justify-between py-2.5">
                                    <dt className="text-slate-500">DP Wajib</dt>
                                    <dd className="font-mono font-semibold text-[#3525cd]">
                                        {formatRupiah(booking.dp_amount_required)} ({booking.dp_status})
                                    </dd>
                                </div>
                                <div className="flex justify-between py-2.5">
                                    <dt className="text-slate-500">Sisa Pelunasan di Lokasi</dt>
                                    <dd className="font-mono font-bold text-slate-900">
                                        {formatRupiah(remainingAtLocation)}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        <form
                            onSubmit={handleStatusSubmit}
                            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                        >
                            <h2 className="text-base font-bold text-slate-900">Perbarui Status &amp; Catatan</h2>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">Status Booking</label>
                                    <select
                                        value={statusForm.data.status}
                                        onChange={(e) =>
                                            statusForm.setData('status', e.target.value as BookingItem['status'])
                                        }
                                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    >
                                        <option value="pending">Menunggu</option>
                                        <option value="confirmed">Terkonfirmasi</option>
                                        <option value="completed">Selesai</option>
                                        <option value="cancelled">Dibatalkan</option>
                                        <option value="no_show">Tidak Hadir</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">
                                        Catatan Internal
                                    </label>
                                    <input
                                        type="text"
                                        value={statusForm.data.internal_notes}
                                        onChange={(e) => statusForm.setData('internal_notes', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={statusForm.processing}
                                    className="rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {statusForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Template WhatsApp Cerdas Multi-Kondisi */}
                    <div className="space-y-4">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                            <h2 className="text-base font-bold text-slate-900">Template WhatsApp Cerdas</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Pesan otomatis menyesuaikan status booking &amp; DP saat ini.
                            </p>

                            <div className="mt-4 space-y-2.5">
                                {isWaitingDp && dpReminderUrl && (
                                    <a
                                        href={dpReminderUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-center rounded-xl bg-amber-500 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-amber-600"
                                    >
                                        Kirim Pengingat DP via WhatsApp
                                    </a>
                                )}

                                {booking.status === 'completed' && thankYouUrl && (
                                    <a
                                        href={thankYouUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-center rounded-xl bg-[#3525cd] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-700"
                                    >
                                        Kirim Ucapan Terima Kasih
                                    </a>
                                )}

                                {booking.status === 'confirmed' && ticketInfoUrl && (
                                    <a
                                        href={ticketInfoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-emerald-700"
                                    >
                                        Kirim Tiket &amp; Info via WhatsApp
                                    </a>
                                )}

                                {isWaitingDp && ticketInfoUrl && (
                                    <a
                                        href={ticketInfoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                        Kirim Info Tiket Lengkap
                                    </a>
                                )}

                                {freeChatUrl && (
                                    <a
                                        href={freeChatUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                    >
                                        Buka Chat Bebas WhatsApp
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
