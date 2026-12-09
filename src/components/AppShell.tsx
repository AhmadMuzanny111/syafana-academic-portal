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

  const navItems = [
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
    { href: "/publikasi", label: "Publikasi & Arsip", icon: Printer, show: isStaff, badge: 0 },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FB] text-[#0F172A]">
      {/* Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-[#FFFFFF] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3.5 min-w-0">
            <Image
              src="/images/syafana-logo.jpeg"
              alt="Logo Syafana Islamic School"
              width={40}
              height={40}
              className="h-10 w-10 rounded-full bg-white p-0.5 object-contain shadow-sm ring-1 ring-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-editorial font-bold text-lg sm:text-xl text-[#004A87] truncate">
                Syafana Academic Portal
              </div>
              <div className="text-sm text-[#334155] truncate">
                Secondary-BSD • TA 2026/2027
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/publik/kalender"
              className="min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold rounded-[8px] border border-slate-300 bg-[#FFFFFF] text-[#004A87] hover:bg-[#F4F8FB] transition-colors"
            >
              <Globe className="w-4 h-4 text-[#0072BC]" />
              <span className="hidden sm:inline">Portal Publik</span>
            </Link>

            {isAuthenticated && actor ? (
              <>
                <div className="hidden md:inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[8px] bg-[#E0F2FE] border border-[#38A3E2] text-sm font-semibold text-[#004A87]">
                  <UserCheck className="w-4 h-4 shrink-0 text-[#0072BC]" />
                  <span>{formatHumanLabel(actor.role)}</span>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Keluar dari Portal"
                  className="min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold rounded-[8px] border border-slate-300 bg-[#FFFFFF] text-[#0F172A] hover:bg-[#F4F8FB] transition-colors"
                >
                  <LogOut className="w-4 h-4 text-[#6E7781]" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="min-h-[44px] px-5 inline-flex items-center gap-2 text-sm font-semibold rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span>Masuk</span>
              </Link>
            )}
          </div>
        </div>

        {/* Horizontal Top-Navigation Bar */}
        <div className="border-t border-slate-200 bg-[#FFFFFF]">
          <nav
            aria-label="Menu Utama"
            className="max-w-7xl mx-auto px-4 lg:px-8 py-2 flex items-center gap-2 overflow-x-auto"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[44px] px-4 inline-flex items-center gap-2 rounded-[8px] text-sm font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-[#0072BC] text-white"
                      : "text-[#334155] hover:bg-[#F4F8FB] hover:text-[#004A87]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-white" : "text-[#6E7781]"
                    }`}
                  />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                        isActive
                          ? "bg-[#E0F2FE] text-[#004A87]"
                          : "bg-[#38A3E2] text-white"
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
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 py-8">
        {authChecked && !isAuthenticated && isInternalRoute ? (
          <div className="max-w-lg mx-auto mt-12 bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#0072BC] text-white flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="font-editorial text-2xl font-bold text-[#004A87]">
                Akses Halaman Terbatas
              </h1>
              <p className="text-base text-[#334155] leading-relaxed">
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
    </div>
  );
}
