"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Globe, Search } from "lucide-react";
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Corporate Academic Blue Institutional Header */}
      <header className="bg-[#1E40AF] text-white border-b border-blue-900">
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[8px] bg-white/15 border border-white/25 text-white flex items-center justify-center font-bold text-sm shrink-0">
              SY
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-white">
                  Syafana Islamic School • Secondary-BSD
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-semibold">
                  <Globe className="w-3 h-3" />
                  <span>Publik</span>
                </span>
              </div>
              <p className="text-xs text-blue-100">Kalender Akademik Resmi</p>
            </div>
          </div>

          <Link
            href="/kalender"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-[#1E40AF] text-xs font-semibold hover:bg-[#EFF6FF] transition-colors self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Portal Internal</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 lg:p-6 space-y-5">
        {academicYear && (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#1D4ED8] shrink-0" />
              <span className="text-xs font-bold text-[#0F172A] font-mono-code">
                {academicYear.label} • {academicYear.version} • Disahkan
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-500 font-mono-code">
              {events.length} Agenda
            </span>
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              aria-label="Cari agenda resmi"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari agenda..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <select
            aria-label="Filter Kurikulum"
            value={curriculum}
            onChange={(e) => setCurriculum(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF]"
          >
            <option value="">Semua Kurikulum</option>
            <option value="NASIONAL">Nasional</option>
            <option value="CAMBRIDGE">Cambridge</option>
            <option value="AL_AZHAR">Al-Azhar</option>
          </select>

          <select
            aria-label="Filter Jenjang"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="h-9 px-3 text-xs border border-slate-200 rounded-[8px] bg-[#FFFFFF]"
          >
            <option value="">Semua Jenjang</option>
            <option value="GRADE_7">Grade 7</option>
            <option value="GRADE_8">Grade 8</option>
            <option value="GRADE_9">Grade 9</option>
          </select>
        </div>

        {/* Events */}
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-slate-500">Memuat...</div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">Tidak ada agenda.</div>
          ) : (
            <div className="divide-y divide-slate-200">
              {events.map((ev) => {
                const curr = CURRICULUM_META[ev.curriculum];
                return (
                  <div
                    key={ev.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${curr.badgeClass}`}
                        >
                          {curr.shortLabel}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-slate-100 text-slate-700">
                          {GRADE_LABELS[ev.grade]}
                        </span>
                        <span className="text-[11px] text-slate-500">{ev.campus}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0F172A]">{ev.title}</h3>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] font-mono-code shrink-0 bg-[#EFF6FF] px-3 py-1 rounded-full border border-blue-200">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {new Date(ev.startDate).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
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
