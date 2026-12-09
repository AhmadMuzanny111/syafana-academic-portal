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
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="no-print bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-lg font-bold text-[#0F172A]">Publikasi & Arsip</h1>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Resmi</span>
          </button>
        </div>

        {/* 6 Unit Distribution Table */}
        <div className="no-print bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A]">Distribusi Unit</h2>
            <span className="text-xs text-slate-500 font-mono-code">
              {distributions.filter((d) => d.status === "DIKONFIRMASI").length} /{" "}
              {distributions.length} Unit
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                  <th className="py-2.5 px-5 font-semibold">Unit</th>
                  <th className="py-2.5 px-5 font-semibold">PIC</th>
                  <th className="py-2.5 px-5 font-semibold">Status</th>
                  {canManageDist && <th className="py-2.5 px-5 font-semibold text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-5 font-semibold text-[#0F172A]">{d.unitName}</td>
                    <td className="py-2.5 px-5 text-slate-600">{d.picName}</td>
                    <td className="py-2.5 px-5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          d.status === "DIKONFIRMASI"
                            ? "bg-[#EFF6FF] text-[#1E40AF] border-blue-200"
                            : d.status === "TERKIRIM"
                            ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {d.status === "DIKONFIRMASI" && <CheckCircle2 className="w-3 h-3" />}
                        {d.status}
                      </span>
                    </td>
                    {canManageDist && (
                      <td className="py-2.5 px-5 text-right space-x-2">
                        {d.status === "MENUNGGU" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "TERKIRIM")}
                            className="px-2.5 py-1 rounded-[6px] border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>Kirim</span>
                          </button>
                        )}
                        {d.status !== "DIKONFIRMASI" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "DIKONFIRMASI")}
                            className="px-2.5 py-1 rounded-[6px] bg-[#1D4ED8] text-white text-[11px] font-semibold hover:bg-[#1E40AF]"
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
        <div className="print-only-area bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-8 space-y-6">
          <div className="border-b-2 border-[#1E40AF] pb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-[8px] bg-[#1E40AF] text-white flex items-center justify-center font-bold text-base">
                SY
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1E40AF] uppercase">
                  Syafana Islamic School — Secondary BSD
                </h2>
                <p className="text-xs text-slate-600">
                  Jl. BSD Boulevard Utara, Tangerang Selatan
                </p>
              </div>
            </div>
            <div className="text-right text-xs font-mono-code">
              <div className="font-bold text-[#0F172A]">
                {currentYear?.label ?? "TA 2026/2027"}
              </div>
              <div className="text-slate-500">
                {currentYear?.version ?? "v1.0"} •{" "}
                {currentYear ? CALENDAR_STATUS_LABELS[currentYear.status] : "DRAFT"}
              </div>
            </div>
          </div>

          <div className="text-center">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A]">
              Kalender Akademik Terpadu {currentYear?.code ?? "2026/2027"}
            </h3>
          </div>

          <table className="w-full text-left border-collapse text-xs border border-slate-300">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-300">
                <th className="py-2 px-3 border-r border-slate-300">Tanggal</th>
                <th className="py-2 px-3 border-r border-slate-300">Agenda</th>
                <th className="py-2 px-3 border-r border-slate-300">Kurikulum</th>
                <th className="py-2 px-3 border-r border-slate-300">Jenjang</th>
                <th className="py-2 px-3">Kampus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-1.5 px-3 border-r border-slate-200 font-mono-code whitespace-nowrap">
                    {new Date(ev.startDate).toISOString().slice(0, 10)}
                  </td>
                  <td className="py-1.5 px-3 border-r border-slate-200 font-medium text-[#0F172A]">
                    {ev.title}
                  </td>
                  <td className="py-1.5 px-3 border-r border-slate-200">
                    {CURRICULUM_META[ev.curriculum].shortLabel}
                  </td>
                  <td className="py-1.5 px-3 border-r border-slate-200">
                    {GRADE_LABELS[ev.grade]}
                  </td>
                  <td className="py-1.5 px-3">{ev.campus}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pt-8 grid grid-cols-2 gap-8 text-xs text-center">
            <div className="space-y-16">
              <div>
                <p className="text-slate-600">Mengetahui,</p>
                <p className="font-bold text-[#0F172A]">Principal Secondary BSD</p>
              </div>
              <div className="border-t border-slate-900 pt-1.5 max-w-[220px] mx-auto">
                <p className="font-semibold">H. Ahmad Fauzi, M.Pd</p>
              </div>
            </div>

            <div className="space-y-16">
              <div>
                <p className="text-slate-600">Mengesahkan,</p>
                <p className="font-bold text-[#0F172A]">Ketua Yayasan Syafana</p>
              </div>
              <div className="border-t border-slate-900 pt-1.5 max-w-[220px] mx-auto">
                <p className="font-semibold">Dr. H. Nanang Firdaus, M.A</p>
              </div>
            </div>
          </div>
        </div>

        {/* Archives */}
        <div className="no-print bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 space-y-3">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Archive className="w-4 h-4 text-[#1D4ED8]" />
            <span>Arsip</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {archives.map((arc) => (
              <div
                key={arc.id}
                className="p-3.5 rounded-[8px] border border-slate-200 bg-[#F8FAFC] flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-[#0F172A] font-mono-code">
                    {arc.label} ({arc.version})
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {arc._count.events} Agenda
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E40AF] border border-blue-200 text-[11px] font-semibold">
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
