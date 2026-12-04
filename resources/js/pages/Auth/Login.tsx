import { Form, Link } from '@inertiajs/react';

import AuthLayout from '@/layouts/AuthLayout';

export default function Login() {
    return (
        <AuthLayout
            title="Masuk"
            heading="Masuk ke TemuBook"
            subtitle="Kelola reservasi, jadwal staf, dan pembayaran DP toko Anda."
        >
            <Form action="/auth/login" method="post" className="space-y-4">
                {({ errors, processing }) => (
                    <>
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                                Email
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                placeholder="owner@tokoanda.id"
                                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                            />
                            {errors.email && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>}
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                                Kata Sandi
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                placeholder="••••••••"
                                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                            />
                            {errors.password && (
                                <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                            <label htmlFor="remember" className="flex items-center gap-2 text-sm text-slate-600">
                                <input
                                    id="remember"
                                    name="remember"
                                    type="checkbox"
                                    value="1"
                                    className="size-4 rounded border-slate-300 text-[#3525cd] focus:ring-[#3525cd]"
                                />
                                Ingat saya
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full cursor-pointer rounded-xl bg-[#3525cd] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {processing ? 'Memproses...' : 'Masuk'}
                        </button>

                        <p className="pt-2 text-center text-sm text-slate-600">
                            Belum punya akun?{' '}
                            <Link href="/auth/register" className="font-semibold text-[#3525cd] hover:underline">
                                Daftar gratis
                            </Link>
                        </p>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
