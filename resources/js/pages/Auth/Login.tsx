import { Form, Link } from '@inertiajs/react';
import { useState } from 'react';

import AuthLayout from '@/layouts/AuthLayout';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <AuthLayout
            title="Masuk"
            heading="Masuk ke Akun Bisnis"
            subtitle="Masukkan email dan kata sandi dashboard merchant Anda."
        >
            <Form action="/auth/login" method="post" className="space-y-5">
                {({ errors, processing }) => (
                    <>
                        <div>
                            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-800">
                                Email
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                placeholder="owner@tokoanda.id"
                                className="block h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                            />
                            {errors.email && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>}
                        </div>

                        <div>
                            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-800">
                                Kata Sandi
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    required
                                    placeholder="••••••••"
                                    className="block h-11 w-full rounded-lg border border-slate-200 bg-white pr-20 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-slate-500 hover:text-slate-800"
                                >
                                    {showPassword ? 'Tutup' : 'Lihat'}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-between pt-0.5">
                            <label
                                htmlFor="remember"
                                className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-600"
                            >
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
                            className="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-[#3525cd] px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {processing ? 'Memproses...' : 'Masuk ke Dashboard'}
                        </button>

                        <div className="border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
                            Belum punya akun bisnis?{' '}
                            <Link href="/auth/register" className="font-semibold text-[#3525cd] hover:underline">
                                Daftar Bisnis
                            </Link>
                        </div>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
