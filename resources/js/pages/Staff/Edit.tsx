import { Link, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { DAY_OPTIONS, formatBusinessDateTime, formatRupiah, formatScheduleTime, getTimezoneLabel } from '@/lib/format';
import type { AuthUser, BlockedTimeItem, ServiceItem, StaffItem, StaffScheduleItem } from '@/types';

interface EditStaffProps {
    staff: StaffItem;
    services: ServiceItem[];
    assignedServiceIds: number[];
    schedules: StaffScheduleItem[];
    blockedTimes: BlockedTimeItem[];
    staffUser: AuthUser | null;
    timezone: string;
}

export default function EditStaff({
    staff,
    services,
    assignedServiceIds,
    schedules,
    blockedTimes,
    staffUser,
    timezone,
}: EditStaffProps) {
    const profileForm = useForm({
        name: staff.name ?? '',
        email: staff.email ?? '',
        phone: staff.phone ?? '',
        is_active: Boolean(staff.is_active),
    });

    const serviceForm = useForm<{ service_ids: number[] }>({
        service_ids: assignedServiceIds ?? [],
    });

    const addScheduleForm = useForm({
        day_of_week: 1,
        start_time: '09:00',
        end_time: '17:00',
    });

    const [editingScheduleId, setEditingScheduleId] = useState<number | null>(null);
    const editScheduleForm = useForm({
        day_of_week: 1,
        start_time: '09:00',
        end_time: '17:00',
    });

    const blockedTimeForm = useForm({
        start_at: '',
        end_at: '',
        reason: '',
    });

    const createUserForm = useForm({
        email: staff.email ?? '',
        password: '',
        password_confirmation: '',
    });

    const resetPasswordForm = useForm({
        password: '',
        password_confirmation: '',
    });

    const handleProfileSubmit = (event: FormEvent) => {
        event.preventDefault();
        profileForm.post(`/app/staff/${staff.id}`, { preserveScroll: true });
    };

    const toggleService = (serviceId: number) => {
        const exists = serviceForm.data.service_ids.includes(serviceId);
        const nextIds = exists
            ? serviceForm.data.service_ids.filter((id) => id !== serviceId)
            : [...serviceForm.data.service_ids, serviceId];
        serviceForm.setData('service_ids', nextIds);
    };

    const handleServicesSubmit = (event: FormEvent) => {
        event.preventDefault();
        serviceForm.put(`/app/staff/${staff.id}/services`, { preserveScroll: true });
    };

    const handleAddSchedule = (event: FormEvent) => {
        event.preventDefault();
        addScheduleForm.post(`/app/staff/${staff.id}/schedules`, { preserveScroll: true });
    };

    const startEditingSchedule = (schedule: StaffScheduleItem) => {
        setEditingScheduleId(schedule.id);
        editScheduleForm.setData({
            day_of_week: schedule.day_of_week,
            start_time: formatScheduleTime(schedule.start_time),
            end_time: formatScheduleTime(schedule.end_time),
        });
    };

    const handleEditScheduleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (editingScheduleId === null) {
            return;
        }

        editScheduleForm.patch(`/app/staff/${staff.id}/schedules/${editingScheduleId}`, {
            preserveScroll: true,
            onSuccess: () => setEditingScheduleId(null),
        });
    };

    const handleAddBlockedTime = (event: FormEvent) => {
        event.preventDefault();
        blockedTimeForm.post(`/app/staff/${staff.id}/blocked-times`, {
            preserveScroll: true,
            onSuccess: () => blockedTimeForm.reset(),
        });
    };

    const handleCreateUser = (event: FormEvent) => {
        event.preventDefault();
        createUserForm.post(`/app/staff/${staff.id}/user`, {
            preserveScroll: true,
            onSuccess: () => createUserForm.reset('password', 'password_confirmation'),
        });
    };

    const handleResetPassword = (event: FormEvent) => {
        event.preventDefault();
        resetPasswordForm.patch(`/app/staff/${staff.id}/user`, {
            preserveScroll: true,
            onSuccess: () => resetPasswordForm.reset(),
        });
    };

    return (
        <AppLayout title={`Kelola ${staff.name}`}>
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kelola Staff: {staff.name}</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Atur profil, penugasan layanan, shift kerja mingguan, waktu libur, dan akun login staff.
                        </p>
                    </div>
                    <Link
                        href="/app/staff"
                        className="inline-flex rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        Kembali ke Daftar Staff
                    </Link>
                </div>

                {/* 1. Profil Staff */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900">1. Profil Staff</h2>

                    <form onSubmit={handleProfileSubmit} className="mt-5 space-y-5">
                        <div className="grid gap-5 sm:grid-cols-3">
                            <div>
                                <label htmlFor="staff-name" className="block text-sm font-medium text-slate-700">
                                    Nama Staff
                                </label>
                                <input
                                    id="staff-name"
                                    type="text"
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                    required
                                />
                                {profileForm.errors.name && (
                                    <p className="mt-1 text-xs text-rose-600">{profileForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="staff-email" className="block text-sm font-medium text-slate-700">
                                    Email Kontak
                                </label>
                                <input
                                    id="staff-email"
                                    type="email"
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                />
                                {profileForm.errors.email && (
                                    <p className="mt-1 text-xs text-rose-600">{profileForm.errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="staff-phone" className="block text-sm font-medium text-slate-700">
                                    Nomor WhatsApp
                                </label>
                                <input
                                    id="staff-phone"
                                    type="text"
                                    value={profileForm.data.phone}
                                    onChange={(e) => profileForm.setData('phone', e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#3525cd] focus:outline-none"
                                />
                                {profileForm.errors.phone && (
                                    <p className="mt-1 text-xs text-rose-600">{profileForm.errors.phone}</p>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                            <label className="flex items-center gap-2.5 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={profileForm.data.is_active}
                                    onChange={(e) => profileForm.setData('is_active', e.target.checked)}
                                    className="size-4 rounded border-slate-300 text-[#3525cd] focus:ring-[#3525cd]"
                                />
                                <span>Staff aktif dan tersedia di halaman booking</span>
                            </label>

                            <button
                                type="submit"
                                disabled={profileForm.processing}
                                className="cursor-pointer rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8] disabled:opacity-60"
                            >
                                {profileForm.processing ? 'Menyimpan...' : 'Simpan Profil'}
                            </button>
                        </div>
                    </form>
                </section>

                {/* 2. Penugasan Layanan */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900">2. Penugasan Layanan</h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Pilih layanan yang dikerjakan oleh staff ini. Hanya layanan aktif (atau yang sudah tertaut) yang
                        ditampilkan.
                    </p>

                    <form onSubmit={handleServicesSubmit} className="mt-5 space-y-4">
                        {services.length === 0 ? (
                            <p className="rounded-xl bg-[#fafbfc] p-4 text-sm text-slate-500">
                                Belum ada layanan aktif. Tambahkan layanan terlebih dahulu di menu Layanan.
                            </p>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {services.map((service) => {
                                    const checked = serviceForm.data.service_ids.includes(service.id);

                                    return (
                                        <label
                                            key={service.id}
                                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                                                checked
                                                    ? 'border-[#3525cd]/40 bg-[#3525cd]/5'
                                                    : 'border-slate-200 hover:bg-slate-50'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleService(service.id)}
                                                className="mt-0.5 size-4 rounded border-slate-300 text-[#3525cd] focus:ring-[#3525cd]"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="truncate text-sm font-semibold text-slate-900">
                                                        {service.name}
                                                    </span>
                                                    {!service.is_active && (
                                                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                                            Nonaktif
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-0.5 font-mono text-xs text-slate-500">
                                                    {service.duration_minutes} menit · {formatRupiah(service.price)}
                                                </p>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        )}

                        {serviceForm.errors.service_ids && (
                            <p className="text-xs text-rose-600">{serviceForm.errors.service_ids}</p>
                        )}

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={serviceForm.processing}
                                className="cursor-pointer rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8] disabled:opacity-60"
                            >
                                {serviceForm.processing ? 'Menyimpan...' : 'Simpan Layanan Staff'}
                            </button>
                        </div>
                    </form>
                </section>

                {/* 3. Jadwal Kerja Mingguan */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900">3. Jadwal Kerja Mingguan</h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Anda dapat menambahkan beberapa shift terpisah pada hari yang sama (misalnya shift pagi dan
                        sore).
                    </p>

                    <form
                        onSubmit={handleAddSchedule}
                        className="mt-5 grid items-end gap-4 rounded-xl border border-slate-200/80 bg-[#fafbfc] p-4 sm:grid-cols-4"
                    >
                        <div>
                            <label htmlFor="schedule-day" className="block text-xs font-semibold text-slate-600">
                                Hari
                            </label>
                            <select
                                id="schedule-day"
                                value={addScheduleForm.data.day_of_week}
                                onChange={(e) => addScheduleForm.setData('day_of_week', Number(e.target.value))}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                            >
                                {DAY_OPTIONS.map((day) => (
                                    <option key={day.value} value={day.value}>
                                        {day.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="schedule-start" className="block text-xs font-semibold text-slate-600">
                                Jam Mulai
                            </label>
                            <input
                                id="schedule-start"
                                type="time"
                                value={addScheduleForm.data.start_time}
                                onChange={(e) => addScheduleForm.setData('start_time', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="schedule-end" className="block text-xs font-semibold text-slate-600">
                                Jam Selesai
                            </label>
                            <input
                                id="schedule-end"
                                type="time"
                                value={addScheduleForm.data.end_time}
                                onChange={(e) => addScheduleForm.setData('end_time', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={addScheduleForm.processing}
                            className="cursor-pointer rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8] disabled:opacity-60"
                        >
                            + Tambah Shift
                        </button>

                        {(addScheduleForm.errors.start_time ||
                            addScheduleForm.errors.end_time ||
                            addScheduleForm.errors.day_of_week) && (
                            <p className="text-xs text-rose-600 sm:col-span-4">
                                {addScheduleForm.errors.start_time ||
                                    addScheduleForm.errors.end_time ||
                                    addScheduleForm.errors.day_of_week}
                            </p>
                        )}
                    </form>

                    <div className="mt-6 grid gap-3 md:grid-cols-2">
                        {DAY_OPTIONS.map((day) => {
                            const daySchedules = schedules.filter((s) => s.day_of_week === day.value);

                            return (
                                <div key={day.value} className="rounded-xl border border-slate-200/80 p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-bold text-slate-900">{day.label}</span>
                                        <span className="text-xs text-slate-500">
                                            {daySchedules.length > 0 ? `${daySchedules.length} shift` : 'Libur'}
                                        </span>
                                    </div>

                                    {daySchedules.length > 0 && (
                                        <div className="mt-3 space-y-2">
                                            {daySchedules.map((schedule) => (
                                                <div
                                                    key={schedule.id}
                                                    className="rounded-lg border border-slate-100 bg-[#fafbfc] px-3 py-2"
                                                >
                                                    {editingScheduleId === schedule.id ? (
                                                        <form onSubmit={handleEditScheduleSubmit} className="space-y-2">
                                                            <div className="grid grid-cols-3 gap-2">
                                                                <select
                                                                    value={editScheduleForm.data.day_of_week}
                                                                    onChange={(e) =>
                                                                        editScheduleForm.setData(
                                                                            'day_of_week',
                                                                            Number(e.target.value),
                                                                        )
                                                                    }
                                                                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                                                                >
                                                                    {DAY_OPTIONS.map((d) => (
                                                                        <option key={d.value} value={d.value}>
                                                                            {d.label}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                <input
                                                                    type="time"
                                                                    value={editScheduleForm.data.start_time}
                                                                    onChange={(e) =>
                                                                        editScheduleForm.setData(
                                                                            'start_time',
                                                                            e.target.value,
                                                                        )
                                                                    }
                                                                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs"
                                                                />
                                                                <input
                                                                    type="time"
                                                                    value={editScheduleForm.data.end_time}
                                                                    onChange={(e) =>
                                                                        editScheduleForm.setData(
                                                                            'end_time',
                                                                            e.target.value,
                                                                        )
                                                                    }
                                                                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs"
                                                                />
                                                            </div>
                                                            {(editScheduleForm.errors.start_time ||
                                                                editScheduleForm.errors.end_time) && (
                                                                <p className="text-xs text-rose-600">
                                                                    {editScheduleForm.errors.start_time ||
                                                                        editScheduleForm.errors.end_time}
                                                                </p>
                                                            )}
                                                            <div className="flex justify-end gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditingScheduleId(null)}
                                                                    className="cursor-pointer rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-200"
                                                                >
                                                                    Batal
                                                                </button>
                                                                <button
                                                                    type="submit"
                                                                    disabled={editScheduleForm.processing}
                                                                    className="cursor-pointer rounded bg-[#3525cd] px-2.5 py-1 text-xs font-semibold text-white"
                                                                >
                                                                    Simpan
                                                                </button>
                                                            </div>
                                                        </form>
                                                    ) : (
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="font-mono text-xs font-semibold text-slate-800">
                                                                {formatScheduleTime(schedule.start_time)} –{' '}
                                                                {formatScheduleTime(schedule.end_time)}
                                                            </span>
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => startEditingSchedule(schedule)}
                                                                    className="cursor-pointer text-xs font-medium text-[#3525cd] hover:underline"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <Link
                                                                    href={`/app/staff/${staff.id}/schedules/${schedule.id}`}
                                                                    method="delete"
                                                                    as="button"
                                                                    preserveScroll
                                                                    className="cursor-pointer text-xs font-medium text-rose-600 hover:underline"
                                                                >
                                                                    Hapus
                                                                </Link>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* 4. Waktu Libur & Istirahat */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900">4. Waktu Libur & Istirahat (Blocked Time)</h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Blokir tanggal atau jam tertentu menggunakan zona waktu bisnis ({getTimezoneLabel(timezone)}).
                    </p>

                    <form
                        onSubmit={handleAddBlockedTime}
                        className="mt-5 grid items-end gap-4 rounded-xl border border-slate-200/80 bg-[#fafbfc] p-4 sm:grid-cols-4"
                    >
                        <div>
                            <label htmlFor="bt-start" className="block text-xs font-semibold text-slate-600">
                                Mulai
                            </label>
                            <input
                                id="bt-start"
                                type="datetime-local"
                                value={blockedTimeForm.data.start_at}
                                onChange={(e) => blockedTimeForm.setData('start_at', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="bt-end" className="block text-xs font-semibold text-slate-600">
                                Selesai
                            </label>
                            <input
                                id="bt-end"
                                type="datetime-local"
                                value={blockedTimeForm.data.end_at}
                                onChange={(e) => blockedTimeForm.setData('end_at', e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="bt-reason" className="block text-xs font-semibold text-slate-600">
                                Alasan (opsional)
                            </label>
                            <input
                                id="bt-reason"
                                type="text"
                                value={blockedTimeForm.data.reason}
                                onChange={(e) => blockedTimeForm.setData('reason', e.target.value)}
                                placeholder="Contoh: Cuti / Istirahat siang"
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={blockedTimeForm.processing}
                            className="cursor-pointer rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8] disabled:opacity-60"
                        >
                            + Blokir Waktu
                        </button>

                        {(blockedTimeForm.errors.start_at ||
                            blockedTimeForm.errors.end_at ||
                            blockedTimeForm.errors.reason) && (
                            <p className="text-xs text-rose-600 sm:col-span-4">
                                {blockedTimeForm.errors.start_at ||
                                    blockedTimeForm.errors.end_at ||
                                    blockedTimeForm.errors.reason}
                            </p>
                        )}
                    </form>

                    {blockedTimes.length > 0 && (
                        <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                            {blockedTimes.map((bt) => (
                                <div
                                    key={bt.id}
                                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                                >
                                    <div>
                                        <p className="font-mono text-xs font-semibold text-slate-900">
                                            {formatBusinessDateTime(bt.start_at, timezone)} —{' '}
                                            {formatBusinessDateTime(bt.end_at, timezone)}
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {bt.reason || 'Tanpa keterangan'}
                                        </p>
                                    </div>

                                    <Link
                                        href={`/app/staff/${staff.id}/blocked-times/${bt.id}`}
                                        method="delete"
                                        as="button"
                                        preserveScroll
                                        className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                    >
                                        Hapus
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* 5. Akses Akun Login Staff */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900">5. Akses Akun Login Staff</h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Berikan akun login terpisah agar staff dapat memantau jadwal reservasi mereka sendiri tanpa
                        akses ke pengaturan pemilik bisnis.
                    </p>

                    {staffUser ? (
                        <div className="mt-5 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                                        Akun Login Terhubung
                                    </p>
                                    <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                                        {staffUser.email}
                                    </p>
                                </div>

                                <Link
                                    href={`/app/staff/${staff.id}/user`}
                                    method="delete"
                                    as="button"
                                    preserveScroll
                                    className="cursor-pointer rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                >
                                    Cabut Akses Login
                                </Link>
                            </div>

                            <form
                                onSubmit={handleResetPassword}
                                className="grid items-end gap-4 rounded-xl border border-slate-200/80 bg-[#fafbfc] p-4 sm:grid-cols-3"
                            >
                                <div>
                                    <label htmlFor="reset-pw" className="block text-xs font-semibold text-slate-600">
                                        Kata Sandi Baru
                                    </label>
                                    <input
                                        id="reset-pw"
                                        type="password"
                                        value={resetPasswordForm.data.password}
                                        onChange={(e) => resetPasswordForm.setData('password', e.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                        required
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="reset-pw-confirm"
                                        className="block text-xs font-semibold text-slate-600"
                                    >
                                        Konfirmasi Kata Sandi
                                    </label>
                                    <input
                                        id="reset-pw-confirm"
                                        type="password"
                                        value={resetPasswordForm.data.password_confirmation}
                                        onChange={(e) =>
                                            resetPasswordForm.setData('password_confirmation', e.target.value)
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={resetPasswordForm.processing}
                                    className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                                >
                                    Perbarui Kata Sandi
                                </button>

                                {resetPasswordForm.errors.password && (
                                    <p className="text-xs text-rose-600 sm:col-span-3">
                                        {resetPasswordForm.errors.password}
                                    </p>
                                )}
                            </form>
                        </div>
                    ) : (
                        <form
                            onSubmit={handleCreateUser}
                            className="mt-5 grid items-end gap-4 rounded-xl border border-slate-200/80 bg-[#fafbfc] p-4 sm:grid-cols-4"
                        >
                            <div>
                                <label
                                    htmlFor="staff-user-email"
                                    className="block text-xs font-semibold text-slate-600"
                                >
                                    Email Login Staff
                                </label>
                                <input
                                    id="staff-user-email"
                                    type="email"
                                    value={createUserForm.data.email}
                                    onChange={(e) => createUserForm.setData('email', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="staff-user-pw" className="block text-xs font-semibold text-slate-600">
                                    Kata Sandi
                                </label>
                                <input
                                    id="staff-user-pw"
                                    type="password"
                                    value={createUserForm.data.password}
                                    onChange={(e) => createUserForm.setData('password', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="staff-user-pw-confirm"
                                    className="block text-xs font-semibold text-slate-600"
                                >
                                    Ulangi Kata Sandi
                                </label>
                                <input
                                    id="staff-user-pw-confirm"
                                    type="password"
                                    value={createUserForm.data.password_confirmation}
                                    onChange={(e) => createUserForm.setData('password_confirmation', e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={createUserForm.processing}
                                className="cursor-pointer rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2a1da8]"
                            >
                                Buat Akun Staff
                            </button>

                            {(createUserForm.errors.email || createUserForm.errors.password) && (
                                <p className="text-xs text-rose-600 sm:col-span-4">
                                    {createUserForm.errors.email || createUserForm.errors.password}
                                </p>
                            )}
                        </form>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
