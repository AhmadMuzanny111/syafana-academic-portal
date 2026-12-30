"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, KeyRound, UserCheck } from "lucide-react";
import { formatHumanLabel, ROLE_META } from "@/lib/constants";
import { Role } from "@prisma/client";

const isDemoLoginEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const authRequired = searchParams.get("reason") === "auth_required";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const targetUrl = callbackUrl.startsWith("/") ? callbackUrl : "/";
    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
        callbackUrl: targetUrl,
      });

      if (!res || res.error) {
        setError("Email atau kata sandi tidak sesuai. Silakan periksa kembali.");
        return;
      }

      router.push(targetUrl);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke layanan autentikasi. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141B24] flex flex-col justify-center items-center p-4 sm:p-6">
      <div
        className={`w-full ${
          isDemoLoginEnabled
            ? "max-w-4xl grid grid-cols-1 md:grid-cols-2"
            : "max-w-[420px]"
        } bg-[#FFFFFF] border border-stone-200 rounded-[8px] overflow-hidden shadow-xs`}
      >
        {/* Left: Login Form */}
        <div
          className={`bg-[#FFFFFF] flex flex-col justify-between ${
            isDemoLoginEnabled ? "border-b md:border-b-0 md:border-r border-stone-200" : ""
          }`}
        >
          <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between">
            <div>
              <div className="mb-6 pb-5 border-b border-stone-200">
                <Image
                  src="/images/syafana-banner.jpeg"
                  alt="Syafana Islamic School"
                  width={588}
                  height={150}
                  className="h-12 w-auto object-contain mb-4"
                />
                <h1 className="font-editorial text-2xl font-bold leading-snug text-[#0B2545]">
                  Masuk ke Portal
                </h1>
                <p className="text-xs font-medium text-[#64748B] mt-1 flex items-center gap-2">
                  <span>Secondary BSD</span>
                  <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
                  <span>Portal Akademik Terpadu</span>
                </p>
              </div>

              {authRequired && (
                <div className="mb-5 p-3 rounded-[6px] bg-[#F7F6F2] border border-stone-300 text-xs sm:text-sm text-[#0B2545] font-medium">
                  Silakan masuk dengan akun sekolah untuk mengakses halaman tersebut.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold uppercase tracking-wider text-[#475569] mb-1.5"
                  >
                    Email Sekolah
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 text-sm bg-white border border-stone-300 rounded-[6px] focus:outline-none focus:border-[#0B2545]"
                    placeholder="nama@syafana.sch.id"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-bold uppercase tracking-wider text-[#475569] mb-1.5"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full min-h-[42px] pl-3.5 pr-10 text-sm bg-white border border-stone-300 rounded-[6px] focus:outline-none focus:border-[#0B2545]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-[4px] text-[#64748B] hover:text-[#141B24]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 rounded-[6px] bg-[#FEF2F2] border border-red-200 text-xs sm:text-sm text-[#B91C1C] font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold rounded-[6px] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 mt-1"
                >
                  <span>{loading ? "Memverifikasi..." : "Masuk ke Portal"}</span>
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-200 flex items-center justify-between gap-4 text-xs sm:text-sm">
              <Link
                href="/"
                className="text-[#475569] hover:text-[#0B2545] font-medium transition-colors"
              >
                Kembali ke Beranda
              </Link>
              <Link
                href="/publik/kalender"
                className="text-[#0B2545] hover:text-[#0072BC] font-semibold transition-colors"
              >
                Kalender Publik
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Quick-Fill Role List (only when demo login is explicitly enabled) */}
        {isDemoLoginEnabled && (
          <div className="p-6 sm:p-8 bg-[#F4F8FB] space-y-5">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-base font-bold text-[#004A87]">
                <UserCheck className="w-5 h-5 text-[#0072BC]" />
                <span>Pilih Peran Cepat</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#38A3E2] text-xs font-bold text-[#004A87]">
                <KeyRound className="w-3.5 h-3.5" />
                Demo Mode
              </span>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {(["ADMIN_AKADEMIK", "VP_AKADEMIK", "HEAD_LEVEL", "GURU", "YAYASAN"] as Role[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setEmail(ROLE_META[role].demoEmail);
                    setPassword("Syafana2026!");
                  }}
                  className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-[8px] bg-[#FFFFFF] border border-slate-300/80 hover:border-[#0072BC] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0F172A]">
                      {formatHumanLabel(role)}
                    </span>
                    <span className="text-xs text-[#334155]">{ROLE_META[role].demoEmail}</span>
                  </div>
                </button>
              ))}
              <p className="text-xs text-[#475569] pt-2">
                Unit Terkait dapat langsung melihat kalender resmi (view-only) melalui halaman Kalender Publik.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F8FB] flex items-center justify-center text-base text-[#334155]">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
