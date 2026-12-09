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
import { CALENDAR_STATUS_LABELS } from "@/lib/constants";

interface AcademicYearApproval {
  id: string;
  code: string;
  label: string;
  version: string;
  status: keyof typeof CALENDAR_STATUS_LABELS;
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
  { key: "PENGAJUAN_VP", label: "3. Pengajuan Waka" },
  { key: "APPROVED", label: "4. Yayasan" },
  { key: "PUBLISHED", label: "5. Publikasi" },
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
      msg: `${
        CALENDAR_STATUS_LABELS[data.academicYear.status as keyof typeof CALENDAR_STATUS_LABELS]
      } (${data.academicYear.version})`,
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
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-lg font-bold text-[#0F172A]">Persetujuan Yayasan</h1>
          {academicYear && (
            <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1E40AF] border border-blue-200 text-xs font-bold font-mono-code">
              {academicYear.code} • {academicYear.version} •{" "}
              {CALENDAR_STATUS_LABELS[academicYear.status]}
            </span>
          )}
        </div>

        {/* 5-Stage Stepper */}
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {STEPPER_STAGES.map((stage, idx) => {
              const done = idx < activeIdx || academicYear?.status === "APPROVED";
              const current = idx === activeIdx && academicYear?.status !== "APPROVED";
              return (
                <div
                  key={stage.key}
                  className={`p-3 rounded-[8px] border text-xs ${
                    done
                      ? "bg-[#EFF6FF] border-blue-200 text-[#1E40AF]"
                      : current
                      ? "bg-[#1D4ED8] border-[#1D4ED8] text-white font-semibold"
                      : "bg-[#F8FAFC] border-slate-200 text-slate-500"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{stage.label}</span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                  </div>
                </div>
              );
            })}
          </div>

          {academicYear?.rejectionNote && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Revisi: {academicYear.rejectionNote}</span>
            </div>
          )}

          {conflictCount > 0 && academicYear?.status !== "APPROVED" && (
            <div className="p-3 rounded-[8px] bg-amber-50 border border-amber-200 text-xs text-[#B45309] flex items-center gap-2 font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{conflictCount} Bentrok Jadwal Aktif</span>
            </div>
          )}

          {feedback && (
            <div
              className={`p-3 rounded-[8px] border text-xs font-semibold ${
                feedback.type === "ok"
                  ? "bg-[#EFF6FF] border-blue-200 text-[#1E40AF]"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {feedback.msg}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            {(academicYear?.status === "DRAFT" || academicYear?.status === "REJECTED") && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_REVIEW")}
                className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold"
              >
                Ajukan Tinjauan
              </button>
            )}

            {academicYear?.status === "REVIEW_GURU" && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_VP")}
                className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold"
              >
                Ajukan ke Waka
              </button>
            )}

            {academicYear?.status === "PENGAJUAN_VP" && (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmApproveOpen(true)}
                  className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Sahkan & Kunci</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="h-9 px-4 rounded-[8px] border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Tolak</span>
                </button>
              </>
            )}

            {academicYear?.status === "APPROVED" && (
              <button
                type="button"
                onClick={() => runAction("POLICY_REVISION")}
                className="h-9 px-4 rounded-[8px] bg-[#1E40AF] hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Revisi Kebijakan</span>
              </button>
            )}
          </div>

          {/* Error Prevention Confirmation Dialog */}
          {confirmApproveOpen && (
            <div className="p-4 rounded-[8px] bg-[#EFF6FF] border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold text-[#1E40AF]">
                Konfirmasi pengesahan & penguncian kalender?
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmApproveOpen(false)}
                  className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => runAction("APPROVE")}
                  className="h-8 px-3.5 rounded-[6px] bg-[#1D4ED8] text-white text-xs font-semibold"
                >
                  Ya, Sahkan
                </button>
              </div>
            </div>
          )}

          {showRejectBox && (
            <div className="p-4 rounded-[8px] bg-[#F8FAFC] border border-slate-200 space-y-2.5">
              <label className="block text-xs font-semibold text-[#0F172A]">
                Catatan Revisi
              </label>
              <textarea
                rows={2}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Alasan penolakan..."
                className="w-full p-2.5 text-xs border border-slate-200 rounded-[8px] bg-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="h-8 px-3 rounded-[6px] border border-slate-200 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => runAction("REJECT", rejectNote)}
                  className="h-8 px-3.5 rounded-[6px] bg-rose-600 text-white text-xs font-semibold"
                >
                  Konfirmasi Tolak
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Compact Audit Log Table */}
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A]">Riwayat Aktivitas</h2>
            <span className="text-xs text-slate-500 font-mono-code">
              {auditLogs.length} Catatan
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                  <th className="py-2.5 px-5 font-semibold">Waktu</th>
                  <th className="py-2.5 px-5 font-semibold">Aktor</th>
                  <th className="py-2.5 px-5 font-semibold">Aksi</th>
                  <th className="py-2.5 px-5 font-semibold">Ringkasan</th>
                  <th className="py-2.5 px-5 font-semibold text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-5 text-slate-500 font-mono-code whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("id-ID")}
                    </td>
                    <td className="py-2.5 px-5">
                      <div className="font-semibold text-[#0F172A]">{log.actorName}</div>
                      <div className="text-[10px] text-slate-500 font-mono-code">
                        {log.actorRole}
                      </div>
                    </td>
                    <td className="py-2.5 px-5">
                      <span className="px-2 py-0.5 rounded-[6px] bg-[#EFF6FF] text-[#1E40AF] border border-blue-200 font-mono-code text-[11px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-5 text-slate-700">{log.summary}</td>
                    <td className="py-2.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setDiffLog(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="w-3 h-3" />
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

      {/* Snapshot & Diff Modal */}
      {diffLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A] font-mono-code">
                {diffLog.action}
              </h3>
              <button
                type="button"
                onClick={() => setDiffLog(null)}
                className="p-1 rounded-[6px] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase mb-1">Sebelum</p>
                <pre className="p-3 rounded-[8px] bg-[#F8FAFC] border border-slate-200 text-[11px] overflow-auto max-h-64 font-mono-code">
                  {JSON.stringify(diffLog.beforeSnapshot ?? {}, null, 2)}
                </pre>
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#1E40AF] uppercase mb-1">Sesudah</p>
                <pre className="p-3 rounded-[8px] bg-[#EFF6FF] border border-blue-200 text-[11px] overflow-auto max-h-64 font-mono-code">
                  {JSON.stringify(diffLog.afterSnapshot ?? {}, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
