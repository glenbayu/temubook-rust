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
        <div className="flex min-h-screen flex-col justify-center bg-[#fafbfc] px-4 py-12 sm:px-6 lg:px-8">
            <Head title={`${title} · TemuBook`} />

            <div className="mx-auto w-full max-w-md">
                <Link href="/" className="mx-auto mb-8 flex w-fit items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-[#3525cd] text-sm font-bold text-white shadow-sm">
                        TB
                    </span>
                    <span className="text-xl font-bold tracking-tight text-slate-900">TemuBook</span>
                </Link>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6">
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{heading}</h1>
                        <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
                    </div>

                    {typeof status === 'string' && status.length > 0 && (
                        <div
                            role="status"
                            className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800"
                        >
                            {status}
                        </div>
                    )}

                    {children}
                </div>
            </div>
        </div>
    );
}
