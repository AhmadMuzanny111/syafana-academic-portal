"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BatteryFull,
  CheckCircle2,
  Download,
  Lock,
  Save,
  ShieldCheck,
  Signal,
  Smartphone,
  Wifi,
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
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Pengolahan & Pembagian Rapor Hasil Belajar (Subbab 2.5)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-[#B45309] border border-amber-200/80 text-[11px] font-bold">
                State Machine Ketat
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Alur berjenjang: Input Guru → Verifikasi Wali Kelas → Review VP → Pengesahan Principal
              → Diterbitkan ke Orang Tua (Anti-IDOR).
            </p>
          </div>
          {actor && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F6F7F5] border border-slate-200/80 text-xs font-semibold text-slate-700 shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
              <span>Peran: {ROLE_META[actor.role].label}</span>
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-[10px] border text-xs font-medium ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-[#064E3B]"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Main Split: Left Workbench + Right 390x844 Mobile Preview */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Desktop Workbench */}
          <div className="xl:col-span-7 space-y-5">
            {/* Student Selector */}
            <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Daftar Rapor Siswa ({reportCards.length})
                </h2>
                {actor?.role === "ORANG_TUA" && (
                  <span className="text-[11px] text-[#0F5132] font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80">
                    Filter Anti-IDOR Aktif: Hanya rapor anak Anda yang sudah terbit
                  </span>
                )}
              </div>

              {loading ? (
                <p className="text-xs text-slate-500">Memuat data rapor...</p>
              ) : reportCards.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Tidak ada rapor yang tersedia untuk peran Anda saat ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {reportCards.map((rc) => (
                    <button
                      key={rc.id}
                      type="button"
                      onClick={() => setSelectedId(rc.id)}
                      className={`p-3.5 rounded-[8px] border text-left transition-all ${
                        rc.id === activeRapor?.id
                          ? "border-[#0F5132] bg-emerald-50/50 shadow-xs"
                          : "border-slate-200/80 bg-[#FFFFFF] hover:bg-slate-50"
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {rc.student.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-code mt-0.5">
                        {rc.student.nis} • {GRADE_LABELS[rc.student.grade]}
                      </div>
                      <div className="mt-2 inline-block px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-[#0F5132] font-mono-code">
                        {rc.status}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeRapor && (
              <>
                {/* Modern 5-Stage Progress Stepper */}
                <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Alur Progres Subbab 2.5 — {activeRapor.student.name}
                    </h3>
                    <span className="text-xs font-bold text-[#0F5132] font-mono-code">
                      Tahap {currentStageIdx + 1} / {RAPOR_STAGE_ORDER.length}
                    </span>
                  </div>

                  {/* Progress Track */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0F5132] transition-all duration-300"
                      style={{
                        width: `${((currentStageIdx + 1) / RAPOR_STAGE_ORDER.length) * 100}%`,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                    {RAPOR_STAGE_ORDER.map((stage, idx) => {
                      const done =
                        idx < currentStageIdx || activeRapor.status === "DITERBITKAN_ORTU";
                      const active =
                        idx === currentStageIdx && activeRapor.status !== "DITERBITKAN_ORTU";
                      return (
                        <div
                          key={stage}
                          className={`p-2.5 rounded-[8px] border text-[11px] transition-colors ${
                            done
                              ? "bg-emerald-50/90 border-emerald-200 text-[#064E3B]"
                              : active
                              ? "bg-amber-50/80 border-[#D97706] text-[#B45309] font-semibold"
                              : "bg-[#F6F7F5] border-slate-200/80 text-slate-500"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-semibold">
                              {RAPOR_STAGE_LABELS[stage]}
                            </span>
                            {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#0F5132]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {nextStage && actor?.role !== "ORANG_TUA" && (
                    <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={stageNote}
                        onChange={(e) => setStageNote(e.target.value)}
                        placeholder="Catatan verifikasi/pengesahan (opsional)..."
                        className="flex-1 h-9 px-3.5 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
                      />
                      <button
                        type="button"
                        onClick={() => handleTransition(nextStage)}
                        className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                      >
                        <span>Lanjut ke {RAPOR_STAGE_LABELS[nextStage]}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Subject Scores Table */}
                <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Rincian Nilai Mata Pelajaran
                    </h3>
                    {activeRapor.status !== "INPUT_GURU" && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Nilai Terkunci (Hanya edit di tahap INPUT_GURU)</span>
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-slate-200/80">
                    {activeRapor.subjects.map((sub) => {
                      const canEditScore =
                        activeRapor.status === "INPUT_GURU" &&
                        actor !== null &&
                        ["GURU", "ADMIN_AKADEMIK"].includes(actor.role);
                      return (
                        <div
                          key={sub.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                                  CURRICULUM_META[sub.curriculum].badgeClass
                                }`}
                              >
                                {CURRICULUM_META[sub.curriculum].shortLabel}
                              </span>
                              <span className="text-xs font-bold text-slate-900">
                                {sub.subjectName}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">{sub.competencyNote}</p>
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
                                  className="w-16 h-8 px-2 text-xs font-bold text-center border border-slate-200 rounded-[6px] font-mono-code"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveScore(sub)}
                                  className="h-8 px-3 rounded-[6px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center gap-1"
                                >
                                  <Save className="w-3 h-3" />
                                  <span>Simpan</span>
                                </button>
                              </>
                            ) : (
                              <div className="flex items-center gap-2 font-mono-code">
                                <span className="text-lg font-bold text-[#0F5132]">
                                  {sub.score}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-bold text-[#064E3B]">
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

          {/* Right: Realistic Mobile Preview Viewport (390x844px) for PPB App */}
          <div className="xl:col-span-5 flex flex-col items-center">
            <div className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Smartphone className="w-4 h-4 text-[#0F5132]" />
              <span>Mobile Preview Viewport (390×844px • PPB App)</span>
            </div>

            {/* Realistic Phone Bezel */}
            <div className="p-2.5 rounded-[46px] bg-slate-800 shadow-[0_20px_50px_rgba(15,23,42,0.22)] ring-1 ring-slate-700">
              <div
                className="w-[390px] h-[844px] bg-[#F6F7F5] rounded-[38px] overflow-hidden flex flex-col relative border border-slate-900"
                style={{ width: 390, height: 844 }}
              >
                {/* iOS Status Bar + Dynamic Island */}
                <div className="bg-[#064E3B] text-white px-6 pt-3 pb-5">
                  <div className="flex items-center justify-between text-[11px] font-semibold mb-3">
                    <span className="font-mono-code">09:41</span>
                    <div className="w-24 h-5 bg-slate-950 rounded-full mx-auto" />
                    <div className="inline-flex items-center gap-1.5">
                      <Signal className="w-3 h-3" />
                      <Wifi className="w-3 h-3" />
                      <BatteryFull className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    PPB Syafana Mobile
                  </div>
                  <div className="text-base font-bold mt-0.5">Rapor Hasil Belajar 2.5</div>
                  <div className="text-[11px] text-emerald-100/85">
                    {actor ? ROLE_META[actor.role].label : "Tampilan Mobile"}
                  </div>
                </div>

                {/* Mobile Body */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {activeRapor ? (
                    <>
                      <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[12px] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {activeRapor.student.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[#0F5132] text-[10px] font-bold">
                            {activeRapor.student.className}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono-code">
                          NIS {activeRapor.student.nis} • Sem {activeRapor.semester}{" "}
                          {activeRapor.academicYear.code}
                        </p>
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Status Terkini</span>
                          <span className="font-bold text-[#0F5132] font-mono-code">
                            {activeRapor.status}
                          </span>
                        </div>
                      </div>

                      {/* Attendance Summary */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-2.5 text-center">
                          <div className="text-sm font-bold text-[#0F5132] font-mono-code">
                            {activeRapor.attendancePresent}
                          </div>
                          <div className="text-[10px] text-slate-500">Hadir</div>
                        </div>
                        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-2.5 text-center">
                          <div className="text-sm font-bold text-[#B45309] font-mono-code">
                            {activeRapor.attendanceSick}
                          </div>
                          <div className="text-[10px] text-slate-500">Sakit</div>
                        </div>
                        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-2.5 text-center">
                          <div className="text-sm font-bold text-indigo-700 font-mono-code">
                            {activeRapor.attendancePermit}
                          </div>
                          <div className="text-[10px] text-slate-500">Izin</div>
                        </div>
                      </div>

                      {/* Subjects List */}
                      <div className="space-y-2.5">
                        {activeRapor.subjects.map((sub) => (
                          <div
                            key={sub.id}
                            className="bg-[#FFFFFF] border border-slate-200/80 rounded-[12px] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">
                                {sub.subjectName}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200/80 text-xs font-bold font-mono-code">
                                {sub.score} ({sub.predicate})
                              </span>
                            </div>
                            <div className="text-[10px] font-semibold text-slate-500">
                              {CURRICULUM_META[sub.curriculum].label}
                            </div>
                            <p className="text-[11px] text-slate-600 leading-snug">
                              {sub.competencyNote}
                            </p>
                          </div>
                        ))}
                      </div>

                      {activeRapor.waliKelasNote && (
                        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[12px] p-3.5 space-y-1">
                          <div className="text-[10px] font-bold text-[#0F5132] uppercase tracking-wider">
                            Catatan Wali Kelas
                          </div>
                          <p className="text-[11px] text-slate-700 leading-relaxed">
                            {activeRapor.waliKelasNote}
                          </p>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="w-full h-10 rounded-[10px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh Rapor Resmi (PDF)</span>
                      </button>
                    </>
                  ) : (
                    <div className="h-full flex items-center justify-center text-center p-6 text-xs text-slate-500">
                      Pilih siswa atau beralih ke peran yang memiliki akses rapor untuk melihat
                      pratinjau mobile PPB.
                    </div>
                  )}
                </div>

                {/* Mobile Home Indicator */}
                <div className="bg-[#FFFFFF] border-t border-slate-200/80 px-5 pt-2.5 pb-2 flex flex-col items-center gap-2">
                  <div className="w-full flex items-center justify-between text-[10px] text-slate-500">
                    <span>Syafana Secondary BSD</span>
                    <span className="font-bold text-[#0F5132] font-mono-code">SPARK Mobile v2.5</span>
                  </div>
                  <div className="w-28 h-1 rounded-full bg-slate-300" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
