"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowLeft, Eye, EyeOff, Globe, KeyRound, Lock, UserCheck } from "lucide-react";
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
    <div className="min-h-screen bg-gradient-to-br from-[#002850] via-[#003E78] to-[#005A96] flex items-center justify-center p-4">
      <div
        className={`w-full ${
          isDemoLoginEnabled
            ? "max-w-4xl grid grid-cols-1 md:grid-cols-2"
            : "max-w-md"
        } bg-[#FFFFFF] border border-white/20 rounded-[14px] overflow-hidden shadow-2xl`}
      >
        {/* Left: Login Form */}
        <div
          className={`bg-[#FFFFFF] flex flex-col justify-between ${
            isDemoLoginEnabled ? "border-b md:border-b-0 md:border-r border-slate-200" : ""
          }`}
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0072BC] via-[#38A3E2] to-[#F59E0B]" />
          <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
          <div>
            <div className="mb-6 pb-4 border-b border-slate-200 text-center">
              <Image
                src="/images/syafana-banner.jpeg"
                alt="Syafana Islamic School"
                width={588}
                height={150}
                className="h-14 sm:h-16 w-auto object-contain mx-auto mb-3"
              />
              <h1 className="font-editorial text-2xl md:text-3xl font-semibold leading-snug text-[#004A87]">
                Masuk ke Portal
              </h1>
              <p className="text-sm text-[#334155] mt-1">
                Secondary BSD — Portal Akademik Terpadu
              </p>
            </div>

            {authRequired && (
              <div className="mb-5 p-3.5 rounded-[8px] bg-[#E0F2FE] border border-[#38A3E2] text-sm text-[#004A87] font-semibold">
                Silakan masuk dengan akun sekolah untuk mengakses halaman tersebut.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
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
                  className="w-full min-h-[44px] px-3.5 text-base border border-slate-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
                  placeholder="nama@syafana.sch.id"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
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
                    className="w-full min-h-[44px] pl-3.5 pr-11 text-base border border-slate-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-[6px] text-[#6E7781] hover:text-[#0F172A] hover:bg-slate-100"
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
                <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-sm text-[#B91C1C] font-semibold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] bg-[#0072BC] hover:bg-[#005A96] text-white text-base font-semibold rounded-[8px] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>{loading ? "Memverifikasi..." : "Masuk ke Portal"}</span>
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between gap-2 text-sm">
            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[#334155] hover:text-[#0F172A] font-semibold"
            >
              <ArrowLeft className="w-4 h-4 text-[#6E7781]" />
              <span>Kembali ke Beranda</span>
            </Link>
            <Link
              href="/publik/kalender"
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[#0072BC] font-semibold hover:underline"
            >
              <Globe className="w-4 h-4" />
              <span>Portal Publik</span>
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
              {(Object.keys(ROLE_META) as Role[]).map((role) => (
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
