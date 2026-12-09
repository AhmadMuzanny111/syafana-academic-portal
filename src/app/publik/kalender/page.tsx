"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Calendar, CheckCircle2, Globe, Search } from "lucide-react";
import { CURRICULUM_META, formatHumanLabel, formatNaturalDate } from "@/lib/constants";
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
    <div className="min-h-screen bg-[#FAF9F6] text-[#0F172A]">
      {/* Clean Light Editorial Header */}
      <header className="bg-gradient-to-r from-white via-[#F8FAFC] to-[#EFF6FF] border-b-2 border-[#163A63]">
        <div className="h-1 bg-[#D97724]" />
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
            <div className="py-1 shrink-0">
              <Image
                src="/images/syafana-banner.jpeg"
                alt="Syafana Islamic School"
                width={588}
                height={150}
                className="h-14 md:h-16 w-auto object-contain"
              />
            </div>

            <div className="hidden md:block w-px h-12 bg-slate-300 shrink-0" />

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#163A63]">
                  Kalender Akademik Resmi
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D97724] text-white text-xs font-bold">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Portal Publik</span>
                </span>
              </div>
              <p className="text-sm font-medium text-[#334155] mt-1">
                Secondary-BSD • Tahun Ajaran 2026/2027
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-[8px] border border-[#163A63] text-[#163A63] hover:bg-[#163A63] hover:text-white text-sm font-bold transition self-start lg:self-auto shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
        {academicYear && (
          <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#163A63] shrink-0" />
              <span className="font-editorial text-lg font-bold text-[#0F172A]">
                {academicYear.label} • {academicYear.version} • Disetujui Yayasan
              </span>
            </div>
            <span className="text-sm font-bold text-[#334155]">{events.length} Agenda</span>
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#334155] absolute left-3.5 top-3.5" />
            <input
              type="text"
              aria-label="Cari agenda resmi"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari agenda..."
              className="w-full min-h-[44px] pl-10 pr-3 text-sm border border-slate-300 rounded-[8px] focus:outline-none focus:border-[#163A63]"
            />
          </div>

          <select
            aria-label="Filter Kurikulum"
            value={curriculum}
            onChange={(e) => setCurriculum(e.target.value)}
            className="min-h-[44px] px-3 text-sm font-medium border border-slate-300 rounded-[8px] bg-[#FFFFFF]"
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
            className="min-h-[44px] px-3 text-sm font-medium border border-slate-300 rounded-[8px] bg-[#FFFFFF]"
          >
            <option value="">Semua Jenjang</option>
            <option value="GRADE_7">Kelas 7</option>
            <option value="GRADE_8">Kelas 8</option>
            <option value="GRADE_9">Kelas 9</option>
          </select>
        </div>

        {/* Events */}
        <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-base text-[#334155]">Memuat jadwal...</div>
          ) : events.length === 0 ? (
            <div className="p-12 text-center text-base text-[#334155]">
              Belum ada agenda resmi terdaftar.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {events.map((ev) => {
                const curr = CURRICULUM_META[ev.curriculum];
                return (
                  <div
                    key={ev.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-3 py-1 text-xs font-bold rounded-full ${curr.badgeClass}`}
                        >
                          {curr.shortLabel}
                        </span>
                        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 text-[#0F172A]">
                          {formatHumanLabel(ev.grade)}
                        </span>
                        <span className="text-sm text-[#334155]">
                          {formatHumanLabel(ev.campus)}
                        </span>
                      </div>
                      <h3 className="font-editorial text-lg font-bold text-[#0F172A]">
                        {ev.title}
                      </h3>
                    </div>

                    <div className="inline-flex items-center gap-2 text-sm font-bold text-[#163A63] shrink-0 bg-[#FAF9F6] px-4 py-2 rounded-full border border-slate-300/80">
                      <Calendar className="w-4 h-4" />
                      <span>{formatNaturalDate(ev.startDate)}</span>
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
