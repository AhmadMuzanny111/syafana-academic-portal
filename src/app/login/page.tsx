"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Globe, KeyRound, Lock, UserCheck } from "lucide-react";
import { ROLE_META } from "@/lib/constants";
import { Role } from "@prisma/client";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const authRequired = searchParams.get("reason") === "auth_required";

  const [email, setEmail] = useState("admin@syafana.sch.id");
  const [password, setPassword] = useState("Syafana2026!");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const csrfRes = await fetch("/api/auth/csrf");
      const { csrfToken } = await csrfRes.json();

      const res = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          csrfToken,
          email,
          password,
          json: "true",
        }),
      });

      if (!res.ok) {
        setError("Email atau kata sandi tidak valid.");
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (data.url && String(data.url).includes("error")) {
        setError("Email atau kata sandi tidak valid.");
        return;
      }

      router.push(callbackUrl.startsWith("/") ? callbackUrl : "/");
      router.refresh();
    } catch {
      setError("Gagal menghubungi server autentikasi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 bg-[#FFFFFF] border border-slate-200 rounded-[12px] overflow-hidden">
        {/* Left: Login Form */}
        <div className="p-7 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-[8px] bg-[#1E40AF] text-white flex items-center justify-center font-bold text-xs">
                SY
              </div>
              <div>
                <h1 className="text-base font-bold text-[#0F172A]">Masuk ke Portal</h1>
                <p className="text-xs text-slate-500">Syafana Islamic School • Secondary-BSD</p>
              </div>
            </div>

            {authRequired && (
              <div className="mb-4 p-3 rounded-[8px] bg-[#EFF6FF] border border-blue-200 text-xs text-[#1E40AF] font-medium">
                Silakan masuk dengan akun sekolah untuk mengakses halaman tersebut.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Sekolah
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
                  placeholder="nama@syafana.sch.id"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              {error && (
                <div className="p-2.5 rounded-[8px] bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold rounded-[8px] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{loading ? "Memverifikasi..." : "Masuk ke Portal"}</span>
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#0F172A] font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </Link>
            <Link
              href="/publik/kalender"
              className="inline-flex items-center gap-1 text-[#1D4ED8] font-semibold hover:underline"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Portal Publik</span>
            </Link>
          </div>
        </div>

        {/* Right: Quick-Fill Role List */}
        <div className="p-7 bg-[#F8FAFC]">
          <div className="flex items-center justify-between mb-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E40AF]">
              <UserCheck className="w-4 h-4" />
              <span>Pilih Peran Cepat</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF6FF] border border-blue-200 text-[10px] font-semibold text-[#1E40AF] font-mono-code">
              <KeyRound className="w-3 h-3" />
              Syafana2026!
            </span>
          </div>

          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {(Object.keys(ROLE_META) as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setEmail(ROLE_META[role].demoEmail);
                  setPassword("Syafana2026!");
                }}
                className="w-full text-left px-3 py-2 rounded-[8px] bg-[#FFFFFF] border border-slate-200 hover:border-[#3B82F6] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    {ROLE_META[role].label}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono-code">
                    {ROLE_META[role].demoEmail}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-xs text-slate-500">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
