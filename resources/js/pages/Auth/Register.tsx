import { Form, Link } from '@inertiajs/react';

import AuthLayout from '@/layouts/AuthLayout';

export default function Register() {
    return (
        <AuthLayout
            title="Daftar"
            heading="Buat Akun Pemilik Bisnis"
            subtitle="Siapkan halaman reservasi publik dan manajemen jadwal staf dalam hitungan menit."
        >
            <Form action="/auth/register" method="post" className="space-y-4">
                {({ errors, processing }) => (
                    <>
                        <div>
                            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-slate-800">
                                Nama Lengkap
                            </label>
                            <input
                                id="name"
                                name="name"
                                type="text"
                                autoComplete="name"
                                required
                                placeholder="Contoh: Raka Pratama"
                                className="block h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                            />
                            {errors.name && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.name}</p>}
                        </div>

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
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required
                                placeholder="Minimal 8 karakter"
                                className="block h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                            />
                            {errors.password && (
                                <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="password_confirmation"
                                className="mb-1.5 block text-sm font-medium text-slate-800"
                            >
                                Konfirmasi Kata Sandi
                            </label>
                            <input
                                id="password_confirmation"
                                name="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                required
                                placeholder="Ulangi kata sandi"
                                className="block h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-[#3525cd] px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {processing ? 'Mendaftarkan...' : 'Daftar & Lanjut Setup Bisnis'}
                        </button>

                        <div className="border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
                            Sudah punya akun?{' '}
                            <Link href="/auth/login" className="font-semibold text-[#3525cd] hover:underline">
                                Masuk di sini
                            </Link>
                        </div>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
