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
  const [curriculumFilter, setCurriculumFilter] = useState<string>("");
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [campusFilter, setCampusFilter] = useState<string>("Semua Kampus");
  const [searchQuery, setSearchQuery] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(null);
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
      setFeedback({ type: "err", msg: data.error ?? "Gagal melakukan resolusi otomatis." });
      return;
    }
    const movedDate = new Date(data.event.startDate).toISOString().slice(0, 10);
    setFeedback({
      type: "ok",
      msg: `Bentrok berhasil diresolusi! "${data.event.title}" dipindahkan ke hari kerja kosong ${movedDate}.`,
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
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Workspace Kalender Kerja Terpadu
              </h1>
              {academicYear && (
                <span className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200/80 font-mono-code">
                  {academicYear.code} • {academicYear.version} (
                  {CALENDAR_STATUS_LABELS[academicYear.status]})
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Lintas Kurikulum Nasional, Cambridge, & Al-Azhar • Filter jenjang otomatis menyertakan
              agenda Semua Jenjang.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-[8px] border border-slate-200/90 bg-[#F6F7F5] p-1">
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[6px] inline-flex items-center gap-1.5 transition-all ${
                  viewMode === "month"
                    ? "bg-[#FFFFFF] text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>Grid Bulanan</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[6px] inline-flex items-center gap-1.5 transition-all ${
                  viewMode === "list"
                    ? "bg-[#FFFFFF] text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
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
                className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Agenda</span>
              </button>
            )}
          </div>
        </div>

        {/* Locked Banner (423) */}
        {isLocked && (
          <div className="bg-emerald-50 border border-emerald-200/90 rounded-[10px] p-4 flex items-center gap-3 text-xs text-[#064E3B]">
            <Lock className="w-4 h-4 text-[#0F5132] shrink-0" />
            <span>
              <strong>Mode Read-Only (HTTP 423 Locked):</strong> Kalender Akademik telah disahkan
              Yayasan (APPROVED). Buka Policy Revision di menu <em>Approval & Audit</em> untuk
              melakukan perubahan.
            </span>
          </div>
        )}

        {/* Feedback Toast */}
        {feedback && (
          <div
            className={`p-3.5 rounded-[10px] border text-xs flex items-center justify-between ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-[#064E3B]"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            <span className="font-medium">{feedback.msg}</span>
            <button type="button" onClick={() => setFeedback(null)} className="p-1">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Conflict Engine Panel */}
        {conflicts.length > 0 && (
          <div className="bg-[#FFFFFF] border border-rose-200 rounded-[10px] p-5 shadow-[0_1px_3px_rgba(225,29,72,0.06)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-600">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                <AlertTriangle className="w-4 h-4" />
                <span>
                  Conflict Engine Real-Time: {conflicts.length} Bentrok Jadwal Terdeteksi
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                Deteksi otomatis irisan tanggal & jenjang yang sama
              </span>
            </div>

            <div className="space-y-2.5">
              {conflicts.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-[8px] bg-rose-50/70 border border-rose-200/80 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-900 font-mono-code">
                      {c.dateKey} • {c.affectedGrade.replace("_", " ")}
                    </p>
                    <p className="text-xs text-slate-700">
                      <span className="font-semibold text-indigo-800">{c.eventA.title}</span> (
                      {c.eventA.curriculum}) ↔{" "}
                      <span className="font-semibold text-[#B45309]">{c.eventB.title}</span> (
                      {c.eventB.curriculum})
                    </p>
                  </div>

                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => handleAutoResolve(c.eventB.id)}
                      className="h-9 px-3.5 rounded-[8px] bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-Resolve ke Hari Kerja Kosong</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau deskripsi..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
            />
          </div>

          <select
            value={curriculumFilter}
            onChange={(e) => setCurriculumFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF] focus:outline-none focus:border-[#0F5132]"
          >
            <option value="">Semua Kurikulum</option>
            <option value="NASIONAL">Kurikulum Nasional</option>
            <option value="CAMBRIDGE">Cambridge Assessment</option>
            <option value="AL_AZHAR">Al-Azhar & Tahfidz</option>
          </select>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF] focus:outline-none focus:border-[#0F5132]"
          >
            <option value="">Semua Jenjang (Grade 7–9)</option>
            <option value="GRADE_7">Grade 7 (+ Semua Jenjang)</option>
            <option value="GRADE_8">Grade 8 (+ Semua Jenjang)</option>
            <option value="GRADE_9">Grade 9 (+ Semua Jenjang)</option>
          </select>

          <select
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF] focus:outline-none focus:border-[#0F5132]"
          >
            {SYAFANA_CAMPUSES.map((c) => (
              <option key={c} value={c}>
                Kampus: {c}
              </option>
            ))}
          </select>
        </div>

        {/* Main Calendar Body */}
        {loading ? (
          <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-12 text-center text-xs text-slate-500">
            Memuat data kalender...
          </div>
        ) : viewMode === "month" ? (
          <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            {/* Month Bar */}
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 tabular-nums">
                {MONTH_NAMES[currentMonth.month]} {currentMonth.year}
              </h2>
              <div className="flex items-center gap-1.5">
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
                  className="h-8 px-3 rounded-[6px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Okt 2026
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

            {/* Weekday Header */}
            <div className="grid grid-cols-7 border-b border-slate-200/80 bg-[#F6F7F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                <div
                  key={d}
                  className="px-2 py-2.5 text-center border-r last:border-r-0 border-slate-200/80"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Spacious Day Cells */}
            <div className="grid grid-cols-7 auto-rows-[minmax(124px,auto)]">
              {monthDays.map((cell, idx) => {
                if (!cell) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="bg-[#F6F7F5]/60 border-b border-r border-slate-200/80"
                    />
                  );
                }
                const dayEvents = eventsOnDate(cell.dateStr);
                const hasConflictOnDay = conflicts.some((c) => c.dateKey === cell.dateStr);
                return (
                  <div
                    key={cell.dateStr}
                    className={`p-2 border-b border-r border-slate-200/80 flex flex-col gap-1.5 transition-colors ${
                      hasConflictOnDay
                        ? "bg-rose-50/60 ring-1 ring-inset ring-rose-300"
                        : "bg-[#FFFFFF] hover:bg-slate-50/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold font-mono-code ${
                          hasConflictOnDay ? "text-rose-700" : "text-slate-700"
                        }`}
                      >
                        {cell.day}
                      </span>
                      <div className="flex items-center gap-1">
                        {hasConflictOnDay && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-bold">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            <span>Bentrok</span>
                          </span>
                        )}
                        {canMutate && (
                          <button
                            type="button"
                            onClick={() => openNewDrawer(cell.dateStr)}
                            className="p-0.5 rounded text-slate-400 hover:text-[#0F5132] hover:bg-emerald-50"
                            title="Tambah agenda di tanggal ini"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      {dayEvents.map((ev) => {
                        const meta = CURRICULUM_META[ev.curriculum];
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => openEditDrawer(ev)}
                            className={`w-full text-left px-2 py-1 rounded-[6px] border text-[10px] font-semibold leading-tight truncate transition-opacity hover:opacity-85 ${meta.badgeClass}`}
                            title={`${ev.title} (${GRADE_LABELS[ev.grade]})`}
                          >
                            {ev.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] divide-y divide-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            {events.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                Tidak ada agenda yang sesuai filter.
              </div>
            ) : (
              events.map((ev) => {
                const meta = CURRICULUM_META[ev.curriculum];
                return (
                  <div
                    key={ev.id}
                    onClick={() => openEditDrawer(ev)}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${meta.badgeClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                        <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-700">
                          {GRADE_LABELS[ev.grade]}
                        </span>
                        <span className="text-[11px] text-slate-500">{ev.campus}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{ev.title}</h3>
                      {ev.description && (
                        <p className="text-xs text-slate-600">{ev.description}</p>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[#0F5132] font-mono-code shrink-0">
                      {new Date(ev.startDate).toISOString().slice(0, 10)} →{" "}
                      {new Date(ev.endDate).toISOString().slice(0, 10)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Smooth Slide-over Event Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-[#FFFFFF] h-full border-l border-slate-200/80 shadow-xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {editingEvent ? "Detail & Sunting Agenda" : "Tambah Agenda Kalender"}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Deteksi bentrok otomatis aktif saat memilih tanggal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-[6px] hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="flex-1 overflow-y-auto p-6 space-y-4">
              {liveDrawerConflicts.length > 0 && (
                <div className="p-3.5 rounded-[8px] bg-rose-50 border border-rose-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Peringatan Bentrok Live ({liveDrawerConflicts.length})</span>
                  </div>
                  {liveDrawerConflicts.map((c) => (
                    <p key={c.id} className="text-[11px] text-rose-800">
                      • Beririsan dengan <strong>{c.title}</strong> ({c.curriculum} •{" "}
                      {GRADE_LABELS[c.grade]})
                    </p>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Judul Agenda
                </label>
                <input
                  type="text"
                  required
                  disabled={!canMutate}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132] disabled:bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal Mulai
                  </label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal Selesai
                  </label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kampus
                  </label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Deskripsi / Catatan Operasional
                </label>
                <textarea
                  rows={3}
                  disabled={!canMutate}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132] disabled:bg-slate-50"
                />
              </div>

              {canMutate && (
                <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-2">
                  {editingEvent && canDelete ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDeleteEvent}
                      className="h-9 px-3 rounded-[8px] border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5"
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
                    className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {saving ? "Menyimpan..." : editingEvent ? "Simpan Perubahan" : "Buat Agenda"}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
