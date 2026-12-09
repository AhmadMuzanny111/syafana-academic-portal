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
    if (status === "APPROVED") return 4;
    return 0;
  }

  const activeIdx = getActiveStepIndex(academicYear?.status);

  return (
    <AppShell onActorChange={setActor}>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Pengesahan Yayasan & Immutable Audit Trail
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Alur pengesahan 5 tahap dengan penguncian dokumen (HTTP 423 Locked) dan log audit
              append-only.
            </p>
          </div>
          {academicYear && (
            <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200/90 text-xs font-bold font-mono-code shrink-0">
              {academicYear.code} • {academicYear.version} •{" "}
              {CALENDAR_STATUS_LABELS[academicYear.status]}
            </span>
          )}
        </div>

        {/* 5-Stage Stepper */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {STEPPER_STAGES.map((stage, idx) => {
              const done = idx < activeIdx || academicYear?.status === "APPROVED";
              const current = idx === activeIdx && academicYear?.status !== "APPROVED";
              return (
                <div
                  key={stage.key}
                  className={`p-3.5 rounded-[8px] border text-xs transition-colors ${
                    done
                      ? "bg-emerald-50/90 border-emerald-200 text-[#064E3B]"
                      : current
                      ? "bg-amber-50/70 border-[#D97706] text-[#B45309] font-semibold"
                      : "bg-[#F6F7F5] border-slate-200/80 text-slate-500"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold">{stage.label}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-[#0F5132]" />}
                  </div>
                  <p className="text-[11px] opacity-85">
                    {done ? "Terverifikasi" : current ? "Tahap Aktif" : "Menunggu"}
                  </p>
                </div>
              );
            })}
          </div>

          {academicYear?.rejectionNote && (
            <div className="p-3.5 rounded-[8px] bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Catatan Revisi Penolakan:</strong> {academicYear.rejectionNote}
              </div>
            </div>
          )}

          {conflictCount > 0 && academicYear?.status !== "APPROVED" && (
            <div className="p-3.5 rounded-[8px] bg-amber-50 border border-amber-200 text-xs text-[#92400E] flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-[#B45309]" />
              <span>
                Terdapat <strong>{conflictCount} bentrok jadwal</strong> di Kalender Kerja.
                Disarankan menyelesaikan bentrok sebelum pengesahan final Yayasan.
              </span>
            </div>
          )}

          {feedback && (
            <div
              className={`p-3.5 rounded-[8px] border text-xs font-medium ${
                feedback.type === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-[#064E3B]"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {feedback.msg}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
            {(academicYear?.status === "DRAFT" || academicYear?.status === "REJECTED") && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_REVIEW")}
                className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold transition-colors"
              >
                Ajukan ke Review Guru
              </button>
            )}

            {academicYear?.status === "REVIEW_GURU" && (
              <button
                type="button"
                onClick={() => runAction("SUBMIT_TO_VP")}
                className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold transition-colors"
              >
                Ajukan ke VP & Yayasan
              </button>
            )}

            {academicYear?.status === "PENGAJUAN_VP" && (
              <>
                <button
                  type="button"
                  onClick={() => runAction("APPROVE")}
                  className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Approve & Kunci Kalender (Yayasan)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="h-9 px-4 rounded-[8px] border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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
                className="h-9 px-4 rounded-[8px] bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Buka Policy Revision (Versi Baru)</span>
              </button>
            )}
          </div>

          {showRejectBox && (
            <div className="p-4 rounded-[8px] bg-[#F6F7F5] border border-slate-200 space-y-2.5">
              <label className="block text-xs font-semibold text-slate-900">
                Catatan Revisi Wajib (Minimal 5 karakter)
              </label>
              <textarea
                rows={2}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Tuliskan alasan penolakan atau bagian jadwal yang harus direvisi..."
                className="w-full p-3 text-xs border border-slate-200 rounded-[8px] bg-white focus:outline-none focus:border-[#0F5132]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="h-8 px-3 rounded-[6px] border border-slate-200 text-xs font-medium"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => runAction("REJECT", rejectNote)}
                  className="h-8 px-3.5 rounded-[6px] bg-rose-600 text-white text-xs font-semibold"
                >
                  Konfirmasi Tolak Draf
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Immutable Audit Trail Table */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Audit Trail (Append-Only / Immutable)
            </h2>
            <span className="text-xs text-slate-500 font-mono-code">
              {auditLogs.length} catatan aktivitas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F7F5] border-b border-slate-200/80 text-slate-500 uppercase text-[11px] tracking-wider">
                  <th className="py-3 px-6 font-semibold">Waktu</th>
                  <th className="py-3 px-6 font-semibold">Aktor</th>
                  <th className="py-3 px-6 font-semibold">Aksi</th>
                  <th className="py-3 px-6 font-semibold">Ringkasan</th>
                  <th className="py-3 px-6 font-semibold text-right">Snapshot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 text-slate-500 font-mono-code whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 px-6">
                      <div className="font-semibold text-slate-900">{log.actorName}</div>
                      <div className="text-[10px] text-slate-500 font-mono-code">
                        {log.actorRole}
                      </div>
                    </td>
                    <td className="py-3 px-6">
                      <span className="px-2 py-0.5 rounded-[6px] bg-emerald-50 text-[#0F5132] border border-emerald-200/70 font-mono-code text-[11px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-slate-700">{log.summary}</td>
                    <td className="py-3 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => setDiffLog(log)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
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
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 font-mono-code">
                Snapshot & Diff — {diffLog.action}
              </h3>
              <button
                type="button"
                onClick={() => setDiffLog(null)}
                className="p-1.5 rounded-[6px] hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase mb-1.5">
                  Sebelum (Before)
                </p>
                <pre className="p-3.5 rounded-[8px] bg-[#F6F7F5] border border-slate-200 text-[11px] overflow-auto max-h-64 font-mono-code">
                  {JSON.stringify(diffLog.beforeSnapshot ?? { info: "Tidak ada data" }, null, 2)}
                </pre>
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#0F5132] uppercase mb-1.5">
                  Sesudah (After)
                </p>
                <pre className="p-3.5 rounded-[8px] bg-emerald-50/40 border border-emerald-200/70 text-[11px] overflow-auto max-h-64 font-mono-code">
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
