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
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl grid grid-cols-1 md:grid-cols-2 bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] overflow-hidden">
        {/* Left: Login Form */}
        <div className="p-6 border-b md:border-b-0 md:border-r border-[#E2E8F0]">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-[6px] bg-[#1F567D] text-white flex items-center justify-center font-bold text-xs">
              SY
            </div>
            <div>
              <h1 className="text-sm font-bold text-[#0F172A]">Syafana Academic Portal</h1>
              <p className="text-[11px] text-[#64748B]">Autentikasi Akun Terotorisasi</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Email Sekolah
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] focus:outline-none focus:border-[#1F567D]"
                placeholder="nama@syafana.sch.id"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] focus:outline-none focus:border-[#1F567D]"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-[6px] bg-[#FF642F]/10 border border-[#FF642F]/30 text-xs text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 bg-[#1F567D] hover:bg-[#163E5B] text-white text-xs font-semibold rounded-[6px] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{loading ? "Memverifikasi..." : "Masuk ke Portal"}</span>
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Mode Demo</span>
            </Link>
            <Link href="/publik/kalender" className="text-[#2B7BB9] hover:underline">
              Portal Publik
            </Link>
          </div>
        </div>

        {/* Right: Demo Quick Fill */}
        <div className="p-6 bg-[#F8FAFC]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F567D] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Akun Pengujian RBAC (Seed)</span>
          </div>
          <p className="text-[11px] text-[#64748B] mb-3">
            Klik salah satu peran untuk mengisi kredensial (sandi standar:{" "}
            <code className="px-1 py-0.5 bg-white border border-[#E2E8F0] rounded text-[10px]">
              Syafana2026!
            </code>
            ).
          </p>
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {(Object.keys(ROLE_META) as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setEmail(ROLE_META[role].demoEmail);
                  setPassword("Syafana2026!");
                }}
                className="w-full text-left px-2.5 py-2 rounded-[6px] bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#1F567D] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    {ROLE_META[role].label}
                  </span>
                  <span className="text-[10px] text-[#64748B] font-mono">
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
