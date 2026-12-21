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
    <div className="min-h-screen w-full max-w-full flex flex-col bg-[#F7F6F2] text-[#141B24] overflow-x-clip">
      {/* Top Bar — Clean White Institutional Header with Real School Banner */}
      <header className="no-print sticky top-0 z-30 w-full min-w-0 bg-[#FFFFFF] border-t-[3px] border-t-[#0B2545]">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 min-h-[64px] py-2.5 flex items-center justify-between gap-3 sm:gap-5 min-w-0 border-b border-stone-200/80">
          <Link href="/" className="flex items-center gap-3 min-w-0 flex-1">
            <Image
              src="/images/syafana-banner.jpeg"
              alt="Logo Syafana Islamic School"
              width={168}
              height={42}
              className="h-9 sm:h-10 w-auto object-contain shrink-0"
              priority
            />
            <span aria-hidden="true" className="hidden sm:inline-block w-px h-6 bg-stone-300 shrink-0" />
            <div className="hidden sm:block min-w-0">
              <div className="font-editorial font-semibold text-sm leading-tight text-[#0B2545] truncate">
                Portal Akademik
              </div>
              <div className="text-[11px] text-[#64748B] truncate">
                Secondary BSD
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <Link
              href="/publik/kalender"
              className="min-h-[36px] px-2.5 sm:px-3 inline-flex items-center text-xs sm:text-sm font-medium rounded-[6px] text-[#475569] hover:text-[#0B2545] hover:bg-stone-100 transition-colors"
            >
              <span>Kalender Publik</span>
            </Link>

            {isAuthenticated && actor ? (
              <>
                <span className="hidden md:inline-flex items-center text-xs font-medium text-[#64748B]">
                  {formatHumanLabel(actor.role)}
                </span>
                <span aria-hidden="true" className="hidden md:inline-block w-px h-4 bg-stone-300" />

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Keluar dari Portal"
                  className="min-h-[36px] px-3 sm:px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold rounded-[6px] border border-stone-300 bg-white text-[#0B2545] hover:bg-stone-50 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="min-h-[36px] px-3.5 sm:px-4 inline-flex items-center text-xs sm:text-sm font-semibold rounded-[6px] bg-[#0B2545] text-white hover:bg-[#133863] transition-colors"
              >
                <span>Masuk</span>
              </Link>
            )}
          </div>
        </div>

        {/* Clean Underline Sub-Navigation Bar */}
        <div className="w-full min-w-0 border-b border-stone-200 bg-[#FAF9F5]">
          <nav
            aria-label="Menu Utama"
            className="no-scrollbar w-full max-w-7xl mx-auto px-4 lg:px-8 flex items-center gap-5 sm:gap-7 overflow-x-auto"
          >
            {navItems.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[44px] py-2.5 inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    isActive
                      ? "border-[#0B2545] text-[#0B2545]"
                      : "border-transparent text-[#64748B] hover:text-[#141B24]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-[4px] text-[11px] font-semibold tabular-nums bg-stone-100 text-[#0B2545] border border-stone-200">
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
          <div className="font-medium text-[#003366] flex items-center gap-2.5">
            <span>Syafana Islamic School</span>
            <span aria-hidden="true" className="w-px h-3.5 bg-stone-300" />
            <span className="text-[#64748B] font-normal">Secondary BSD</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/publik/kalender" className="hover:text-[#0072BC] font-medium">
              Kalender Publik
            </Link>
            <Link href="/login" className="hover:text-[#0072BC] font-medium">
              Portal Akademik
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
