"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Lock,
  RotateCcw,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  formatHumanLabel,
  formatNaturalDate,
  formatNaturalDateTime,
  sanitizeHumanText,
} from "@/lib/constants";

interface AcademicYearApproval {
  id: string;
  code: string;
  label: string;
  version: string;
  status: string;
  lockedAt: string | null;
  approvedBy: string | null;
  rejectionNote: string | null;
}

interface AuditLogItem {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  summary: string;
  beforeSnapshot: Record<string, unknown> | null;
  afterSnapshot: Record<string, unknown> | null;
  createdAt: string;
}

const STEPPER_STAGES = [
  { key: "DRAFT", label: "1. Draf Admin" },
  { key: "REVIEW_GURU", label: "2. Tinjauan Guru" },
  { key: "PENGAJUAN_VP", label: "3. Pengajuan Wakil Kepala" },
  { key: "APPROVED", label: "4. Disetujui Yayasan" },
  { key: "PUBLISHED", label: "5. Diterbitkan" },
];

export default function ApprovalPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [academicYear, setAcademicYear] = useState<AcademicYearApproval | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [conflictCount, setConflictCount] = useState(0);
  const [rejectNote, setRejectNote] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [diffLog, setDiffLog] = useState<AuditLogItem | null>(null);

  const loadApproval = useCallback(async () => {
    const res = await fetch("/api/approval");
    if (res.ok) {
      const data = await res.json();
      setAcademicYear(data.academicYear ?? null);
      setAuditLogs(data.auditLogs ?? []);
      setConflictCount(data.conflictCount ?? 0);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/approval")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAcademicYear(data.academicYear ?? null);
        setAuditLogs(data.auditLogs ?? []);
        setConflictCount(data.conflictCount ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [actor?.role]);

  async function runAction(
    action: "SUBMIT_TO_REVIEW" | "SUBMIT_TO_VP" | "APPROVE" | "REJECT" | "POLICY_REVISION",
    note?: string
  ) {
    setFeedback(null);
    const res = await fetch("/api/approval", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        academicYearId: academicYear?.id,
        action,
        note,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error ?? "Aksi gagal." });
      return;
    }
    setShowRejectBox(false);
    setConfirmApproveOpen(false);
    setRejectNote("");
    setFeedback({
      type: "ok",
      msg: `${formatHumanLabel(data.academicYear.status)} (${data.academicYear.version})`,
    });
    await loadApproval();
  }

  function getActiveStepIndex(status?: string): number {
    if (status === "DRAFT" || status === "REJECTED") return 0;
    if (status === "REVIEW_GURU") return 1;
    if (status === "PENGAJUAN_VP") return 2;
    if (status === "APPROVED") return 4;
    return 0;
  }

  const activeIdx = getActiveStepIndex(academicYear?.status);

  return (
    <AppShell onActorChange={setActor}>
      <div className="space-y-6">
        <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#004A87]">
            Persetujuan Yayasan
          </h1>
          {academicYear && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-[#0072BC] text-white text-sm font-bold">
                Tahun Ajaran {academicYear.code}
              </span>
              <span className="px-3.5 py-1.5 rounded-full bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87] text-sm font-bold">
                {formatHumanLabel(academicYear.status)}
              </span>
            </div>
          )}
        </div>

        {/* 5-Stage Stepper */}
        <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {STEPPER_STAGES.map((stage, idx) => {
              const done = idx < activeIdx || academicYear?.status === "APPROVED";
              const current = idx === activeIdx && academicYear?.status !== "APPROVED";
              return (
                <div
                  key={stage.key}
                  style={{ animationDelay: `${idx * 65}ms` }}
                  className={`animate-bouncy-in p-3.5 rounded-[8px] border text-sm ${
                    done
                      ? "bg-[#F4F8FB] border-[#0072BC] text-[#0072BC]"
                      : current
                      ? "bg-[#0072BC] border-[#0072BC] text-white font-bold"
                      : "bg-[#F4F8FB] border-slate-300 text-[#334155]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{stage.label}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-[#0072BC] shrink-0" />}
                  </div>
                </div>
              );
            })}
          </div>

          {academicYear?.rejectionNote && (
            <div className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#B91C1C] text-sm text-[#B91C1C] font-semibold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>Revisi: {academicYear.rejectionNote}</span>
            </div>
          )}

          {conflictCount > 0 && academicYear?.status !== "APPROVED" && (
            <div className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#B91C1C] text-sm text-[#B91C1C] flex items-center gap-2 font-bold">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <span>{conflictCount} Bentrok Jadwal Aktif</span>
            </div>
          )}

          {feedback && (
            <div
              className={`p-4 rounded-[8px] border text-sm font-semibold ${
                feedback.type === "ok"
                  ? "bg-[#F4F8FB] border-[#0072BC] text-[#0072BC]"
                  : "bg-[#FEF2F2] border-[#B91C1C] text-[#B91C1C]"
              }`}
            >
              {feedback.msg}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-3">
            {(academicYear?.status === "DRAFT" || academicYear?.status === "REJECTED") && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_REVIEW")}
                className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold"
              >
                Ajukan Tinjauan
              </button>
            )}

            {academicYear?.status === "REVIEW_GURU" && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_VP")}
                className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold"
              >
                Ajukan ke Wakil Kepala
              </button>
            )}

            {academicYear?.status === "PENGAJUAN_VP" && (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmApproveOpen(true)}
                  className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Sahkan & Kunci</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="min-h-[44px] px-5 rounded-[8px] border border-[#B91C1C] text-[#B91C1C] hover:bg-[#FEF2F2] text-sm font-semibold inline-flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Tolak</span>
                </button>
              </>
            )}

            {academicYear?.status === "APPROVED" && (
              <button
                type="button"
                onClick={() => runAction("POLICY_REVISION")}
                className="min-h-[44px] px-5 rounded-[8px] bg-[#B91C1C] hover:bg-[#B91C1C] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Revisi Kebijakan</span>
              </button>
            )}
          </div>

          {confirmApproveOpen && (
            <div className="animate-bouncy-pop p-4 rounded-[8px] bg-[#F4F8FB] border-2 border-[#0072BC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-base font-bold text-[#0072BC]">
                Konfirmasi pengesahan dan penguncian kalender?
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmApproveOpen(false)}
                  className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => runAction("APPROVE")}
                  className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] text-white text-sm font-semibold"
                >
                  Ya, Sahkan
                </button>
              </div>
            </div>
          )}

          {showRejectBox && (
            <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-300 space-y-3">
              <label htmlFor="reject-note" className="block text-sm font-bold text-[#0F172A]">
                Catatan Revisi
              </label>
              <textarea
                id="reject-note"
                rows={2}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Alasan penolakan..."
                className="w-full p-3 text-base border border-slate-300 rounded-[8px] bg-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => runAction("REJECT", rejectNote)}
                  className="min-h-[44px] px-5 rounded-[8px] bg-[#B91C1C] text-white text-sm font-semibold"
                >
                  Konfirmasi Tolak
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Human-Readable Activity History Table (ZERO Underscores, ZERO font-mono) */}
        <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-300/80 flex items-center justify-between">
            <h2 className="font-editorial text-xl font-bold text-[#004A87]">
              Riwayat Aktivitas
            </h2>
            <span className="text-sm font-semibold text-[#334155]">
              {auditLogs.length} Catatan
            </span>
          </div>

          {/* Mobile Stacked Cards (< 768px) */}
          <div className="md:hidden divide-y divide-slate-200">
            {auditLogs.map((log, idx) => (
              <div
                key={log.id}
                style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
                className="animate-bouncy-in p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#0072BC] text-white text-xs font-semibold">
                    {formatHumanLabel(log.action)}
                  </span>
                  <span className="text-xs font-medium text-[#334155]">
                    {formatNaturalDateTime(log.createdAt)}
                  </span>
                </div>

                <div>
                  <div className="font-bold text-base text-[#0F172A]">{log.actorName}</div>
                  <div className="text-sm text-[#334155]">{formatHumanLabel(log.actorRole)}</div>
                </div>

                <p className="text-sm text-[#0F172A] leading-relaxed">
                  {sanitizeHumanText(log.summary)}
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setDiffLog(log)}
                    className="btn-bouncy min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 rounded-[8px] border border-slate-300 text-sm font-semibold text-[#0072BC] hover:bg-slate-50"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Lihat Rincian</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F4F8FB] border-b border-slate-300/80 text-[#334155] font-bold">
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4">Aktor</th>
                  <th className="py-3.5 px-4">Aksi</th>
                  <th className="py-3.5 px-4">Ringkasan</th>
                  <th className="py-3.5 px-4 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F4F8FB]">
                    <td className="py-3.5 px-4 text-[#334155] whitespace-nowrap">
                      {formatNaturalDateTime(log.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0F172A]">{log.actorName}</div>
                      <div className="text-sm text-[#334155]">
                        {formatHumanLabel(log.actorRole)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-3 py-1 rounded-full bg-[#0072BC] text-white text-xs font-semibold">
                        {formatHumanLabel(log.action)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#0F172A]">
                      {sanitizeHumanText(log.summary)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDiffLog(log)}
                        className="btn-bouncy min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-[8px] border border-slate-300 text-sm font-semibold text-[#0072BC] hover:bg-slate-50"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Lihat</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Snapshot & Diff Modal (No font-mono, No underscores) */}
      {diffLog && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setDiffLog(null)}
        >
          <div
            className="animate-bouncy-pop w-full max-w-2xl bg-[#FFFFFF] border border-slate-300 rounded-[10px] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-300/80 flex items-center justify-between">
              <h3 className="font-editorial text-xl font-bold text-[#004A87]">
                {formatHumanLabel(diffLog.action)}
              </h3>
              <button
                type="button"
                aria-label="Tutup rincian perubahan"
                onClick={() => setDiffLog(null)}
                className="min-w-[44px] min-h-[44px] rounded-[8px] hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200">
                <p className="text-sm font-bold text-[#004A87] mb-1">Keterangan Aktivitas</p>
                <p className="text-base text-[#0F172A] leading-relaxed">
                  {sanitizeHumanText(diffLog.summary)}
                </p>
              </div>

              {JSON.stringify(diffLog.beforeSnapshot ?? {}) ===
              JSON.stringify(diffLog.afterSnapshot ?? {}) ? (
                <div className="p-4 rounded-[8px] bg-[#E0F2FE] border border-[#38A3E2] space-y-2">
                  <p className="text-sm font-bold text-[#004A87]">Status Saat Ini</p>
                  {diffLog.afterSnapshot && Object.keys(diffLog.afterSnapshot).length > 0 ? (
                    <dl className="space-y-1.5 text-sm">
                      {Object.entries(diffLog.afterSnapshot).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-3">
                          <dt className="font-semibold text-[#334155]">
                            {k === "status" ? "Status Saat Ini" : formatHumanLabel(k)}
                          </dt>
                          <dd className="font-bold text-[#004A87] text-right">
                            {typeof v === "string"
                              ? k.includes("Date") || k === "lockedAt" || k === "publishedAt"
                                ? formatNaturalDate(v)
                                : formatHumanLabel(sanitizeHumanText(v))
                              : String(v ?? "-")}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-sm text-[#0F172A]">Tidak ada perubahan status.</p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-300/80 space-y-2">
                    <p className="text-sm font-bold text-[#334155]">Status Sebelumnya</p>
                    {diffLog.beforeSnapshot && Object.keys(diffLog.beforeSnapshot).length > 0 ? (
                      <dl className="space-y-1.5 text-sm">
                        {Object.entries(diffLog.beforeSnapshot).map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2">
                            <dt className="font-semibold text-[#334155]">
                              {k === "status" ? "Status Sebelumnya" : formatHumanLabel(k)}
                            </dt>
                            <dd className="text-[#0F172A] text-right">
                              {typeof v === "string"
                                ? k.includes("Date") || k === "lockedAt" || k === "publishedAt"
                                  ? formatNaturalDate(v)
                                  : formatHumanLabel(sanitizeHumanText(v))
                                : String(v ?? "-")}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-sm text-[#334155]">Tidak ada data sebelumnya.</p>
                    )}
                  </div>

                  <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-[#0072BC] space-y-2">
                    <p className="text-sm font-bold text-[#004A87]">Status Terbaru</p>
                    {diffLog.afterSnapshot && Object.keys(diffLog.afterSnapshot).length > 0 ? (
                      <dl className="space-y-1.5 text-sm">
                        {Object.entries(diffLog.afterSnapshot).map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2">
                            <dt className="font-semibold text-[#334155]">
                              {k === "status" ? "Status Terbaru" : formatHumanLabel(k)}
                            </dt>
                            <dd className="font-bold text-[#004A87] text-right">
                              {typeof v === "string"
                                ? k.includes("Date") || k === "lockedAt" || k === "publishedAt"
                                  ? formatNaturalDate(v)
                                  : formatHumanLabel(sanitizeHumanText(v))
                                : String(v ?? "-")}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-sm text-[#334155]">Data dihapus.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
