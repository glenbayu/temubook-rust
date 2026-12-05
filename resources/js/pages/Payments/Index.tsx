import { Link, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import AppLayout from '@/layouts/AppLayout';
import { formatBusinessDateTime, formatRupiah } from '@/lib/format';
import type { Business } from '@/types';

interface MerchantItem {
    id: number;
    public_id: string;
    name: string;
    provider: string;
    status: string;
    collection_mode: string;
}

interface MerchantQrisItem {
    id: number;
    static_qris: string;
    is_active: boolean;
}

interface PaymentRecord {
    id: number;
    public_id: string;
    order_id: string;
    base_amount: number;
    unique_amount: number;
    status: string;
    expires_at: string;
    paid_at: string | null;
}

interface WorkerHeartbeatItem {
    id: number;
    worker_name: string;
    status: string;
    last_seen_at: string;
    details: string | null;
}

interface AuditLogItem {
    id: number;
    action: string;
    entity_type: string;
    entity_id: string;
    details: string | null;
    created_at: string;
}

interface PaymentsIndexProps {
    business: Business;
    merchant: MerchantItem;
    activeQris: MerchantQrisItem | null;
    recentPayments: PaymentRecord[];
    heartbeats: WorkerHeartbeatItem[];
    auditLogs: AuditLogItem[];
}

type TabKey = 'manual' | 'qris' | 'developer';

export default function PaymentsIndex({
    business,
    merchant,
    activeQris,
    recentPayments,
    heartbeats,
    auditLogs,
}: PaymentsIndexProps) {
    const [activeTab, setActiveTab] = useState<TabKey>('manual');

    const qrisForm = useForm({
        static_qris: activeQris?.static_qris ?? '',
    });

    const providerForm = useForm({
        provider: merchant.provider || 'STATIC_QRIS',
        collection_mode: merchant.collection_mode || 'STATIC_QRIS_RECONCILIATION',
        client_id: '',
        public_key_pem: '',
    });

    const handleQrisSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        qrisForm.post('/app/payments/qris');
    };

    const handleProviderSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        providerForm.post('/app/payments/provider');
    };

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const webhookUrl = `${origin}/webhooks/payments/dana-snap`;

    return (
        <AppLayout title="Metode Pembayaran Toko">
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Metode Pembayaran Toko</h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Atur penerimaan DP untuk UMKM: mulai dari Transfer Bank Manual, QRIS Statis, hingga integrasi
                        acquirer.
                    </p>
                </div>

                {/* Mode Tab UMKM */}
                <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                    <button
                        type="button"
                        onClick={() => setActiveTab('manual')}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'manual'
                                ? 'bg-[#3525cd] text-white'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        1. Transfer Bank Manual
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('qris')}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'qris'
                                ? 'bg-[#3525cd] text-white'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        2. QRIS Toko
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('developer')}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'developer'
                                ? 'bg-[#3525cd] text-white'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        Pengaturan Lanjutan / Developer
                    </button>
                </div>

                {activeTab === 'manual' && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                        <h2 className="text-base font-bold text-slate-900">Transfer Bank / E-Wallet Manual</h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Mode paling praktis untuk UMKM tanpa perlu API key. Pelanggan melihat nomor rekening toko di
                            halaman tiket dan mengirim bukti transfer via WhatsApp.
                        </p>

                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                            <p className="text-xs font-semibold uppercase text-slate-500">Instruksi Saat Ini</p>
                            <p className="mt-1 whitespace-pre-line font-mono text-slate-800">
                                {business.payment_instructions ||
                                    'Belum diisi. Atur nomor rekening di Pengaturan Bisnis.'}
                            </p>
                        </div>

                        <div className="mt-4">
                            <Link
                                href="/app/settings/business"
                                className="inline-flex rounded-xl bg-[#3525cd] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                            >
                                Ubah Rekening &amp; Kebijakan DP
                            </Link>
                        </div>
                    </div>
                )}

                {activeTab === 'qris' && (
                    <div className="space-y-6">
                        <form
                            onSubmit={handleQrisSubmit}
                            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                        >
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    QRIS Statis Toko (Nominal Unik Otomatis)
                                </h2>
                                <p className="mt-1 text-sm text-slate-600">
                                    Tempelkan string payload QRIS statis toko Anda (diawali{' '}
                                    <span className="font-mono">000201...</span>). Sistem akan otomatis menyuntikkan
                                    nominal DP unik (+Rp 1 s/d +Rp 500) dan menghitung ulang CRC16.
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">
                                    Payload QRIS Statis
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    placeholder="000201010211..."
                                    value={qrisForm.data.static_qris}
                                    onChange={(e) => qrisForm.setData('static_qris', e.target.value)}
                                    className="mt-1 block w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs"
                                />
                                {qrisForm.errors.static_qris && (
                                    <p className="mt-1 text-xs text-rose-600">{qrisForm.errors.static_qris}</p>
                                )}
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={qrisForm.processing}
                                    className="rounded-xl bg-[#3525cd] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {qrisForm.processing ? 'Menyimpan...' : 'Simpan QRIS Statis'}
                                </button>
                            </div>
                        </form>

                        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                            <h3 className="text-base font-bold text-slate-900">Transaksi Pembayaran QRIS Terbaru</h3>
                            {recentPayments.length === 0 ? (
                                <p className="mt-3 text-sm text-slate-500">Belum ada transaksi pembayaran QRIS.</p>
                            ) : (
                                <div className="mt-4 overflow-x-auto">
                                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                                        <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                                            <tr>
                                                <th className="px-3 py-2">Order ID</th>
                                                <th className="px-3 py-2">Nominal Dasar</th>
                                                <th className="px-3 py-2">Nominal Unik</th>
                                                <th className="px-3 py-2">Status</th>
                                                <th className="px-3 py-2">Kedaluwarsa</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {recentPayments.map((p) => (
                                                <tr key={p.id}>
                                                    <td className="px-3 py-2 font-mono text-xs font-semibold">
                                                        {p.order_id}
                                                    </td>
                                                    <td className="px-3 py-2 font-mono text-xs">
                                                        {formatRupiah(p.base_amount)}
                                                    </td>
                                                    <td className="px-3 py-2 font-mono text-xs font-bold text-[#3525cd]">
                                                        {formatRupiah(p.unique_amount)}
                                                    </td>
                                                    <td className="px-3 py-2 text-xs font-semibold">{p.status}</td>
                                                    <td className="px-3 py-2 text-xs text-slate-500">
                                                        {formatBusinessDateTime(p.expires_at, business.timezone)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'developer' && (
                    <div className="space-y-6">
                        <form
                            onSubmit={handleProviderSubmit}
                            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                        >
                            <h2 className="text-base font-bold text-slate-900">Konfigurasi Provider &amp; Acquirer</h2>

                            <div className="rounded-xl bg-slate-50 p-3 text-xs">
                                <span className="font-semibold text-slate-700">DANA SNAP Webhook Endpoint: </span>
                                <span className="font-mono text-[#3525cd]">{webhookUrl}</span>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">Provider Aktif</label>
                                    <select
                                        value={providerForm.data.provider}
                                        onChange={(e) => providerForm.setData('provider', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    >
                                        <option value="STATIC_QRIS">STATIC_QRIS</option>
                                        <option value="DANA_SNAP">DANA_SNAP (Official)</option>
                                        <option value="GOPAY_FEED">GOPAY_FEED (Private)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">
                                        Collection Mode
                                    </label>
                                    <select
                                        value={providerForm.data.collection_mode}
                                        onChange={(e) => providerForm.setData('collection_mode', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    >
                                        <option value="STATIC_QRIS_RECONCILIATION">STATIC_QRIS_RECONCILIATION</option>
                                        <option value="MANUAL_TRANSFER">MANUAL_TRANSFER</option>
                                        <option value="OFFICIAL_PARTNER_API">OFFICIAL_PARTNER_API (DANA SNAP)</option>
                                        <option value="PRIVATE_WEB_DASHBOARD_API">
                                            PRIVATE_WEB_DASHBOARD_API (Non-Official)
                                        </option>
                                    </select>
                                    {providerForm.errors.collection_mode && (
                                        <p className="mt-1 text-xs text-rose-600">
                                            {providerForm.errors.collection_mode}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">
                                        Client ID (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        value={providerForm.data.client_id}
                                        onChange={(e) => providerForm.setData('client_id', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">
                                        Public Key PEM (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        value={providerForm.data.public_key_pem}
                                        onChange={(e) => providerForm.setData('public_key_pem', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={providerForm.processing}
                                    className="rounded-xl bg-[#3525cd] px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {providerForm.processing ? 'Menyimpan...' : 'Simpan Konfigurasi Provider'}
                                </button>
                            </div>
                        </form>

                        <div className="grid gap-6 md:grid-cols-2">
                            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                                <h3 className="text-sm font-bold text-slate-900">Worker Heartbeats</h3>
                                {heartbeats.length === 0 ? (
                                    <p className="mt-2 text-xs text-slate-500">Belum ada heartbeat worker.</p>
                                ) : (
                                    <ul className="mt-3 space-y-2 text-xs">
                                        {heartbeats.map((hb) => (
                                            <li
                                                key={hb.id}
                                                className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"
                                            >
                                                <span className="font-mono font-semibold">{hb.worker_name}</span>
                                                <span className="text-emerald-700">
                                                    {hb.status} ({hb.details})
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                                <h3 className="text-sm font-bold text-slate-900">Audit Log</h3>
                                {auditLogs.length === 0 ? (
                                    <p className="mt-2 text-xs text-slate-500">Belum ada aktivitas audit.</p>
                                ) : (
                                    <ul className="mt-3 space-y-2 text-xs">
                                        {auditLogs.map((log) => (
                                            <li
                                                key={log.id}
                                                className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"
                                            >
                                                <span className="font-mono">{log.action}</span>
                                                <span className="text-slate-500">
                                                    {log.entity_type} #{log.entity_id}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
