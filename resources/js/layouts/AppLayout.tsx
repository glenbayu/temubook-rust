import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { SharedPageProps } from '@/types';

interface AppLayoutProps {
    title: string;
    children: ReactNode;
}

interface NavItem {
    href: string;
    label: string;
    ownerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
    { href: '/app/dashboard', label: 'Dashboard' },
    { href: '/app/bookings', label: 'Booking' },
    { href: '/app/services', label: 'Layanan', ownerOnly: true },
    { href: '/app/staff', label: 'Staff', ownerOnly: true },
    { href: '/app/payments', label: 'Pembayaran', ownerOnly: true },
    { href: '/app/settings/business', label: 'Pengaturan', ownerOnly: true },
];

export default function AppLayout({ title, children }: AppLayoutProps) {
    const page = usePage<SharedPageProps>();
    const { auth, status } = page.props;
    const toast = page.flash?.toast;
    const user = auth?.user;
    const business = auth?.business;
    const isOwner = user?.role === 'owner';

    const visibleNavItems = NAV_ITEMS.filter((item) => !item.ownerOnly || isOwner);

    const isActiveRoute = (href: string) => {
        if (href === '/app/dashboard') {
            return page.url === href || page.url.startsWith(`${href}?`);
        }

        return page.url === href || page.url.startsWith(`${href}/`) || page.url.startsWith(`${href}?`);
    };

    return (
        <div className="min-h-screen bg-[#fafbfc] text-slate-900">
            <Head title={`${title} · TemuBook`} />

            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-6">
                        <Link href="/app/dashboard" className="flex items-center gap-2.5">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-[#3525cd] font-mono text-xs font-bold text-white">
                                TB
                            </span>
                            <span className="text-base font-bold tracking-tight text-slate-900">TemuBook</span>
                        </Link>

                        {business && (
                            <nav aria-label="Menu utama" className="hidden items-center gap-1 md:flex">
                                {visibleNavItems.map((item) => {
                                    const active = isActiveRoute(item.href);

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                                                active
                                                    ? 'bg-[#eff4ff] text-[#3525cd]'
                                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                            }`}
                                        >
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </nav>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        {user && (
                            <div className="hidden text-right sm:block">
                                <p className="text-sm font-medium text-slate-900">{user.name}</p>
                                <p className="text-xs text-slate-500">
                                    {business ? business.name : 'Setup Bisnis'} · {isOwner ? 'Pemilik' : 'Staf'}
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

                {business && (
                    <nav
                        aria-label="Menu utama mobile"
                        className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
                    >
                        {visibleNavItems.map((item) => {
                            const active = isActiveRoute(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                                        active
                                            ? 'bg-[#3525cd]/10 text-[#3525cd]'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>
                )}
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
