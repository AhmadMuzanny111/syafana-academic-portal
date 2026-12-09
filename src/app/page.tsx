"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Globe,
  Lock,
  Plus,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  CURRICULUM_META,
  formatHumanLabel,
  formatNaturalDate,
  RAPOR_STAGE_ORDER,
} from "@/lib/constants";
import { Curriculum, RaporStatus } from "@prisma/client";

interface PreviewEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  curriculum: Curriculum;
  campus: string;
}

interface PreviewRapor {
  id: string;
  status: RaporStatus;
  student: {
    name: string;
    className: string;
  };
}

export default function DashboardOverviewPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [pendingApprovalCount, setPendingApprovalCount] = useState<number>(0);
  const [events, setEvents] = useState<PreviewEvent[]>([]);
  const [conflictCount, setConflictCount] = useState(0);
  const [raporList, setRaporList] = useState<PreviewRapor[]>([]);

  useEffect(() => {
    if (!isAuthenticated) {
      fetch("/api/public/calendar")
        .then((r) => (r.ok ? r.json() : null))
        .then((pub) => {
          setEvents(pub?.events ?? []);
          setConflictCount(0);
          setRaporList([]);
        })
        .catch(() => {});
      return;
    }

    Promise.all([
      fetch("/api/calendar/events").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/rapor").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([cal, rap]) => {
        setEvents(cal?.events ?? []);
        setConflictCount(cal?.conflicts?.length ?? 0);
        setRaporList(rap?.reportCards ?? []);
      })
      .catch(() => {});
  }, [actor?.role, isAuthenticated]);

  const classProgress = useMemo(() => {
    const map = new Map<
      string,
      { className: string; total: number; published: number; statuses: RaporStatus[] }
    >();
    for (const r of raporList) {
      const existing = map.get(r.student.className) ?? {
        className: r.student.className,
        total: 0,
        published: 0,
        statuses: [],
      };
      existing.total += 1;
      if (r.status === "DITERBITKAN_ORTU") existing.published += 1;
      existing.statuses.push(r.status);
      map.set(r.student.className, existing);
    }

    return Array.from(map.values()).map((c) => {
      const avgStage =
        c.statuses.reduce((acc, s) => acc + (RAPOR_STAGE_ORDER.indexOf(s) + 1), 0) /
        c.statuses.length;
      const pct = Math.round((avgStage / RAPOR_STAGE_ORDER.length) * 100);
      const latestStatus = c.statuses[0];
      return {
        ...c,
        pct,
        summaryText:
          c.published === c.total
            ? `${c.published} dari ${c.total} diterbitkan`
            : `${formatHumanLabel(latestStatus)}`,
      };
    });
  }, [raporList]);

  const upcomingEvents = useMemo(() => {
    return [...events]
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 5);
  }, [events]);

  return (
    <AppShell
      onActorChange={setActor}
      onAuthChange={setIsAuthenticated}
      onPendingChange={setPendingApprovalCount}
    >
      <div className="space-y-8">
        {/* Page Header */}
        <div className="border-b border-slate-300/80 pb-5">
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#004A87] tracking-tight">
            Ringkasan Akademik
          </h1>
          <p className="text-base text-[#334155] mt-1">
            Syafana Islamic School Secondary-BSD • Tahun Ajaran 2026/2027
          </p>
        </div>

        {/* Prominent Login CTA when Unauthenticated */}
        {!isAuthenticated && (
          <div className="bg-[#FFFFFF] border-2 border-[#0072BC] rounded-[10px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-[8px] bg-[#0072BC] text-white flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#004A87]">
                  Masuk ke Portal Akademik
                </h2>
                <p className="text-sm text-[#334155] mt-0.5">
                  Akses pengelolaan kalender kerja, persetujuan yayasan, dan rapor hasil belajar.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/publik/kalender"
                className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-[#FFFFFF] hover:bg-[#F4F8FB] text-[#004A87] text-sm font-semibold inline-flex items-center gap-2"
              >
                <Globe className="w-4 h-4 text-[#0072BC]" />
                <span>Portal Publik</span>
              </Link>
              <Link
                href="/login"
                className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span>Masuk ke Portal</span>
              </Link>
            </div>
          </div>
        )}

        {/* Top Row: 4 Clickable Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Agenda Terdaftar */}
          <div className="bg-[#FFFFFF] border border-slate-300/80 border-t-4 border-t-[#0072BC] hover:border-[#0072BC] transition rounded-[10px] p-6 relative">
            <Link
              href="/kalender"
              aria-label="Buka Kalender Kerja untuk Agenda Terdaftar"
              className="flex items-center justify-between"
            >
              <ArrowUpRight className="w-4 h-4 text-[#6E7781] absolute top-4 right-4" />
              <div>
                {events.length === 0 ? (
                  <div className="text-base font-semibold text-[#0F172A]">
                    Belum ada agenda aktif
                  </div>
                ) : (
                  <div className="font-editorial text-4xl font-bold text-[#004A87] tabular-nums">
                    {events.length}
                  </div>
                )}
                <div className="text-sm font-semibold text-[#334155] mt-1">
                  Agenda Terdaftar
                </div>
              </div>
              <div className="w-12 h-12 rounded-[8px] bg-[#E0F2FE] text-[#004A87] flex items-center justify-center mr-3 shrink-0">
                <Calendar className="w-6 h-6" />
              </div>
            </Link>
            {events.length === 0 && (
              <Link
                href="/kalender"
                className="mt-4 min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Agenda</span>
              </Link>
            )}
          </div>

          {/* Card 2: Kurikulum Aktif */}
          <Link
            href="/kalender"
            className="group relative bg-[#FFFFFF] border border-slate-300/80 border-t-4 border-t-[#004A87] hover:border-[#0072BC] transition rounded-[10px] p-6 flex items-center justify-between"
          >
            <ArrowUpRight className="w-4 h-4 text-[#6E7781] group-hover:text-[#0072BC] absolute top-4 right-4" />
            <div>
              <div className="font-editorial text-4xl font-bold text-[#004A87] tabular-nums">
                3
              </div>
              <div className="text-sm font-semibold text-[#334155] mt-1">
                Kurikulum Aktif
              </div>
            </div>
            <div className="w-12 h-12 rounded-[8px] bg-[#E0F2FE] text-[#004A87] flex items-center justify-center mr-3 shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
          </Link>

          {/* Card 3: Bentrok Jadwal */}
          <Link
            href="/kalender"
            className={`group relative bg-[#FFFFFF] border border-slate-300/80 border-t-4 transition rounded-[10px] p-6 flex items-center justify-between ${
              conflictCount > 0
                ? "border-t-[#B91C1C] hover:border-[#B91C1C]"
                : "border-t-[#38A3E2] hover:border-[#0072BC]"
            }`}
          >
            <ArrowUpRight className="w-4 h-4 text-[#6E7781] group-hover:text-[#0072BC] absolute top-4 right-4" />
            <div>
              <div
                className={`font-editorial text-4xl font-bold tabular-nums ${
                  conflictCount > 0 ? "text-[#B91C1C]" : "text-[#004A87]"
                }`}
              >
                {conflictCount}
              </div>
              <div className="text-sm font-semibold text-[#334155] mt-1">
                Bentrok Jadwal
              </div>
            </div>
            <div
              className={`w-12 h-12 rounded-[8px] flex items-center justify-center mr-3 shrink-0 ${
                conflictCount > 0
                  ? "bg-[#FEF2F2] text-[#B91C1C] border border-red-200"
                  : "bg-[#E0F2FE] text-[#004A87]"
              }`}
            >
              <AlertTriangle className="w-6 h-6" />
            </div>
          </Link>

          {/* Card 4: Menunggu Persetujuan */}
          <Link
            href="/approval"
            className={`group relative bg-[#FFFFFF] rounded-[10px] p-6 flex items-center justify-between transition ${
              pendingApprovalCount > 0
                ? "border-2 border-[#38A3E2] border-t-4 border-t-[#0072BC] hover:border-[#0072BC]"
                : "border border-slate-300/80 border-t-4 border-t-[#38A3E2] hover:border-[#0072BC]"
            }`}
          >
            <ArrowUpRight className="w-4 h-4 text-[#0072BC] absolute top-4 right-4" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-editorial text-4xl font-bold text-[#004A87] tabular-nums">
                  {pendingApprovalCount}
                </span>
                {pendingApprovalCount > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87] text-xs font-bold">
                    Perlu ditinjau
                  </span>
                )}
              </div>
              <div className="text-sm font-semibold text-[#334155] mt-1">
                Menunggu Persetujuan
              </div>
            </div>
            <div className="w-12 h-12 rounded-[8px] bg-[#E0F2FE] text-[#004A87] flex items-center justify-center mr-3 shrink-0">
              <Clock className="w-6 h-6" />
            </div>
          </Link>
        </div>

        {/* Bottom Row: Solid Daily Work Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: Agenda Terdekat */}
          <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[#0072BC]" />
                <h2 className="font-editorial text-xl font-bold text-[#004A87]">
                  Agenda Terdekat
                </h2>
              </div>
              <span className="text-sm font-semibold text-[#334155]">
                {upcomingEvents.length} Kegiatan
              </span>
            </div>

            <div className="p-6 space-y-3">
              {upcomingEvents.length === 0 ? (
                <div className="p-6 text-center space-y-3 bg-[#F4F8FB] rounded-[8px] border border-slate-200">
                  <p className="text-base font-semibold text-[#334155]">
                    Belum ada agenda aktif
                  </p>
                  <Link
                    href="/kalender"
                    className="min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Agenda</span>
                  </Link>
                </div>
              ) : (
                upcomingEvents.map((ev) => {
                  const dt = new Date(ev.startDate);
                  const dayNum = dt.getUTCDate();
                  const monthShort = new Intl.DateTimeFormat("id-ID", {
                    month: "short",
                    timeZone: "UTC",
                  }).format(dt);
                  return (
                    <div
                      key={ev.id}
                      className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 flex items-center gap-4"
                    >
                      <div className="w-16 h-16 rounded-[8px] bg-[#FFFFFF] border border-slate-200 flex flex-col items-center justify-center shrink-0">
                        <span className="font-editorial text-2xl font-bold text-[#004A87] leading-none tabular-nums">
                          {dayNum}
                        </span>
                        <span className="text-xs font-bold text-[#334155] uppercase mt-1">
                          {monthShort}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              CURRICULUM_META[ev.curriculum].badgeClass
                            }`}
                          >
                            {CURRICULUM_META[ev.curriculum].shortLabel}
                          </span>
                          <span className="text-sm text-[#334155]">
                            {formatHumanLabel(ev.campus)}
                          </span>
                        </div>
                        <h3 className="font-editorial text-base font-bold text-[#0F172A] truncate">
                          {ev.title}
                        </h3>
                        <p className="text-sm text-[#334155]">
                          {formatNaturalDate(ev.startDate)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-[#F4F8FB] flex justify-end">
              <Link
                href="/kalender"
                className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Buka Kalender Kerja</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right: Progres Rapor per Kelas */}
          <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-[#0072BC]" />
                <h2 className="font-editorial text-xl font-bold text-[#004A87]">
                  Progres Rapor per Kelas
                </h2>
              </div>
              <span className="text-sm font-semibold text-[#334155]">
                {classProgress.length} Kelas
              </span>
            </div>

            <div className="p-6 space-y-4">
              {!isAuthenticated ? (
                <div className="p-6 rounded-[8px] bg-[#F4F8FB] border border-slate-200 text-center space-y-2">
                  <p className="text-base font-semibold text-[#334155]">
                    Masuk ke portal untuk melihat progres rapor per kelas secara langsung.
                  </p>
                </div>
              ) : classProgress.length === 0 ? (
                <div className="p-6 rounded-[8px] bg-[#F4F8FB] border border-slate-200 text-center">
                  <p className="text-base font-semibold text-[#334155]">
                    Belum ada data rapor kelas terdaftar.
                  </p>
                </div>
              ) : (
                classProgress.map((cls) => (
                  <div
                    key={cls.className}
                    className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-editorial text-lg font-bold text-[#0F172A]">
                        Kelas {cls.className}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          cls.published === cls.total
                            ? "bg-[#0072BC] text-white"
                            : "bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87]"
                        }`}
                      >
                        {cls.summaryText}
                      </span>
                    </div>

                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0072BC] transition-all duration-300"
                        style={{ width: `${cls.pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm text-[#334155]">
                      <span>{cls.total} siswa terdaftar</span>
                      <span className="font-bold text-[#004A87] tabular-nums">{cls.pct}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-[#F4F8FB] flex justify-end">
              <Link
                href="/rapor"
                className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Kelola Rapor Kelas</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
