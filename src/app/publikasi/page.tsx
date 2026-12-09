"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Archive, CheckCircle2, Printer, Send } from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import { CALENDAR_STATUS_LABELS, CURRICULUM_META, GRADE_LABELS } from "@/lib/constants";
import { Curriculum, GradeLevel } from "@prisma/client";

interface UnitDist {
  id: string;
  unitName: string;
  picName: string;
  status: "TERKIRIM" | "MENUNGGU" | "DIKONFIRMASI";
  confirmedAt: string | null;
  notes: string | null;
}

interface ArchiveYear {
  id: string;
  code: string;
  label: string;
  version: string;
  status: keyof typeof CALENDAR_STATUS_LABELS;
  approvedBy: string | null;
  _count: { events: number };
}

interface PrintEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  curriculum: Curriculum;
  grade: GradeLevel;
  campus: string;
}

export default function PublikasiPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [currentYear, setCurrentYear] = useState<{
    code: string;
    label: string;
    version: string;
    status: keyof typeof CALENDAR_STATUS_LABELS;
    approvedBy: string | null;
  } | null>(null);
  const [distributions, setDistributions] = useState<UnitDist[]>([]);
  const [events, setEvents] = useState<PrintEvent[]>([]);
  const [archives, setArchives] = useState<ArchiveYear[]>([]);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/publikasi");
    if (res.ok) {
      const data = await res.json();
      setCurrentYear(data.currentYear ?? null);
      setDistributions(data.distributions ?? []);
      setEvents(data.events ?? []);
      setArchives(data.archives ?? []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/publikasi")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setCurrentYear(data.currentYear ?? null);
        setDistributions(data.distributions ?? []);
        setEvents(data.events ?? []);
        setArchives(data.archives ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [actor?.role]);

  async function updateDistStatus(id: string, status: "TERKIRIM" | "DIKONFIRMASI") {
    const res = await fetch(`/api/publikasi?id=${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadData();
    }
  }

  const canManageDist =
    actor !== null &&
    ["ADMIN_AKADEMIK", "VP_AKADEMIK", "PRINCIPAL", "HEAD_LEVEL"].includes(actor.role);

  return (
    <AppShell onActorChange={setActor}>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="no-print bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Publikasi, Distribusi 6 Unit & Arsip Kalender
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Pantau konfirmasi unit kerja, cetak dokumen resmi berkop Syafana, dan akses arsip
              tahun ajaran sebelumnya.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen Resmi (PDF)</span>
          </button>
        </div>

        {/* 6 Unit Distribution Table */}
        <div className="no-print bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Status Distribusi ke 6 Unit Terkait
            </h2>
            <span className="text-xs text-slate-500 font-mono-code">
              {distributions.filter((d) => d.status === "DIKONFIRMASI").length} /{" "}
              {distributions.length} unit terkonfirmasi
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F7F5] border-b border-slate-200/80 text-slate-500 uppercase text-[11px] tracking-wider">
                  <th className="py-3 px-6 font-semibold">Unit Kerja</th>
                  <th className="py-3 px-6 font-semibold">PIC</th>
                  <th className="py-3 px-6 font-semibold">Status</th>
                  <th className="py-3 px-6 font-semibold">Catatan</th>
                  {canManageDist && <th className="py-3 px-6 font-semibold text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 font-semibold text-slate-900">{d.unitName}</td>
                    <td className="py-3 px-6 text-slate-600">{d.picName}</td>
                    <td className="py-3 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          d.status === "DIKONFIRMASI"
                            ? "bg-emerald-50 text-[#0F5132] border-emerald-200"
                            : d.status === "TERKIRIM"
                            ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {d.status === "DIKONFIRMASI" && <CheckCircle2 className="w-3 h-3" />}
                        {d.status}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-slate-500">{d.notes ?? "-"}</td>
                    {canManageDist && (
                      <td className="py-3 px-6 text-right space-x-2">
                        {d.status === "MENUNGGU" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "TERKIRIM")}
                            className="px-3 py-1 rounded-[6px] border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>Kirim</span>
                          </button>
                        )}
                        {d.status !== "DIKONFIRMASI" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "DIKONFIRMASI")}
                            className="px-3 py-1 rounded-[6px] bg-[#0F5132] text-white text-[11px] font-semibold hover:bg-[#064E3B]"
                          >
                            Konfirmasi
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Printable Official Letterhead Document */}
        <div className="print-only-area bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-6">
          <div className="border-b-2 border-[#0F5132] pb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-[8px] bg-[#0F5132] text-white flex items-center justify-center font-bold text-lg">
                SY
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F5132] uppercase tracking-wide">
                  Syafana Islamic School — Secondary BSD
                </h2>
                <p className="text-xs text-slate-600">
                  Jl. BSD Boulevard Utara, Tangerang Selatan • Terintegrasi Sistem SPARK
                </p>
                <p className="text-[11px] text-slate-500">
                  Kurikulum Nasional • Cambridge Assessment International • Ma&apos;had Al-Azhar
                </p>
              </div>
            </div>
            <div className="text-right text-xs font-mono-code">
              <div className="font-bold text-slate-900">
                {currentYear?.label ?? "TA 2026/2027"}
              </div>
              <div className="text-slate-500">
                Versi {currentYear?.version ?? "v1.0"} •{" "}
                {currentYear ? CALENDAR_STATUS_LABELS[currentYear.status] : "DRAFT"}
              </div>
            </div>
          </div>

          <div className="text-center">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Lampiran Keputusan Kalender Akademik Terpadu {currentYear?.code ?? "2026/2027"}
            </h3>
          </div>

          <table className="w-full text-left border-collapse text-xs border border-slate-300">
            <thead>
              <tr className="bg-[#F6F7F5] border-b border-slate-300">
                <th className="py-2.5 px-3 border-r border-slate-300">Tanggal</th>
                <th className="py-2.5 px-3 border-r border-slate-300">Agenda Akademik</th>
                <th className="py-2.5 px-3 border-r border-slate-300">Kurikulum</th>
                <th className="py-2.5 px-3 border-r border-slate-300">Jenjang</th>
                <th className="py-2.5 px-3">Kampus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2 px-3 border-r border-slate-200 font-mono-code whitespace-nowrap">
                    {new Date(ev.startDate).toISOString().slice(0, 10)}
                  </td>
                  <td className="py-2 px-3 border-r border-slate-200 font-medium text-slate-900">
                    {ev.title}
                  </td>
                  <td className="py-2 px-3 border-r border-slate-200">
                    {CURRICULUM_META[ev.curriculum].shortLabel}
                  </td>
                  <td className="py-2 px-3 border-r border-slate-200">
                    {GRADE_LABELS[ev.grade]}
                  </td>
                  <td className="py-2 px-3">{ev.campus}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pt-8 grid grid-cols-2 gap-8 text-xs text-center">
            <div className="space-y-16">
              <div>
                <p className="text-slate-600">Mengetahui,</p>
                <p className="font-bold text-slate-900">Principal Secondary BSD</p>
              </div>
              <div className="border-t border-slate-900 pt-1.5 max-w-[220px] mx-auto">
                <p className="font-semibold">H. Ahmad Fauzi, M.Pd</p>
              </div>
            </div>

            <div className="space-y-16">
              <div>
                <p className="text-slate-600">Mengesahkan,</p>
                <p className="font-bold text-slate-900">Ketua Yayasan Syafana</p>
              </div>
              <div className="border-t border-slate-900 pt-1.5 max-w-[220px] mx-auto">
                <p className="font-semibold">Dr. H. Nanang Firdaus, M.A</p>
              </div>
            </div>
          </div>
        </div>

        {/* Archives */}
        <div className="no-print bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
            <Archive className="w-4 h-4 text-[#0F5132]" />
            <span>Arsip Tahun Ajaran Sebelumnya</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {archives.map((arc) => (
              <div
                key={arc.id}
                className="p-4 rounded-[8px] border border-slate-200/80 bg-[#F6F7F5] flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 font-mono-code">
                    {arc.label} ({arc.version})
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {arc._count.events} agenda • {arc.approvedBy ?? "Disahkan Yayasan"}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200 text-[11px] font-semibold">
                  {CALENDAR_STATUS_LABELS[arc.status]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
