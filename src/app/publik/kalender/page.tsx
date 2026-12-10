"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Globe,
  MapPin,
  Search,
  X,
} from "lucide-react";
import {
  CURRICULUM_META,
  formatHumanLabel,
  formatNaturalDate,
  sanitizeHumanText,
} from "@/lib/constants";
import { downloadEventIcs } from "@/lib/ics";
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

const UNIT_PIC_MAP: Record<Curriculum, string> = {
  NASIONAL: "Tim Kurikulum Nasional — Secondary BSD",
  CAMBRIDGE: "Tim Cambridge Assessment — Secondary BSD",
  AL_AZHAR: "Tim Ma'had Al-Azhar & Tahfidz — Secondary BSD",
};

function formatDayAndDate(dateStr: string): string {
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function formatTimeRange(startStr: string, endStr: string): string {
  const s = new Date(startStr);
  const e = new Date(endStr);
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    })
      .format(d)
      .replace(":", ".");
  return `${fmt(s)} – ${fmt(e)} WIB`;
}

export default function PublicCalendarPage() {
  const [academicYear, setAcademicYear] = useState<ApprovedYear | null>(null);
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [curriculum, setCurriculum] = useState<string>("");
  const [grade, setGrade] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<PublicEvent | null>(null);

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
    <div className="min-h-screen bg-[#F4F8FB] text-[#0F172A]">
      {/* Pure White Header with Syafana Blue & Sky Blue Accent */}
      <header className="bg-[#FFFFFF] border-b-2 border-[#0072BC]">
        <div className="h-1 bg-[#38A3E2]" />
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

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#004A87]">
                Kalender Akademik Resmi
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87] text-[0.8125rem] font-bold">
                <Globe className="w-3.5 h-3.5 text-[#0072BC]" />
                <span>Portal Publik</span>
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="btn-bouncy min-h-[44px] inline-flex items-center gap-2 px-5 rounded-[8px] border border-[#0072BC] text-[#0072BC] hover:bg-[#0072BC] hover:text-white text-sm font-bold self-start lg:self-auto shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
        {academicYear && (
          <div className="animate-bouncy-in bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#0072BC] shrink-0" />
              <span className="font-editorial text-lg md:text-xl font-semibold text-[#004A87]">
                {academicYear.label}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87] text-[0.8125rem] font-bold">
                Disetujui Yayasan
              </span>
            </div>
            <span className="text-sm font-bold text-[#334155]">{events.length} Agenda</span>
          </div>
        )}

        {/* Filters */}
        <div className="animate-bouncy-in bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6E7781] absolute left-3.5 top-3.5" />
            <input
              type="text"
              aria-label="Cari agenda resmi"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari agenda..."
              className="w-full min-h-[44px] pl-10 pr-3 text-sm border border-slate-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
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

        {/* Interactive Clickable Events */}
        <div className="space-y-3">
          {loading ? (
            <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-12 text-center text-base text-[#334155]">
              Memuat jadwal...
            </div>
          ) : events.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-slate-300/80 rounded-[10px] p-12 text-center text-base text-[#334155]">
              Belum ada agenda resmi terdaftar.
            </div>
          ) : (
            events.map((ev, idx) => {
              const curr = CURRICULUM_META[ev.curriculum];
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEvent(ev)}
                  style={{ animationDelay: `${Math.min(idx * 65, 450)}ms` }}
                  className="animate-bouncy-in card-bouncy w-full text-left bg-[#FFFFFF] border border-slate-300/80 hover:border-[#0072BC] hover:shadow-sm rounded-[10px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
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
                      <span className="text-sm font-medium text-[#334155]">
                        {formatHumanLabel(ev.campus)}
                      </span>
                    </div>
                    <h3 className="font-editorial text-lg md:text-xl font-semibold text-[#0F172A]">
                      {sanitizeHumanText(ev.title)}
                    </h3>
                  </div>

                  <div className="inline-flex items-center gap-2 text-sm font-bold text-[#004A87] shrink-0 bg-[#E0F2FE] px-4 py-2 rounded-full border border-[#38A3E2]">
                    <Calendar className="w-4 h-4 text-[#0072BC]" />
                    <span>{formatNaturalDate(ev.startDate)}</span>
                    <ChevronRight className="w-4 h-4 text-[#0072BC]" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </main>

      {/* Bouncy Modal Detail Agenda */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="animate-bouncy-pop w-full max-w-xl bg-[#FFFFFF] border border-slate-300 rounded-[12px] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-[#F4F8FB]">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-bold rounded-full ${
                      CURRICULUM_META[selectedEvent.curriculum].badgeClass
                    }`}
                  >
                    {CURRICULUM_META[selectedEvent.curriculum].shortLabel}
                  </span>
                  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white border border-slate-300 text-[#0F172A]">
                    {formatHumanLabel(selectedEvent.grade)}
                  </span>
                  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-[#E0F2FE] text-[#004A87]">
                    {formatHumanLabel(selectedEvent.campus)}
                  </span>
                </div>
                <h2 className="font-editorial text-2xl font-bold text-[#004A87] leading-snug">
                  {sanitizeHumanText(selectedEvent.title)}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Tutup detail agenda"
                onClick={() => setSelectedEvent(null)}
                className="btn-bouncy min-w-[44px] min-h-[44px] rounded-[8px] border border-slate-300 bg-white hover:bg-slate-50 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5 text-[#0F172A]" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-base">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004A87]">
                    <Calendar className="w-4 h-4 text-[#0072BC]" />
                    <span>Tanggal & Hari</span>
                  </div>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {formatDayAndDate(selectedEvent.startDate)}
                  </p>
                </div>

                <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004A87]">
                    <Clock className="w-4 h-4 text-[#0072BC]" />
                    <span>Waktu Pelaksanaan</span>
                  </div>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {formatTimeRange(selectedEvent.startDate, selectedEvent.endDate)}
                  </p>
                </div>

                <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004A87]">
                    <MapPin className="w-4 h-4 text-[#0072BC]" />
                    <span>Cabang / Lokasi</span>
                  </div>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {formatHumanLabel(selectedEvent.campus)}
                  </p>
                </div>

                <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004A87]">
                    <Building2 className="w-4 h-4 text-[#0072BC]" />
                    <span>Unit Penanggung Jawab</span>
                  </div>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {UNIT_PIC_MAP[selectedEvent.curriculum]}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[8px] bg-[#F4F8FB] border border-slate-200 space-y-1">
                <div className="text-sm font-bold text-[#004A87]">Deskripsi Kegiatan</div>
                <p className="text-base text-[#0F172A] leading-relaxed">
                  {sanitizeHumanText(selectedEvent.description) ||
                    "Kegiatan resmi terdaftar pada Kalender Akademik Syafana Islamic School."}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-[#F4F8FB] flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => downloadEventIcs(selectedEvent)}
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Pengingat (.ics)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] border border-slate-300 bg-white hover:bg-slate-50 text-[#0F172A] text-sm font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
