"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Globe,
  Lock,
  MapPin,
  Plus,
  X,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  CURRICULUM_META,
  formatHumanLabel,
  formatNaturalDate,
  RAPOR_STAGE_ORDER,
  sanitizeHumanText,
} from "@/lib/constants";
import { downloadEventIcs } from "@/lib/ics";
import { Curriculum, GradeLevel, RaporStatus } from "@prisma/client";

interface PreviewEvent {
  id: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  curriculum: Curriculum;
  grade?: GradeLevel;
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

const UNIT_PIC_MAP: Record<Curriculum, string> = {
  NASIONAL: "Tim Kurikulum Nasional — Secondary BSD",
  CAMBRIDGE: "Tim Cambridge Assessment — Secondary BSD",
  AL_AZHAR: "Tim Ma'had Al-Azhar & Tahfidz — Secondary BSD",
};

export default function DashboardOverviewPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [pendingApprovalCount, setPendingApprovalCount] = useState<number>(0);
  const [events, setEvents] = useState<PreviewEvent[]>([]);
  const [conflictCount, setConflictCount] = useState(0);
  const [raporList, setRaporList] = useState<PreviewRapor[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<PreviewEvent | null>(null);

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
        <div className="animate-bouncy-in border-b border-slate-300/80 pb-5">
          <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#004A87] tracking-tight">
            Ringkasan Akademik
          </h1>
          <p className="text-base leading-[1.6] text-[#334155] mt-1">
            Syafana Islamic School Secondary BSD — Tahun Ajaran 2026/2027
          </p>
        </div>

        {/* Prominent Login CTA when Unauthenticated */}
        {!isAuthenticated && (
          <div className="animate-bouncy-in bg-[#FFFFFF] border-2 border-[#0072BC] rounded-[10px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                className="btn-bouncy min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-[#FFFFFF] hover:bg-[#F4F8FB] text-[#004A87] text-sm font-semibold inline-flex items-center gap-2"
              >
                <Globe className="w-4 h-4 text-[#0072BC]" />
                <span>Portal Publik</span>
              </Link>
              <Link
                href="/login"
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>Masuk ke Portal</span>
              </Link>
            </div>
          </div>
        )}

        {/* Top Row: 4 Staggered Bouncy KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            style={{ animationDelay: "75ms" }}
            className="animate-bouncy-in card-bouncy bg-[#FFFFFF] border border-slate-300/80 border-t-4 border-t-[#0072BC] hover:border-[#0072BC] rounded-[10px] p-6 relative"
          >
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
                className="btn-bouncy mt-4 min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Agenda</span>
              </Link>
            )}
          </div>

          <Link
            href="/kalender"
            style={{ animationDelay: "150ms" }}
            className="animate-bouncy-in card-bouncy group relative bg-[#FFFFFF] border border-slate-300/80 border-t-4 border-t-[#004A87] hover:border-[#0072BC] rounded-[10px] p-6 flex items-center justify-between"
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

          <Link
            href="/kalender"
            style={{ animationDelay: "225ms" }}
            className={`animate-bouncy-in card-bouncy group relative bg-[#FFFFFF] border border-slate-300/80 border-t-4 rounded-[10px] p-6 flex items-center justify-between ${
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

          <Link
            href="/approval"
            style={{ animationDelay: "300ms" }}
            className={`animate-bouncy-in card-bouncy group relative bg-[#FFFFFF] rounded-[10px] p-6 flex items-center justify-between ${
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
          <div className="animate-bouncy-in bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[#0072BC]" />
                <h2 className="font-editorial text-xl md:text-2xl font-semibold text-[#004A87]">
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
                    className="btn-bouncy min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Agenda</span>
                  </Link>
                </div>
              ) : (
                upcomingEvents.map((ev, idx) => {
                  const dt = new Date(ev.startDate);
                  const dayNum = dt.getUTCDate();
                  const monthShort = new Intl.DateTimeFormat("id-ID", {
                    month: "short",
                    timeZone: "UTC",
                  }).format(dt);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      style={{ animationDelay: `${idx * 75}ms` }}
                      className="animate-bouncy-in card-bouncy w-full text-left p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 hover:border-[#0072BC] flex items-center gap-4 cursor-pointer"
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
                        <h3 className="font-editorial text-lg font-semibold text-[#0F172A] truncate">
                          {sanitizeHumanText(ev.title)}
                        </h3>
                        <p className="text-sm text-[#334155]">
                          {formatNaturalDate(ev.startDate)}
                        </p>
                      </div>

                      <ChevronRight className="w-5 h-5 text-[#0072BC] shrink-0" />
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-[#F4F8FB] flex justify-end">
              <Link
                href="/kalender"
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Buka Kalender Kerja</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right: Progres Rapor per Kelas */}
          <div className="animate-bouncy-in bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-[#0072BC]" />
                <h2 className="font-editorial text-xl md:text-2xl font-semibold text-[#004A87]">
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
                classProgress.map((cls, idx) => (
                  <div
                    key={cls.className}
                    style={{ animationDelay: `${idx * 75}ms` }}
                    className="animate-bouncy-in card-bouncy p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-2.5"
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
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <span>Kelola Rapor Kelas</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Detail Agenda on Beranda */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="animate-bouncy-pop w-full max-w-xl bg-[#FFFFFF] border border-slate-300 rounded-[12px] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-[#F4F8FB]">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-bold rounded-full ${
                      CURRICULUM_META[selectedEvent.curriculum].badgeClass
                    }`}
                  >
                    {CURRICULUM_META[selectedEvent.curriculum].shortLabel}
                  </span>
                  {selectedEvent.grade && (
                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white border border-slate-300 text-[#0F172A]">
                      {formatHumanLabel(selectedEvent.grade)}
                    </span>
                  )}
                </div>
                <h2 className="font-editorial text-2xl font-bold text-[#004A87]">
                  {sanitizeHumanText(selectedEvent.title)}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup detail agenda"
                onClick={() => setSelectedEvent(null)}
                className="btn-bouncy min-w-[44px] min-h-[44px] rounded-[8px] border border-slate-300 bg-white hover:bg-slate-50 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5 text-[#0F172A]" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-base">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004A87]">
                    <Calendar className="w-4 h-4 text-[#0072BC]" />
                    <span>Tanggal</span>
                  </div>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {formatNaturalDate(selectedEvent.startDate)}
                  </p>
                </div>
                <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004A87]">
                    <MapPin className="w-4 h-4 text-[#0072BC]" />
                    <span>Cabang / Lokasi</span>
                  </div>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {formatHumanLabel(selectedEvent.campus)}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004A87]">
                  <Building2 className="w-4 h-4 text-[#0072BC]" />
                  <span>Unit Penanggung Jawab</span>
                </div>
                <p className="text-base font-semibold text-[#0F172A]">
                  {UNIT_PIC_MAP[selectedEvent.curriculum]}
                </p>
              </div>

              <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                <div className="text-sm font-bold text-[#004A87]">Deskripsi Kegiatan</div>
                <p className="text-base text-[#0F172A] leading-relaxed">
                  {sanitizeHumanText(selectedEvent.description) ||
                    "Kegiatan resmi terdaftar pada Kalender Akademik Syafana Islamic School."}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-[#F4F8FB] flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => downloadEventIcs(selectedEvent)}
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Pengingat (.ics)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] border border-slate-300 bg-white hover:bg-slate-50 text-[#0F172A] text-sm font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
