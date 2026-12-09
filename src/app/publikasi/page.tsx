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
        {/* Header */}
        <div className="no-print bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#0F172A]">
              Publikasi, Distribusi 6 Unit & Arsip Kalender
            </h1>
            <p className="text-xs text-[#64748B] mt-0.5">
              Pantau konfirmasi unit kerja, cetak dokumen resmi berkop Syafana, dan akses arsip
              tahun ajaran sebelumnya.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-[6px] bg-[#1F567D] hover:bg-[#163E5B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen Resmi (PDF)</span>
          </button>
        </div>

        {/* 6 Unit Distribution Table */}
        <div className="no-print bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Status Distribusi ke 6 Unit Terkait
            </h2>
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {distributions.filter((d) => d.status === "DIKONFIRMASI").length} /{" "}
              {distributions.length} unit terkonfirmasi
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                  <th className="py-2.5 px-4 font-semibold">Unit Kerja</th>
                  <th className="py-2.5 px-4 font-semibold">PIC</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Catatan</th>
                  {canManageDist && <th className="py-2.5 px-4 font-semibold text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 font-medium text-[#0F172A]">{d.unitName}</td>
                    <td className="py-2.5 px-4 text-[#475569]">{d.picName}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[11px] font-semibold ${
                          d.status === "DIKONFIRMASI"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : d.status === "TERKIRIM"
                            ? "bg-[#2B7BB9]/10 text-[#2B7BB9] border border-[#2B7BB9]/25"
                            : "bg-[#F1F5F9] text-[#64748B]"
                        }`}
                      >
                        {d.status === "DIKONFIRMASI" && <CheckCircle2 className="w-3 h-3" />}
                        {d.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#64748B]">{d.notes ?? "-"}</td>
                    {canManageDist && (
                      <td className="py-2.5 px-4 text-right space-x-1.5">
                        {d.status === "MENUNGGU" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "TERKIRIM")}
                            className="px-2.5 py-1 rounded-[4px] border border-[#CBD5E1] text-[11px] font-medium hover:bg-[#F1F5F9] inline-flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>Kirim</span>
                          </button>
                        )}
                        {d.status !== "DIKONFIRMASI" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "DIKONFIRMASI")}
                            className="px-2.5 py-1 rounded-[4px] bg-[#1F567D] text-white text-[11px] font-medium hover:bg-[#163E5B]"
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
        <div className="print-only-area bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-8 space-y-6">
          {/* Kop Surat Resmi Syafana */}
          <div className="border-b-2 border-[#1F567D] pb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-[6px] bg-[#1F567D] text-white flex items-center justify-center font-bold text-lg">
                SY
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1F567D] uppercase tracking-wide">
                  Syafana Islamic School — Secondary BSD
                </h2>
                <p className="text-xs text-[#475569]">
                  Jl. BSD Boulevard Utara, Tangerang Selatan • Terintegrasi Sistem SPARK
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Kurikulum Nasional • Cambridge Assessment International • Ma&apos;had Al-Azhar
                </p>
              </div>
            </div>
            <div className="text-right text-xs tabular-nums">
              <div className="font-bold text-[#0F172A]">
                {currentYear?.label ?? "TA 2026/2027"}
              </div>
              <div className="text-[#64748B]">
                Dokumen Versi {currentYear?.version ?? "v1.0"} •{" "}
                {currentYear ? CALENDAR_STATUS_LABELS[currentYear.status] : "DRAFT"}
              </div>
            </div>
          </div>

          <div className="text-center">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A]">
              Lampiran Keputusan Kalender Akademik Terpadu {currentYear?.code ?? "2026/2027"}
            </h3>
          </div>

          <table className="w-full text-left border-collapse text-xs border border-[#CBD5E1]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#CBD5E1]">
                <th className="py-2 px-3 border-r border-[#CBD5E1]">Tanggal</th>
                <th className="py-2 px-3 border-r border-[#CBD5E1]">Agenda Akademik</th>
                <th className="py-2 px-3 border-r border-[#CBD5E1]">Kurikulum</th>
                <th className="py-2 px-3 border-r border-[#CBD5E1]">Jenjang</th>
                <th className="py-2 px-3">Kampus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1]">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-1.5 px-3 border-r border-[#CBD5E1] tabular-nums whitespace-nowrap">
                    {new Date(ev.startDate).toISOString().slice(0, 10)}
                  </td>
                  <td className="py-1.5 px-3 border-r border-[#CBD5E1] font-medium">
                    {ev.title}
                  </td>
                  <td className="py-1.5 px-3 border-r border-[#CBD5E1]">
                    {CURRICULUM_META[ev.curriculum].shortLabel}
                  </td>
                  <td className="py-1.5 px-3 border-r border-[#CBD5E1]">
                    {GRADE_LABELS[ev.grade]}
                  </td>
                  <td className="py-1.5 px-3">{ev.campus}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Signature Columns */}
          <div className="pt-8 grid grid-cols-2 gap-8 text-xs text-center">
            <div className="space-y-16">
              <div>
                <p className="text-[#475569]">Mengetahui,</p>
                <p className="font-bold text-[#0F172A]">Principal Secondary BSD</p>
              </div>
              <div className="border-t border-[#0F172A] pt-1.5 max-w-[220px] mx-auto">
                <p className="font-semibold">H. Ahmad Fauzi, M.Pd</p>
              </div>
            </div>

            <div className="space-y-16">
              <div>
                <p className="text-[#475569]">Mengesahkan,</p>
                <p className="font-bold text-[#0F172A]">Ketua Yayasan Syafana</p>
              </div>
              <div className="border-t border-[#0F172A] pt-1.5 max-w-[220px] mx-auto">
                <p className="font-semibold">Dr. H. Nanang Firdaus, M.A</p>
              </div>
            </div>
          </div>
        </div>

        {/* Archives */}
        <div className="no-print bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Archive className="w-4 h-4 text-[#1F567D]" />
            <span>Arsip Tahun Ajaran Sebelumnya</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {archives.map((arc) => (
              <div
                key={arc.id}
                className="p-3.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-[#0F172A] tabular-nums">
                    {arc.label} ({arc.version})
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {arc._count.events} agenda • {arc.approvedBy ?? "Disahkan Yayasan"}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-[4px] bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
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
