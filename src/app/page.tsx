"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Lock,
  MapPin,
  Plus,
  Users,
  X,
} from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  CURRICULUM_META,
  formatHumanLabel,
  formatNaturalDate,
  RAPOR_STAGE_ORDER,
  sanitizeHumanText,
} from "@/lib/constants";
import { downloadEventIcs } from "@/lib/ics";
import { Curriculum, GradeLevel, RaporStatus } from "@prisma/client";

interface PreviewEvent {
  id: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  curriculum: Curriculum;
  grade?: GradeLevel;
  campus: string;
}

interface PreviewRapor {
  id: string;
  status: RaporStatus;
  student: {
    name: string;
    className: string;
  };
}

const UNIT_PIC_MAP: Record<Curriculum, string> = {
  NASIONAL: "Tim Kurikulum Nasional — Secondary BSD",
  CAMBRIDGE: "Tim Cambridge Assessment — Secondary BSD",
  AL_AZHAR: "Tim Ma'had Al-Azhar & Tahfidz — Secondary BSD",
};

export default function DashboardOverviewPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [pendingApprovalCount, setPendingApprovalCount] = useState<number>(0);
  const [events, setEvents] = useState<PreviewEvent[]>([]);
  const [academicYearLabel, setAcademicYearLabel] = useState<string | null>(null);
  const [academicYearStatus, setAcademicYearStatus] = useState<string | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [conflictCount, setConflictCount] = useState(0);
  const [raporList, setRaporList] = useState<PreviewRapor[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<PreviewEvent | null>(null);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      fetch("/api/public/calendar")
        .then((r) => (r.ok ? r.json() : null))
        .then((pub) => {
          if (!active) return;
          setEvents(pub?.events ?? []);
          setAcademicYearLabel(pub?.academicYear?.label ?? null);
          setConflictCount(0);
          setRaporList([]);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setDataLoaded(true);
        });
      return () => {
        active = false;
      };
    }

    Promise.all([
      fetch("/api/calendar/events").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/rapor").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([cal, rap]) => {
        if (!active) return;
        setEvents(cal?.events ?? []);
        setAcademicYearLabel(cal?.academicYear?.label ?? null);
        setAcademicYearStatus(cal?.academicYear?.status ?? null);
        setConflictCount(cal?.conflicts?.length ?? 0);
        setRaporList(rap?.reportCards ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setDataLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [actor?.role, isAuthenticated]);

  const classProgress = useMemo(() => {
    const map = new Map<
      string,
      { className: string; total: number; published: number; statuses: RaporStatus[] }
    >();
    for (const r of raporList) {
      const existing = map.get(r.student.className) ?? {
        className: r.student.className,
        total: 0,
        published: 0,
        statuses: [],
      };
      existing.total += 1;
      if (r.status === "DITERBITKAN_ORTU") existing.published += 1;
      existing.statuses.push(r.status);
      map.set(r.student.className, existing);
    }

    return Array.from(map.values()).map((c) => {
      const avgStage =
        c.statuses.reduce((acc, s) => acc + (RAPOR_STAGE_ORDER.indexOf(s) + 1), 0) /
        c.statuses.length;
      const pct = Math.round((avgStage / RAPOR_STAGE_ORDER.length) * 100);
      const latestStatus = c.statuses[0];
      return {
        ...c,
        pct,
        summaryText:
          c.published === c.total
            ? `${c.published} dari ${c.total} diterbitkan`
            : `${formatHumanLabel(latestStatus)}`,
      };
    });
  }, [raporList]);

  const upcomingEvents = useMemo(() => {
    return [...events]
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 5);
  }, [events]);

  const isStaff = isAuthenticated && actor !== null && actor.role !== "ORANG_TUA";

  return (
    <AppShell
      onActorChange={setActor}
      onAuthChange={setIsAuthenticated}
      onPendingChange={setPendingApprovalCount}
    >
      {!isAuthenticated ? (
        /* ================= PUBLIC VIEW (Open Editorial & Un-boxed Layout) ================= */
        <div className="space-y-14 sm:space-y-16 py-2 sm:py-4">
          {/* Open Asymmetric Editorial Hero */}
          <section className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
            <div className="lg:col-span-7 space-y-6 min-w-0">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#0072BC]">
                Syafana Islamic School • Secondary BSD
                {academicYearLabel ? ` — ${academicYearLabel}` : ""}
              </div>

              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[3.15rem] font-bold leading-[1.12] text-[#0B2545] tracking-tight">
                Portal Akademik Terpadu Secondary BSD
              </h1>

              <p className="text-base sm:text-[1.1rem] text-[#475569] leading-[1.7] max-w-xl">
                Akses resmi kalender akademik sekolah, penyelarasan kurikulum Nasional, Cambridge,
                dan Al-Azhar, serta distribusi rapor hasil belajar siswa.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/publik/kalender"
                  className="min-h-[46px] px-6 rounded-[6px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center gap-2.5 transition-colors"
                >
                  <span>Lihat Kalender Resmi</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="min-h-[46px] px-5 rounded-[6px] border border-stone-300 bg-white/70 hover:bg-white text-[#0B2545] text-sm font-semibold inline-flex items-center transition-colors"
                >
                  Masuk Portal
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full rounded-[8px] overflow-hidden shadow-md ring-1 ring-black/5">
                <Image
                  src="/images/syafana-campus.jpg"
                  alt="Gedung Syafana Islamic School Secondary BSD"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                  priority
                />
              </div>
              <p className="text-xs text-[#64748B] mt-2.5">
                Kampus Secondary BSD — Jl. Lengkong Kyai, Pagedangan, Tangerang
              </p>
            </div>
          </section>

          {/* Tiga Pilar Kurikulum — Open Typographic Grid */}
          <section className="border-t border-stone-300/90 pt-10 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#0072BC]">
                  Fondasi Pendidikan
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0B2545] mt-1">
                  Tiga Pilar Kurikulum Terintegrasi
                </h2>
              </div>
              <p className="text-sm text-[#64748B]">
                Penyelarasan program Kelas 7 hingga Kelas 9
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
              <div className="space-y-2.5">
                <div className="font-editorial text-2xl font-bold text-[#0072BC]/60 tabular-nums">
                  01
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#0B2545]">
                  Kurikulum Nasional
                </h3>
                <p className="text-sm text-[#475569] leading-[1.7]">
                  Standar kompetensi nasional terpadu dengan asesmen sumatif, proyek penguatan profil
                  pelajar, dan pelaporan rapor berkala.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="font-editorial text-2xl font-bold text-[#0B2545]/45 tabular-nums">
                  02
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#0B2545]">
                  Cambridge International
                </h3>
                <p className="text-sm text-[#475569] leading-[1.7]">
                  Program Cambridge Lower Secondary untuk penguatan literasi sains, matematika, dan
                  bahasa Inggris berstandar global.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="font-editorial text-2xl font-bold text-[#B45309]/60 tabular-nums">
                  03
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#0B2545]">
                  Ma&apos;had Al-Azhar &amp; Tahfidz
                </h3>
                <p className="text-sm text-[#475569] leading-[1.7]">
                  Pembinaan tahfidz Al-Qur&apos;an, bahasa Arab, dan dirasah Islamiyah menuju
                  kelulusan berkarakter Qur&apos;ani.
                </p>
              </div>
            </div>
          </section>

          {/* Open Editorial Split: Jadwal Akademik + Info Kampus */}
          <div className="border-t border-stone-300/90 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Agenda Akademik Resmi — Clean Horizontal Rows (7 cols) */}
            <div className="lg:col-span-7 space-y-5 min-w-0">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#0072BC]">
                    Jadwal Terpublikasi
                  </div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0B2545] mt-1">
                    Agenda Akademik Resmi
                  </h2>
                </div>
                <Link
                  href="/publik/kalender"
                  className="text-sm font-semibold text-[#0B2545] hover:text-[#0072BC] underline underline-offset-4 shrink-0"
                >
                  Semua agenda
                </Link>
              </div>

              {!dataLoaded ? (
                <div className="divide-y divide-stone-200 border-t border-b border-stone-200">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="py-5 flex items-center gap-6 animate-pulse">
                      <div className="h-4 w-28 bg-stone-200 rounded shrink-0" />
                      <div className="h-5 w-2/3 bg-stone-200 rounded" />
                    </div>
                  ))}
                </div>
              ) : upcomingEvents.length === 0 ? (
                <p className="text-base text-[#64748B] py-6 border-t border-stone-200">
                  Belum ada agenda resmi yang dipublikasikan.
                </p>
              ) : (
                <div className="divide-y divide-stone-200 border-t border-b border-stone-200">
                  {upcomingEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="group w-full text-left py-4 sm:py-5 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-6 hover:bg-white/60 px-2 -mx-2 rounded-[6px] transition-colors cursor-pointer"
                    >
                      <div className="sm:w-36 shrink-0 text-xs sm:text-sm font-semibold text-[#475569] tabular-nums">
                        {formatNaturalDate(ev.startDate)}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="font-editorial text-base sm:text-lg font-semibold text-[#141B24] group-hover:text-[#0072BC] transition-colors">
                          {sanitizeHumanText(ev.title)}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                          <span className="font-semibold text-[#0072BC]">
                            {CURRICULUM_META[ev.curriculum].shortLabel}
                          </span>
                          <span>•</span>
                          <span>{formatHumanLabel(ev.campus)}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Informasi Kampus & FAQ — Subtle Warm Inset (5 cols) */}
            <aside className="lg:col-span-5 bg-[#EFECE6] rounded-[8px] p-6 sm:p-8 space-y-7">
              <div className="space-y-4">
                <h3 className="font-editorial text-xl font-bold text-[#0B2545]">
                  Kampus Secondary BSD
                </h3>

                <dl className="space-y-3.5 text-sm">
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Alamat
                    </dt>
                    <dd className="text-[#141B24] mt-0.5 leading-relaxed">
                      Jl. Lengkong Kyai, Lengkong Kulon, Pagedangan, BSD City, Kab. Tangerang
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Jenjang &amp; Program
                    </dt>
                    <dd className="text-[#141B24] mt-0.5">
                      Lower Secondary (Kelas 7 – 9) • Nasional, Cambridge &amp; Al-Azhar
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Front Office
                    </dt>
                    <dd className="text-[#141B24] mt-0.5">
                      +62 819-3043-7474 • syafana.sch.id
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="border-t border-stone-300/80 pt-6 space-y-4">
                <h3 className="font-editorial text-lg font-bold text-[#0B2545]">
                  Pertanyaan Umum
                </h3>
                <div className="space-y-3.5 text-sm">
                  <div>
                    <div className="font-semibold text-[#141B24]">
                      Apakah agenda publik ini sudah resmi?
                    </div>
                    <p className="text-[#475569] mt-0.5 leading-relaxed">
                      Ya, seluruh kegiatan telah melewati verifikasi kurikulum dan pengesahan Yayasan
                      Syafana.
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#141B24]">
                      Bagaimana wali murid melihat rapor?
                    </div>
                    <p className="text-[#475569] mt-0.5 leading-relaxed">
                      Masuk menggunakan akun sekolah melalui tombol Masuk di kanan atas untuk
                      membuka rapor yang telah disahkan Kepala Sekolah.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        /* ================= INTERNAL VIEW (Workspace Staf, Guru & Wali Murid) ================= */
        <div className="space-y-6">
          {/* Institutional Workspace Header */}
          <div className="animate-bouncy-in relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#002F5D] via-[#004A87] to-[#0062A8] text-white p-6 sm:p-8 shadow-md">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold tracking-wide text-[#BAE6FD]">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  <span>
                    {actor ? formatHumanLabel(actor.role) : "Portal Internal"}
                    {academicYearLabel ? ` • ${academicYearLabel}` : ""}
                  </span>
                </div>
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold leading-snug text-white tracking-tight">
                  Selamat Datang{actor?.name ? `, ${actor.name}` : ""}
                </h1>
                <p className="text-sm sm:text-base text-[#E0F2FE] max-w-2xl leading-relaxed">
                  {isStaff
                    ? "Pantau agenda kalender akademik, deteksi bentrok jadwal, persetujuan yayasan, dan progres rapor siswa."
                    : "Pantau agenda resmi sekolah dan rapor hasil belajar putra-putri Anda."}
                </p>
              </div>
            </div>
          </div>

          {/* Workflow Stepper for Staff */}
          {isStaff && academicYearStatus && (
            <div className="bg-[#FFFFFF] border border-slate-200 rounded-[12px] p-4 sm:p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#004A87]">
                  Alur Pengesahan Kalender Akademik
                </span>
                <span className="text-xs font-semibold text-[#64748B]">
                  Status saat ini:{" "}
                  <strong className="text-[#003366]">
                    {formatHumanLabel(academicYearStatus)}
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { key: "DRAFT", label: "1. Draf Admin" },
                  { key: "REVIEW_GURU", label: "2. Tinjauan Guru" },
                  { key: "PENGAJUAN_VP", label: "3. Pengajuan VP" },
                  { key: "APPROVED", label: "4. Disetujui Yayasan" },
                ].map((step, idx) => {
                  const order = ["DRAFT", "REVIEW_GURU", "PENGAJUAN_VP", "APPROVED"];
                  const currentIdx = order.indexOf(academicYearStatus);
                  const isDone = currentIdx > idx || academicYearStatus === "APPROVED";
                  const isCurrent = academicYearStatus === step.key;
                  return (
                    <div
                      key={step.key}
                      className={`px-3 py-2.5 rounded-[8px] border text-xs font-bold flex items-center gap-2 ${
                        isCurrent
                          ? "bg-[#004A87] border-[#004A87] text-white"
                          : isDone
                            ? "bg-[#E0F2FE] border-[#38A3E2] text-[#004A87]"
                            : "bg-[#F8FAFC] border-slate-200 text-[#64748B]"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Top Row: Operational KPI Cards */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              isStaff ? "lg:grid-cols-4" : "lg:grid-cols-3"
            } gap-4 sm:gap-5`}
          >
            <div className="animate-bouncy-in card-bouncy bg-[#FFFFFF] border border-slate-200 border-t-4 border-t-[#0072BC] hover:border-[#0072BC] rounded-[10px] p-5 sm:p-6 shadow-sm relative">
              <Link
                href={isStaff ? "/kalender" : "/publik/kalender"}
                aria-label="Buka Kalender untuk Agenda Terdaftar"
                className="flex items-center justify-between gap-3"
              >
                <ArrowUpRight className="w-4 h-4 text-[#64748B] absolute top-3.5 right-3.5" />
                <div className="min-w-0 flex-1">
                  {!dataLoaded ? (
                    <div className="font-editorial text-4xl font-bold text-[#004A87]/40 tabular-nums">
                      —
                    </div>
                  ) : events.length === 0 ? (
                    <div className="text-base font-semibold text-[#0F172A]">
                      Belum ada agenda aktif
                    </div>
                  ) : (
                    <div className="font-editorial text-4xl font-bold text-[#003366] tabular-nums">
                      {events.length}
                    </div>
                  )}
                  <div className="text-sm font-semibold text-[#475569] mt-1">
                    Agenda Terdaftar
                  </div>
                </div>
                <div className="w-12 h-12 rounded-[10px] bg-[#0072BC] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Calendar className="w-6 h-6" />
                </div>
              </Link>
              {dataLoaded && events.length === 0 && isStaff && (
                <Link
                  href="/kalender"
                  className="btn-bouncy mt-4 min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Agenda</span>
                </Link>
              )}
            </div>

            <Link
              href={isStaff ? "/kalender" : "/publik/kalender"}
              className="animate-bouncy-in card-bouncy group relative bg-[#FFFFFF] border border-slate-200 border-t-4 border-t-[#003366] hover:border-[#004A87] rounded-[10px] p-5 sm:p-6 shadow-sm flex items-center justify-between gap-3"
            >
              <ArrowUpRight className="w-4 h-4 text-[#64748B] group-hover:text-[#004A87] absolute top-3.5 right-3.5" />
              <div className="min-w-0 flex-1">
                <div className="font-editorial text-4xl font-bold text-[#003366] tabular-nums">
                  3
                </div>
                <div className="text-sm font-semibold text-[#475569] mt-1">
                  Kurikulum Aktif
                </div>
              </div>
              <div className="w-12 h-12 rounded-[10px] bg-[#003366] text-white flex items-center justify-center shrink-0 shadow-xs">
                <BookOpen className="w-6 h-6" />
              </div>
            </Link>

            {isStaff ? (
              <>
                <Link
                  href="/kalender"
                  className={`animate-bouncy-in card-bouncy group relative bg-[#FFFFFF] border border-slate-200 border-t-4 rounded-[10px] p-5 sm:p-6 shadow-sm flex items-center justify-between gap-3 ${
                    conflictCount > 0
                      ? "border-t-[#DC2626] hover:border-[#DC2626]"
                      : "border-t-[#0D9488] hover:border-[#0D9488]"
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4 text-[#64748B] group-hover:text-[#004A87] absolute top-3.5 right-3.5" />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-editorial text-4xl font-bold tabular-nums ${
                        conflictCount > 0 ? "text-[#DC2626]" : "text-[#0F172A]"
                      }`}
                    >
                      {conflictCount}
                    </div>
                    <div className="text-sm font-semibold text-[#475569] mt-1">
                      Bentrok Jadwal
                    </div>
                  </div>
                  <div
                    className={`w-12 h-12 rounded-[10px] flex items-center justify-center shrink-0 ${
                      conflictCount > 0
                        ? "bg-[#FEE2E2] text-[#DC2626]"
                        : "bg-[#CCFBF1] text-[#0F766E]"
                    }`}
                  >
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                </Link>

                <Link
                  href="/approval"
                  className={`animate-bouncy-in card-bouncy group relative bg-[#FFFFFF] rounded-[10px] p-5 sm:p-6 shadow-sm flex items-center justify-between gap-3 ${
                    pendingApprovalCount > 0
                      ? "border border-[#F59E0B] border-t-4 border-t-[#D97706] hover:border-[#D97706]"
                      : "border border-slate-200 border-t-4 border-t-[#D97706] hover:border-[#D97706]"
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4 text-[#64748B] group-hover:text-[#D97706] absolute top-3.5 right-3.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-editorial text-4xl font-bold text-[#0F172A] tabular-nums">
                        {pendingApprovalCount}
                      </span>
                      {pendingApprovalCount > 0 && (
                        <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs font-bold">
                          Perlu ditinjau
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-[#475569] mt-1">
                      Menunggu Persetujuan
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-[10px] bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                    <Clock className="w-6 h-6" />
                  </div>
                </Link>
              </>
            ) : (
              <Link
                href="/rapor"
                className="animate-bouncy-in card-bouncy group relative bg-[#FFFFFF] border border-slate-200 border-t-4 border-t-[#D97706] hover:border-[#D97706] rounded-[10px] p-5 sm:p-6 shadow-sm flex items-center justify-between gap-3"
              >
                <ArrowUpRight className="w-4 h-4 text-[#64748B] group-hover:text-[#D97706] absolute top-3.5 right-3.5" />
                <div className="min-w-0 flex-1">
                  <div className="font-editorial text-4xl font-bold text-[#0F172A] tabular-nums">
                    {raporList.length}
                  </div>
                  <div className="text-sm font-semibold text-[#475569] mt-1">
                    Rapor Diterbitkan
                  </div>
                </div>
                <div className="w-12 h-12 rounded-[10px] bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
              </Link>
            )}
          </div>

          {/* Bottom Row: Solid Daily Work Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left: Agenda Terdekat */}
            <div className="animate-bouncy-in bg-[#FFFFFF] border border-slate-200 rounded-[12px] shadow-sm overflow-hidden min-w-0">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-[8px] bg-[#004A87] text-white flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#003366] truncate">
                    Agenda Terdekat
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E0F2FE] text-xs font-bold text-[#004A87] shrink-0 tabular-nums">
                  {dataLoaded ? `${upcomingEvents.length} Kegiatan` : "Memuat..."}
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-3">
                {!dataLoaded ? (
                  <div className="p-6 text-center bg-[#F8FAFC] rounded-[8px] border border-slate-200">
                    <p className="text-base font-semibold text-[#475569]">
                      Memuat agenda akademik...
                    </p>
                  </div>
                ) : upcomingEvents.length === 0 ? (
                  <div className="p-6 text-center space-y-3 bg-[#F8FAFC] rounded-[8px] border border-slate-200">
                    <p className="text-base font-semibold text-[#475569]">
                      Belum ada agenda aktif
                    </p>
                    {isStaff && (
                      <Link
                        href="/kalender"
                        className="btn-bouncy min-h-[44px] px-4 rounded-[8px] bg-[#0072BC] hover:bg-[#005A96] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Agenda</span>
                      </Link>
                    )}
                  </div>
                ) : (
                  upcomingEvents.map((ev) => {
                    const dt = new Date(ev.startDate);
                    const dayNum = dt.getUTCDate();
                    const monthShort = new Intl.DateTimeFormat("id-ID", {
                      month: "short",
                      timeZone: "UTC",
                    }).format(dt);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="card-bouncy w-full text-left p-3.5 sm:p-4 rounded-[10px] bg-[#F8FAFC] border border-slate-200 hover:bg-[#FFFFFF] hover:border-[#0072BC] flex items-center gap-3.5 sm:gap-4 cursor-pointer"
                      >
                        <div className="w-14 sm:w-16 rounded-[8px] bg-[#FFFFFF] border border-slate-200 overflow-hidden shadow-xs shrink-0 text-center">
                          <div className="bg-[#004A87] text-white text-[11px] font-bold uppercase py-0.5 tracking-wider">
                            {monthShort}
                          </div>
                          <div className="py-1.5 font-editorial text-xl sm:text-2xl font-bold text-[#0F172A] leading-none tabular-nums">
                            {dayNum}
                          </div>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                CURRICULUM_META[ev.curriculum].badgeClass
                              }`}
                            >
                              {CURRICULUM_META[ev.curriculum].shortLabel}
                            </span>
                            <span className="text-xs sm:text-sm font-medium text-[#475569]">
                              {formatHumanLabel(ev.campus)}
                            </span>
                          </div>
                          <h3 className="font-editorial text-base sm:text-lg font-semibold text-[#0F172A] line-clamp-2">
                            {sanitizeHumanText(ev.title)}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#64748B]">
                            {formatNaturalDate(ev.startDate)}
                          </p>
                        </div>

                        <ChevronRight className="w-5 h-5 text-[#0072BC] shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-[#F8FAFC] flex justify-end">
                <Link
                  href={isStaff ? "/kalender" : "/publik/kalender"}
                  className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#004A87] hover:bg-[#003366] text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>{isStaff ? "Buka Kalender Kerja" : "Lihat Kalender Lengkap"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right: Progres Rapor per Kelas */}
            <div className="animate-bouncy-in bg-[#FFFFFF] border border-slate-200 rounded-[12px] shadow-sm overflow-hidden min-w-0">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-[#F8FAFC] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-[8px] bg-[#0072BC] text-white flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#003366] truncate">
                    {isStaff ? "Progres Rapor per Kelas" : "Rapor Hasil Belajar"}
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E0F2FE] text-xs font-bold text-[#004A87] shrink-0 tabular-nums">
                  {classProgress.length} Kelas
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {classProgress.length === 0 ? (
                  <div className="p-6 rounded-[10px] bg-[#F8FAFC] border border-slate-200 text-center">
                    <p className="text-base font-semibold text-[#475569]">
                      Belum ada data rapor kelas terdaftar.
                    </p>
                  </div>
                ) : (
                  classProgress.map((cls) => (
                    <div
                      key={cls.className}
                      className="card-bouncy p-4 rounded-[10px] bg-[#F8FAFC] border border-slate-200 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-editorial text-lg font-bold text-[#0F172A]">
                          Kelas {cls.className}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            cls.published === cls.total
                              ? "bg-[#0072BC] text-white"
                              : "bg-[#E0F2FE] border border-[#38A3E2] text-[#004A87]"
                          }`}
                        >
                          {cls.summaryText}
                        </span>
                      </div>

                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0072BC] transition-all duration-300"
                          style={{ width: `${cls.pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-sm text-[#475569]">
                        <span>{cls.total} siswa terdaftar</span>
                        <span className="font-bold text-[#004A87] tabular-nums">{cls.pct}%</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-[#F8FAFC] flex justify-end">
                <Link
                  href="/rapor"
                  className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#004A87] hover:bg-[#003366] text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <span>{isStaff ? "Kelola Rapor Kelas" : "Buka Rapor Siswa"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail Agenda on Beranda */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="animate-bouncy-pop w-full max-w-xl bg-[#FFFFFF] border border-slate-200 rounded-[16px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#0072BC] via-[#38A3E2] to-[#F59E0B]" />
            <div className="px-6 py-5 bg-gradient-to-br from-[#002850] via-[#004480] to-[#005E9C] text-white flex items-start justify-between gap-4">
              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 text-xs font-bold rounded-full bg-[#F59E0B] text-[#0F172A]">
                    {CURRICULUM_META[selectedEvent.curriculum].shortLabel}
                  </span>
                  {selectedEvent.grade && (
                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white/15 border border-white/25 text-white">
                      {formatHumanLabel(selectedEvent.grade)}
                    </span>
                  )}
                  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white/15 border border-white/25 text-[#BAE6FD]">
                    {formatHumanLabel(selectedEvent.campus)}
                  </span>
                </div>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-white leading-snug">
                  {sanitizeHumanText(selectedEvent.title)}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup detail agenda"
                onClick={() => setSelectedEvent(null)}
                className="btn-bouncy min-w-[40px] min-h-[40px] rounded-[10px] border border-white/25 bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-slate-200/90 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-[#0072BC] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Tanggal
                    </div>
                    <p className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                      {formatNaturalDate(selectedEvent.startDate)}
                    </p>
                  </div>
                </div>
                <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-slate-200/90 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Cabang / Lokasi
                    </div>
                    <p className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                      {formatHumanLabel(selectedEvent.campus)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-slate-200/90 flex items-start gap-3">
                <div className="w-9 h-9 rounded-[8px] bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Unit Penanggung Jawab
                  </div>
                  <p className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                    {UNIT_PIC_MAP[selectedEvent.curriculum]}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-slate-200 border-l-4 border-l-[#0072BC] space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#004A87]">
                  Deskripsi Kegiatan
                </div>
                <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
                  {sanitizeHumanText(selectedEvent.description) ||
                    "Kegiatan resmi terdaftar pada Kalender Akademik Syafana Islamic School."}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] border border-slate-300 bg-white hover:bg-slate-50 text-[#334155] text-sm font-semibold"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => downloadEventIcs(selectedEvent)}
                className="btn-bouncy min-h-[44px] px-5 rounded-[8px] bg-[#004A87] hover:bg-[#003366] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-xs"
              >
                <Download className="w-4 h-4 text-[#7DD3FC]" />
                <span>Unduh Pengingat (.ics)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
