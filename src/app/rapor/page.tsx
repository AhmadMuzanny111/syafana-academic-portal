"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Save,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  CURRICULUM_META,
  GRADE_LABELS,
  RAPOR_STAGE_LABELS,
  RAPOR_STAGE_ORDER,
  ROLE_META,
} from "@/lib/constants";
import { Curriculum, GradeLevel, RaporStatus } from "@prisma/client";

interface SubjectScoreItem {
  id: string;
  subjectName: string;
  curriculum: Curriculum;
  score: number;
  predicate: string;
  competencyNote: string;
  teacherName: string;
}

interface ReportCardItem {
  id: string;
  semester: string;
  status: RaporStatus;
  waliKelasNote: string | null;
  vpNote: string | null;
  principalNote: string | null;
  attendancePresent: number;
  attendanceSick: number;
  attendancePermit: number;
  publishedAt: string | null;
  student: {
    id: string;
    nis: string;
    name: string;
    grade: GradeLevel;
    className: string;
    campus: string;
    waliKelasName: string;
  };
  academicYear: {
    code: string;
    label: string;
  };
  subjects: SubjectScoreItem[];
}

export default function RaporPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [reportCards, setReportCards] = useState<ReportCardItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [stageNote, setStageNote] = useState("");
  const [editingScores, setEditingScores] = useState<Record<string, number>>({});

  const loadRapor = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rapor");
      if (res.ok) {
        const data = await res.json();
        const list: ReportCardItem[] = data.reportCards ?? [];
        setReportCards(list);
        if (list.length > 0) {
          setSelectedId((prev) =>
            prev && list.some((r) => r.id === prev) ? prev : list[0].id
          );
        } else {
          setSelectedId(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/rapor")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list: ReportCardItem[] = data.reportCards ?? [];
        setReportCards(list);
        if (list.length > 0) {
          setSelectedId((prev) =>
            prev && list.some((r) => r.id === prev) ? prev : list[0].id
          );
        } else {
          setSelectedId(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [actor?.role]);

  const activeRapor = reportCards.find((r) => r.id === selectedId) ?? null;

  async function handleSaveScore(sub: SubjectScoreItem) {
    setFeedback(null);
    const nextScore = editingScores[sub.id] ?? sub.score;
    const res = await fetch("/api/rapor", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scoreId: sub.id,
        score: Number(nextScore),
        competencyNote: sub.competencyNote,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error ?? "Gagal memperbarui nilai." });
      return;
    }
    setFeedback({ type: "ok", msg: `Nilai ${sub.subjectName} berhasil disimpan.` });
    await loadRapor();
  }

  async function handleTransition(targetStatus: RaporStatus) {
    if (!activeRapor) return;
    setFeedback(null);
    const res = await fetch(`/api/rapor/${activeRapor.id}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetStatus,
        note: stageNote.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error ?? "Gagal memindahkan tahap rapor." });
      return;
    }
    setStageNote("");
    setFeedback({
      type: "ok",
      msg: `Rapor ${activeRapor.student.name} berhasil lanjut ke tahap ${RAPOR_STAGE_LABELS[targetStatus]}.`,
    });
    await loadRapor();
  }

  const currentStageIdx = activeRapor ? RAPOR_STAGE_ORDER.indexOf(activeRapor.status) : -1;
  const nextStage =
    currentStageIdx >= 0 && currentStageIdx < RAPOR_STAGE_ORDER.length - 1
      ? RAPOR_STAGE_ORDER[currentStageIdx + 1]
      : null;

  return (
    <AppShell onActorChange={setActor}>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-[#0F172A]">
                Pengolahan & Pembagian Rapor Hasil Belajar (Subbab 2.5)
              </h1>
              <span className="px-2 py-0.5 rounded-[4px] bg-[#FB9344]/15 text-[#B45309] text-[11px] font-semibold">
                State Machine Ketat
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Alur berjenjang: Input Guru → Verifikasi Wali Kelas → Review VP → Pengesahan Principal
              → Diterbitkan ke Orang Tua (Anti-IDOR).
            </p>
          </div>
          {actor && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-medium">
              <ShieldCheck className="w-4 h-4 text-[#1F567D]" />
              <span>Mode Peran: {ROLE_META[actor.role].label}</span>
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-[8px] border text-xs ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-[#FF642F]/10 border-[#FF642F]/30 text-[#B91C1C]"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Main Split: Left Workbench + Right 390x844 Mobile Preview */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Desktop Workbench */}
          <div className="xl:col-span-7 space-y-4">
            {/* Student Selector */}
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Daftar Rapor Siswa ({reportCards.length})
                </h2>
                {actor?.role === "ORANG_TUA" && (
                  <span className="text-[11px] text-emerald-700 font-medium">
                    Filter Anti-IDOR Aktif: Hanya menampilkan rapor anak Anda yang sudah terbit
                  </span>
                )}
              </div>

              {loading ? (
                <p className="text-xs text-[#64748B]">Memuat data rapor...</p>
              ) : reportCards.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Tidak ada rapor yang tersedia untuk peran Anda saat ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {reportCards.map((rc) => (
                    <button
                      key={rc.id}
                      type="button"
                      onClick={() => setSelectedId(rc.id)}
                      className={`p-3 rounded-[6px] border text-left transition-colors ${
                        rc.id === activeRapor?.id
                          ? "border-[#1F567D] bg-[#1F567D]/5"
                          : "border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="text-xs font-bold text-[#0F172A] truncate">
                        {rc.student.name}
                      </div>
                      <div className="text-[11px] text-[#64748B] tabular-nums">
                        {rc.student.nis} • {GRADE_LABELS[rc.student.grade]}
                      </div>
                      <div className="mt-1.5 inline-block px-1.5 py-0.5 rounded-[4px] bg-[#F1F5F9] text-[10px] font-semibold text-[#1F567D]">
                        {rc.status}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeRapor && (
              <>
                {/* 5-Stage State Machine Stepper */}
                <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 space-y-4">
                  <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                    Alur Status Subbab 2.5 — {activeRapor.student.name}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {RAPOR_STAGE_ORDER.map((stage, idx) => {
                      const done = idx < currentStageIdx || activeRapor.status === "DITERBITKAN_ORTU";
                      const active = idx === currentStageIdx && activeRapor.status !== "DITERBITKAN_ORTU";
                      return (
                        <div
                          key={stage}
                          className={`p-2 rounded-[6px] border text-[11px] ${
                            done
                              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                              : active
                              ? "bg-[#1F567D]/10 border-[#1F567D] text-[#1F567D] font-semibold"
                              : "bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate">{RAPOR_STAGE_LABELS[stage]}</span>
                            {done && <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {nextStage && actor?.role !== "ORANG_TUA" && (
                    <div className="pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={stageNote}
                        onChange={(e) => setStageNote(e.target.value)}
                        placeholder="Catatan verifikasi/pengesahan (opsional)..."
                        className="flex-1 h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleTransition(nextStage)}
                        className="h-9 px-4 rounded-[6px] bg-[#1F567D] hover:bg-[#163E5B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <span>Lanjut ke {RAPOR_STAGE_LABELS[nextStage]}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Subject Scores Table */}
                <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                      Rincian Nilai Mata Pelajaran
                    </h3>
                    {activeRapor.status !== "INPUT_GURU" && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                        <Lock className="w-3 h-3" />
                        <span>Nilai Terkunci (Hanya edit di tahap INPUT_GURU)</span>
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-[#E2E8F0]">
                    {activeRapor.subjects.map((sub) => {
                      const canEditScore =
                        activeRapor.status === "INPUT_GURU" &&
                        actor !== null &&
                        ["GURU", "ADMIN_AKADEMIK"].includes(actor.role);
                      return (
                        <div
                          key={sub.id}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-[4px] border ${
                                  CURRICULUM_META[sub.curriculum].badgeClass
                                }`}
                              >
                                {CURRICULUM_META[sub.curriculum].shortLabel}
                              </span>
                              <span className="text-xs font-bold text-[#0F172A]">
                                {sub.subjectName}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#64748B]">{sub.competencyNote}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {canEditScore ? (
                              <>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={editingScores[sub.id] ?? sub.score}
                                  onChange={(e) =>
                                    setEditingScores((prev) => ({
                                      ...prev,
                                      [sub.id]: Number(e.target.value),
                                    }))
                                  }
                                  className="w-16 h-8 px-2 text-xs font-bold text-center border border-[#CBD5E1] rounded-[6px] tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveScore(sub)}
                                  className="h-8 px-2.5 rounded-[6px] bg-[#2B7BB9] text-white text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <Save className="w-3 h-3" />
                                  <span>Simpan</span>
                                </button>
                              </>
                            ) : (
                              <div className="flex items-center gap-2 tabular-nums">
                                <span className="text-base font-bold text-[#1F567D]">
                                  {sub.score}
                                </span>
                                <span className="px-2 py-0.5 rounded-[4px] bg-[#F1F5F9] text-xs font-bold text-[#0F172A]">
                                  {sub.predicate}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right: Mobile Preview Viewport (390x844px) for PPB App */}
          <div className="xl:col-span-5 flex flex-col items-center">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
              <Smartphone className="w-4 h-4 text-[#1F567D]" />
              <span>Mobile Preview Viewport (390×844px • PPB App)</span>
            </div>

            <div
              className="w-[390px] h-[844px] bg-[#F8FAFC] border-[8px] border-[#0F172A] rounded-[24px] overflow-hidden flex flex-col shrink-0"
              style={{ width: 390, height: 844 }}
            >
              {/* Mobile Status Bar */}
              <div className="bg-[#1F567D] text-white px-4 pt-3 pb-4">
                <div className="flex items-center justify-between text-[10px] opacity-80 tabular-nums mb-2">
                  <span>09:41</span>
                  <span>PPB Syafana Mobile</span>
                </div>
                <div className="text-sm font-bold">Rapor Hasil Belajar 2.5</div>
                <div className="text-[11px] opacity-90">
                  {actor ? ROLE_META[actor.role].label : "Tampilan Mobile"}
                </div>
              </div>

              {/* Mobile Body */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                {activeRapor ? (
                  <>
                    <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0F172A]">
                          {activeRapor.student.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-[#1F567D]/10 text-[#1F567D] text-[10px] font-semibold">
                          {activeRapor.student.className}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        NIS {activeRapor.student.nis} • Semester {activeRapor.semester}{" "}
                        {activeRapor.academicYear.code}
                      </p>
                      <div className="pt-1.5 border-t border-[#E2E8F0] flex items-center justify-between text-[11px]">
                        <span className="text-[#64748B]">Status Terkini</span>
                        <span className="font-semibold text-[#1F567D]">{activeRapor.status}</span>
                      </div>
                    </div>

                    {/* Attendance Summary */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[6px] p-2 text-center">
                        <div className="text-sm font-bold text-[#0F172A] tabular-nums">
                          {activeRapor.attendancePresent}
                        </div>
                        <div className="text-[10px] text-[#64748B]">Hadir</div>
                      </div>
                      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[6px] p-2 text-center">
                        <div className="text-sm font-bold text-[#FB9344] tabular-nums">
                          {activeRapor.attendanceSick}
                        </div>
                        <div className="text-[10px] text-[#64748B]">Sakit</div>
                      </div>
                      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[6px] p-2 text-center">
                        <div className="text-sm font-bold text-[#2B7BB9] tabular-nums">
                          {activeRapor.attendancePermit}
                        </div>
                        <div className="text-[10px] text-[#64748B]">Izin</div>
                      </div>
                    </div>

                    {/* Subjects List */}
                    <div className="space-y-2">
                      {activeRapor.subjects.map((sub) => (
                        <div
                          key={sub.id}
                          className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0F172A]">
                              {sub.subjectName}
                            </span>
                            <span className="text-sm font-bold text-[#1F567D] tabular-nums">
                              {sub.score} ({sub.predicate})
                            </span>
                          </div>
                          <div className="text-[10px] text-[#64748B]">
                            {CURRICULUM_META[sub.curriculum].label}
                          </div>
                          <p className="text-[11px] text-[#334155] leading-snug">
                            {sub.competencyNote}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Notes */}
                    {activeRapor.waliKelasNote && (
                      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-3 space-y-1">
                        <div className="text-[10px] font-bold text-[#1F567D] uppercase">
                          Catatan Wali Kelas
                        </div>
                        <p className="text-[11px] text-[#334155]">{activeRapor.waliKelasNote}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="h-full flex items-center justify-center text-center p-6 text-xs text-[#64748B]">
                    Pilih siswa atau beralih ke peran yang memiliki akses rapor untuk melihat
                    pratinjau mobile PPB.
                  </div>
                )}
              </div>

              {/* Mobile Bottom Bar */}
              <div className="bg-[#FFFFFF] border-t border-[#E2E8F0] px-4 py-2.5 flex items-center justify-between text-[10px] text-[#64748B]">
                <span>Syafana Secondary BSD</span>
                <span className="font-semibold text-[#1F567D]">SPARK Mobile v2.5</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
