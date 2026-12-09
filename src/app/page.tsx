"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  Lock,
  MessageSquare,
  Printer,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import { CALENDAR_STATUS_LABELS, ROLE_META } from "@/lib/constants";

interface OverviewData {
  academicYear: {
    code: string;
    label: string;
    version: string;
    status: keyof typeof CALENDAR_STATUS_LABELS;
  } | null;
  eventCount: number;
  conflictCount: number;
  openThreads: number;
  raporCount: number;
}

export default function DashboardOverviewPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [data, setData] = useState<OverviewData>({
    academicYear: null,
    eventCount: 0,
    conflictCount: 0,
    openThreads: 0,
    raporCount: 0,
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/calendar/events").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/review/threads").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/rapor").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([cal, rev, rap]) => {
        setData({
          academicYear: cal?.academicYear ?? null,
          eventCount: cal?.events?.length ?? 0,
          conflictCount: cal?.conflicts?.length ?? 0,
          openThreads:
            rev?.threads?.filter((t: { status: string }) => t.status === "NEEDS_FOLLOWUP").length ??
            0,
          raporCount: rap?.reportCards?.length ?? 0,
        });
      })
      .catch(() => {});
  }, [actor?.role]);

  const isLocked =
    data.academicYear?.status === "APPROVED" || data.academicYear?.status === "ARCHIVED";

  return (
    <AppShell onActorChange={setActor}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1F567D] uppercase tracking-wider mb-1">
              <span>Operational Workspace</span>
              <span>•</span>
              <span className="tabular-nums">{data.academicYear?.code ?? "2026/2027"}</span>
            </div>
            <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">
              Sistem Kalender Akademik Terpadu & Rapor Subbab 2.5
            </h1>
            <p className="text-xs text-[#64748B] mt-1">
              Syafana Islamic School Secondary-BSD • Pelengkap Sistem SPARK Lintas Kurikulum
              Nasional, Cambridge, dan Al-Azhar.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {data.academicYear && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold border tabular-nums ${
                  isLocked
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-[#1F567D]/10 text-[#1F567D] border-[#1F567D]/25"
                }`}
              >
                {isLocked ? <Lock className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                {CALENDAR_STATUS_LABELS[data.academicYear.status]} ({data.academicYear.version})
              </span>
            )}
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4">
            <div className="flex items-center justify-between text-xs text-[#64748B] mb-2">
              <span>Agenda Terdaftar</span>
              <Calendar className="w-4 h-4 text-[#1F567D]" />
            </div>
            <div className="text-2xl font-bold text-[#0F172A] tabular-nums">
              {data.eventCount}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Lintas 3 Kurikulum & 7 Kampus</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4">
            <div className="flex items-center justify-between text-xs text-[#64748B] mb-2">
              <span>Deteksi Bentrok Aktif</span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  data.conflictCount > 0 ? "text-[#FF642F]" : "text-emerald-600"
                }`}
              />
            </div>
            <div
              className={`text-2xl font-bold tabular-nums ${
                data.conflictCount > 0 ? "text-[#FF642F]" : "text-emerald-700"
              }`}
            >
              {data.conflictCount}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">
              {data.conflictCount > 0
                ? "Perlu resolusi di Kalender Kerja"
                : "Seluruh jadwal bebas bentrok"}
            </p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4">
            <div className="flex items-center justify-between text-xs text-[#64748B] mb-2">
              <span>Utas Review Terbuka</span>
              <MessageSquare className="w-4 h-4 text-[#2B7BB9]" />
            </div>
            <div className="text-2xl font-bold text-[#0F172A] tabular-nums">
              {data.openThreads}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Status Perlu Tindak Lanjut</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4">
            <div className="flex items-center justify-between text-xs text-[#64748B] mb-2">
              <span>Rapor Siswa (Subbab 2.5)</span>
              <FileText className="w-4 h-4 text-[#FB9344]" />
            </div>
            <div className="text-2xl font-bold text-[#0F172A] tabular-nums">
              {data.raporCount}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">
              {actor ? `Akses: ${ROLE_META[actor.role].shortLabel}` : "Memuat akses..."}
            </p>
          </div>
        </div>

        {/* Module Shortcuts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="inline-block px-2 py-0.5 text-[11px] font-semibold rounded-[4px] bg-[#1F567D]/10 text-[#1F567D] mb-2">
                MODUL A
              </span>
              <h2 className="text-base font-bold text-[#0F172A]">
                Penyusunan & Pengesahan Kalender Akademik
              </h2>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                Kelola jadwal terpadu Nasional, Cambridge, dan Al-Azhar dengan Conflict Engine
                real-time, review kolaboratif, pengesahan 5 tahap Yayasan, audit trail, serta
                dokumen cetak resmi.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/kalender"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-[#1F567D] text-white text-xs font-medium hover:bg-[#163E5B] transition-colors"
              >
                <span>Buka Kalender Kerja</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/approval"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] text-xs font-medium hover:bg-[#F1F5F9] transition-colors"
              >
                <span>Approval & Audit Trail</span>
              </Link>
              <Link
                href="/publikasi"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] text-xs font-medium hover:bg-[#F1F5F9] transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Publikasi</span>
              </Link>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="inline-block px-2 py-0.5 text-[11px] font-semibold rounded-[4px] bg-[#FB9344]/15 text-[#B45309] mb-2">
                MODUL B • SUBBAB 2.5
              </span>
              <h2 className="text-base font-bold text-[#0F172A]">
                Pengolahan & Pembagian Rapor Hasil Belajar
              </h2>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                Alur status berjenjang ketat mulai dari Input Guru, Verifikasi Wali Kelas, Review VP
                Akademik, Pengesahan Principal, hingga diterbitkan ke aplikasi mobile PPB Orang Tua
                dengan proteksi Anti-IDOR.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/rapor"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-[#2B7BB9] text-white text-xs font-medium hover:bg-[#1F567D] transition-colors"
              >
                <span>Buka Modul Rapor & Mobile Preview</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/publik/kalender"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] text-xs font-medium hover:bg-[#F1F5F9] transition-colors"
              >
                <span>Portal Publik Orang Tua</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
