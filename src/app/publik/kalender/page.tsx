"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  LayoutGrid,
  List,
  Search,
  X,
} from "lucide-react";
import {
  CURRICULUM_META,
  formatHumanLabel,
  formatNaturalDate,
  sanitizeHumanText,
} from "@/lib/constants";
import { downloadEventIcs } from "@/lib/ics";
import { Curriculum, GradeLevel } from "@prisma/client";

interface PublicEvent {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  curriculum: Curriculum;
  grade: GradeLevel;
  campus: string;
  category: string;
}

interface ApprovedYear {
  id: string;
  code: string;
  label: string;
  version: string;
  approvedBy: string | null;
}

const UNIT_PIC_MAP: Record<Curriculum, string> = {
  NASIONAL: "Tim Kurikulum Nasional — Secondary BSD",
  CAMBRIDGE: "Tim Cambridge Assessment — Secondary BSD",
  AL_AZHAR: "Tim Ma'had Al-Azhar & Tahfidz — Secondary BSD",
};

function formatDayAndDate(dateStr: string): string {
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function formatTimeRange(startStr: string, endStr: string): string {
  const s = new Date(startStr);
  const e = new Date(endStr);
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "UTC",
    })
      .format(d)
      .replace(":", ".");
  return `${fmt(s)} – ${fmt(e)} WIB`;
}

const WEEKDAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const MONTH_OPTIONS = [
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

function getMonthDays(year: number, month: number) {
  const firstDay = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  // Convert JS getUTCDay (0=Sun..6=Sat) to Mon=0..Sun=6
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  const totalDays = lastDay.getUTCDate();

  const cells: Array<{ day: number | null; dateKey: string | null }> = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({ day: null, dateKey: null });
  }
  for (let d = 1; d <= totalDays; d++) {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    cells.push({ day: d, dateKey: `${year}-${mm}-${dd}` });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateKey: null });
  }
  return cells;
}

