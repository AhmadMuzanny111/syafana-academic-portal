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
  CALENDAR_STATUS_LABELS,
  CURRICULUM_META,
  GRADE_LABELS,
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
  status: keyof typeof CALENDAR_STATUS_LABELS;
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
  const [campusFilter, setCampusFilter] = useState<string>("Semua Kampus");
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
      if (campusFilter && campusFilter !== "Semua Kampus") params.set("campus", campusFilter);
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
    if (campusFilter && campusFilter !== "Semua Kampus") params.set("campus", campusFilter);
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
        msg: editingEvent ? "Agenda diperbarui." : "Agenda ditambahkan.",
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
      setFeedback({ type: "ok", msg: "Agenda dihapus." });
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
      setFeedback({ type: "err", msg: data.error ?? "Gagal resolusi otomatis." });
      return;
    }
    const movedDate = new Date(data.event.startDate).toISOString().slice(0, 10);
    setFeedback({
      type: "ok",
      msg: `Digeser ke ${movedDate}.`,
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
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Compact Header */}
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-bold text-[#0F172A]">Kalender Kerja</h1>
            {academicYear && (
              <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#EFF6FF] text-[#1E40AF] border border-blue-200 font-mono-code">
                {academicYear.code} • {academicYear.version} •{" "}
                {CALENDAR_STATUS_LABELS[academicYear.status]}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[8px] border border-slate-200 bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[6px] inline-flex items-center gap-1.5 ${
                  viewMode === "month"
                    ? "bg-[#FFFFFF] text-[#1E40AF] shadow-xs"
                    : "text-slate-500"
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>Bulanan</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[6px] inline-flex items-center gap-1.5 ${
                  viewMode === "list"
                    ? "bg-[#FFFFFF] text-[#1E40AF] shadow-xs"
                    : "text-slate-500"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Daftar</span>
              </button>
            </div>

            {canMutate && (
              <button
                type="button"
                onClick={() => openNewDrawer()}
                className="h-8 px-3.5 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Agenda</span>
              </button>
            )}
          </div>
        </div>

        {/* Locked Banner */}
        {isLocked && (
          <div className="bg-[#EFF6FF] border border-blue-200 rounded-[10px] p-3.5 flex items-center gap-2 text-xs font-semibold text-[#1E40AF]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Kalender Disahkan (Terkunci)</span>
          </div>
        )}

        {/* Feedback */}
        {feedback && (
          <div
            className={`p-3 rounded-[10px] border text-xs font-semibold flex items-center justify-between ${
              feedback.type === "ok"
                ? "bg-[#EFF6FF] border-blue-200 text-[#1E40AF]"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            <span>{feedback.msg}</span>
            <button type="button" onClick={() => setFeedback(null)} className="p-0.5">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Conflict Engine Alert */}
        {conflicts.length > 0 && (
          <div className="bg-[#FFFFFF] border border-rose-200 rounded-[10px] p-4 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-600">
              <AlertTriangle className="w-4 h-4" />
              <span>{conflicts.length} Bentrok Jadwal</span>
            </div>
            <div className="space-y-2">
              {conflicts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-[8px] bg-rose-50/70 border border-rose-200 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-[#0F172A] font-mono-code">
                      {c.dateKey} • {c.affectedGrade.replace("_", " ")}
                    </div>
                    <div className="text-xs text-slate-700">
                      {c.eventA.title} ↔ {c.eventB.title}
                    </div>
                  </div>
                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => handleAutoResolve(c.eventB.id)}
                      className="h-8 px-3 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Atur Ulang Otomatis</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              aria-label="Cari agenda"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari agenda..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <select
            aria-label="Filter Kurikulum"
            value={curriculumFilter}
            onChange={(e) => setCurriculumFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF]"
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
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF]"
          >
            <option value="">Semua Jenjang</option>
            <option value="GRADE_7">Grade 7</option>
            <option value="GRADE_8">Grade 8</option>
            <option value="GRADE_9">Grade 9</option>
          </select>

          <select
            aria-label="Filter Kampus"
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF]"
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
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-12 text-center text-xs text-slate-500">
            Memuat kalender...
          </div>
        ) : viewMode === "month" ? (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A] font-mono-code">
                {MONTH_NAMES[currentMonth.month]} {currentMonth.year}
              </h2>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="w-8 h-8 rounded-[6px] border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-600" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentMonth({ year: 2026, month: 9 })}
                  className="h-8 px-3 rounded-[6px] border border-slate-200 text-xs font-semibold text-[#1E40AF] hover:bg-[#EFF6FF]"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="w-8 h-8 rounded-[6px] border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="grid grid-cols-7 border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase text-slate-500">
                  {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                    <div key={d} className="py-2 text-center border-r last:border-r-0 border-slate-200">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 auto-rows-[minmax(112px,auto)]">
                  {monthDays.map((cell, idx) => {
                    if (!cell) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="bg-slate-50/60 border-b border-r border-slate-200"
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
                        className={`p-1.5 border-b border-r border-slate-200 flex flex-col gap-1 cursor-pointer ${
                          hasConflictOnDay
                            ? "bg-rose-50/50 ring-1 ring-inset ring-rose-300"
                            : isSelected
                            ? "bg-[#EFF6FF]/60 ring-1 ring-inset ring-[#3B82F6]"
                            : "bg-white hover:bg-slate-50/60"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-bold font-mono-code ${
                              hasConflictOnDay
                                ? "text-rose-700"
                                : isSelected
                                ? "text-[#1D4ED8]"
                                : "text-slate-700"
                            }`}
                          >
                            {cell.day}
                          </span>
                          <div className="flex items-center gap-1">
                            {hasConflictOnDay && (
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            )}
                            {canMutate && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openNewDrawer(cell.dateStr);
                                }}
                                className="p-0.5 rounded text-slate-400 hover:text-[#1D4ED8] hover:bg-[#EFF6FF]"
                                aria-label="Tambah agenda"
                              >
                                <Plus className="w-3.5 h-3.5" />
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
                              className={`w-full text-left px-1.5 py-0.5 rounded-[5px] border text-[10px] font-semibold truncate ${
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

            {/* Agenda List Below Grid (Selected Date + Month Summary for Mobile Readability) */}
            <div className="p-4 border-t border-slate-200 bg-[#F8FAFC] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A] font-mono-code">
                  Agenda {selectedDate}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {eventsOnDate(selectedDate).length} Agenda
                </span>
              </div>
              {eventsOnDate(selectedDate).length === 0 ? (
                <p className="text-xs text-slate-500">Tidak ada agenda pada tanggal ini.</p>
              ) : (
                <div className="space-y-2">
                  {eventsOnDate(selectedDate).map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => openEditDrawer(ev)}
                      className="p-3 rounded-[8px] bg-white border border-slate-200 flex items-center justify-between gap-2 cursor-pointer hover:border-[#3B82F6]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-full border shrink-0 ${
                            CURRICULUM_META[ev.curriculum].badgeClass
                          }`}
                        >
                          {CURRICULUM_META[ev.curriculum].shortLabel}
                        </span>
                        <span className="text-xs font-bold text-[#0F172A] truncate">
                          {ev.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {GRADE_LABELS[ev.grade]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] divide-y divide-slate-200">
            {events.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-medium text-slate-500">
                  Belum ada agenda terdaftar
                </p>
                {canMutate && (
                  <button
                    type="button"
                    onClick={() => openNewDrawer()}
                    className="h-8 px-3.5 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Agenda</span>
                  </button>
                )}
              </div>
            ) : (
              events.map((ev) => (
              <div
                key={ev.id}
                onClick={() => openEditDrawer(ev)}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50 cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                        CURRICULUM_META[ev.curriculum].badgeClass
                      }`}
                    >
                      {CURRICULUM_META[ev.curriculum].shortLabel}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-slate-100 text-slate-700">
                      {GRADE_LABELS[ev.grade]}
                    </span>
                    <span className="text-[11px] text-slate-500">{ev.campus}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0F172A]">{ev.title}</h3>
                </div>
                <div className="text-xs font-semibold text-[#1E40AF] font-mono-code shrink-0">
                  {new Date(ev.startDate).toISOString().slice(0, 10)} →{" "}
                  {new Date(ev.endDate).toISOString().slice(0, 10)}
                </div>
              </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Event Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35">
          <div className="w-full max-w-md bg-[#FFFFFF] h-full border-l border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A]">
                {editingEvent ? "Detail Agenda" : "Agenda Baru"}
              </h2>
              <button
                type="button"
                aria-label="Tutup panel agenda"
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded-[6px] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="flex-1 overflow-y-auto p-5 space-y-4">
              {liveDrawerConflicts.length > 0 && (
                <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Bentrok Live ({liveDrawerConflicts.length})</span>
                  </div>
                  {liveDrawerConflicts.map((c) => (
                    <p key={c.id} className="text-[11px] text-rose-800">
                      • {c.title}
                    </p>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul</label>
                <input
                  type="text"
                  required
                  disabled={!canMutate}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-[8px] disabled:bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mulai</label>
                  <input
                    type="date"
                    required
                    disabled={!canMutate}
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-[8px] font-mono-code disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Selesai</label>
                  <input
                    type="date"
                    required
                    disabled={!canMutate}
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-[8px] font-mono-code disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kurikulum
                  </label>
                  <select
                    disabled={!canMutate}
                    value={formCurriculum}
                    onChange={(e) => setFormCurriculum(e.target.value as Curriculum)}
                    className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-[8px] bg-white disabled:bg-slate-50"
                  >
                    <option value="NASIONAL">Nasional</option>
                    <option value="CAMBRIDGE">Cambridge</option>
                    <option value="AL_AZHAR">Al-Azhar</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenjang
                  </label>
                  <select
                    disabled={!canMutate}
                    value={formGrade}
                    onChange={(e) => setFormGrade(e.target.value as GradeLevel)}
                    className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-[8px] bg-white disabled:bg-slate-50"
                  >
                    <option value="GRADE_7">Grade 7</option>
                    <option value="GRADE_8">Grade 8</option>
                    <option value="GRADE_9">Grade 9</option>
                    <option value="SEMUA_JENJANG">Semua Jenjang</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kampus</label>
                  <select
                    disabled={!canMutate}
                    value={formCampus}
                    onChange={(e) => setFormCampus(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-[8px] bg-white disabled:bg-slate-50"
                  >
                    {SYAFANA_CAMPUSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    disabled={!canMutate}
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as EventCategory)}
                    className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-[8px] bg-white disabled:bg-slate-50"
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
                <textarea
                  rows={2}
                  disabled={!canMutate}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-[8px] disabled:bg-slate-50"
                />
              </div>

              {canMutate && (
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                  {editingEvent && canDelete ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="h-9 px-3 rounded-[8px] border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {saving ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              )}

              {/* Error Prevention Confirmation Dialog */}
              {confirmDeleteOpen && (
                <div className="p-3.5 rounded-[8px] bg-rose-50 border border-rose-200 space-y-2.5">
                  <div className="text-xs font-bold text-rose-800">Hapus agenda ini?</div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white text-xs font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteEvent}
                      className="h-8 px-3 rounded-[6px] bg-rose-600 text-white text-xs font-semibold"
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
