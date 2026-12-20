"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Lock,
  Save,
  Send,
  X,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  CURRICULUM_META,
  formatHumanLabel,
  RAPOR_STAGE_LABELS,
  RAPOR_STAGE_ORDER,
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
  const [classFilter, setClassFilter] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [stageNote, setStageNote] = useState("");
  const [editingScores, setEditingScores] = useState<Record<string, number>>({});
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [parentModalOpen, setParentModalOpen] = useState(false);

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

  const classOptions = useMemo(() => {
    return Array.from(new Set(reportCards.map((r) => r.student.className))).sort();
  }, [reportCards]);

  const filteredReportCards = useMemo(() => {
    if (!classFilter) return reportCards;
    return reportCards.filter((r) => r.student.className === classFilter);
  }, [reportCards, classFilter]);

  const activeRapor =
    filteredReportCards.find((r) => r.id === selectedId) ??
    filteredReportCards[0] ??
    null;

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
      setFeedback({ type: "err", msg: data.error ?? "Gagal memindahkan tahap." });
      return;
    }
    setStageNote("");
    setConfirmPublishOpen(false);
    setFeedback({
      type: "ok",
      msg: `Status diperbarui: ${formatHumanLabel(targetStatus)}`,
    });
    await loadRapor();
  }

  const currentStageIdx = activeRapor ? RAPOR_STAGE_ORDER.indexOf(activeRapor.status) : -1;
  const nextStage =
    currentStageIdx >= 0 && currentStageIdx < RAPOR_STAGE_ORDER.length - 1
      ? RAPOR_STAGE_ORDER[currentStageIdx + 1]
      : null;
  const isPublishedToParent = activeRapor?.status === "DITERBITKAN_ORTU";

  return (
    <AppShell onActorChange={setActor}>
      <div className="space-y-6">
        {/* Header */}
        <div className="no-print bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#0B2545]">
            Rapor Hasil Belajar
          </h1>
          {actor && (
            <span className="px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 bg-[#0072BC] text-white text-sm font-semibold">
              {formatHumanLabel(actor.role)}
            </span>
          )}
        </div>

        {feedback && (
          <div
            className={`no-print p-4 rounded-[8px] border text-sm font-semibold ${
              feedback.type === "ok"
                ? "bg-[#FFFFFF] border-[#0072BC] text-[#0072BC]"
                : "bg-[#FEF2F2] border-[#B91C1C] text-[#B91C1C]"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Class & Student Selector */}
        <div className="no-print bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-editorial text-xl font-bold text-[#0B2545]">
              Pilih Kelas & Siswa
            </h2>
            <select
              aria-label="Filter Kelas"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="min-h-[44px] px-4 text-sm font-semibold border border-stone-300 rounded-[8px] bg-white"
            >
              <option value="">Semua Kelas ({reportCards.length} Siswa)</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  Kelas {cls}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="text-base text-[#334155]">Memuat data rapor...</p>
          ) : filteredReportCards.length === 0 ? (
            <p className="text-base text-[#334155]">Belum ada rapor tersedia.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {filteredReportCards.map((rc, idx) => (
                <button
                  key={rc.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(rc.id);
                    setConfirmPublishOpen(false);
                  }}
                  style={{ animationDelay: `${idx * 65}ms` }}
                  className={`  min-h-[44px] p-4 rounded-[8px] border text-left ${
                    rc.id === activeRapor?.id
                      ? "border-2 border-[#0072BC] bg-[#F7F6F2]"
                      : "border-stone-200 bg-[#FFFFFF] hover:bg-[#F7F6F2]"
                  }`}
                >
                  <div className="font-editorial text-base font-bold text-[#0F172A]">
                    {rc.student.name}
                  </div>
                  <div className="text-sm text-[#334155] mt-1">
                    Kelas {rc.student.className} — NIS {rc.student.nis}
                  </div>
                  <div className="mt-2 inline-block px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 bg-[#0072BC] text-white text-xs font-semibold">
                    {formatHumanLabel(rc.status)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {activeRapor && (
          <>
            {/* 5-Stage Stepper (Single Place for Process Flow) */}
            <div className="no-print bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-xl font-bold text-[#0F172A]">
                  Alur Pengesahan — {activeRapor.student.name}
                </h2>
                <span className="text-sm font-bold text-[#0072BC]">
                  Tahap {currentStageIdx + 1} dari {RAPOR_STAGE_ORDER.length}
                </span>
              </div>

              <div className="w-full h-2 bg-slate-200 rounded-full whitespace-nowrap shrink-0 overflow-hidden">
                <div
                  className="h-full bg-[#0072BC] transition-all duration-300"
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
                      className={`p-3 rounded-[8px] border text-xs ${
                        done
                          ? "bg-[#F7F6F2] border-[#0072BC] text-[#0072BC]"
                          : active
                          ? "bg-[#0072BC] border-[#0072BC] text-white font-bold"
                          : "bg-[#F7F6F2] border-stone-300 text-[#334155]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold">{RAPOR_STAGE_LABELS[stage]}</span>
                        {done && <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0072BC]" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              {nextStage && actor?.role !== "ORANG_TUA" && (
                <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    aria-label="Catatan pengesahan rapor"
                    value={stageNote}
                    onChange={(e) => setStageNote(e.target.value)}
                    placeholder="Catatan verifikasi..."
                    className="flex-1 min-h-[44px] px-4 text-base border border-stone-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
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
                    className="min-h-[44px] px-5 rounded-[8px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
                  >
                    <span>
                      {nextStage === "DITERBITKAN_ORTU"
                        ? "Terbitkan Rapor"
                        : "Tahap Berikutnya"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {confirmPublishOpen && nextStage === "DITERBITKAN_ORTU" && (
                <div className=" p-4 rounded-[8px] bg-[#F7F6F2] border-2 border-[#0072BC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-base font-bold text-[#0072BC]">
                    Terbitkan rapor kepada Orang Tua?
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmPublishOpen(false)}
                      className="min-h-[44px] px-4 rounded-[8px] border border-stone-300 bg-white text-sm font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransition("DITERBITKAN_ORTU")}
                      className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] text-white text-sm font-semibold"
                    >
                      Ya, Terbitkan
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Subject Score Editor (only in INPUT_GURU) */}
            {activeRapor.status === "INPUT_GURU" &&
              actor !== null &&
              ["GURU", "ADMIN_AKADEMIK"].includes(actor.role) && (
                <div className="no-print bg-[#FFFFFF] border border-stone-200 rounded-[8px] overflow-hidden">
                  <div className="px-6 py-4 border-b border-stone-200">
                    <h3 className="font-editorial text-xl font-bold text-[#0B2545]">
                      Input Nilai Mata Pelajaran
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {activeRapor.subjects.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-3 py-0.5 text-xs font-bold rounded-full whitespace-nowrap shrink-0 ${
                                CURRICULUM_META[sub.curriculum].badgeClass
                              }`}
                            >
                              {CURRICULUM_META[sub.curriculum].shortLabel}
                            </span>
                            <span className="font-editorial text-base font-bold text-[#0F172A]">
                              {sub.subjectName}
                            </span>
                          </div>
                          <p className="text-sm text-[#334155]">{sub.competencyNote}</p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <input
                            type="number"
                            aria-label={`Nilai ${sub.subjectName}`}
                            min={0}
                            max={100}
                            value={editingScores[sub.id] ?? sub.score}
                            onChange={(e) =>
                              setEditingScores((prev) => ({
                                ...prev,
                                [sub.id]: Number(e.target.value),
                              }))
                            }
                            className="w-20 min-h-[44px] px-2 text-base font-bold text-center border border-stone-300 rounded-[8px]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveScore(sub)}
                            className="min-h-[44px] px-4 rounded-[8px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                          >
                            <Save className="w-4 h-4" />
                            <span>Simpan</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Formal Report Card Sheet Preview (From Parent Perspective, NO Dark Phone Bezel) */}
            <div className="print-only-area bg-[#FFFFFF] border border-stone-200 rounded-[8px] overflow-hidden">
              <div className="no-print px-6 py-4 border-b border-stone-200 bg-[#F7F6F2] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#0072BC]" />
                  <h2 className="font-editorial text-xl font-bold text-[#0B2545]">
                    Lembar Rapor Hasil Belajar
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setParentModalOpen(true)}
                    className=" min-h-[44px] px-4 rounded-[8px] border border-[#0072BC] bg-white hover:bg-slate-50 text-[#0072BC] text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Lihat sebagai Orang Tua</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[44px] px-4 rounded-[8px] border border-stone-300 bg-white hover:bg-slate-50 text-[#0F172A] text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh PDF</span>
                  </button>
                </div>
              </div>

              <div className="p-8 space-y-6 bg-white">
                {/* Formal Academic Letterhead Banner + Double Line */}
                <div className="border-b-4 border-double border-[#0072BC] pb-5 text-center space-y-2">
                  <Image
                    src="/images/syafana-banner.jpeg"
                    alt="Kepala Surat Resmi Syafana Islamic School"
                    width={588}
                    height={150}
                    className="h-16 w-auto object-contain mx-auto"
                  />
                  <p className="text-sm font-semibold text-[#334155]">
                    Secondary BSD — Laporan Hasil Belajar Siswa
                  </p>
                </div>

                {/* Student Identity */}
                <div className="border-b border-stone-200 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-[#0B2545] uppercase tracking-wider">
                      Syafana Islamic School — {activeRapor.student.campus}
                    </div>
                    <h3 className="font-editorial text-xl md:text-2xl font-semibold text-[#0F172A] mt-1">
                      {activeRapor.student.name}
                    </h3>
                    <p className="text-base text-[#334155] mt-1">
                      NIS {activeRapor.student.nis} — Kelas {activeRapor.student.className} — Semester{" "}
                      {activeRapor.semester} {activeRapor.academicYear.code}
                    </p>
                  </div>
                  <div className="sm:text-right space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full whitespace-nowrap shrink-0 bg-[#0072BC] text-white text-xs font-bold">
                      {activeRapor.status !== "DITERBITKAN_ORTU" && (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      <span>{formatHumanLabel(activeRapor.status)}</span>
                    </span>
                    <div className="text-sm text-[#334155]">
                      Wali Kelas: {activeRapor.student.waliKelasName}
                    </div>
                  </div>
                </div>

                {/* Subject Scores Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm border border-stone-300">
                    <thead>
                      <tr className="bg-[#F7F6F2] border-b border-stone-300 font-bold text-[#0F172A]">
                        <th className="py-3.5 px-4 border-r border-stone-300">Mata Pelajaran</th>
                        <th className="py-3.5 px-4 border-r border-stone-300">Kurikulum</th>
                        <th className="py-3.5 px-4 border-r border-stone-300 text-center">
                          Nilai
                        </th>
                        <th className="py-3.5 px-4 border-r border-stone-300 text-center">
                          Predikat
                        </th>
                        <th className="py-3.5 px-4">Capaian Kompetensi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {activeRapor.subjects.map((sub) => (
                        <tr key={sub.id}>
                          <td className="py-3.5 px-4 border-r border-stone-200 font-bold text-[#0F172A]">
                            {sub.subjectName}
                          </td>
                          <td className="py-3.5 px-4 border-r border-stone-200">
                            <span
                              className={`px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 text-xs font-bold ${
                                CURRICULUM_META[sub.curriculum].badgeClass
                              }`}
                            >
                              {CURRICULUM_META[sub.curriculum].shortLabel}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 border-r border-stone-200 text-center font-editorial text-lg font-bold text-[#0072BC] tabular-nums">
                            {sub.score}
                          </td>
                          <td className="py-3.5 px-4 border-r border-stone-200 text-center font-bold text-[#0F172A]">
                            {sub.predicate}
                          </td>
                          <td className="py-3.5 px-4 text-[#334155] leading-relaxed">
                            {sub.competencyNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Attendance Summary + Homeroom Teacher Note */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="p-5 rounded-[8px] bg-[#F7F6F2] border border-stone-200 space-y-3">
                    <h4 className="font-editorial text-lg font-bold text-[#0072BC]">
                      Rekap Kehadiran
                    </h4>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="bg-white border border-stone-200 rounded-[8px] p-3">
                        <div className="font-editorial text-2xl font-bold text-[#0072BC] tabular-nums">
                          {activeRapor.attendancePresent}
                        </div>
                        <div className="text-sm font-semibold text-[#334155]">Hadir</div>
                      </div>
                      <div className="bg-white border border-stone-200 rounded-[8px] p-3">
                        <div className="font-editorial text-2xl font-bold text-[#B91C1C] tabular-nums">
                          {activeRapor.attendanceSick}
                        </div>
                        <div className="text-sm font-semibold text-[#334155]">Sakit</div>
                      </div>
                      <div className="bg-white border border-stone-200 rounded-[8px] p-3">
                        <div className="font-editorial text-2xl font-bold text-[#0284C7] tabular-nums">
                          {activeRapor.attendancePermit}
                        </div>
                        <div className="text-sm font-semibold text-[#334155]">Izin</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 rounded-[8px] bg-[#F7F6F2] border border-stone-200 space-y-2">
                    <h4 className="font-editorial text-lg font-bold text-[#0072BC]">
                      Catatan Wali Kelas
                    </h4>
                    <p className="text-base text-[#0F172A] leading-relaxed">
                      {activeRapor.waliKelasNote ?? "Belum ada catatan wali kelas."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Error Prevention: Send Action at Bottom After Preview */}
              <div className="no-print px-8 py-5 border-t border-stone-200 bg-[#F7F6F2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-sm font-semibold text-[#334155]">
                  {isPublishedToParent ? (
                    <span className="text-[#0072BC]">
                      Rapor sudah berstatus Diterbitkan dan siap dikirimkan ke orang tua.
                    </span>
                  ) : (
                    <span>
                      Belum dapat dikirim karena rapor masih pada tahap{" "}
                      <strong>{formatHumanLabel(activeRapor.status)}</strong>.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!isPublishedToParent}
                  onClick={() =>
                    setFeedback({
                      type: "ok",
                      msg: `Notifikasi rapor ${activeRapor.student.name} berhasil dikirim ke orang tua.`,
                    })
                  }
                  className={`min-h-[44px] px-6 rounded-[8px] text-base font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors ${
                    isPublishedToParent
                      ? "bg-[#0B2545] hover:bg-[#133863] text-white"
                      : "bg-slate-200 text-[#334155] cursor-not-allowed"
                  }`}
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Rapor ke Orang Tua</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Full-Screen Modal: Lihat sebagai Orang Tua */}
      {parentModalOpen && activeRapor && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setParentModalOpen(false)}
        >
          <div
            className=" w-full max-w-3xl max-h-[90vh] bg-[#FFFFFF] border border-stone-300 rounded-[8px] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0072BC] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Tampilan Portal Orang Tua
                </div>
                <h3 className="font-editorial text-xl font-bold">
                  Rapor Hasil Belajar — {activeRapor.student.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup tampilan orang tua"
                onClick={() => setParentModalOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-[8px] hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F7F6F2]">
              <div className="bg-white border border-stone-200 rounded-[8px] p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-editorial text-xl font-bold text-[#0F172A]">
                    {activeRapor.student.name}
                  </div>
                  <div className="text-sm text-[#334155] mt-0.5">
                    Kelas {activeRapor.student.className} — NIS {activeRapor.student.nis} — Semester{" "}
                    {activeRapor.semester} {activeRapor.academicYear.code}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full whitespace-nowrap shrink-0 bg-[#0072BC] text-white text-xs font-bold">
                  {formatHumanLabel(activeRapor.status)}
                </span>
              </div>

              <div className="space-y-3">
                {activeRapor.subjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white border border-stone-200 rounded-[8px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="font-editorial text-base font-bold text-[#0F172A]">
                        {sub.subjectName}
                      </div>
                      <p className="text-sm text-[#334155]">{sub.competencyNote}</p>
                    </div>
                    <div className="px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 bg-[#0072BC] text-white font-editorial text-lg font-bold shrink-0">
                      {sub.score} ({sub.predicate})
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-stone-200 rounded-[8px] p-5 space-y-2">
                <div className="font-editorial text-base font-bold text-[#0072BC]">
                  Catatan Wali Kelas ({activeRapor.student.waliKelasName})
                </div>
                <p className="text-base text-[#0F172A] leading-relaxed">
                  {activeRapor.waliKelasNote ?? "Belum ada catatan wali kelas."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
