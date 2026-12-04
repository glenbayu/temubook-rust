import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { SharedPageProps } from '@/types';

interface AppLayoutProps {
    title: string;
    children: ReactNode;
}

export default function AppLayout({ title, children }: AppLayoutProps) {
    const page = usePage<SharedPageProps>();
    const { auth, status } = page.props;
    const toast = page.flash?.toast;
    const user = auth?.user;
    const business = auth?.business;

    return (
        <div className="min-h-screen bg-[#fafbfc] text-slate-900">
            <Head title={`${title} · TemuBook`} />

            <header className="border-b border-slate-200/80 bg-white">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-6">
                        <Link href="/app/dashboard" className="flex items-center gap-2.5">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-[#3525cd] text-xs font-bold text-white">
                                TB
                            </span>
                            <span className="text-base font-bold tracking-tight text-slate-900">TemuBook</span>
                        </Link>

                        {business && (
                            <nav aria-label="Menu utama" className="hidden items-center gap-1 sm:flex">
                                <Link
                                    href="/app/dashboard"
                                    className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    Dashboard
                                </Link>
                            </nav>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        {user && (
                            <div className="hidden text-right sm:block">
                                <p className="text-sm font-medium text-slate-900">{user.name}</p>
                                <p className="text-xs text-slate-500">
                                    {business ? business.name : 'Setup Bisnis'} ·{' '}
                                    {user.role === 'owner' ? 'Pemilik' : 'Staf'}
                                </p>
                            </div>
                        )}

                        <Link
                            href="/auth/logout"
                            method="post"
                            as="button"
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                            Keluar
                        </Link>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                {typeof toast === 'string' && toast.length > 0 && (
                    <div
                        role="status"
                        className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                    >
                        {toast}
                    </div>
                )}

                {typeof status === 'string' && status.length > 0 && (
                    <div
                        role="status"
                        className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800"
                    >
                        {status}
                    </div>
                )}

                {children}
            </main>
        </div>
    );
}
