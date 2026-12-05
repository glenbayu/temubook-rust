import { Head, useForm } from '@inertiajs/react';
import { type FormEvent, useEffect, useState } from 'react';

import { formatRupiah, getTimezoneLabel } from '@/lib/format';
import type { AvailableSlot, Business, ServiceItem, StaffItem } from '@/types';

interface PublicBookingIndexProps {
    business: Business;
    services: ServiceItem[];
    staff: StaffItem[];
    staffByService: Record<string, StaffItem[]>;
    today: string;
}

export default function PublicBookingIndex({ business, services, staffByService, today }: PublicBookingIndexProps) {
    const [slots, setSlots] = useState<AvailableSlot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [slotsError, setSlotsError] = useState<string | null>(null);

    const { data, setData, post, processing, errors } = useForm({
        service_id: services[0]?.id ? String(services[0].id) : '',
        staff_id: 'any',
        date: today,
        start_at: '',
        end_at: '',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        customer_notes: '',
    });

    const selectedService = services.find((svc) => String(svc.id) === data.service_id) ?? null;
    const eligibleStaff = selectedService ? (staffByService[String(selectedService.id)] ?? []) : [];

    useEffect(() => {
        if (!data.service_id || !data.date) {
            setSlots([]);
            return;
        }

        const controller = new AbortController();
        setLoadingSlots(true);
        setSlotsError(null);

        const params = new URLSearchParams({
            service_id: data.service_id,
            date: data.date,
            staff_id: data.staff_id || 'any',
        });

        fetch(`/b/${business.slug}/availability?${params.toString()}`, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
        })
            .then(async (res) => {
                const body = await res.json();
                if (!res.ok || !body.ok) {
                    throw new Error(body.error || 'Gagal memuat slot tersedia.');
                }
                setSlots(body.slots ?? []);
            })
            .catch((err: Error) => {
                if (err.name === 'AbortError') return;
                setSlots([]);
                setSlotsError(err.message || 'Gagal memuat slot tersedia.');
            })
            .finally(() => setLoadingSlots(false));

        return () => controller.abort();
    }, [business.slug, data.service_id, data.date, data.staff_id]);

    const handleServiceChange = (serviceId: string) => {
        setData((prev) => ({
            ...prev,
            service_id: serviceId,
            staff_id: 'any',
            start_at: '',
            end_at: '',
        }));
    };

    const handleSlotSelect = (slot: AvailableSlot) => {
        setData((prev) => ({
            ...prev,
            start_at: slot.start_at,
            end_at: slot.end_at,
        }));
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post(`/b/${business.slug}/review`);
    };

    return (
        <div className="min-h-screen bg-[#fafbfc] text-slate-900">
            <Head title={`${business.name} - Booking Online`} />

            <header className="border-b border-slate-200/80 bg-white">
                <div className="mx-auto flex max-w-4xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div>
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-[#3525cd]">
                            TemuBook Reservasi Online
                        </span>
                        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{business.name}</h1>
                        {business.description && <p className="mt-1 text-sm text-slate-600">{business.description}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                            {business.address && <span>{business.address}</span>}
                            <span>Zona Waktu: {getTimezoneLabel(business.timezone)}</span>
                        </div>
                    </div>

                    {business.google_maps_url && (
                        <a
                            href={business.google_maps_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
                        >
                            Lihat di Google Maps
                        </a>
                    )}
                </div>
            </header>

            <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
                {services.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
                        <p className="text-base font-semibold text-slate-800">
                            Belum ada layanan yang tersedia saat ini.
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                            Silakan hubungi {business.name} secara langsung untuk informasi jadwal.
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                            <h2 className="text-base font-bold text-slate-900">1. Pilih Layanan</h2>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                {services.map((service) => {
                                    const active = String(service.id) === data.service_id;
                                    return (
                                        <button
                                            key={service.id}
                                            type="button"
                                            onClick={() => handleServiceChange(String(service.id))}
                                            className={`rounded-xl border p-4 text-left transition ${
                                                active
                                                    ? 'border-[#3525cd] bg-[#eff4ff] ring-1 ring-[#3525cd]'
                                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <span className="font-semibold text-slate-900">{service.name}</span>
                                                <span className="shrink-0 font-mono text-sm font-bold text-[#3525cd]">
                                                    {formatRupiah(service.price)}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Durasi {service.duration_minutes} menit
                                            </p>
                                            {service.description && (
                                                <p className="mt-2 text-xs text-slate-600">{service.description}</p>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                            {errors.service_id && (
                                <p className="mt-2 text-xs font-medium text-rose-600">{errors.service_id}</p>
                            )}
                        </section>

                        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                            <h2 className="text-base font-bold text-slate-900">2. Pilih Staf &amp; Tanggal</h2>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="staff_id" className="block text-xs font-semibold text-slate-700">
                                        Staf / Kapster / Terapis
                                    </label>
                                    <select
                                        id="staff_id"
                                        value={data.staff_id}
                                        onChange={(e) =>
                                            setData((prev) => ({
                                                ...prev,
                                                staff_id: e.target.value,
                                                start_at: '',
                                                end_at: '',
                                            }))
                                        }
                                        className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    >
                                        <option value="any">Siapa Saja (Tercepat Tersedia)</option>
                                        {eligibleStaff.map((member) => (
                                            <option key={member.id} value={String(member.id)}>
                                                {member.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.staff_id && <p className="mt-1 text-xs text-rose-600">{errors.staff_id}</p>}
                                </div>

                                <div>
                                    <label
                                        htmlFor="booking_date"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Tanggal Kunjungan
                                    </label>
                                    <input
                                        id="booking_date"
                                        type="date"
                                        min={today}
                                        value={data.date}
                                        onChange={(e) =>
                                            setData((prev) => ({
                                                ...prev,
                                                date: e.target.value,
                                                start_at: '',
                                                end_at: '',
                                            }))
                                        }
                                        className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    />
                                    {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date}</p>}
                                </div>
                            </div>

                            <div className="mt-6">
                                <p className="text-xs font-semibold text-slate-700">Pilih Jam Tersedia</p>
                                {loadingSlots ? (
                                    <p className="mt-3 text-sm text-slate-500">Memeriksa jadwal tersedia...</p>
                                ) : slotsError ? (
                                    <p className="mt-3 text-sm text-rose-600">{slotsError}</p>
                                ) : slots.length === 0 ? (
                                    <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                                        Tidak ada slot tersedia pada tanggal ini. Silakan pilih tanggal atau staf lain.
                                    </p>
                                ) : (
                                    <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                                        {slots.map((slot) => {
                                            const selected = data.start_at === slot.start_at;
                                            return (
                                                <button
                                                    key={slot.start_at}
                                                    type="button"
                                                    onClick={() => handleSlotSelect(slot)}
                                                    className={`rounded-xl border px-3 py-2.5 font-mono text-sm font-semibold transition ${
                                                        selected
                                                            ? 'border-[#3525cd] bg-[#3525cd] text-white shadow-xs'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:border-[#3525cd] hover:text-[#3525cd]'
                                                    }`}
                                                >
                                                    {slot.formatted_time}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                                {errors.start_at && (
                                    <p className="mt-2 text-xs font-medium text-rose-600">{errors.start_at}</p>
                                )}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                            <h2 className="text-base font-bold text-slate-900">3. Data Pemesan (Tanpa Login)</h2>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="customer_name"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Nama Lengkap
                                    </label>
                                    <input
                                        id="customer_name"
                                        type="text"
                                        required
                                        placeholder="Contoh: Budi Santoso"
                                        value={data.customer_name}
                                        onChange={(e) => setData('customer_name', e.target.value)}
                                        className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#3525cd] focus:outline-none"
                                    />
                                    {errors.customer_name && (
                                        <p className="mt-1 text-xs text-rose-600">{errors.customer_name}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="customer_phone"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Nomor WhatsApp
                                    </label>
                                    <input
                                        id="customer_phone"
                                        type="tel"
                                        required
                                        placeholder="081234567890"
                                        value={data.customer_phone}
                                        onChange={(e) => setData('customer_phone', e.target.value)}
                                        className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#3525cd] focus:outline-none"
                                    />
                                    {errors.customer_phone && (
                                        <p className="mt-1 text-xs text-rose-600">{errors.customer_phone}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="customer_email"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Email (Opsional)
                                    </label>
                                    <input
                                        id="customer_email"
                                        type="email"
                                        placeholder="nama@email.com"
                                        value={data.customer_email}
                                        onChange={(e) => setData('customer_email', e.target.value)}
                                        className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#3525cd] focus:outline-none"
                                    />
                                    {errors.customer_email && (
                                        <p className="mt-1 text-xs text-rose-600">{errors.customer_email}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="customer_notes"
                                        className="block text-xs font-semibold text-slate-700"
                                    >
                                        Catatan Tambahan (Opsional)
                                    </label>
                                    <input
                                        id="customer_notes"
                                        type="text"
                                        placeholder="Permintaan khusus..."
                                        value={data.customer_notes}
                                        onChange={(e) => setData('customer_notes', e.target.value)}
                                        className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#3525cd] focus:outline-none"
                                    />
                                    {errors.customer_notes && (
                                        <p className="mt-1 text-xs text-rose-600">{errors.customer_notes}</p>
                                    )}
                                </div>
                            </div>
                        </section>

                        <div className="flex items-center justify-end gap-3">
                            <button
                                type="submit"
                                disabled={processing || !data.start_at}
                                className="inline-flex items-center justify-center rounded-xl bg-[#3525cd] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {processing ? 'Memproses...' : 'Lanjut ke Review Booking'}
                            </button>
                        </div>
                    </form>
                )}
            </main>
        </div>
    );
}
