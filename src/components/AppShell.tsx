"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  ChevronDown,
  FileText,
  Globe,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Printer,
  UserCircle2,
} from "lucide-react";
import { Role } from "@prisma/client";
import { ROLE_META } from "@/lib/constants";

export interface ClientActor {
  id: string;
  name: string;
  email: string;
  role: Role;
  campus: string | null;
  isDemo: boolean;
}

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: LayoutGrid },
  { href: "/kalender", label: "Kalender Kerja", icon: Calendar },
  { href: "/review", label: "Tinjauan & Masukan", icon: MessageSquare },
  { href: "/approval", label: "Persetujuan Yayasan", icon: CheckSquare },
  { href: "/publikasi", label: "Publikasi & Arsip", icon: Printer },
  { href: "/rapor", label: "Rapor Hasil Belajar", icon: FileText },
  { href: "/publik/kalender", label: "Portal Publik", icon: Globe },
];

const INTERNAL_ROUTES = ["/kalender", "/review", "/approval", "/publikasi", "/rapor"];

export function AppShell({
  children,
  onActorChange,
  onAuthChange,
}: {
  children: React.ReactNode;
  onActorChange?: (actor: ClientActor | null) => void;
  onAuthChange?: (authenticated: boolean) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/demo-switch")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const authed = Boolean(data.isAuthenticated);
        setIsAuthenticated(authed);
        setActor(data.actor ?? null);
        setAuthChecked(true);
        onAuthChange?.(authed);
        onActorChange?.(data.actor ?? null);
      })
      .catch(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [pathname, onActorChange, onAuthChange]);

  async function handleRoleSwitch(nextRole: Role) {
    setSwitching(true);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      if (res.ok) {
        const me = await fetch("/api/auth/demo-switch").then((r) => r.json());
        setActor(me.actor ?? null);
        onActorChange?.(me.actor ?? null);
        router.refresh();
      }
    } finally {
      setSwitching(false);
    }
  }

  async function handleSignOut() {
    const csrfRes = await fetch("/api/auth/csrf");
    const { csrfToken } = await csrfRes.json();
    await fetch("/api/auth/signout", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ csrfToken, json: "true" }),
    });
    setIsAuthenticated(false);
    setActor(null);
    router.push("/login");
    router.refresh();
  }

  const isInternalRoute = INTERNAL_ROUTES.some((p) => pathname.startsWith(p));

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Topbar */}
      <header className="no-print sticky top-0 z-30 h-14 bg-[#FFFFFF] border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-[8px] bg-[#1E40AF] text-white flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
            SY
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm tracking-tight text-[#0F172A] truncate">
              Syafana Academic Portal
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              Syafana Islamic School • Secondary-BSD
            </div>
          </div>
        </Link>

        {/* Topbar Right */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/publik/kalender"
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-full border border-slate-200 bg-[#FFFFFF] text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span className="hidden sm:inline">Portal Publik</span>
          </Link>

          {isAuthenticated ? (
            <>
              <div className="relative flex items-center">
                <UserCircle2 className="w-3.5 h-3.5 text-[#1E40AF] pointer-events-none absolute left-3" />
                <label htmlFor="role-switcher" className="sr-only">
                  Peran Pengguna
                </label>
                <select
                  id="role-switcher"
                  aria-label="Pilih Peran Pengguna"
                  value={actor?.role ?? "ADMIN_AKADEMIK"}
                  disabled={switching}
                  onChange={(e) => handleRoleSwitch(e.target.value as Role)}
                  className="appearance-none h-8 pl-8 pr-7 text-xs font-semibold bg-[#EFF6FF] hover:bg-blue-100/70 border border-blue-200 rounded-full text-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/30 cursor-pointer transition-colors"
                >
                  {(Object.keys(ROLE_META) as Role[]).map((r) => (
                    <option key={r} value={r}>
                      Peran: {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#1E40AF] pointer-events-none absolute right-2.5" />
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Keluar dari Portal"
                className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-full border border-slate-200 bg-[#FFFFFF] text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="h-8 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Masuk ke Portal</span>
            </Link>
          )}
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Clean Left Sidebar */}
        <aside className="no-print lg:w-60 bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0">
          <nav
            aria-label="Menu Utama"
            className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-[#1D4ED8] text-white font-semibold"
                      : "text-slate-600 hover:bg-[#EFF6FF] hover:text-[#1E40AF]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-white" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content or Friendly Lock Screen for Unauthenticated Internal Routes */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">
          {authChecked && !isAuthenticated && isInternalRoute ? (
            <div className="max-w-md mx-auto mt-16 bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h1 className="text-base font-bold text-[#0F172A]">Akses Terbatas</h1>
                <p className="text-xs text-slate-600">
                  Silakan masuk menggunakan akun sekolah untuk mengakses halaman ini.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-2">
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(pathname)}`}
                  className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Masuk Sekarang</span>
                </Link>
                <Link
                  href="/publik/kalender"
                  className="h-9 px-4 rounded-[8px] border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Portal Publik</span>
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