export default function PublicCalendarPage() {
  const [academicYear, setAcademicYear] = useState<ApprovedYear | null>(null);
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [curriculum, setCurriculum] = useState<string>("");
  const [grade, setGrade] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [activeMonth, setActiveMonth] = useState<{ year: number; month: number }>({
    year: 2026,
    month: 5, // Juni 2026 default
  });
  const [monthInitialized, setMonthInitialized] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<PublicEvent | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (curriculum) params.set("curriculum", curriculum);
    if (grade) params.set("grade", grade);
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/public/calendar?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const fetchedEvents: PublicEvent[] = data.events ?? [];
        setAcademicYear(data.academicYear ?? null);
        setEvents(fetchedEvents);
        if (!monthInitialized && fetchedEvents.length > 0) {
          const first = new Date(fetchedEvents[0].startDate);
          if (!Number.isNaN(first.getTime())) {
            setActiveMonth({
              year: first.getUTCFullYear(),
              month: first.getUTCMonth(),
            });
            setMonthInitialized(true);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [curriculum, grade, search, monthInitialized]);

  const yearOptions = Array.from(
    new Set([
      ...Array.from({ length: 21 }, (_, i) => activeMonth.year - 10 + i),
      new Date().getUTCFullYear(),
      ...events.map((ev) => new Date(ev.startDate).getUTCFullYear()),
    ])
  )
    .filter((yr) => !Number.isNaN(yr))
    .sort((a, b) => a - b);

  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(activeMonth.year, activeMonth.month, 1)));

  const monthCells = getMonthDays(activeMonth.year, activeMonth.month);

  function getEventsForDate(dateKey: string): PublicEvent[] {
    const dayOfWeek = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    return events.filter((ev) => {
      const startKey = ev.startDate.slice(0, 10);
      const endKey = ev.endDate.slice(0, 10);
      if (dateKey < startKey || dateKey > endKey) return false;
      // Skip weekend cells for multi-day school-week spans
      if (isWeekend && startKey !== endKey) return false;
      return true;
    });
  }

  function shiftMonth(delta: number) {
    setActiveMonth((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141B24] overflow-x-clip">
      {/* Clean Institutional Header */}
      <header className="bg-[#FFFFFF] border-b border-stone-200">
        <div className="h-1 bg-[#0B2545]" />
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
            <div className="py-1 shrink-0">
              <Image
                src="/images/syafana-banner.jpeg"
                alt="Syafana Islamic School"
                width={588}
                height={150}
                className="h-14 md:h-16 w-auto object-contain"
              />
            </div>

            <div className="hidden md:block w-px h-12 bg-slate-300 shrink-0" />

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#004A87]">
                Kalender Akademik Resmi
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87] text-[0.8125rem] font-bold">
                <Globe className="w-3.5 h-3.5 text-[#0072BC]" />
                <span>Portal Publik</span>
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="btn-bouncy min-h-[44px] inline-flex items-center gap-2 px-5 rounded-[8px] border border-[#0072BC] text-[#0072BC] hover:bg-[#0072BC] hover:text-white text-sm font-bold self-start lg:self-auto shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
        {academicYear && (
          <div className="animate-bouncy-in bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#0072BC] shrink-0" />
              <span className="font-editorial text-lg md:text-xl font-semibold text-[#004A87]">
                {academicYear.label}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87] text-[0.8125rem] font-bold">
                Disetujui Yayasan
              </span>
            </div>
            <span className="text-sm font-bold text-[#334155]">{events.length} Agenda</span>
          </div>
        )}

        {/* Filters + View Mode Switcher */}
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
              <input
                type="text"
                aria-label="Cari agenda resmi"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari agenda..."
                className="w-full min-h-[44px] pl-10 pr-3 text-sm border border-slate-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
              />
            </div>

            <select
              aria-label="Filter Kurikulum"
              value={curriculum}
              onChange={(e) => setCurriculum(e.target.value)}
              className="min-h-[44px] px-3 text-sm font-medium border border-slate-300 rounded-[8px] bg-[#FFFFFF]"
            >
              <option value="">Semua Kurikulum</option>
              <option value="NASIONAL">Nasional</option>
              <option value="CAMBRIDGE">Cambridge</option>
              <option value="AL_AZHAR">Al-Azhar</option>
            </select>

            <select
              aria-label="Filter Jenjang"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="min-h-[44px] px-3 text-sm font-medium border border-slate-300 rounded-[8px] bg-[#FFFFFF]"
            >
              <option value="">Semua Jenjang</option>
              <option value="GRADE_7">Kelas 7</option>
              <option value="GRADE_8">Kelas 8</option>
              <option value="GRADE_9">Kelas 9</option>
            </select>
          </div>

          <div
            role="group"
            aria-label="Mode Tampilan Kalender"
            className="inline-flex rounded-[8px] bg-[#EEF2F6] p-1 border border-slate-200 shrink-0 self-start lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`min-h-[38px] px-3.5 rounded-[6px] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === "calendar"
                  ? "bg-[#004A87] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Kalender</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`min-h-[38px] px-3.5 rounded-[6px] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                viewMode === "list"
                  ? "bg-[#004A87] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              <List className="w-4 h-4" />
              <span>Daftar</span>
            </button>
          </div>
        </div>

        {/* Skeleton Loading / Calendar Grid / Event List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-5 flex items-center gap-4 animate-pulse"
              >
                <div className="w-16 h-16 rounded-[8px] bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-32 bg-slate-200 rounded-full" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : viewMode === "calendar" ? (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[14px] shadow-sm overflow-hidden">
            {/* Month & Year Header with Direct Selectors */}
            <div className="px-5 sm:px-6 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#003366] capitalize">
                {monthLabel}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Pilih Bulan"
                  value={activeMonth.month}
                  onChange={(e) =>
                    setActiveMonth((prev) => ({
                      ...prev,
                      month: Number(e.target.value),
                    }))
                  }
                  className="min-h-[40px] px-3 rounded-[8px] border border-slate-300 bg-white text-sm font-semibold text-[#003366] focus:outline-none focus:border-[#0072BC]"
                >
                  {MONTH_OPTIONS.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Pilih Tahun"
                  value={activeMonth.year}
                  onChange={(e) =>
                    setActiveMonth((prev) => ({
                      ...prev,
                      year: Number(e.target.value),
                    }))
                  }
                  className="min-h-[40px] px-3 rounded-[8px] border border-slate-300 bg-white text-sm font-semibold text-[#003366] tabular-nums focus:outline-none focus:border-[#0072BC]"
                >
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 ml-1">
                  <button
                    type="button"
                    aria-label="Bulan sebelumnya"
                    onClick={() => shiftMonth(-1)}
                    className="btn-bouncy min-w-[40px] min-h-[40px] rounded-[8px] border border-slate-300 bg-white hover:bg-slate-50 flex items-center justify-center text-[#003366]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Bulan berikutnya"
                    onClick={() => shiftMonth(1)}
                    className="btn-bouncy min-w-[40px] min-h-[40px] rounded-[8px] border border-slate-300 bg-white hover:bg-slate-50 flex items-center justify-center text-[#003366]"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-slate-200 bg-[#F8FAFC]">
              {WEEKDAY_HEADERS.map((wd) => (
                <div
                  key={wd}
                  className="py-2.5 text-center text-xs font-bold uppercase tracking-wider text-[#475569]"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Calendar Day Grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
              {monthCells.map((cell, idx) => {
                if (!cell.day || !cell.dateKey) {
                  return <div key={`empty-${idx}`} className="min-h-[84px] sm:min-h-[112px] bg-[#F8FAFC]/60" />;
                }
                const dayEvents = getEventsForDate(cell.dateKey);
                return (
                  <div
                    key={cell.dateKey}
                    className={`min-h-[84px] sm:min-h-[112px] p-1.5 sm:p-2 flex flex-col gap-1 ${
                      dayEvents.length > 0 ? "bg-[#FFFFFF]" : "bg-[#FFFFFF]"
                    }`}
                  >
                    <span
                      className={`text-xs sm:text-sm font-bold tabular-nums self-end px-1.5 py-0.5 rounded-md ${
                        dayEvents.length > 0
                          ? "bg-[#004A87] text-white"
                          : "text-[#475569]"
                      }`}
                    >
                      {cell.day}
                    </span>

                    <div className="space-y-1 overflow-hidden">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <button
                          key={`${cell.dateKey}-${ev.id}`}
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          title={sanitizeHumanText(ev.title)}
                          className={`w-full text-left px-1.5 py-1 rounded-[5px] text-[10px] sm:text-xs font-semibold truncate cursor-pointer transition-opacity hover:opacity-90 ${
                            CURRICULUM_META[ev.curriculum].badgeClass
                          }`}
                        >
                          {sanitizeHumanText(ev.title)}
                        </button>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[10px] font-bold text-[#0072BC] px-1">
                          +{dayEvents.length - 2} lainnya
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {events.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-12 text-center text-base text-[#475569]">
                Belum ada agenda resmi terdaftar.
              </div>
            ) : (
              events.map((ev) => {
                const curr = CURRICULUM_META[ev.curriculum];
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
                    className="card-bouncy w-full text-left bg-[#FFFFFF] border border-slate-200 hover:border-[#0072BC] shadow-sm rounded-[12px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-14 sm:w-16 rounded-[8px] bg-[#F8FAFC] border border-slate-200 overflow-hidden shadow-xs shrink-0 text-center">
                        <div className="bg-[#004A87] text-white text-[11px] font-bold uppercase py-0.5 tracking-wider">
                          {monthShort}
                        </div>
                        <div className="py-1.5 font-editorial text-xl sm:text-2xl font-bold text-[#0F172A] leading-none tabular-nums">
                          {dayNum}
                        </div>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-3 py-0.5 text-xs font-bold rounded-full ${curr.badgeClass}`}
                          >
                            {curr.shortLabel}
                          </span>
                          <span className="px-3 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-[#0F172A]">
                            {formatHumanLabel(ev.grade)}
                          </span>
                          <span className="text-sm font-medium text-[#475569]">
                            {formatHumanLabel(ev.campus)}
                          </span>
                        </div>
                        <h3 className="font-editorial text-lg md:text-xl font-semibold text-[#0F172A]">
                          {sanitizeHumanText(ev.title)}
                        </h3>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-2 text-sm font-bold text-[#004A87] shrink-0 bg-[#E0F2FE] px-4 py-2 rounded-full border border-[#38A3E2] self-start sm:self-center">
                      <Calendar className="w-4 h-4 text-[#0072BC]" />
                      <span>{formatNaturalDate(ev.startDate)}</span>
                      <ChevronRight className="w-4 h-4 text-[#0072BC]" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </main>

      {/* Modal Detail Agenda */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="animate-bouncy-pop w-full max-w-xl bg-[#FFFFFF] border border-stone-200 rounded-[12px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 bg-[#0B2545] text-white flex items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 font-bold rounded-full bg-white text-[#0B2545]">
                    {CURRICULUM_META[selectedEvent.curriculum].shortLabel}
                  </span>
                  <span className="text-slate-300">
                    {formatHumanLabel(selectedEvent.grade)} • {formatHumanLabel(selectedEvent.campus)}
                  </span>
                </div>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-white leading-snug">
                  {sanitizeHumanText(selectedEvent.title)}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Tutup detail agenda"
                onClick={() => setSelectedEvent(null)}
                className="min-w-[38px] min-h-[38px] rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Tanggal &amp; Hari
                  </dt>
                  <dd className="font-semibold text-[#141B24] mt-1">
                    {formatDayAndDate(selectedEvent.startDate)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Waktu Pelaksanaan
                  </dt>
                  <dd className="font-semibold text-[#141B24] mt-1 tabular-nums">
                    {formatTimeRange(selectedEvent.startDate, selectedEvent.endDate)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Cabang / Lokasi
                  </dt>
                  <dd className="font-semibold text-[#141B24] mt-1">
                    {formatHumanLabel(selectedEvent.campus)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Penanggung Jawab
                  </dt>
                  <dd className="font-semibold text-[#141B24] mt-1">
                    {UNIT_PIC_MAP[selectedEvent.curriculum]}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-stone-200 pt-4 space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Deskripsi Kegiatan
                </div>
                <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
                  {sanitizeHumanText(selectedEvent.description) ||
                    "Kegiatan resmi terdaftar pada Kalender Akademik Syafana Islamic School."}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-stone-200 bg-[#F7F6F2] flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="min-h-[42px] px-4 rounded-[6px] border border-stone-300 bg-white hover:bg-stone-50 text-[#334155] text-sm font-semibold transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => downloadEventIcs(selectedEvent)}
                className="min-h-[42px] px-5 rounded-[6px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Pengingat (.ics)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
