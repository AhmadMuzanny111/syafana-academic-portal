"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe,
  Layers,
  Lock,
  Send,
  Smartphone,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import { CURRICULUM_META, GRADE_LABELS } from "@/lib/constants";
import { Curriculum, GradeLevel } from "@prisma/client";

interface PreviewEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  curriculum: Curriculum;
}

interface PreviewRapor {
  id: string;
  status: string;
  student: {
    name: string;
    grade: GradeLevel;
    className: string;
    nis: string;
  };
  subjects: Array<{ score: number }>;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const RAPOR_DOTS = ["Input Guru", "Verifikasi", "Tinjauan", "Pengesahan", "Diterbitkan"];

export default function DashboardOverviewPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [events, setEvents] = useState<PreviewEvent[]>([]);
  const [conflictCount, setConflictCount] = useState(0);
  const [raporList, setRaporList] = useState<PreviewRapor[]>([]);
  const [calMonth, setCalMonth] = useState({ year: 2026, month: 9 });

  useEffect(() => {
    if (!isAuthenticated) {
      fetch("/api/public/calendar")
        .then((r) => (r.ok ? r.json() : null))
        .then((pub) => {
          setEvents(pub?.events ?? []);
          setConflictCount(0);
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

  const monthCells = useMemo(() => {
    const first = new Date(Date.UTC(calMonth.year, calMonth.month, 1));
    const startOffset = (first.getUTCDay() + 6) % 7;
    const totalDays = new Date(Date.UTC(calMonth.year, calMonth.month + 1, 0)).getUTCDate();
    const cells: Array<{ day: number; dateStr: string } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const mm = String(calMonth.month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({ day: d, dateStr: `${calMonth.year}-${mm}-${dd}` });
    }
    return cells;
  }, [calMonth]);

  function shiftMonth(delta: number) {
    let m = calMonth.month + delta;
    let y = calMonth.year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setCalMonth({ year: y, month: m });
  }

  const featuredRapor = raporList[0] ?? null;
  const avgScore = featuredRapor?.subjects?.length
    ? (
        featuredRapor.subjects.reduce((acc, s) => acc + s.score, 0) /
        featuredRapor.subjects.length
      ).toFixed(1)
    : "88.5";

  return (
    <AppShell onActorChange={setActor} onAuthChange={setIsAuthenticated}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Prominent Login CTA when Unauthenticated */}
        {!isAuthenticated && (
          <div className="bg-[#FFFFFF] border border-blue-200 rounded-[10px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-[#0F172A]">
                  Portal Akademik Syafana Secondary-BSD
                </h1>
                <p className="text-xs text-slate-600">
                  Masuk untuk mengelola kalender kerja, persetujuan, dan rapor hasil belajar.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/publik/kalender"
                className="h-9 px-3.5 rounded-[8px] border border-slate-200 bg-[#FFFFFF] hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Portal Publik</span>
              </Link>
              <Link
                href="/login"
                className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Masuk ke Portal</span>
              </Link>
            </div>
          </div>
        )}

        {/* Top Row: 4 Interactive KPI Cards with ArrowUpRight & Hover Affordance */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/kalender"
            className="group relative bg-[#FFFFFF] border border-slate-200 hover:border-blue-400 hover:shadow-sm transition rounded-[10px] p-5 flex items-center justify-between"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] absolute top-3 right-3 transition-colors" />
            <div>
              <div className="text-2xl font-bold text-[#0F172A] tabular-nums">
                {events.length}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">Agenda Terdaftar</div>
            </div>
            <div className="w-10 h-10 rounded-[8px] bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mr-2">
              <Calendar className="w-5 h-5" />
            </div>
          </Link>

          <Link
            href="/kalender"
            className="group relative bg-[#FFFFFF] border border-slate-200 hover:border-blue-400 hover:shadow-sm transition rounded-[10px] p-5 flex items-center justify-between"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] absolute top-3 right-3 transition-colors" />
            <div>
              <div className="text-2xl font-bold text-[#0F172A] tabular-nums">3</div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">Kurikulum</div>
            </div>
            <div className="w-10 h-10 rounded-[8px] bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mr-2">
              <BookOpen className="w-5 h-5" />
            </div>
          </Link>

          <Link
            href="/kalender"
            className="group relative bg-[#FFFFFF] border border-slate-200 hover:border-blue-400 hover:shadow-sm transition rounded-[10px] p-5 flex items-center justify-between"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] absolute top-3 right-3 transition-colors" />
            <div>
              <div
                className={`text-2xl font-bold tabular-nums ${
                  conflictCount > 0 ? "text-rose-600" : "text-[#0F172A]"
                }`}
              >
                {conflictCount}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">Bentrok Jadwal</div>
            </div>
            <div
              className={`w-10 h-10 rounded-[8px] flex items-center justify-center mr-2 ${
                conflictCount > 0 ? "bg-rose-50 text-rose-600" : "bg-[#EFF6FF] text-[#1D4ED8]"
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
          </Link>

          <Link
            href="/approval"
            className="group relative bg-[#FFFFFF] border border-slate-200 hover:border-blue-400 hover:shadow-sm transition rounded-[10px] p-5 flex items-center justify-between"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] absolute top-3 right-3 transition-colors" />
            <div>
              <div className="text-2xl font-bold text-[#0F172A] tabular-nums">5</div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">Tahap Persetujuan</div>
            </div>
            <div className="w-10 h-10 rounded-[8px] bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mr-2">
              <Layers className="w-5 h-5" />
            </div>
          </Link>
        </div>

        {/* Bottom Row: Balanced 2-Column Split View */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: Kalender Kerja Terpadu Preview */}
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="text-sm font-bold text-[#0F172A]">Kalender Kerja Terpadu</h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  conflictCount > 0
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-[#EFF6FF] text-[#1E40AF] border-blue-200"
                }`}
              >
                {conflictCount > 0 ? (
                  <AlertTriangle className="w-3 h-3" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                <span>{conflictCount} Bentrok</span>
              </span>
            </div>

            {/* < Hari Ini > Navigation */}
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-[#F8FAFC]">
              <span className="text-xs font-bold text-[#0F172A] font-mono-code">
                {MONTH_NAMES[calMonth.month]} {calMonth.year}
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="w-7 h-7 rounded-[6px] border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-slate-600" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalMonth({ year: 2026, month: 9 })}
                  className="h-7 px-2.5 rounded-[6px] border border-slate-200 bg-white text-[11px] font-semibold text-[#1E40AF] hover:bg-[#EFF6FF]"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="w-7 h-7 rounded-[6px] border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                </button>
              </div>
            </div>

            {/* Compact Monthly Grid */}
            <div className="p-4">
              <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase pb-2">
                {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell, idx) => {
                  if (!cell) {
                    return <div key={`e-${idx}`} className="h-14 rounded-[6px] bg-slate-50/60" />;
                  }
                  const dayEvents = events.filter((ev) => {
                    const s = new Date(ev.startDate).toISOString().slice(0, 10);
                    const e = new Date(ev.endDate).toISOString().slice(0, 10);
                    return cell.dateStr >= s && cell.dateStr <= e;
                  });
                  return (
                    <div
                      key={cell.dateStr}
                      className="h-14 p-1 rounded-[6px] border border-slate-200/80 bg-white flex flex-col justify-between overflow-hidden"
                    >
                      <span className="text-[10px] font-bold text-slate-700 font-mono-code">
                        {cell.day}
                      </span>
                      <div className="flex flex-wrap gap-0.5">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <span
                            key={ev.id}
                            className={`px-1 py-0.2 rounded text-[8px] font-bold truncate max-w-full border ${
                              CURRICULUM_META[ev.curriculum].badgeClass
                            }`}
                          >
                            {CURRICULUM_META[ev.curriculum].shortLabel}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1E40AF] font-semibold">
                  Nasional
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#E0E7FF] text-[#3730A3] font-semibold">
                  Cambridge
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-semibold">
                  Al-Azhar
                </span>
              </div>
              <Link
                href="/kalender"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                <span>Buka Kalender</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Right: Pratinjau Rapor Orang Tua */}
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#1D4ED8]" />
                <h2 className="text-sm font-bold text-[#0F172A]">Pratinjau Rapor Orang Tua</h2>
              </div>
              <Link
                href="/rapor"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                <span>Kelola Rapor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-5 space-y-5">
              {/* 5-Dot Horizontal Visual Stepper */}
              <div className="flex items-center justify-between gap-1">
                {RAPOR_DOTS.map((label, idx) => (
                  <div key={label} className="flex-1 flex flex-col items-center text-center gap-1.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        idx < 4
                          ? "bg-[#1D4ED8] text-white"
                          : "bg-[#EFF6FF] text-[#1E40AF] border border-blue-300"
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-600 truncate max-w-full">
                      {label}
                    </span>
                  </div>
                ))}
              </div>

              {/* 390px Viewport Frame */}
              <div className="mx-auto w-full max-w-[390px] border-[6px] border-slate-800 rounded-[28px] bg-[#F8FAFC] overflow-hidden shadow-sm">
                <div className="bg-[#1E40AF] text-white px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold text-blue-200 uppercase">
                      Portal Orang Tua
                    </div>
                    <div className="text-xs font-bold">Rapor Hasil Belajar</div>
                  </div>
                  <FileText className="w-4 h-4 text-blue-200" />
                </div>

                <div className="p-4 space-y-3">
                  <div className="bg-white border border-slate-200 rounded-[10px] p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#0F172A]">
                        {featuredRapor ? featuredRapor.student.name : "Ahmad Fauzi"}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-code mt-0.5">
                        {featuredRapor ? GRADE_LABELS[featuredRapor.student.grade] : "Grade 9"} •{" "}
                        {featuredRapor ? featuredRapor.student.className : "9A"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-[#1D4ED8] font-mono-code">
                        {avgScore}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400">Rata-rata</div>
                    </div>
                  </div>

                  <Link
                    href="/rapor"
                    className="w-full h-9 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim Rapor ke Orang Tua</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
