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
  { href: "/", label: "Ringkasan", icon: LayoutGrid },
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
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Topbar */}
      <header className="no-print sticky top-0 z-30 h-14 bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-[6px] bg-[#1F567D] text-white flex items-center justify-center font-bold text-sm shrink-0">
            SY
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm tracking-tight text-[#0F172A] truncate">
                Syafana Academic Portal
              </span>
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-medium rounded-[4px] bg-[#1F567D]/10 text-[#1F567D] border border-[#1F567D]/20">
                SPARK Complement
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] truncate">
              Syafana Islamic School • Secondary-BSD
            </p>
          </div>
        </div>

        {/* Role Switcher & Auth Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {actor && (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] text-xs">
              <UserCheck className="w-3.5 h-3.5 text-[#1F567D]" />
              <span className="font-medium text-[#0F172A] max-w-[150px] truncate">
                {actor.name}
              </span>
              {actor.isDemo && (
                <span className="px-1.5 py-0.2 rounded-[4px] bg-[#FB9344]/15 text-[#B45309] font-semibold text-[10px] uppercase tracking-wider">
                  Demo
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <label htmlFor="role-switcher" className="sr-only">
              Simulasi Peran RBAC
            </label>
            <select
              id="role-switcher"
              value={actor?.role ?? "ADMIN_AKADEMIK"}
              disabled={switching}
              onChange={(e) => handleRoleSwitch(e.target.value as Role)}
              className="h-8 px-2.5 text-xs font-medium bg-[#FFFFFF] border border-[#CBD5E1] rounded-[6px] text-[#0F172A] focus:outline-none focus:border-[#1F567D] cursor-pointer"
            >
              {(Object.keys(ROLE_META) as Role[]).map((r) => (
                <option key={r} value={r}>
                  Peran: {ROLE_META[r].label}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/login"
            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] text-[#334155] hover:bg-[#F1F5F9] transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">SSO Login</span>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="no-print lg:w-60 bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r border-[#E2E8F0] shrink-0">
          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-[#1F567D] text-white"
                      : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:block m-3 p-3 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1F567D] uppercase tracking-wider mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Security Guard</span>
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Server-Side RBAC, HTTP 423 Calendar Lock, Anti-IDOR Rapor & Immutable Audit Log aktif.
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
