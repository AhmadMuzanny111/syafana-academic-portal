"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BatteryFull,
  CheckCircle2,
  Download,
  Lock,
  Save,
  Send,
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
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);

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
      setFeedback({ type: "err", msg: data.error ?? "Gagal menyimpan nilai." });
      return;
    }
    setFeedback({ type: "ok", msg: `Nilai ${sub.subjectName} disimpan.` });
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
      setFeedback({ type: "err", msg: data.error ?? "Gagal memindahkan tahap." });
      return;
    }
    setStageNote("");
    setConfirmPublishOpen(false);
    setFeedback({
      type: "ok",
      msg: `Status: ${RAPOR_STAGE_LABELS[targetStatus]}`,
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
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold text-[#0F172A]">Rapor Hasil Belajar</h1>
          {actor && (
            <span className="px-3 py-1 rounded-full bg-[#EFF6FF] border border-blue-200 text-xs font-semibold text-[#1E40AF]">
              {ROLE_META[actor.role].label}
            </span>
          )}
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-[10px] border text-xs font-semibold ${
              feedback.type === "ok"
                ? "bg-[#EFF6FF] border-blue-200 text-[#1E40AF]"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Workbench */}
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-500 uppercase">Daftar Siswa</h2>
                <span className="text-xs font-mono-code text-slate-500">
                  {reportCards.length} Siswa
                </span>
              </div>

              {loading ? (
                <p className="text-xs text-slate-500">Memuat...</p>
              ) : reportCards.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada rapor tersedia.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {reportCards.map((rc) => (
                    <button
                      key={rc.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(rc.id);
                        setConfirmPublishOpen(false);
                      }}
                      className={`p-3 rounded-[8px] border text-left transition-colors ${
                        rc.id === activeRapor?.id
                          ? "border-[#1D4ED8] bg-[#EFF6FF]"
                          : "border-slate-200 bg-[#FFFFFF] hover:bg-slate-50"
                      }`}
                    >
                      <div className="text-xs font-bold text-[#0F172A] truncate">
                        {rc.student.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-code mt-0.5">
                        {rc.student.nis} • {GRADE_LABELS[rc.student.grade]}
                      </div>
                      <div className="mt-1.5 inline-block px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-[#1E40AF] font-mono-code">
                        {rc.status}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeRapor && (
              <>
                {/* 5-Stage Progress Stepper */}
                <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[#0F172A]">
                      {activeRapor.student.name}
                    </h3>
                    <span className="text-xs font-bold text-[#1D4ED8] font-mono-code">
                      {currentStageIdx + 1} / {RAPOR_STAGE_ORDER.length}
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] transition-all duration-300"
                      style={{
                        width: `${((currentStageIdx + 1) / RAPOR_STAGE_ORDER.length) * 100}%`,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {RAPOR_STAGE_ORDER.map((stage, idx) => {
                      const done =
                        idx < currentStageIdx || activeRapor.status === "DITERBITKAN_ORTU";
                      const active =
                        idx === currentStageIdx && activeRapor.status !== "DITERBITKAN_ORTU";
                      return (
                        <div
                          key={stage}
                          className={`p-2 rounded-[8px] border text-[10px] ${
                            done
                              ? "bg-[#EFF6FF] border-blue-200 text-[#1E40AF]"
                              : active
                              ? "bg-[#1D4ED8] border-[#1D4ED8] text-white font-semibold"
                              : "bg-[#F8FAFC] border-slate-200 text-slate-500"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-bold">{RAPOR_STAGE_LABELS[stage]}</span>
                            {done && <CheckCircle2 className="w-3 h-3 shrink-0 text-[#1D4ED8]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {nextStage && actor?.role !== "ORANG_TUA" && (
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={stageNote}
                        onChange={(e) => setStageNote(e.target.value)}
                        placeholder="Catatan singkat..."
                        className="flex-1 h-9 px-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (nextStage === "DITERBITKAN_ORTU") {
                            setConfirmPublishOpen(true);
                          } else {
                            handleTransition(nextStage);
                          }
                        }}
                        className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <span>
                          {nextStage === "DITERBITKAN_ORTU"
                            ? "Terbitkan Rapor"
                            : "Tahap Berikutnya"}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Error Prevention Dialog before Publishing Rapor */}
                  {confirmPublishOpen && nextStage === "DITERBITKAN_ORTU" && (
                    <div className="p-3.5 rounded-[8px] bg-[#EFF6FF] border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span className="text-xs font-bold text-[#1E40AF]">
                        Terbitkan rapor ke Orang Tua?
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmPublishOpen(false)}
                          className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white text-xs font-semibold"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTransition("DITERBITKAN_ORTU")}
                          className="h-8 px-3.5 rounded-[6px] bg-[#1D4ED8] text-white text-xs font-semibold"
                        >
                          Ya, Terbitkan
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Subject Scores Table */}
                <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[#0F172A] uppercase">Nilai Pelajaran</h3>
                    {activeRapor.status !== "INPUT_GURU" && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Lock className="w-3 h-3" />
                        <span>Terkunci</span>
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-slate-200">
                    {activeRapor.subjects.map((sub) => {
                      const canEditScore =
                        activeRapor.status === "INPUT_GURU" &&
                        actor !== null &&
                        ["GURU", "ADMIN_AKADEMIK"].includes(actor.role);
                      return (
                        <div
                          key={sub.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                                  CURRICULUM_META[sub.curriculum].badgeClass
                                }`}
                              >
                                {CURRICULUM_META[sub.curriculum].shortLabel}
                              </span>
                              <span className="text-xs font-bold text-[#0F172A]">
                                {sub.subjectName}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">{sub.competencyNote}</p>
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
                                  className="h-8 px-3 rounded-[6px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1"
                                >
                                  <Save className="w-3 h-3" />
                                  <span>Simpan</span>
                                </button>
                              </>
                            ) : (
                              <div className="flex items-center gap-2 font-mono-code">
                                <span className="text-base font-bold text-[#1D4ED8]">
                                  {sub.score}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] border border-blue-200 text-xs font-bold text-[#1E40AF]">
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

          {/* Right: 390x844 Status & Pratinjau Rapor Siswa */}
          <div className="xl:col-span-5 flex flex-col items-center">
            <div className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Smartphone className="w-4 h-4 text-[#1D4ED8]" />
              <span>Status & Pratinjau Rapor Siswa</span>
            </div>

            <div className="p-2.5 rounded-[44px] bg-slate-800 shadow-lg ring-1 ring-slate-700">
              <div
                className="w-[390px] h-[844px] bg-[#F8FAFC] rounded-[36px] overflow-hidden flex flex-col border border-slate-900"
                style={{ width: 390, height: 844 }}
              >
                <div className="bg-[#1E40AF] text-white px-6 pt-3 pb-5">
                  <div className="flex items-center justify-between text-[11px] font-semibold mb-3">
                    <span className="font-mono-code">09:41</span>
                    <div className="w-24 h-5 bg-slate-950 rounded-full mx-auto" />
                    <div className="inline-flex items-center gap-1.5">
                      <Signal className="w-3 h-3" />
                      <Wifi className="w-3 h-3" />
                      <BatteryFull className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                    Portal Orang Tua
                  </div>
                  <div className="text-base font-bold mt-0.5">Rapor Hasil Belajar</div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {activeRapor ? (
                    <>
                      <div className="bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F172A]">
                            {activeRapor.student.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] border border-blue-200 text-[#1E40AF] text-[10px] font-bold">
                            {activeRapor.student.className}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono-code">
                          NIS {activeRapor.student.nis} • Sem {activeRapor.semester}{" "}
                          {activeRapor.academicYear.code}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-2.5 text-center">
                          <div className="text-sm font-bold text-[#1D4ED8] font-mono-code">
                            {activeRapor.attendancePresent}
                          </div>
                          <div className="text-[10px] text-slate-500">Hadir</div>
                        </div>
                        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-2.5 text-center">
                          <div className="text-sm font-bold text-[#B45309] font-mono-code">
                            {activeRapor.attendanceSick}
                          </div>
                          <div className="text-[10px] text-slate-500">Sakit</div>
                        </div>
                        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-2.5 text-center">
                          <div className="text-sm font-bold text-[#3730A3] font-mono-code">
                            {activeRapor.attendancePermit}
                          </div>
                          <div className="text-[10px] text-slate-500">Izin</div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {activeRapor.subjects.map((sub) => (
                          <div
                            key={sub.id}
                            className="bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-3.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#0F172A]">
                                {sub.subjectName}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E40AF] border border-blue-200 text-xs font-bold font-mono-code">
                                {sub.score} ({sub.predicate})
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600">{sub.competencyNote}</p>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={activeRapor.status !== "DITERBITKAN_ORTU"}
                        title={
                          activeRapor.status === "DITERBITKAN_ORTU"
                            ? "Kirim notifikasi rapor ke orang tua"
                            : "Aktif setelah tahap Diterbitkan"
                        }
                        onClick={() =>
                          setFeedback({
                            type: "ok",
                            msg: `Notifikasi rapor ${activeRapor.student.name} terkirim ke orang tua.`,
                          })
                        }
                        className={`w-full h-10 rounded-[10px] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                          activeRapor.status === "DITERBITKAN_ORTU"
                            ? "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                            : "bg-slate-200 text-slate-500 cursor-not-allowed"
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Kirim Rapor ke Orang Tua</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="w-full h-9 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh Rapor PDF</span>
                      </button>
                    </>
                  ) : (
                    <div className="h-full flex items-center justify-center text-center p-6 text-xs text-slate-500">
                      Tidak ada data rapor.
                    </div>
                  )}
                </div>

                <div className="bg-[#FFFFFF] border-t border-slate-200 px-5 pt-2.5 pb-2 flex flex-col items-center gap-2">
                  <div className="w-full flex items-center justify-between text-[10px] text-slate-500">
                    <span>Syafana Secondary BSD</span>
                    <span className="font-bold text-[#1E40AF]">Rapor Hasil Belajar</span>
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
