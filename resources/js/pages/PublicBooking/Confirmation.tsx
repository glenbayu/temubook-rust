import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

import { formatBusinessDateTime, formatRupiah } from '@/lib/format';
import type { BookingItem, Business, CustomerItem, StaffItem } from '@/types';

interface ConfirmationProps {
    business: Business;
    booking: BookingItem;
    customer: CustomerItem | null;
    staff: StaffItem | null;
    remainingAtLocation: string;
}

function formatWhatsAppTarget(rawPhone: string | null | undefined): string | null {
    if (!rawPhone) return null;
    const digits = rawPhone.replace(/[^0-9]/g, '');
    if (!digits) return null;
    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }
    return digits;
}

export default function PublicBookingConfirmation({
    business,
    booking,
    customer,
    staff,
    remainingAtLocation,
}: ConfirmationProps) {
    const [copied, setCopied] = useState(false);

    const requiresDp = Number(booking.dp_amount_required) > 0;
    const isDpPaid = booking.dp_status === 'paid';
    const isCancelled = booking.status === 'cancelled';
    const isReady = booking.status === 'confirmed' || booking.status === 'completed';

    const handleCopyInstructions = async () => {
        const textToCopy = business.payment_instructions || booking.booking_reference;
        try {
            await navigator.clipboard.writeText(textToCopy);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            setCopied(false);
        }
    };

    const waNumber = formatWhatsAppTarget(business.phone);
    const waMessage = encodeURIComponent(
        requiresDp && !isDpPaid
            ? `Halo ${business.name}, saya ${customer?.name ?? 'Pelanggan'} ingin mengirim bukti transfer DP untuk booking *${booking.booking_reference}* (${booking.service_name_snapshot}) sebesar ${formatRupiah(booking.dp_amount_required)}.`
            : `Halo ${business.name}, saya ${customer?.name ?? 'Pelanggan'} ingin konfirmasi kedatangan untuk booking *${booking.booking_reference}* (${booking.service_name_snapshot}).`,
    );

    const dpBadge = isCancelled
        ? { label: 'TIDAK DIBAYAR / BATAL', cls: 'bg-rose-50 text-rose-700 ring-rose-600/20' }
        : isDpPaid
          ? { label: '✓ LUNAS', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' }
          : requiresDp
            ? { label: 'BELUM DIBAYAR', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20' }
            : { label: 'TANPA DP', cls: 'bg-slate-100 text-slate-700 ring-slate-600/20' };

    return (
        <div className="min-h-screen bg-[#fafbfc] px-4 py-10 text-slate-900 sm:px-6">
            <Head title={`Tiket Booking ${booking.booking_reference} - ${business.name}`} />

            <div className="mx-auto max-w-2xl space-y-6">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Kode Referensi Booking
                            </p>
                            <h1 className="mt-1 font-mono text-2xl font-bold text-[#3525cd]">
                                {booking.booking_reference}
                            </h1>
                        </div>
                        <span
                            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                                isCancelled
                                    ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
                                    : isReady
                                      ? 'bg-blue-50 text-blue-700 ring-blue-600/20'
                                      : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                            }`}
                        >
                            {isCancelled ? 'Dibatalkan' : isReady ? 'Terkonfirmasi' : 'Menunggu Konfirmasi'}
                        </span>
                    </div>

                    {/* Visual Stepper 3 Tahap */}
                    <ol className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-xs">
                        <li className="flex flex-col gap-1.5">
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                                ✓
                            </span>
                            <span className="font-semibold text-slate-900">1. Dipesan</span>
                            <span className="text-slate-500">Data tersimpan</span>
                        </li>

                        <li className="flex flex-col gap-1.5">
                            <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-bold ${
                                    isDpPaid || !requiresDp
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'animate-pulse bg-amber-100 text-amber-700'
                                }`}
                            >
                                {isDpPaid || !requiresDp ? '✓' : '⏳'}
                            </span>
                            <span className="font-semibold text-slate-900">
                                2. {isDpPaid || !requiresDp ? 'DP Diverifikasi' : 'Menunggu DP'}
                            </span>
                            <span className="text-slate-500">
                                {isDpPaid
                                    ? 'Pembayaran diterima'
                                    : requiresDp
                                      ? 'Selesaikan transfer DP'
                                      : 'Tanpa syarat DP'}
                            </span>
                        </li>

                        <li className="flex flex-col gap-1.5">
                            <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-bold ${
                                    isReady ? 'bg-indigo-100 text-[#3525cd]' : 'bg-slate-100 text-slate-500'
                                }`}
                            >
                                {isReady ? '✓' : '🔒'}
                            </span>
                            <span className="font-semibold text-slate-900">
                                3. {isReady ? 'Jadwal Siap' : 'Tiket Terkunci'}
                            </span>
                            <span className="text-slate-500">
                                {isReady ? 'Siap hadir sesuai jadwal' : 'Aktif setelah DP'}
                            </span>
                        </li>
                    </ol>
                </div>

                {/* Detail Jadwal */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                    <h2 className="text-base font-bold text-slate-900">Detail Jadwal</h2>
                    <dl className="mt-3 divide-y divide-slate-100 text-sm">
                        <div className="flex justify-between py-2.5">
                            <dt className="text-slate-500">Bisnis</dt>
                            <dd className="font-semibold text-slate-900">{business.name}</dd>
                        </div>
                        <div className="flex justify-between py-2.5">
                            <dt className="text-slate-500">Layanan</dt>
                            <dd className="font-semibold text-slate-900">
                                {booking.service_name_snapshot} ({booking.duration_minutes_snapshot} menit)
                            </dd>
                        </div>
                        <div className="flex justify-between py-2.5">
                            <dt className="text-slate-500">Staf</dt>
                            <dd className="font-semibold text-slate-900">{staff ? staff.name : '-'}</dd>
                        </div>
                        <div className="flex justify-between py-2.5">
                            <dt className="text-slate-500">Waktu</dt>
                            <dd className="font-semibold text-slate-900">
                                {formatBusinessDateTime(booking.start_at, business.timezone)}
                            </dd>
                        </div>
                        {customer && (
                            <div className="flex justify-between py-2.5">
                                <dt className="text-slate-500">Pemesan</dt>
                                <dd className="font-semibold text-slate-900">
                                    {customer.name} ({customer.phone})
                                </dd>
                            </div>
                        )}
                    </dl>
                </div>

                {/* Transparansi Rincian Biaya & DP */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-slate-900">Rincian Biaya &amp; Pembayaran</h2>
                        <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${dpBadge.cls}`}
                        >
                            {dpBadge.label}
                        </span>
                    </div>

                    <dl className="mt-4 space-y-2.5 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-slate-600">Total Biaya Layanan</dt>
                            <dd className="font-mono font-semibold text-slate-900">
                                {formatRupiah(booking.price_snapshot)}
                            </dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-slate-600">Nominal DP Wajib</dt>
                            <dd className="font-mono font-bold text-[#3525cd]">
                                {formatRupiah(booking.dp_amount_required)}
                            </dd>
                        </div>
                        <div className="flex justify-between border-t border-slate-100 pt-2.5">
                            <dt className="font-semibold text-slate-800">Pelunasan di Lokasi</dt>
                            <dd className="font-mono font-bold text-slate-900">{formatRupiah(remainingAtLocation)}</dd>
                        </div>
                    </dl>

                    <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                        Sisa pelunasan sebesar{' '}
                        <span className="font-mono font-semibold text-slate-800">
                            {formatRupiah(remainingAtLocation)}
                        </span>{' '}
                        dibayarkan langsung di lokasi setelah DP diverifikasi.
                    </p>

                    {business.payment_instructions && (
                        <div className="mt-4 rounded-xl border border-indigo-100 bg-[#eff4ff] p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wide text-[#3525cd]">
                                        Petunjuk Transfer Bank Manual
                                    </p>
                                    <p className="mt-1 whitespace-pre-line font-mono text-sm text-slate-800">
                                        {business.payment_instructions}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleCopyInstructions}
                                    className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#3525cd] shadow-xs ring-1 ring-indigo-200 hover:bg-indigo-50"
                                >
                                    {copied ? 'Tersalin!' : 'Salin Rekening'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href={`/b/${business.slug}`}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Buat Booking Lain
                    </Link>

                    <div className="flex flex-wrap items-center gap-3">
                        {business.google_maps_url && (
                            <a
                                href={business.google_maps_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Buka Google Maps
                            </a>
                        )}
                        {waNumber && (
                            <a
                                href={`https://wa.me/${waNumber}?text=${waMessage}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
                            >
                                {requiresDp && !isDpPaid
                                    ? 'Kirim Bukti Transfer via WhatsApp'
                                    : 'Hubungi Toko via WhatsApp'}
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
