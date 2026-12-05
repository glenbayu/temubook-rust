import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { SharedPageProps } from '@/types';

interface AuthLayoutProps {
    title: string;
    heading: string;
    subtitle: string;
    children: ReactNode;
}

export default function AuthLayout({ title, heading, subtitle, children }: AuthLayoutProps) {
    const { status } = usePage<SharedPageProps>().props;

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#fafbfc] px-4 py-10 text-slate-900 sm:px-6 lg:px-8">
            <Head title={`${title} · TemuBook`} />

            <main className="mx-auto w-full max-w-5xl">
                <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
                    <section className="flex flex-col justify-between border-b border-slate-200 bg-[#eff4ff]/55 p-8 lg:col-span-6 lg:border-r lg:border-b-0 lg:p-10">
                        <div>
                            <Link href="/" className="inline-flex items-center gap-3">
                                <span className="flex size-9 items-center justify-center rounded-lg bg-[#3525cd] font-mono text-sm font-bold text-white">
                                    TB
                                </span>
                                <span className="text-lg font-bold tracking-tight text-slate-900">TemuBook</span>
                            </Link>

                            <div className="mt-10">
                                <h2 className="text-2xl font-bold tracking-tight text-slate-900 lg:text-3xl lg:leading-tight">
                                    Kelola jadwal &amp; DP QRIS bisnis Anda tanpa ribet
                                </h2>
                                <p className="mt-3 text-sm leading-relaxed text-slate-600 lg:text-base">
                                    Satu dashboard terpadu untuk mengatur reservasi pelanggan, menerima uang muka, dan
                                    menjaga operasional harian tetap rapi.
                                </p>
                            </div>
                        </div>

                        <div className="mt-10 space-y-4 border-t border-slate-200/80 pt-6 text-sm">
                            <div>
                                <p className="font-semibold text-slate-900">Isolasi data multi-tenant</p>
                                <p className="text-xs text-slate-600">
                                    Data pelanggan dan transaksi setiap bisnis terpisah aman.
                                </p>
                            </div>
                            <div>
                                <p className="font-semibold text-slate-900">Verifikasi DP terstruktur</p>
                                <p className="text-xs text-slate-600">
                                    Status pembayaran tercatat jelas tanpa cek mutasi manual berulang.
                                </p>
                            </div>
                            <div>
                                <p className="font-semibold text-slate-900">Template WhatsApp siap kirim</p>
                                <p className="text-xs text-slate-600">
                                    Kirim pengingat DP maupun tiket resmi langsung ke pelanggan.
                                </p>
                            </div>
                        </div>
                    </section>

                    <section className="flex flex-col justify-center bg-white p-8 lg:col-span-6 lg:p-10">
                        <div className="mx-auto w-full max-w-md">
                            <div className="mb-7">
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{heading}</h1>
                                <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
                            </div>

                            {typeof status === 'string' && status.length > 0 && (
                                <div
                                    role="status"
                                    className="mb-5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800"
                                >
                                    {status}
                                </div>
                            )}

                            {children}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}
