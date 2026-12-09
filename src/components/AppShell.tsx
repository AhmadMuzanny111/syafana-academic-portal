"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  FileText,
  Globe,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Printer,
  UserCheck,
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

const INTERNAL_ROUTES = ["/kalender", "/review", "/approval", "/publikasi", "/rapor"];

export function AppShell({
  children,
  onActorChange,
  onAuthChange,
  onPendingChange,
}: {
  children: React.ReactNode;
  onActorChange?: (actor: ClientActor | null) => void;
  onAuthChange?: (authenticated: boolean) => void;
  onPendingChange?: (pendingCount: number) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [pendingApprovalCount, setPendingApprovalCount] = useState<number>(0);
  const [authChecked, setAuthChecked] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/demo-switch")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const authed = Boolean(data.isAuthenticated);
        const pending = Number(data.pendingApprovalCount ?? 0);
        setIsAuthenticated(authed);
        setActor(data.actor ?? null);
        setPendingApprovalCount(pending);
        setAuthChecked(true);
        onAuthChange?.(authed);
        onActorChange?.(data.actor ?? null);
        onPendingChange?.(pending);
      })
      .catch(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [pathname, onActorChange, onAuthChange, onPendingChange]);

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
  const isStaff = isAuthenticated && actor !== null && actor.role !== "ORANG_TUA";

  const primaryMenu = [
    { href: "/", label: "Beranda", icon: LayoutGrid, show: true, badge: 0 },
    { href: "/rapor", label: "Rapor Hasil Belajar", icon: FileText, show: true, badge: 0 },
    { href: "/kalender", label: "Kalender Kerja", icon: Calendar, show: true, badge: 0 },
    { href: "/review", label: "Tinjauan & Masukan", icon: MessageSquare, show: isStaff, badge: 0 },
    {
      href: "/approval",
      label: "Persetujuan Yayasan",
      icon: CheckSquare,
      show: isStaff,
      badge: pendingApprovalCount,
    },
  ].filter((item) => item.show);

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

          {isAuthenticated && actor ? (
            <>
              <div className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#EFF6FF] border border-blue-200 text-xs font-semibold text-[#1E40AF]">
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[180px]">
                  {ROLE_META[actor.role].label}
                </span>
                <span className="hidden md:inline text-blue-400">•</span>
                <span className="hidden md:inline text-[11px] text-[#1D4ED8]">
                  Secondary-BSD
                </span>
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
        {/* Frequency-Ordered Left Sidebar */}
        <aside className="no-print lg:w-60 bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 flex flex-col justify-between">
          <nav
            aria-label="Menu Utama"
            className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible"
          >
            {primaryMenu.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-[#1D4ED8] text-white font-semibold"
                      : "text-slate-600 hover:bg-[#EFF6FF] hover:text-[#1E40AF]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-white" : "text-slate-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                        isActive
                          ? "bg-white text-[#1D4ED8]"
                          : "bg-[#1D4ED8] text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {isStaff && (
              <>
                <div className="hidden lg:block my-2 border-t border-slate-200" />
                <Link
                  href="/publikasi"
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors ${
                    pathname.startsWith("/publikasi")
                      ? "bg-[#1D4ED8] text-white font-semibold"
                      : "text-slate-600 hover:bg-[#EFF6FF] hover:text-[#1E40AF]"
                  }`}
                >
                  <Printer
                    className={`w-4 h-4 shrink-0 ${
                      pathname.startsWith("/publikasi") ? "text-white" : "text-slate-400"
                    }`}
                  />
                  <span>Publikasi & Arsip</span>
                </Link>
              </>
            )}
          </nav>

          {/* Separated Public Portal Link at Bottom of Sidebar */}
          <div className="hidden lg:block p-3 border-t border-slate-200">
            <Link
              href="/publik/kalender"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-xs font-semibold transition-colors ${
                pathname.startsWith("/publik")
                  ? "bg-[#1D4ED8] text-white"
                  : "bg-[#EFF6FF] text-[#1E40AF] hover:bg-blue-100/80"
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>Portal Publik</span>
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">
          {authChecked && !isAuthenticated && isInternalRoute ? (
            <div className="max-w-md mx-auto mt-16 bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h1 className="text-base font-bold text-[#0F172A]">Akses Terbatas</h1>
                <p className="text-xs text-slate-600">
                  Silakan masuk dengan akun sekolah untuk mengakses halaman tersebut.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-2">
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(pathname)}&reason=auth_required`}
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
