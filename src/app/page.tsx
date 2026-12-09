"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  Globe,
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
        {/* Executive Header Card */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F5132] uppercase tracking-wider">
              <span>Operational Workspace</span>
              <span className="text-slate-300">•</span>
              <span className="font-mono-code">TA {data.academicYear?.code ?? "2026/2027"}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Kalender Akademik Terpadu & Rapor Subbab 2.5
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Pusat kendali akademik Syafana Islamic School Secondary-BSD — pelengkap sistem SPARK
              lintas Kurikulum Nasional, Cambridge, dan Al-Azhar.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {data.academicYear && (
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border font-mono-code ${
                  isLocked
                    ? "bg-emerald-50 text-[#064E3B] border-emerald-200/90"
                    : "bg-amber-50 text-[#B45309] border-amber-200/90"
                }`}
              >
                {isLocked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {CALENDAR_STATUS_LABELS[data.academicYear.status]} ({data.academicYear.version})
                </span>
              </span>
            )}
          </div>
        </div>

        {/* 4 KPI Cards with Top Border Accent & Soft Icon Backgrounds */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-[#FFFFFF] border border-slate-200/80 border-t-2 border-t-[#0F5132] rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Agenda Terdaftar
              </span>
              <div className="w-9 h-9 rounded-[8px] bg-emerald-50 text-[#0F5132] flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums">
              {data.eventCount}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">Lintas 3 Kurikulum & 7 Kampus</p>
          </div>

          <div
            className={`bg-[#FFFFFF] border border-slate-200/80 border-t-2 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
              data.conflictCount > 0 ? "border-t-rose-600" : "border-t-emerald-600"
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Deteksi Bentrok
              </span>
              <div
                className={`w-9 h-9 rounded-[8px] flex items-center justify-center ${
                  data.conflictCount > 0
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div
              className={`text-3xl font-bold tabular-nums ${
                data.conflictCount > 0 ? "text-rose-600" : "text-emerald-700"
              }`}
            >
              {data.conflictCount}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {data.conflictCount > 0
                ? "Perlu resolusi di Kalender Kerja"
                : "Seluruh jadwal bebas bentrok"}
            </p>
          </div>

          <div className="bg-[#FFFFFF] border border-slate-200/80 border-t-2 border-t-indigo-600 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Utas Review Aktif
              </span>
              <div className="w-9 h-9 rounded-[8px] bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums">
              {data.openThreads}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">Status Perlu Tindak Lanjut</p>
          </div>

          <div className="bg-[#FFFFFF] border border-slate-200/80 border-t-2 border-t-[#D97706] rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Rapor Subbab 2.5
              </span>
              <div className="w-9 h-9 rounded-[8px] bg-amber-50 text-[#B45309] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums">
              {data.raporCount}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {actor ? `Akses: ${ROLE_META[actor.role].shortLabel}` : "Memuat hak akses..."}
            </p>
          </div>
        </div>

        {/* Two Main Module Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200/80">
                MODUL A • KALENDER AKADEMIK
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Penyusunan & Pengesahan Kalender Terpadu
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Kelola agenda lintas Kurikulum Nasional, Cambridge, dan Al-Azhar dengan Conflict
                Engine real-time, utas review kolaboratif, pengesahan 5 tahap Yayasan, audit trail
                immutable, dan cetak berkop resmi.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
              <Link
                href="/kalender"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold transition-colors"
              >
                <span>Buka Kalender Kerja</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/approval"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[8px] border border-slate-200/90 bg-[#FFFFFF] text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <span>Approval & Audit</span>
              </Link>
              <Link
                href="/publikasi"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[8px] border border-slate-200/90 bg-[#FFFFFF] text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Publikasi</span>
              </Link>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-bold rounded-full bg-amber-50 text-[#B45309] border border-amber-200/80">
                MODUL B • SUBBAB 2.5
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Pengolahan & Pembagian Rapor Hasil Belajar
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Alur status berjenjang ketat mulai dari Input Guru Bidang Studi, Verifikasi Wali
                Kelas, Review VP Akademik, Pengesahan Principal, hingga diterbitkan ke aplikasi
                mobile PPB Orang Tua dengan proteksi Anti-IDOR.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
              <Link
                href="/rapor"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold transition-colors"
              >
                <span>Buka Rapor & Mobile Preview</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/publik/kalender"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[8px] border border-slate-200/90 bg-[#FFFFFF] text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Portal Publik</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
