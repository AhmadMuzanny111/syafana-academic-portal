"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Globe, Search, ShieldCheck } from "lucide-react";
import { CURRICULUM_META, GRADE_LABELS } from "@/lib/constants";
import { Curriculum, GradeLevel } from "@prisma/client";

interface PublicEvent {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  curriculum: Curriculum;
  grade: GradeLevel;
  campus: string;
  category: string;
}

interface ApprovedYear {
  id: string;
  code: string;
  label: string;
  version: string;
  approvedBy: string | null;
  lockedAt: string | null;
}

export default function PublicCalendarPage() {
  const [academicYear, setAcademicYear] = useState<ApprovedYear | null>(null);
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [curriculum, setCurriculum] = useState<string>("");
  const [grade, setGrade] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (curriculum) params.set("curriculum", curriculum);
    if (grade) params.set("grade", grade);
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/public/calendar?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setAcademicYear(data.academicYear ?? null);
        setEvents(data.events ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [curriculum, grade, search]);

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-slate-900">
      {/* Authoritative Institutional Header */}
      <header className="bg-[#064E3B] text-white border-b border-emerald-900">
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-[10px] bg-white/10 border border-white/20 text-white flex items-center justify-center font-bold text-lg shrink-0">
              SY
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                  Syafana Islamic School • Secondary-BSD
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-[10px] font-semibold text-emerald-100">
                  <Globe className="w-3 h-3" />
                  Portal Publik Resmi
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Kalender Akademik Resmi Terintegrasi
              </h1>
              <p className="text-xs text-emerald-100/85">
                Jadwal resmi berstatus APPROVED lintas Kurikulum Nasional, Cambridge Assessment, dan
                Ma&apos;had Al-Azhar.
              </p>
            </div>
          </div>

          <Link
            href="/kalender"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#064E3B] text-xs font-semibold hover:bg-emerald-50 transition-colors shrink-0 self-start md:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Workspace Internal</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
        {academicYear && (
          <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-emerald-50 text-[#0F5132] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900 font-mono-code">
                    {academicYear.label} • Versi {academicYear.version}
                  </p>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200 text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    APPROVED
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Disahkan oleh: {academicYear.approvedBy ?? "Ketua Yayasan Syafana"}
                </p>
              </div>
            </div>
            <div className="text-xs font-semibold text-slate-600 font-mono-code">
              {events.length} agenda resmi
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari agenda atau kegiatan..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
            />
          </div>

          <select
            value={curriculum}
            onChange={(e) => setCurriculum(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF] focus:outline-none focus:border-[#0F5132]"
          >
            <option value="">Semua Kurikulum (Nasional, Cambridge, Al-Azhar)</option>
            <option value="NASIONAL">Kurikulum Nasional</option>
            <option value="CAMBRIDGE">Cambridge Assessment</option>
            <option value="AL_AZHAR">Al-Azhar & Tahfidz</option>
          </select>

          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF] focus:outline-none focus:border-[#0F5132]"
          >
            <option value="">Semua Jenjang (Grade 7–9)</option>
            <option value="GRADE_7">Grade 7 (+ Agenda Umum)</option>
            <option value="GRADE_8">Grade 8 (+ Agenda Umum)</option>
            <option value="GRADE_9">Grade 9 (+ Agenda Umum)</option>
          </select>
        </div>

        {/* Events List */}
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          {loading ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Memuat jadwal resmi Syafana...
            </div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Belum ada agenda resmi berstatus APPROVED yang cocok dengan filter Anda.
            </div>
          ) : (
            <div className="divide-y divide-slate-200/80">
              {events.map((ev) => {
                const curr = CURRICULUM_META[ev.curriculum];
                return (
                  <div
                    key={ev.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${curr.badgeClass}`}
                        >
                          {curr.shortLabel}
                        </span>
                        <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-700">
                          {GRADE_LABELS[ev.grade]}
                        </span>
                        <span className="text-[11px] text-slate-500">{ev.campus}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{ev.title}</h3>
                      {ev.description && (
                        <p className="text-xs text-slate-600">{ev.description}</p>
                      )}
                    </div>

                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F5132] font-mono-code shrink-0 bg-emerald-50/70 px-3 py-1.5 rounded-full border border-emerald-200/60">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {new Date(ev.startDate).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                        {ev.startDate.slice(0, 10) !== ev.endDate.slice(0, 10) &&
                          ` – ${new Date(ev.endDate).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
