"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Archive, CheckCircle2, Printer, Send } from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  CURRICULUM_META,
  formatHumanLabel,
  formatNaturalDate,
  sanitizeHumanText,
} from "@/lib/constants";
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
  status: string;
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
    status: string;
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
      <div className="space-y-6">
        <div className="no-print bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#004A87]">
            Publikasi & Arsip
          </h1>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen Resmi</span>
          </button>
        </div>

        {/* 6 Unit Distribution Table */}
        <div className="no-print bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-300/80 flex items-center justify-between">
            <h2 className="font-editorial text-xl font-bold text-[#004A87]">
              Distribusi Unit Kerja
            </h2>
            <span className="text-sm font-semibold text-[#334155]">
              {distributions.filter((d) => d.status === "DIKONFIRMASI").length} /{" "}
              {distributions.length} Unit
            </span>
          </div>

          {/* Mobile Stacked Cards (< 768px) */}
          <div className="md:hidden divide-y divide-slate-200">
            {distributions.map((d, idx) => (
              <div
                key={d.id}
                style={{ animationDelay: `${idx * 55}ms` }}
                className="animate-bouncy-in p-4 space-y-2.5"
              >
                <div className="font-bold text-base text-[#0F172A]">
                  {sanitizeHumanText(d.unitName)}
                </div>
                <div className="text-sm text-[#334155]">Penanggung Jawab: {d.picName}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                      d.status === "DIKONFIRMASI"
                        ? "bg-[#0072BC] text-white"
                        : d.status === "TERKIRIM"
                        ? "bg-[#0284C7] text-white"
                        : "bg-slate-200 text-[#0F172A]"
                    }`}
                  >
                    {d.status === "DIKONFIRMASI" && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {formatHumanLabel(d.status)}
                  </span>

                  {canManageDist && d.status !== "DIKONFIRMASI" && (
                    <button
                      type="button"
                      onClick={() => updateDistStatus(d.id, "DIKONFIRMASI")}
                      className="btn-bouncy min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] text-white text-sm font-semibold hover:bg-[#005A96]"
                    >
                      Konfirmasi
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F4F8FB] border-b border-slate-300/80 text-[#334155] font-bold">
                  <th className="py-3.5 px-4">Unit</th>
                  <th className="py-3.5 px-4">Penanggung Jawab</th>
                  <th className="py-3.5 px-4">Status</th>
                  {canManageDist && <th className="py-3.5 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F4F8FB]">
                    <td className="py-3.5 px-4 font-bold text-[#0F172A]">
                      {sanitizeHumanText(d.unitName)}
                    </td>
                    <td className="py-3.5 px-4 text-[#334155]">{d.picName}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                          d.status === "DIKONFIRMASI"
                            ? "bg-[#0072BC] text-white"
                            : d.status === "TERKIRIM"
                            ? "bg-[#0284C7] text-white"
                            : "bg-slate-200 text-[#0F172A]"
                        }`}
                      >
                        {d.status === "DIKONFIRMASI" && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {formatHumanLabel(d.status)}
                      </span>
                    </td>
                    {canManageDist && (
                      <td className="py-3.5 px-4 text-right space-x-2">
                        {d.status === "MENUNGGU" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "TERKIRIM")}
                            className="btn-bouncy min-h-[44px] px-3.5 rounded-[8px] border border-slate-300 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 inline-flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Kirim</span>
                          </button>
                        )}
                        {d.status !== "DIKONFIRMASI" && (
                          <button
                            type="button"
                            onClick={() => updateDistStatus(d.id, "DIKONFIRMASI")}
                            className="btn-bouncy min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] text-white text-sm font-semibold hover:bg-[#005A96]"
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
        <div className="print-only-area bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-8 space-y-6">
          <div className="border-b-2 border-[#0072BC] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Image
                src="/images/syafana-logo.jpeg"
                alt="Logo Syafana Islamic School"
                width={48}
                height={48}
                className="w-12 h-12 rounded-[8px] object-cover border border-slate-300/80 shrink-0"
              />
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#004A87] uppercase">
                  Syafana Islamic School — Secondary BSD
                </h2>
                <p className="text-sm text-[#334155]">
                  Jl. BSD Boulevard Utara, Tangerang Selatan
                </p>
              </div>
            </div>
            <div className="sm:text-right text-sm">
              <div className="font-bold text-[#0F172A]">
                {currentYear?.label ?? "Tahun Ajaran 2026/2027"}
              </div>
              <div className="text-[#334155]">
                {currentYear ? formatHumanLabel(currentYear.status) : "Draf Admin"}
              </div>
            </div>
          </div>

          <div className="text-center">
            <h3 className="font-editorial text-lg font-bold uppercase tracking-wider text-[#0F172A]">
              Kalender Akademik Terpadu {currentYear?.code ?? "2026/2027"}
            </h3>
          </div>

          <table className="w-full text-left border-collapse text-sm border border-slate-300">
            <thead>
              <tr className="bg-[#F4F8FB] border-b border-slate-300 font-bold text-[#0F172A]">
                <th className="py-3 px-4 border-r border-slate-300">Tanggal</th>
                <th className="py-3 px-4 border-r border-slate-300">Agenda</th>
                <th className="py-3 px-4 border-r border-slate-300">Kurikulum</th>
                <th className="py-3 px-4 border-r border-slate-300">Jenjang</th>
                <th className="py-3 px-4">Lokasi / Cabang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2.5 px-4 border-r border-slate-200 whitespace-nowrap">
                    {formatNaturalDate(ev.startDate)}
                  </td>
                  <td className="py-2.5 px-4 border-r border-slate-200 font-semibold text-[#0F172A]">
                    {sanitizeHumanText(ev.title)}
                  </td>
                  <td className="py-2.5 px-4 border-r border-slate-200">
                    {CURRICULUM_META[ev.curriculum].shortLabel}
                  </td>
                  <td className="py-2.5 px-4 border-r border-slate-200">
                    {formatHumanLabel(ev.grade)}
                  </td>
                  <td className="py-2.5 px-4">{formatHumanLabel(ev.campus)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pt-8 grid grid-cols-2 gap-8 text-sm text-center">
            <div className="space-y-16">
              <div>
                <p className="text-[#334155]">Mengetahui,</p>
                <p className="font-bold text-[#0F172A]">Kepala Sekolah</p>
              </div>
              <div className="border-t border-slate-900 pt-2 max-w-[240px] mx-auto">
                <p className="font-bold">H. Ahmad Fauzi, M.Pd</p>
              </div>
            </div>

            <div className="space-y-16">
              <div>
                <p className="text-[#334155]">Mengesahkan,</p>
                <p className="font-bold text-[#0F172A]">Ketua Yayasan Syafana</p>
              </div>
              <div className="border-t border-slate-900 pt-2 max-w-[240px] mx-auto">
                <p className="font-bold">Dr. H. Nanang Firdaus, M.A</p>
              </div>
            </div>
          </div>
        </div>

        {/* Archives */}
        <div className="no-print bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-6 space-y-4">
          <div className="inline-flex items-center gap-2 font-editorial text-xl font-bold text-[#004A87]">
            <Archive className="w-5 h-5" />
            <span>Arsip Tahun Ajaran</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {archives.map((arc, idx) => (
              <div
                key={arc.id}
                style={{ animationDelay: `${idx * 75}ms` }}
                className="animate-bouncy-in card-bouncy p-4 rounded-[8px] border border-slate-300/80 bg-[#F4F8FB] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-editorial text-base font-bold text-[#0F172A]">
                    {arc.label}
                  </p>
                  <p className="text-sm text-[#334155] mt-0.5">{arc._count.events} Agenda</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#0072BC] text-white text-xs font-bold">
                  {formatHumanLabel(arc.status)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
