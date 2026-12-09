"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Globe, Search, ArrowLeft } from "lucide-react";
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Public Header */}
      <header className="bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 lg:px-8 py-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[6px] bg-[#1F567D] text-white flex items-center justify-center font-bold text-sm">
              SY
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-[#0F172A]">
                  Portal Kalender Akademik Resmi — Syafana Secondary-BSD
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                  <Globe className="w-3 h-3" />
                  Publik Read-Only
                </span>
              </div>
              <p className="text-xs text-[#64748B]">
                Jadwal resmi berstatus APPROVED lintas Kurikulum Nasional, Cambridge, dan Al-Azhar.
              </p>
            </div>
          </div>

          <Link
            href="/kalender"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Masuk Workspace Internal</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 lg:p-8 space-y-5">
        {academicYear && (
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#0F172A] tabular-nums">
                  {academicYear.label} • Versi {academicYear.version} (Status: APPROVED)
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Disahkan oleh: {academicYear.approvedBy ?? "Ketua Yayasan Syafana"}
                </p>
              </div>
            </div>
            <div className="text-[11px] text-[#64748B] tabular-nums">
              {events.length} agenda resmi ditampilkan
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari agenda atau kegiatan..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-[#CBD5E1] rounded-[6px] focus:outline-none focus:border-[#1F567D]"
            />
          </div>

          <select
            value={curriculum}
            onChange={(e) => setCurriculum(e.target.value)}
            className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] bg-[#FFFFFF] focus:outline-none focus:border-[#1F567D]"
          >
            <option value="">Semua Kurikulum (Nasional, Cambridge, Al-Azhar)</option>
            <option value="NASIONAL">Kurikulum Nasional</option>
            <option value="CAMBRIDGE">Cambridge Assessment</option>
            <option value="AL_AZHAR">Al-Azhar & Tahfidz</option>
          </select>

          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-[6px] bg-[#FFFFFF] focus:outline-none focus:border-[#1F567D]"
          >
            <option value="">Semua Jenjang (Grade 7–9)</option>
            <option value="GRADE_7">Grade 7 (+ Agenda Umum)</option>
            <option value="GRADE_8">Grade 8 (+ Agenda Umum)</option>
            <option value="GRADE_9">Grade 9 (+ Agenda Umum)</option>
          </select>
        </div>

        {/* Table / List */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-[8px] overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Memuat jadwal resmi Syafana...
            </div>
          ) : events.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Belum ada agenda resmi berstatus APPROVED yang cocok dengan filter Anda.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {events.map((ev) => {
                const curr = CURRICULUM_META[ev.curriculum];
                return (
                  <div
                    key={ev.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC]"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold rounded-[4px] border ${curr.badgeClass}`}
                        >
                          {curr.shortLabel}
                        </span>
                        <span className="px-2 py-0.5 text-[11px] font-medium rounded-[4px] bg-[#F1F5F9] text-[#334155]">
                          {GRADE_LABELS[ev.grade]}
                        </span>
                        <span className="text-[11px] text-[#64748B]">{ev.campus}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">{ev.title}</h3>
                      {ev.description && (
                        <p className="text-xs text-[#64748B]">{ev.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs font-medium text-[#1F567D] tabular-nums shrink-0">
                      <Calendar className="w-4 h-4" />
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
