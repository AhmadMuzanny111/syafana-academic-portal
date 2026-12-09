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
  { href: "/", label: "Dashboard", icon: LayoutGrid },
  { href: "/kalender", label: "Kalender Kerja", icon: Calendar },
  { href: "/review", label: "Review & Masukan", icon: MessageSquare },
  { href: "/approval", label: "Approval Yayasan", icon: CheckSquare },
  { href: "/publikasi", label: "Publikasi & Arsip", icon: Printer },
  { href: "/rapor", label: "Rapor 2.5", icon: FileText },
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
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Topbar */}
      <header className="no-print sticky top-0 z-30 h-14 bg-[#FFFFFF] border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-[8px] bg-[#1E40AF] text-white flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
            SY
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm tracking-tight text-[#0F172A] truncate">
              Syafana Academic Portal
            </div>
            <div className="text-[11px] text-slate-500 truncate">Secondary-BSD</div>
          </div>
        </div>

        {/* Top-right: Compact Role Dropdown + Account Login */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <UserCircle2 className="w-3.5 h-3.5 text-[#1E40AF] pointer-events-none absolute left-3" />
            <label htmlFor="role-switcher" className="sr-only">
              Pilih Peran
            </label>
            <select
              id="role-switcher"
              value={actor?.role ?? "ADMIN_AKADEMIK"}
              disabled={switching}
              onChange={(e) => handleRoleSwitch(e.target.value as Role)}
              className="appearance-none h-8 pl-8 pr-7 text-xs font-semibold bg-[#EFF6FF] hover:bg-blue-100/70 border border-blue-200 rounded-full text-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/30 cursor-pointer transition-colors"
            >
              {(Object.keys(ROLE_META) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#1E40AF] pointer-events-none absolute right-2.5" />
          </div>

          <Link
            href="/login"
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-full border border-slate-200 bg-[#FFFFFF] text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Akun</span>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Clean Left Sidebar (No bottom widget) */}
        <aside className="no-print lg:w-56 bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0">
          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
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

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
