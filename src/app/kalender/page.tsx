"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  List,
  Lock,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Curriculum, EventCategory, GradeLevel } from "@prisma/client";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  CURRICULUM_META,
  formatHumanLabel,
  formatNaturalDate,
  SYAFANA_CAMPUSES,
} from "@/lib/constants";
import {
  ConflictCandidate,
  DetectedConflict,
  detectConflictsForCandidate,
} from "@/lib/conflict-engine";

interface CalendarEventItem extends ConflictCandidate {
  academicYearId: string;
  description: string | null;
  category: EventCategory;
  isPublished: boolean;
}

interface AcademicYearInfo {
  id: string;
  code: string;
  label: string;
  version: string;
  status: string;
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

export default function KalenderWorkspacePage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [academicYear, setAcademicYear] = useState<AcademicYearInfo | null>(null);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [conflicts, setConflicts] = useState<DetectedConflict[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const [viewMode, setViewMode] = useState<"month" | "list">("month");
  const [currentMonth, setCurrentMonth] = useState({ year: 2026, month: 9 });
  const [selectedDate, setSelectedDate] = useState<string>("2026-10-14");
  const [curriculumFilter, setCurriculumFilter] = useState<string>("");
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [campusFilter, setCampusFilter] = useState<string>("Semua Cabang");
  const [searchQuery, setSearchQuery] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formStartDate, setFormStartDate] = useState("2026-10-14");
  const [formEndDate, setFormEndDate] = useState("2026-10-14");
  const [formCurriculum, setFormCurriculum] = useState<Curriculum>("NASIONAL");
  const [formGrade, setFormGrade] = useState<GradeLevel>("GRADE_9");
  const [formCampus, setFormCampus] = useState<string>("Secondary BSD");
  const [formCategory, setFormCategory] = useState<EventCategory>("AKADEMIK");
  const [saving, setSaving] = useState(false);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (curriculumFilter) params.set("curriculum", curriculumFilter);
      if (gradeFilter) params.set("grade", gradeFilter);
      if (campusFilter && campusFilter !== "Semua Cabang") params.set("campus", campusFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(`/api/calendar/events?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAcademicYear(data.academicYear ?? null);
        setEvents(data.events ?? []);
        setConflicts(data.conflicts ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [curriculumFilter, gradeFilter, campusFilter, searchQuery]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (curriculumFilter) params.set("curriculum", curriculumFilter);
    if (gradeFilter) params.set("grade", gradeFilter);
    if (campusFilter && campusFilter !== "Semua Cabang") params.set("campus", campusFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());

    fetch(`/api/calendar/events?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAcademicYear(data.academicYear ?? null);
        setEvents(data.events ?? []);
        setConflicts(data.conflicts ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [curriculumFilter, gradeFilter, campusFilter, searchQuery, actor?.role]);

  const isLocked =
    academicYear?.status === "APPROVED" || academicYear?.status === "ARCHIVED";

  const canMutate =
    !isLocked &&
    actor !== null &&
    ["ADMIN_AKADEMIK", "VP_AKADEMIK", "HEAD_LEVEL"].includes(actor.role);

  const canDelete =
    !isLocked &&
    actor !== null &&
    ["ADMIN_AKADEMIK", "VP_AKADEMIK"].includes(actor.role);

  const liveDrawerConflicts = useMemo(() => {
    if (!drawerOpen || !formStartDate || !formEndDate) return [];
    return detectConflictsForCandidate(
      {
        id: editingEvent?.id,
        title: formTitle || "Agenda Baru",
        startDate: `${formStartDate}T07:30:00Z`,
        endDate: `${formEndDate}T14:00:00Z`,
        curriculum: formCurriculum,
        grade: formGrade,
        campus: formCampus,
      },
      events
    );
  }, [
    drawerOpen,
    editingEvent?.id,
    formTitle,
    formStartDate,
    formEndDate,
    formCurriculum,
    formGrade,
    formCampus,
    events,
  ]);

  function openNewDrawer(defaultDate?: string) {
    setEditingEvent(null);
    setConfirmDeleteOpen(false);
    setFormTitle("");
    setFormDescription("");
    const d = defaultDate ?? "2026-10-15";
    setFormStartDate(d);
    setFormEndDate(d);
    setFormCurriculum("NASIONAL");
    setFormGrade("SEMUA_JENJANG");
    setFormCampus("Secondary BSD");
    setFormCategory("AKADEMIK");
    setDrawerOpen(true);
  }

  function openEditDrawer(ev: CalendarEventItem) {
    setEditingEvent(ev);
    setConfirmDeleteOpen(false);
    setFormTitle(ev.title);
    setFormDescription(ev.description ?? "");
    setFormStartDate(new Date(ev.startDate).toISOString().slice(0, 10));
    setFormEndDate(new Date(ev.endDate).toISOString().slice(0, 10));
    setFormCurriculum(ev.curriculum);
    setFormGrade(ev.grade);
    setFormCampus(ev.campus);
    setFormCategory(ev.category);
    setDrawerOpen(true);
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        academicYearId: academicYear?.id,
        title: formTitle,
        description: formDescription || null,
        startDate: `${formStartDate}T07:30:00Z`,
        endDate: `${formEndDate}T14:30:00Z`,
        curriculum: formCurriculum,
        grade: formGrade,
        campus: formCampus,
        category: formCategory,
      };

      const url = editingEvent
        ? `/api/calendar/events/${editingEvent.id}`
        : "/api/calendar/events";
      const method = editingEvent ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: data.error ?? "Gagal menyimpan agenda." });
        return;
      }

      setDrawerOpen(false);
      setFeedback({
        type: "ok",
        msg: editingEvent ? "Agenda berhasil diperbarui." : "Agenda baru berhasil ditambahkan.",
      });
      await loadCalendar();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEvent() {
    if (!editingEvent) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/calendar/events/${editingEvent.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: data.error ?? "Gagal menghapus agenda." });
        return;
      }
      setConfirmDeleteOpen(false);
      setDrawerOpen(false);
      setFeedback({ type: "ok", msg: "Agenda berhasil dihapus." });
      await loadCalendar();
    } finally {
      setSaving(false);
    }
  }

  async function handleAutoResolve(eventId: string) {
    setFeedback(null);
    const res = await fetch("/api/calendar/conflicts/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error ?? "Gagal melakukan penyesuaian jadwal." });
      return;
    }
    setFeedback({
      type: "ok",
      msg: `Jadwal digeser ke ${formatNaturalDate(data.event.startDate)}.`,
    });
    await loadCalendar();
  }

  const monthDays = useMemo(() => {
    const firstDay = new Date(Date.UTC(currentMonth.year, currentMonth.month, 1));
    const startWeekday = (firstDay.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(
      Date.UTC(currentMonth.year, currentMonth.month + 1, 0)
    ).getUTCDate();

    const cells: Array<{ dateStr: string; day: number } | null> = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(currentMonth.month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({ dateStr: `${currentMonth.year}-${mm}-${dd}`, day: d });
    }
    return cells;
  }, [currentMonth]);

  function eventsOnDate(dateStr: string) {
    return events.filter((ev) => {
      const s = new Date(ev.startDate).toISOString().slice(0, 10);
      const e = new Date(ev.endDate).toISOString().slice(0, 10);
      return dateStr >= s && dateStr <= e;
    });
  }

  function shiftMonth(delta: number) {
    let m = currentMonth.month + delta;
    let y = currentMonth.year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setCurrentMonth({ year: y, month: m });
  }

  return (
    <AppShell onActorChange={setActor}>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#004A87]">
              Kalender Kerja
            </h1>
            {academicYear && (
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#334155]">
                <span>{academicYear.label}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#004A87] text-[0.8125rem] font-bold">
                  {academicYear.version}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[#0F172A] text-[0.8125rem] font-bold">
                  {formatHumanLabel(academicYear.status)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-[8px] border border-slate-300 bg-[#F4F8FB] p-1">
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`min-h-[44px] px-4 text-sm font-semibold rounded-[6px] inline-flex items-center gap-2 ${
                  viewMode === "month" ? "bg-[#0072BC] text-white" : "text-[#334155]"
                }`}
              >
                <CalendarIcon className="w-4 h-4" />
                <span>Bulanan</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`min-h-[44px] px-4 text-sm font-semibold rounded-[6px] inline-flex items-center gap-2 ${
                  viewMode === "list" ? "bg-[#0072BC] text-white" : "text-[#334155]"
                }`}
              >
                <List className="w-4 h-4" />
                <span>Daftar</span>
              </button>
            </div>

            {canMutate && (
              <button
                type="button"
                onClick={() => openNewDrawer()}
                className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Agenda</span>
              </button>
            )}
          </div>
        </div>

        {/* Locked Banner */}
        {isLocked && (
          <div className="bg-[#FFFFFF] border-2 border-[#0072BC] rounded-[10px] p-4 flex items-center gap-3 text-base font-semibold text-[#0072BC]">
            <Lock className="w-5 h-5 shrink-0" />
            <span>Kalender telah disahkan yayasan dan terkunci.</span>
          </div>
        )}

        {/* Feedback */}
        {feedback && (
          <div
            className={`p-4 rounded-[10px] border text-sm font-semibold flex items-center justify-between ${
              feedback.type === "ok"
                ? "bg-[#FFFFFF] border-[#0072BC] text-[#0072BC]"
                : "bg-[#FEF2F2] border-[#B91C1C] text-[#B91C1C]"
            }`}
          >
            <span>{feedback.msg}</span>
            <button
              type="button"
              aria-label="Tutup pemberitahuan"
              onClick={() => setFeedback(null)}
              className="p-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Conflict Alert */}
        {conflicts.length > 0 && (
          <div className="bg-[#FFFFFF] border-2 border-[#B91C1C] rounded-[10px] p-5 space-y-3">
            <div className="inline-flex items-center gap-2 text-base font-bold text-[#B91C1C]">
              <AlertTriangle className="w-5 h-5" />
              <span>{conflicts.length} Bentrok Jadwal Terdeteksi</span>
            </div>
            <div className="space-y-2.5">
              {conflicts.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#B91C1C]/50 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-[#0F172A]">
                      {formatNaturalDate(c.dateKey)} — {formatHumanLabel(c.affectedGrade)}
                    </div>
                    <div className="text-base font-semibold text-[#334155]">
                      {c.eventA.title} ↔ {c.eventB.title}
                    </div>
                  </div>
                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => handleAutoResolve(c.eventB.id)}
                      className="min-h-[44px] px-4 rounded-[8px] bg-[#B91C1C] hover:bg-[#B91C1C] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Atur Ulang Otomatis</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#334155] absolute left-3.5 top-3.5" />
            <input
              type="text"
              aria-label="Cari agenda"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari agenda..."
              className="w-full min-h-[44px] pl-10 pr-3 text-sm border border-slate-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
            />
          </div>

          <select
            aria-label="Filter Kurikulum"
            value={curriculumFilter}
            onChange={(e) => setCurriculumFilter(e.target.value)}
            className="min-h-[44px] px-3 text-sm font-medium border border-slate-300 rounded-[8px] bg-[#FFFFFF]"
          >
            <option value="">Semua Kurikulum</option>
            <option value="NASIONAL">Nasional</option>
            <option value="CAMBRIDGE">Cambridge</option>
            <option value="AL_AZHAR">Al-Azhar</option>
          </select>

          <select
            aria-label="Filter Jenjang"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="min-h-[44px] px-3 text-sm font-medium border border-slate-300 rounded-[8px] bg-[#FFFFFF]"
          >
            <option value="">Semua Jenjang</option>
            <option value="GRADE_7">Kelas 7</option>
            <option value="GRADE_8">Kelas 8</option>
            <option value="GRADE_9">Kelas 9</option>
          </select>

          <select
            aria-label="Filter Cabang"
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="min-h-[44px] px-3 text-sm font-medium border border-slate-300 rounded-[8px] bg-[#FFFFFF]"
          >
            {SYAFANA_CAMPUSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Main Calendar Body */}
        {loading ? (
          <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-12 text-center text-base text-[#334155]">
            Memuat kalender...
          </div>
        ) : viewMode === "month" ? (
          <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-300/80 flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#004A87]">
                {MONTH_NAMES[currentMonth.month]} {currentMonth.year}
              </h2>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="min-w-[44px] min-h-[44px] rounded-[8px] border border-slate-300 flex items-center justify-center hover:bg-slate-50"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="w-5 h-5 text-[#0F172A]" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentMonth({ year: 2026, month: 9 })}
                  className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 text-sm font-semibold text-[#0072BC] hover:bg-slate-50"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="min-w-[44px] min-h-[44px] rounded-[8px] border border-slate-300 flex items-center justify-center hover:bg-slate-50"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="w-5 h-5 text-[#0F172A]" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-7 border-b border-slate-300/80 bg-[#F4F8FB] text-sm font-bold text-[#334155]">
                  {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                    <div
                      key={d}
                      className="py-3 text-center border-r last:border-r-0 border-slate-300/80"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 auto-rows-[minmax(124px,auto)]">
                  {monthDays.map((cell, idx) => {
                    if (!cell) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="bg-[#F4F8FB]/60 border-b border-r border-slate-300/80"
                        />
                      );
                    }
                    const dayEvents = eventsOnDate(cell.dateStr);
                    const hasConflictOnDay = conflicts.some((c) => c.dateKey === cell.dateStr);
                    const isSelected = selectedDate === cell.dateStr;
                    return (
                      <div
                        key={cell.dateStr}
                        onClick={() => setSelectedDate(cell.dateStr)}
                        className={`p-2 border-b border-r border-slate-300/80 flex flex-col gap-1.5 cursor-pointer ${
                          hasConflictOnDay
                            ? "bg-[#FEF2F2] ring-1 ring-inset ring-[#B91C1C]"
                            : isSelected
                            ? "bg-slate-100/70 ring-1 ring-inset ring-[#0072BC]"
                            : "bg-white hover:bg-[#F4F8FB]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              hasConflictOnDay
                                ? "text-[#B91C1C]"
                                : isSelected
                                ? "text-[#0072BC]"
                                : "text-[#0F172A]"
                            }`}
                          >
                            {cell.day}
                          </span>
                          <div className="flex items-center gap-1">
                            {hasConflictOnDay && (
                              <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
                            )}
                            {canMutate && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openNewDrawer(cell.dateStr);
                                }}
                                className="p-1 rounded text-[#334155] hover:text-[#0072BC] hover:bg-slate-100"
                                aria-label="Tambah agenda pada tanggal ini"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          {dayEvents.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditDrawer(ev);
                              }}
                              className={`w-full text-left px-2 py-1 rounded-[5px] text-xs font-semibold truncate ${
                                CURRICULUM_META[ev.curriculum].badgeClass
                              }`}
                              title={ev.title}
                            >
                              {ev.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Selected Date Agenda List */}
            <div className="p-5 border-t border-slate-300/80 bg-[#F4F8FB] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-editorial text-lg font-bold text-[#0072BC]">
                  Agenda {formatNaturalDate(selectedDate)}
                </span>
                <span className="text-sm font-semibold text-[#334155]">
                  {eventsOnDate(selectedDate).length} Agenda
                </span>
              </div>
              {eventsOnDate(selectedDate).length === 0 ? (
                <p className="text-sm text-[#334155]">Tidak ada agenda pada tanggal ini.</p>
              ) : (
                <div className="space-y-2.5">
                  {eventsOnDate(selectedDate).map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => openEditDrawer(ev)}
                      className="min-h-[44px] p-4 rounded-[8px] bg-white border border-slate-300/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer hover:border-[#0072BC]"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`px-3 py-1 text-xs font-bold rounded-full ${
                            CURRICULUM_META[ev.curriculum].badgeClass
                          }`}
                        >
                          {CURRICULUM_META[ev.curriculum].shortLabel}
                        </span>
                        <span className="font-editorial text-base font-bold text-[#0F172A]">
                          {ev.title}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-[#334155] shrink-0">
                        {formatHumanLabel(ev.grade)} — {formatHumanLabel(ev.campus)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] divide-y divide-slate-300/80">
            {events.length === 0 ? (
              <div className="p-12 text-center space-y-4">
                <CalendarIcon className="w-10 h-10 text-[#334155] mx-auto" />
                <p className="text-base font-semibold text-[#334155]">
                  Belum ada agenda terdaftar
                </p>
                {canMutate && (
                  <button
                    type="button"
                    onClick={() => openNewDrawer()}
                    className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Agenda</span>
                  </button>
                )}
              </div>
            ) : (
              events.map((ev, idx) => (
                <div
                  key={ev.id}
                  onClick={() => openEditDrawer(ev)}
                  style={{ animationDelay: `${Math.min(idx * 55, 385)}ms` }}
                  className="animate-bouncy-in card-bouncy p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F4F8FB] cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-1 text-xs font-bold rounded-full ${
                          CURRICULUM_META[ev.curriculum].badgeClass
                        }`}
                      >
                        {CURRICULUM_META[ev.curriculum].shortLabel}
                      </span>
                      <span className="px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 text-[#0F172A]">
                        {formatHumanLabel(ev.grade)}
                      </span>
                      <span className="text-sm text-[#334155]">
                        {formatHumanLabel(ev.campus)}
                      </span>
                    </div>
                    <h3 className="font-editorial text-lg font-bold text-[#0F172A]">
                      {ev.title}
                    </h3>
                  </div>
                  <div className="text-sm font-bold text-[#0072BC] shrink-0">
                    {formatNaturalDate(ev.startDate)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Event Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="animate-bouncy-pop w-full max-w-md bg-[#FFFFFF] h-full border-l border-slate-300 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-300/80 flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold text-[#004A87]">
                {editingEvent ? "Detail Agenda" : "Agenda Baru"}
              </h2>
              <button
                type="button"
                aria-label="Tutup panel agenda"
                onClick={() => setDrawerOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-[8px] hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-[#0F172A]" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="flex-1 overflow-y-auto p-6 space-y-4">
              {liveDrawerConflicts.length > 0 && (
                <div className="p-3.5 rounded-[8px] bg-[#FEF2F2] border border-[#B91C1C] space-y-1">
                  <div className="inline-flex items-center gap-2 text-sm font-bold text-[#B91C1C]">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Bentrok Jadwal ({liveDrawerConflicts.length})</span>
                  </div>
                  {liveDrawerConflicts.map((c) => (
                    <p key={c.id} className="text-sm text-[#0F172A]">
                      {c.title}
                    </p>
                  ))}
                </div>
              )}

              <div>
                <label
                  htmlFor="event-title"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Judul Agenda
                </label>
                <input
                  id="event-title"
                  type="text"
                  required
                  disabled={!canMutate}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 text-base border border-slate-300 rounded-[8px] disabled:bg-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="event-start"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Tanggal Mulai
                  </label>
                  <input
                    id="event-start"
                    type="date"
                    required
                    disabled={!canMutate}
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-[8px] disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="event-end"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Tanggal Selesai
                  </label>
                  <input
                    id="event-end"
                    type="date"
                    required
                    disabled={!canMutate}
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-[8px] disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="event-curriculum"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Kurikulum
                  </label>
                  <select
                    id="event-curriculum"
                    disabled={!canMutate}
                    value={formCurriculum}
                    onChange={(e) => setFormCurriculum(e.target.value as Curriculum)}
                    className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-[8px] bg-white disabled:bg-slate-100"
                  >
                    <option value="NASIONAL">Nasional</option>
                    <option value="CAMBRIDGE">Cambridge</option>
                    <option value="AL_AZHAR">Al-Azhar</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="event-grade"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Jenjang
                  </label>
                  <select
                    id="event-grade"
                    disabled={!canMutate}
                    value={formGrade}
                    onChange={(e) => setFormGrade(e.target.value as GradeLevel)}
                    className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-[8px] bg-white disabled:bg-slate-100"
                  >
                    <option value="GRADE_7">Kelas 7</option>
                    <option value="GRADE_8">Kelas 8</option>
                    <option value="GRADE_9">Kelas 9</option>
                    <option value="SEMUA_JENJANG">Semua Jenjang</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="event-campus"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Lokasi / Cabang
                  </label>
                  <select
                    id="event-campus"
                    disabled={!canMutate}
                    value={formCampus}
                    onChange={(e) => setFormCampus(e.target.value)}
                    className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-[8px] bg-white disabled:bg-slate-100"
                  >
                    {SYAFANA_CAMPUSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="event-category"
                    className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                  >
                    Kategori
                  </label>
                  <select
                    id="event-category"
                    disabled={!canMutate}
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as EventCategory)}
                    className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-[8px] bg-white disabled:bg-slate-100"
                  >
                    <option value="AKADEMIK">Akademik</option>
                    <option value="UJIAN">Ujian</option>
                    <option value="KEAGAMAAN">Keagamaan</option>
                    <option value="KEGIATAN_SISWA">Kegiatan Siswa</option>
                    <option value="RAPOR">Rapor</option>
                    <option value="LIBUR">Libur</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="event-desc"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Catatan
                </label>
                <textarea
                  id="event-desc"
                  rows={3}
                  disabled={!canMutate}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-3 text-sm border border-slate-300 rounded-[8px] disabled:bg-slate-100"
                />
              </div>

              {canMutate && (
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2">
                  {editingEvent && canDelete ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="min-h-[44px] px-4 rounded-[8px] border border-[#B91C1C] text-[#B91C1C] hover:bg-[#FEF2F2] text-sm font-semibold inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Hapus</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold disabled:opacity-60"
                  >
                    {saving ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              )}

              {confirmDeleteOpen && (
                <div className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#B91C1C] space-y-3">
                  <div className="text-sm font-bold text-[#B91C1C]">Hapus agenda ini?</div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-sm font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteEvent}
                      className="min-h-[44px] px-4 rounded-[8px] bg-[#B91C1C] text-white text-sm font-semibold"
                    >
                      Ya, Hapus
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
