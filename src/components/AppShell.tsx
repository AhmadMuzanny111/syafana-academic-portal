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
  LogIn,
  MessageSquare,
  Printer,
  ShieldCheck,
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

const NAV_ITEMS = [
  { href: "/", label: "Ringkasan Eksekutif", icon: LayoutGrid },
  { href: "/kalender", label: "Kalender Kerja", icon: Calendar },
  { href: "/review", label: "Review & Masukan", icon: MessageSquare },
  { href: "/approval", label: "Approval & Audit", icon: CheckSquare },
  { href: "/publikasi", label: "Publikasi & Arsip", icon: Printer },
  { href: "/rapor", label: "Rapor 2.5 (PPB)", icon: FileText },
  { href: "/publik/kalender", label: "Portal Publik", icon: Globe },
];

export function AppShell({
  children,
  onActorChange,
}: {
  children: React.ReactNode;
  onActorChange?: (actor: ClientActor | null) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/demo-switch")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setActor(data.actor ?? null);
        onActorChange?.(data.actor ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname, onActorChange]);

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

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F5] text-slate-900">
      {/* Topbar */}
      <header className="no-print sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-9 h-9 rounded-[8px] bg-[#0F5132] text-white flex items-center justify-center font-bold text-sm tracking-tight shrink-0 shadow-[0_1px_2px_rgba(6,78,59,0.25)]">
            SY
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight text-slate-900 truncate">
                Syafana Academic Portal
              </span>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-amber-50 text-[#B45309] border border-amber-200/80">
                SPARK Complement
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              Syafana Islamic School • Secondary-BSD
            </p>
          </div>
        </div>

        {/* Interactive Pill Role Switcher & Auth Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {actor && (
            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200/80 bg-[#F6F7F5] text-xs">
              <UserCheck className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />
              <span className="font-semibold text-slate-800 max-w-[160px] truncate">
                {actor.name}
              </span>
              {actor.isDemo && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-[#B45309] font-bold text-[10px] uppercase tracking-wider">
                  Demo
                </span>
              )}
            </div>
          )}

          <div className="relative flex items-center">
            <label htmlFor="role-switcher" className="sr-only">
              Simulasi Peran RBAC
            </label>
            <select
              id="role-switcher"
              value={actor?.role ?? "ADMIN_AKADEMIK"}
              disabled={switching}
              onChange={(e) => handleRoleSwitch(e.target.value as Role)}
              className="appearance-none h-9 pl-3.5 pr-8 text-xs font-semibold bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200/90 rounded-full text-[#064E3B] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20 cursor-pointer transition-colors"
            >
              {(Object.keys(ROLE_META) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#0F5132] pointer-events-none absolute right-3" />
          </div>

          <Link
            href="/login"
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-full border border-slate-200/90 bg-[#FFFFFF] text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">SSO Login</span>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sleek Left Sidebar */}
        <aside className="no-print lg:w-64 bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r border-slate-200/80 shrink-0 flex flex-col justify-between">
          <div className="p-3.5">
            <div className="hidden lg:block px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Navigasi Akademik
            </div>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-2.5 px-3 py-2.5 rounded-[7px] text-xs font-medium whitespace-nowrap transition-all ${
                      isActive
                        ? "bg-emerald-50/90 text-[#064E3B] font-semibold shadow-[inset_3px_0_0_#0F5132]"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[#0F5132]" : "text-slate-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden lg:block p-3.5">
            <div className="p-4 rounded-[8px] border border-slate-200/80 bg-[#F6F7F5] space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F5132] uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Status Sistem</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                <span>RBAC & HTTP 423 Guard Aktif</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Anti-IDOR Rapor 2.5 & Audit Log Append-Only terverifikasi.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
