"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
import { formatHumanLabel } from "@/lib/constants";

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

  const navItems = isAuthenticated
    ? [
        { href: "/", label: "Beranda", icon: LayoutGrid, show: true, badge: 0 },
        { href: "/rapor", label: "Rapor Hasil Belajar", icon: FileText, show: true, badge: 0 },
        { href: "/kalender", label: "Kalender Kerja", icon: Calendar, show: isStaff, badge: 0 },
        { href: "/review", label: "Tinjauan & Masukan", icon: MessageSquare, show: isStaff, badge: 0 },
        {
          href: "/approval",
          label: "Persetujuan Yayasan",
          icon: CheckSquare,
          show: isStaff,
          badge: pendingApprovalCount,
        },
        { href: "/publikasi", label: "Publikasi & Arsip", icon: Printer, show: isStaff, badge: 0 },
      ].filter((item) => item.show)
    : [
        { href: "/", label: "Beranda", icon: LayoutGrid, show: true, badge: 0 },
        { href: "/publik/kalender", label: "Kalender Akademik", icon: Calendar, show: true, badge: 0 },
      ];

  return (
    <div className="min-h-screen w-full max-w-full flex flex-col bg-[#EEF2F6] text-[#0F172A] overflow-x-clip">
      {/* Top Bar — Deep Institutional Navy */}
      <header className="no-print sticky top-0 z-30 w-full min-w-0 bg-[#003366] shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-[#0072BC] via-[#38A3E2] to-[#F59E0B]" />
        <div className="max-w-7xl mx-auto px-4 lg:px-8 min-h-[68px] py-2.5 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
            <Image
              src="/images/syafana-logo.jpeg"
              alt="Logo Syafana Islamic School"
              width={40}
              height={40}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-white p-0.5 object-contain shadow-sm ring-2 ring-white/25 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-editorial font-semibold text-sm sm:text-lg leading-tight text-white truncate">
                Syafana Academic Portal
              </div>
              <div className="hidden sm:block text-xs text-[#BAE6FD] font-medium tracking-wide">
                Secondary BSD • Islamic School
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Link
              href="/publik/kalender"
              className="btn-bouncy min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-4 inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold rounded-[8px] border border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-xs"
            >
              <Globe className="w-4 h-4 text-[#7DD3FC] shrink-0" />
              <span>Publik</span>
            </Link>

            {isAuthenticated && actor ? (
              <>
                <div className="hidden md:inline-flex items-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-[#004A87] border border-[#38A3E2]/40 text-sm font-semibold text-white">
                  <UserCheck className="w-4 h-4 shrink-0 text-[#7DD3FC]" />
                  <span>{formatHumanLabel(actor.role)}</span>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Keluar dari Portal"
                  className="btn-bouncy min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-4 inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold rounded-[8px] bg-white text-[#003366] hover:bg-[#E0F2FE] transition-colors"
                >
                  <LogOut className="w-4 h-4 text-[#004A87] shrink-0" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="btn-bouncy min-h-[40px] sm:min-h-[42px] px-3 sm:px-5 inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold rounded-[8px] bg-[#F59E0B] hover:bg-[#D97706] text-[#0F172A] shadow-xs"
              >
                <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Masuk</span>
              </Link>
            )}
          </div>
        </div>

        {/* Horizontal Top-Navigation Bar */}
        <div className="w-full min-w-0 border-t border-white/10 border-b border-b-slate-200 bg-[#FFFFFF]">
          <nav
            aria-label="Menu Utama"
            className="no-scrollbar w-full max-w-7xl mx-auto px-4 lg:px-8 py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const requiresAuth =
                !isAuthenticated &&
                INTERNAL_ROUTES.some((p) => item.href.startsWith(p));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`btn-bouncy min-h-[40px] sm:min-h-[42px] px-3.5 sm:px-4 inline-flex items-center gap-2 rounded-[8px] text-sm font-semibold whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-[#004A87] text-white shadow-xs"
                      : "text-[#334155] hover:bg-[#EEF2F6] hover:text-[#003366]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[#7DD3FC]" : "text-[#64748B]"
                    }`}
                  />
                  <span>{item.label}</span>
                  {requiresAuth && (
                    <Lock
                      className="w-3.5 h-3.5 shrink-0 text-[#64748B]/80"
                      aria-label="Memerlukan login"
                    />
                  )}
                  {item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                        isActive
                          ? "bg-[#F59E0B] text-[#0F172A]"
                          : "bg-[#0072BC] text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full min-w-0 max-w-7xl mx-auto px-4 lg:px-8 py-6 sm:py-8">
        {authChecked && !isAuthenticated && isInternalRoute ? (
          <div className="max-w-lg mx-auto mt-12 bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#0072BC] text-white flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="font-editorial text-2xl md:text-3xl font-semibold leading-snug text-[#004A87]">
                Akses Halaman Terbatas
              </h1>
              <p className="text-base text-[#334155] leading-[1.6]">
                Silakan masuk menggunakan akun sekolah Anda untuk membuka halaman ini.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(pathname)}&reason=auth_required`}
                className="min-h-[44px] px-6 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-base font-semibold inline-flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk Sekarang</span>
              </Link>
              <Link
                href="/publik/kalender"
                className="min-h-[44px] px-5 rounded-[8px] border border-slate-300 text-[#004A87] hover:bg-[#F4F8FB] text-base font-semibold inline-flex items-center gap-2"
              >
                <Globe className="w-4 h-4 text-[#0072BC]" />
                <span>Portal Publik</span>
              </Link>
            </div>
          </div>
        ) : (
          children
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-[#FFFFFF] mt-12">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-[#475569]">
          <div className="font-medium text-[#003366]">
            Syafana Islamic School — Secondary BSD
          </div>
          <div className="flex items-center gap-4">
            <Link href="/publik/kalender" className="hover:text-[#0072BC] font-medium">
              Kalender Publik
            </Link>
            <span className="text-slate-300">•</span>
            <Link href="/login" className="hover:text-[#0072BC] font-medium">
              Portal Akademik
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
