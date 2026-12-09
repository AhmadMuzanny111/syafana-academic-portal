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
  { key: "DRAFT", label: "1. Draft Admin" },
  { key: "REVIEW_GURU", label: "2. Review Guru" },
  { key: "PENGAJUAN_VP", label: "3. Pengajuan VP" },
  { key: "APPROVED", label: "4. Pengesahan Yayasan" },
  { key: "PUBLISHED", label: "5. Publikasi Final" },
];

export default function ApprovalPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [academicYear, setAcademicYear] = useState<AcademicYearApproval | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [conflictCount, setConflictCount] = useState(0);
  const [rejectNote, setRejectNote] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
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
      setFeedback({ type: "err", msg: data.error ?? "Aksi gagal diproses." });
      return;
    }
    setShowRejectBox(false);
    setRejectNote("");
    setFeedback({
      type: "ok",
      msg: `Status kalender diperbarui menjadi ${
        CALENDAR_STATUS_LABELS[data.academicYear.status as keyof typeof CALENDAR_STATUS_LABELS]
      } (${data.academicYear.version}).`,
    });
    await loadApproval();
  }

  function getActiveStepIndex(status?: string): number {
    if (status === "DRAFT" || status === "REJECTED") return 0;
    if (status === "REVIEW_GURU") return 1;
    if (status === "PENGAJUAN_VP") return 2;
    if (status === "APPROVED") return 4; // Both step 4 & 5 completed/active
    return 0;
  }

  const activeIdx = getActiveStepIndex(academicYear?.status);

  return (
    <AppShell onActorChange={setActor}>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#0F172A]">
              Pengesahan Yayasan & Immutable Audit Trail
            </h1>
            <p className="text-xs text-[#64748B] mt-0.5">
              Alur pengesahan 5 tahap dengan penguncian dokumen (HTTP 423 Locked) dan log audit
              append-only.
            </p>
          </div>
          {academicYear && (
            <span className="px-3 py-1.5 rounded-[6px] bg-[#1F567D]/10 text-[#1F567D] text-xs font-bold tabular-nums">
              {academicYear.code} • {academicYear.version} •{" "}
              {CALENDAR_STATUS_LABELS[academicYear.status]}
            </span>
          )}
        </div>

        {/* 5-Stage Stepper */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-5">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {STEPPER_STAGES.map((stage, idx) => {
              const done = idx < activeIdx || academicYear?.status === "APPROVED";
              const current = idx === activeIdx && academicYear?.status !== "APPROVED";
              return (
                <div
                  key={stage.key}
                  className={`p-3 rounded-[6px] border text-xs ${
                    done
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : current
                      ? "bg-[#1F567D]/10 border-[#1F567D] text-[#1F567D] font-semibold"
                      : "bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold">{stage.label}</span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] opacity-80">
                    {done ? "Selesai" : current ? "Tahap Aktif" : "Menunggu"}
                  </p>
                </div>
              );
            })}
          </div>

          {academicYear?.rejectionNote && (
            <div className="mt-4 p-3 rounded-[6px] bg-[#FF642F]/10 border border-[#FF642F]/35 text-xs text-[#9A3412] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Catatan Revisi Penolakan:</strong> {academicYear.rejectionNote}
              </div>
            </div>
          )}

          {conflictCount > 0 && academicYear?.status !== "APPROVED" && (
            <div className="mt-4 p-3 rounded-[6px] bg-[#FB9344]/10 border border-[#FB9344]/35 text-xs text-[#9A3412] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Terdapat <strong>{conflictCount} bentrok jadwal</strong> di Kalender Kerja.
                Disarankan menyelesaikan bentrok sebelum pengesahan final Yayasan.
              </span>
            </div>
          )}

          {feedback && (
            <div
              className={`mt-4 p-3 rounded-[6px] border text-xs ${
                feedback.type === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-[#FF642F]/10 border-[#FF642F]/30 text-[#B91C1C]"
              }`}
            >
              {feedback.msg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-4 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2.5">
            {(academicYear?.status === "DRAFT" || academicYear?.status === "REJECTED") && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_REVIEW")}
                className="h-9 px-3.5 rounded-[6px] bg-[#2B7BB9] hover:bg-[#1F567D] text-white text-xs font-semibold"
              >
                Ajukan ke Review Guru
              </button>
            )}

            {academicYear?.status === "REVIEW_GURU" && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_VP")}
                className="h-9 px-3.5 rounded-[6px] bg-[#2B7BB9] hover:bg-[#1F567D] text-white text-xs font-semibold"
              >
                Ajukan ke VP & Yayasan
              </button>
            )}

            {academicYear?.status === "PENGAJUAN_VP" && (
              <>
                <button
                  type="button"
                  onClick={() => runAction("APPROVE")}
                  className="h-9 px-4 rounded-[6px] bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Approve & Kunci Kalender (Yayasan)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="h-9 px-3.5 rounded-[6px] border border-[#FF642F] text-[#FF642F] hover:bg-[#FF642F]/10 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject dengan Catatan</span>
                </button>
              </>
            )}

            {academicYear?.status === "APPROVED" && (
              <button
                type="button"
                onClick={() => runAction("POLICY_REVISION")}
                className="h-9 px-3.5 rounded-[6px] bg-[#FB9344] hover:bg-[#e58032] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Buka Policy Revision (Versi Baru)</span>
              </button>
            )}
          </div>

          {showRejectBox && (
            <div className="mt-3 p-3 rounded-[6px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <label className="block text-xs font-semibold text-[#0F172A]">
                Catatan Revisi Wajib (Minimal 5 karakter)
              </label>
              <textarea
                rows={2}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Tuliskan alasan penolakan atau bagian jadwal yang harus direvisi..."
                className="w-full p-2.5 text-xs border border-[#CBD5E1] rounded-[6px] bg-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="h-8 px-3 rounded-[6px] border border-[#CBD5E1] text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => runAction("REJECT", rejectNote)}
                  className="h-8 px-3 rounded-[6px] bg-[#FF642F] text-white text-xs font-semibold"
                >
                  Konfirmasi Tolak Draf
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Immutable Audit Trail Table */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Audit Trail (Append-Only / Immutable)
            </h2>
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {auditLogs.length} catatan aktivitas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                  <th className="py-2.5 px-4 font-semibold">Waktu</th>
                  <th className="py-2.5 px-4 font-semibold">Aktor</th>
                  <th className="py-2.5 px-4 font-semibold">Aksi</th>
                  <th className="py-2.5 px-4 font-semibold">Ringkasan</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Snapshot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 text-[#64748B] tabular-nums whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("id-ID")}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#0F172A]">{log.actorName}</div>
                      <div className="text-[10px] text-[#64748B]">{log.actorRole}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded-[4px] bg-[#F1F5F9] text-[#1F567D] font-mono text-[11px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#334155]">{log.summary}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDiffLog(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] border border-[#CBD5E1] text-[11px] font-medium hover:bg-[#F1F5F9]"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Diff</span>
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
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Snapshot & Diff — {diffLog.action}
              </h3>
              <button
                type="button"
                onClick={() => setDiffLog(null)}
                className="p-1 rounded hover:bg-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#64748B] uppercase mb-1">
                  Sebelum (Before)
                </p>
                <pre className="p-3 rounded-[6px] bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] overflow-auto max-h-64 font-mono">
                  {JSON.stringify(diffLog.beforeSnapshot ?? { info: "Tidak ada data" }, null, 2)}
                </pre>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#1F567D] uppercase mb-1">
                  Sesudah (After)
                </p>
                <pre className="p-3 rounded-[6px] bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] overflow-auto max-h-64 font-mono">
                  {JSON.stringify(diffLog.afterSnapshot ?? { info: "Dihapus / Kosong" }, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
