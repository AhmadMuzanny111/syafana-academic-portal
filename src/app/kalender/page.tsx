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

  // Filters & View
  const [viewMode, setViewMode] = useState<"month" | "list">("month");
  const [currentMonth, setCurrentMonth] = useState({ year: 2026, month: 9 }); // October 2026 (0-indexed)
  const [curriculumFilter, setCurriculumFilter] = useState<string>("");
  const [gradeFilter, setGradeFilter] = useState<string>("");
  const [campusFilter, setCampusFilter] = useState<string>("Semua Kampus");
  const [searchQuery, setSearchQuery] = useState("");

  // Event Drawer State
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

  // Live conflict check inside Drawer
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

  // Monthly grid calculation
  const monthDays = useMemo(() => {
    const firstDay = new Date(Date.UTC(currentMonth.year, currentMonth.month, 1));
    const startWeekday = (firstDay.getUTCDay() + 6) % 7; // Monday = 0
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
        {/* Top Header */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-[#0F172A]">
                Workspace Kalender Kerja Terpadu
              </h1>
              {academicYear && (
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-[4px] bg-[#1F567D]/10 text-[#1F567D] tabular-nums">
                  {academicYear.code} • {academicYear.version} (
                  {CALENDAR_STATUS_LABELS[academicYear.status]})
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Lintas Kurikulum Nasional, Cambridge, & Al-Azhar • Filter jenjang otomatis menyertakan
              agenda Semua Jenjang.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[6px] border border-[#CBD5E1] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`px-2.5 py-1 text-xs font-medium rounded-[4px] flex items-center gap-1 ${
                  viewMode === "month" ? "bg-[#FFFFFF] text-[#0F172A] shadow-xs" : "text-[#64748B]"
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>Grid Bulanan</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-2.5 py-1 text-xs font-medium rounded-[4px] flex items-center gap-1 ${
                  viewMode === "list" ? "bg-[#FFFFFF] text-[#0F172A] shadow-xs" : "text-[#64748B]"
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
                className="h-8 px-3 rounded-[6px] bg-[#1F567D] hover:bg-[#163E5B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Agenda</span>
              </button>
            )}
          </div>
        </div>

        {/* Locked Banner (423) */}
        {isLocked && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-[8px] p-3.5 flex items-center gap-2.5 text-xs text-emerald-900">
            <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              <strong>Mode Read-Only (HTTP 423 Locked):</strong> Kalender Akademik telah disahkan
              Yayasan (APPROVED). Gunakan menu <em>Approval & Audit</em> untuk membuka Policy Revision
              jika diperlukan perubahan.
            </span>
          </div>
        )}

        {/* Feedback Toast */}
        {feedback && (
          <div
            className={`p-3 rounded-[8px] border text-xs flex items-center justify-between ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-[#FF642F]/10 border-[#FF642F]/30 text-[#B91C1C]"
            }`}
          >
            <span>{feedback.msg}</span>
            <button type="button" onClick={() => setFeedback(null)} className="p-0.5">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Conflict Engine Panel */}
        {conflicts.length > 0 && (
          <div className="bg-[#FFFFFF] border border-[#FF642F]/50 rounded-[8px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FF642F]">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  Conflict Engine Real-Time: {conflicts.length} Bentrok Jadwal Terdeteksi
                </span>
              </div>
              <span className="text-[11px] text-[#64748B]">
                Irisan tanggal & jenjang yang sama
              </span>
            </div>

            <div className="space-y-2">
              {conflicts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-[6px] bg-[#FF642F]/5 border border-[#FF642F]/25 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#0F172A] tabular-nums">
                      {c.dateKey} • {c.affectedGrade.replace("_", " ")}
                    </p>
                    <p className="text-xs text-[#475569]">
                      <span className="font-medium text-[#1F567D]">{c.eventA.title}</span> (
                      {c.eventA.curriculum}) ↔{" "}
                      <span className="font-medium text-[#B45309]">{c.eventB.title}</span> (
                      {c.eventB.curriculum})
                    </p>
                  </div>

                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => handleAutoResolve(c.eventB.id)}
                      className="h-8 px-3 rounded-[6px] bg-[#FB9344] hover:bg-[#e58032] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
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
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau deskripsi..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-[#CBD5E1] rounded-[6px] focus:outline-none focus:border-[#1F567D]"
            />
          </div>

          <select
            value={curriculumFilter}
            onChange={(e) => setCurriculumFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] bg-[#FFFFFF]"
          >
            <option value="">Semua Kurikulum</option>
            <option value="NASIONAL">Kurikulum Nasional</option>
            <option value="CAMBRIDGE">Cambridge Assessment</option>
            <option value="AL_AZHAR">Al-Azhar & Tahfidz</option>
          </select>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] bg-[#FFFFFF]"
          >
            <option value="">Semua Jenjang (Grade 7–9)</option>
            <option value="GRADE_7">Grade 7 (+ Semua Jenjang)</option>
            <option value="GRADE_8">Grade 8 (+ Semua Jenjang)</option>
            <option value="GRADE_9">Grade 9 (+ Semua Jenjang)</option>
          </select>

          <select
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] bg-[#FFFFFF]"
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
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-12 text-center text-xs text-[#64748B]">
            Memuat data kalender...
          </div>
        ) : viewMode === "month" ? (
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] overflow-hidden">
            {/* Month Bar */}
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A] tabular-nums">
                {MONTH_NAMES[currentMonth.month]} {currentMonth.year}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="w-8 h-8 rounded-[6px] border border-[#CBD5E1] flex items-center justify-center hover:bg-[#F1F5F9]"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentMonth({ year: 2026, month: 9 })}
                  className="h-8 px-2.5 rounded-[6px] border border-[#CBD5E1] text-xs font-medium hover:bg-[#F1F5F9]"
                >
                  Okt 2026
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="w-8 h-8 rounded-[6px] border border-[#CBD5E1] flex items-center justify-center hover:bg-[#F1F5F9]"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#475569]">
              {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                <div key={d} className="px-2 py-2 text-center border-r last:border-r-0 border-[#E2E8F0]">
                  {d}
                </div>
              ))}
            </div>

            {/* Day Cells */}
            <div className="grid grid-cols-7 auto-rows-[minmax(108px,auto)]">
              {monthDays.map((cell, idx) => {
                if (!cell) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="bg-[#F8FAFC]/60 border-b border-r border-[#E2E8F0]"
                    />
                  );
                }
                const dayEvents = eventsOnDate(cell.dateStr);
                const hasConflictOnDay = conflicts.some((c) => c.dateKey === cell.dateStr);
                return (
                  <div
                    key={cell.dateStr}
                    className={`p-1.5 border-b border-r border-[#E2E8F0] flex flex-col gap-1 ${
                      hasConflictOnDay ? "bg-[#FF642F]/5" : "bg-[#FFFFFF]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#334155] tabular-nums">
                        {cell.day}
                      </span>
                      <div className="flex items-center gap-1">
                        {hasConflictOnDay && (
                          <AlertTriangle className="w-3 h-3 text-[#FF642F]" />
                        )}
                        {canMutate && (
                          <button
                            type="button"
                            onClick={() => openNewDrawer(cell.dateStr)}
                            className="text-[#94A3B8] hover:text-[#1F567D]"
                            title="Tambah agenda di tanggal ini"
                          >
                            <Plus className="w-3 h-3" />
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
                            className={`w-full text-left px-1.5 py-1 rounded-[4px] border text-[10px] font-medium leading-tight truncate ${meta.badgeClass}`}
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
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] divide-y divide-[#E2E8F0]">
            {events.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                Tidak ada agenda yang sesuai filter.
              </div>
            ) : (
              events.map((ev) => {
                const meta = CURRICULUM_META[ev.curriculum];
                return (
                  <div
                    key={ev.id}
                    onClick={() => openEditDrawer(ev)}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-[4px] border ${meta.badgeClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                        <span className="px-2 py-0.5 text-[11px] font-medium rounded-[4px] bg-[#F1F5F9] text-[#334155]">
                          {GRADE_LABELS[ev.grade]}
                        </span>
                        <span className="text-[11px] text-[#64748B]">{ev.campus}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">{ev.title}</h3>
                      {ev.description && (
                        <p className="text-xs text-[#64748B]">{ev.description}</p>
                      )}
                    </div>
                    <div className="text-xs font-medium text-[#1F567D] tabular-nums shrink-0">
                      {new Date(ev.startDate).toISOString().slice(0, 10)} s.d.{" "}
                      {new Date(ev.endDate).toISOString().slice(0, 10)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Event Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
          <div className="w-full max-w-md bg-[#FFFFFF] h-full border-l border-[#E2E8F0] flex flex-col">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F172A]">
                {editingEvent ? "Detail & Sunting Agenda" : "Tambah Agenda Kalender"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded hover:bg-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="flex-1 overflow-y-auto p-5 space-y-4">
              {liveDrawerConflicts.length > 0 && (
                <div className="p-3 rounded-[6px] bg-[#FF642F]/10 border border-[#FF642F]/35 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#FF642F]">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Peringatan Bentrok Live ({liveDrawerConflicts.length})</span>
                  </div>
                  {liveDrawerConflicts.map((c) => (
                    <p key={c.id} className="text-[11px] text-[#7C2D12]">
                      • Beririsan dengan <strong>{c.title}</strong> ({c.curriculum} •{" "}
                      {GRADE_LABELS[c.grade]})
                    </p>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Judul Agenda
                </label>
                <input
                  type="text"
                  required
                  disabled={!canMutate}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] disabled:bg-[#F8FAFC]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    disabled={!canMutate}
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-[#CBD5E1] rounded-[6px] tabular-nums disabled:bg-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    disabled={!canMutate}
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-[#CBD5E1] rounded-[6px] tabular-nums disabled:bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Kurikulum
                  </label>
                  <select
                    disabled={!canMutate}
                    value={formCurriculum}
                    onChange={(e) => setFormCurriculum(e.target.value as Curriculum)}
                    className="w-full h-9 px-2.5 text-xs border border-[#CBD5E1] rounded-[6px] bg-white disabled:bg-[#F8FAFC]"
                  >
                    <option value="NASIONAL">Nasional</option>
                    <option value="CAMBRIDGE">Cambridge</option>
                    <option value="AL_AZHAR">Al-Azhar</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Jenjang
                  </label>
                  <select
                    disabled={!canMutate}
                    value={formGrade}
                    onChange={(e) => setFormGrade(e.target.value as GradeLevel)}
                    className="w-full h-9 px-2.5 text-xs border border-[#CBD5E1] rounded-[6px] bg-white disabled:bg-[#F8FAFC]"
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
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Kampus
                  </label>
                  <select
                    disabled={!canMutate}
                    value={formCampus}
                    onChange={(e) => setFormCampus(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs border border-[#CBD5E1] rounded-[6px] bg-white disabled:bg-[#F8FAFC]"
                  >
                    {SYAFANA_CAMPUSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Kategori
                  </label>
                  <select
                    disabled={!canMutate}
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as EventCategory)}
                    className="w-full h-9 px-2.5 text-xs border border-[#CBD5E1] rounded-[6px] bg-white disabled:bg-[#F8FAFC]"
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
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Deskripsi / Catatan Operasional
                </label>
                <textarea
                  rows={3}
                  disabled={!canMutate}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-2.5 text-xs border border-[#CBD5E1] rounded-[6px] disabled:bg-[#F8FAFC]"
                />
              </div>

              {canMutate && (
                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  {editingEvent && canDelete ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDeleteEvent}
                      className="h-9 px-3 rounded-[6px] border border-[#FF642F]/40 text-[#FF642F] hover:bg-[#FF642F]/10 text-xs font-semibold inline-flex items-center gap-1"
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
                    className="h-9 px-4 rounded-[6px] bg-[#1F567D] hover:bg-[#163E5B] text-white text-xs font-semibold disabled:opacity-60"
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
