"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { ROLE_META } from "@/lib/constants";
import { Role } from "@prisma/client";

export default function LoginPage() {
  const router = useRouter();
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

      router.push("/kalender");
      router.refresh();
    } catch {
      setError("Gagal menghubungi server autentikasi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F5] flex items-center justify-center p-4">
      <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-2 bg-[#FFFFFF] border border-slate-200/80 rounded-[12px] overflow-hidden shadow-[0_4px_16px_rgba(15,23,42,0.06)]">
        {/* Left: Login Form */}
        <div className="p-7 border-b md:border-b-0 md:border-r border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-[8px] bg-[#0F5132] text-white flex items-center justify-center font-bold text-sm">
                SY
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900">Syafana Academic Portal</h1>
                <p className="text-xs text-slate-500">Autentikasi Akun Terotorisasi</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Sekolah
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3.5 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
                  placeholder="nama@syafana.sch.id"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3.5 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
                />
              </div>

              {error && (
                <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold rounded-[8px] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{loading ? "Memverifikasi..." : "Masuk ke Portal"}</span>
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Mode Demo</span>
            </Link>
            <Link href="/publik/kalender" className="text-[#0F5132] font-semibold hover:underline">
              Portal Publik
            </Link>
          </div>
        </div>

        {/* Right: Demo Quick Fill */}
        <div className="p-7 bg-[#F6F7F5]">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0F5132] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Akun Pengujian RBAC (Seed)</span>
          </div>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
            Klik salah satu peran untuk mengisi kredensial (sandi standar:{" "}
            <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-mono-code">
              Syafana2026!
            </code>
            ).
          </p>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {(Object.keys(ROLE_META) as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setEmail(ROLE_META[role].demoEmail);
                  setPassword("Syafana2026!");
                }}
                className="w-full text-left px-3 py-2.5 rounded-[8px] bg-[#FFFFFF] border border-slate-200/80 hover:border-[#0F5132] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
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
