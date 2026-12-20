"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Download,
  MapPin,
  Plus,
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
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#0072BC] flex flex-wrap items-center gap-2.5">
                <span>Syafana Islamic School</span>
                <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
                <span>Secondary BSD</span>
                {academicYearLabel && (
                  <>
                    <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
                    <span>{academicYearLabel}</span>
                  </>
                )}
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
              <p className="text-xs text-[#64748B] mt-2.5 flex items-center gap-2">
                <span className="font-medium text-[#475569]">Kampus Secondary BSD</span>
                <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
                <span>Jl. Lengkong Kyai, Pagedangan, Tangerang</span>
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
                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#64748B]">
                          <span className="font-semibold text-[#0072BC]">
                            {CURRICULUM_META[ev.curriculum].shortLabel}
                          </span>
                          <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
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
                      Lower Secondary (Kelas 7–9): Nasional, Cambridge, dan Al-Azhar
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Front Office
                    </dt>
                    <dd className="text-[#141B24] mt-0.5">
                      +62 819-3043-7474 | syafana.sch.id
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
        /* ================= INTERNAL VIEW (Calm & Functional Workspace) ================= */
        <div className="space-y-8 py-2 sm:py-4">
          {/* Calm Editorial Workspace Header */}
          <div className="border-b border-stone-300/90 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#0072BC] flex flex-wrap items-center gap-2.5">
                <span>{actor ? formatHumanLabel(actor.role) : "Portal Internal"}</span>
                {academicYearLabel && (
                  <>
                    <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
                    <span>{academicYearLabel}</span>
                  </>
                )}
              </div>
              <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold leading-snug text-[#0B2545] tracking-tight">
                Selamat Datang{actor?.name ? `, ${actor.name}` : ""}
              </h1>
              <p className="text-sm sm:text-base text-[#475569] max-w-2xl leading-relaxed">
                {isStaff
                  ? "Pantau agenda kalender akademik, deteksi bentrok jadwal, persetujuan yayasan, dan progres rapor siswa."
                  : "Pantau agenda resmi sekolah dan rapor hasil belajar putra-putri Anda."}
              </p>
            </div>
          </div>

          {/* Calm Workflow Stepper for Staff */}
          {isStaff && academicYearStatus && (
            <div className="bg-[#FFFFFF] border border-stone-200 rounded-[8px] px-5 py-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Alur Pengesahan Kalender Akademik
                </span>
                <span className="text-xs font-medium text-[#64748B]">
                  Status saat ini:{" "}
                  <strong className="text-[#0B2545]">
                    {formatHumanLabel(academicYearStatus)}
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                      className={`px-3 py-2 rounded-[6px] border text-xs font-semibold flex items-center gap-2 ${
                        isCurrent
                          ? "bg-[#F7F6F2] border-[#0B2545] text-[#0B2545]"
                          : isDone
                            ? "bg-[#FFFFFF] border-stone-300 text-[#0072BC]"
                            : "bg-[#FFFFFF] border-stone-200 text-[#94A3B8]"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unified Calm Metric Strip (No Loud Colored Icon Boxes) */}
          <div
            className={`bg-[#FFFFFF] border border-stone-200 rounded-[8px] grid grid-cols-1 sm:grid-cols-2 ${
              isStaff ? "lg:grid-cols-4" : "lg:grid-cols-3"
            } divide-y sm:divide-y-0 sm:divide-x divide-stone-200`}
          >
            <div className="p-5 sm:p-6 flex flex-col justify-between gap-3">
              <Link
                href={isStaff ? "/kalender" : "/publik/kalender"}
                className="group block space-y-1"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] group-hover:text-[#0072BC] transition-colors">
                  Agenda Terdaftar
                </div>
                {!dataLoaded ? (
                  <div className="font-editorial text-3xl sm:text-4xl font-bold text-stone-300 tabular-nums">
                    —
                  </div>
                ) : events.length === 0 ? (
                  <div className="text-base font-semibold text-[#141B24]">
                    Belum ada agenda
                  </div>
                ) : (
                  <div className="font-editorial text-3xl sm:text-4xl font-bold text-[#0B2545] tabular-nums">
                    {events.length}
                  </div>
                )}
              </Link>
              {dataLoaded && events.length === 0 && isStaff && (
                <Link
                  href="/kalender"
                  className="text-xs font-semibold text-[#0072BC] hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Agenda</span>
                </Link>
              )}
            </div>

            <Link
              href={isStaff ? "/kalender" : "/publik/kalender"}
              className="group p-5 sm:p-6 block space-y-1 hover:bg-[#F7F6F2]/60 transition-colors"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] group-hover:text-[#0072BC] transition-colors">
                Kurikulum Aktif
              </div>
              <div className="font-editorial text-3xl sm:text-4xl font-bold text-[#0B2545] tabular-nums">
                3
              </div>
            </Link>

            {isStaff ? (
              <>
                <Link
                  href="/kalender"
                  className="group p-5 sm:p-6 block space-y-1 hover:bg-[#F7F6F2]/60 transition-colors"
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] group-hover:text-[#0072BC] transition-colors">
                    Bentrok Jadwal
                  </div>
                  <div
                    className={`font-editorial text-3xl sm:text-4xl font-bold tabular-nums ${
                      conflictCount > 0 ? "text-[#B91C1C]" : "text-[#0B2545]"
                    }`}
                  >
                    {conflictCount}
                  </div>
                </Link>

                <Link
                  href="/approval"
                  className="group p-5 sm:p-6 block space-y-1 hover:bg-[#F7F6F2]/60 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#64748B] group-hover:text-[#0072BC] transition-colors">
                      Menunggu Persetujuan
                    </span>
                    {pendingApprovalCount > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold whitespace-nowrap shrink-0">
                        Perlu ditinjau
                      </span>
                    )}
                  </div>
                  <div className="font-editorial text-3xl sm:text-4xl font-bold text-[#0B2545] tabular-nums">
                    {pendingApprovalCount}
                  </div>
                </Link>
              </>
            ) : (
              <Link
                href="/rapor"
                className="group p-5 sm:p-6 block space-y-1 hover:bg-[#F7F6F2]/60 transition-colors"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748B] group-hover:text-[#0072BC] transition-colors">
                  Rapor Diterbitkan
                </div>
                <div className="font-editorial text-3xl sm:text-4xl font-bold text-[#0B2545] tabular-nums">
                  {raporList.length}
                </div>
              </Link>
            )}
          </div>

          {/* Bottom Row: Calm Split Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Left: Agenda Terdekat */}
            <div className="bg-[#FFFFFF] border border-stone-200 rounded-[8px] overflow-hidden min-w-0">
              <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-2">
                <h2 className="font-editorial text-xl font-bold text-[#0B2545] truncate">
                  Agenda Terdekat
                </h2>
                <span className="text-xs font-semibold text-[#64748B] shrink-0 tabular-nums">
                  {dataLoaded ? `${upcomingEvents.length} Kegiatan` : "Memuat..."}
                </span>
              </div>

              <div className="px-6 py-2">
                {!dataLoaded ? (
                  <div className="py-6 space-y-4">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="flex items-center gap-4 animate-pulse">
                        <div className="h-4 w-24 bg-stone-200 rounded shrink-0" />
                        <div className="h-4 w-2/3 bg-stone-200 rounded" />
                      </div>
                    ))}
                  </div>
                ) : upcomingEvents.length === 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm font-medium text-[#64748B]">
                      Belum ada agenda aktif.
                    </p>
                    {isStaff && (
                      <Link
                        href="/kalender"
                        className="min-h-[40px] px-4 rounded-[6px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Agenda</span>
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-stone-200">
                    {upcomingEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="group w-full text-left py-4 flex items-baseline justify-between gap-4 hover:bg-[#F7F6F2]/60 px-2 -mx-2 rounded-[6px] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#64748B]">
                            <span className="font-semibold text-[#0B2545] tabular-nums">
                              {formatNaturalDate(ev.startDate)}
                            </span>
                            <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
                            <span className="font-semibold text-[#0072BC]">
                              {CURRICULUM_META[ev.curriculum].shortLabel}
                            </span>
                            <span aria-hidden="true" className="w-px h-3 bg-stone-300" />
                            <span>{formatHumanLabel(ev.campus)}</span>
                          </div>
                          <h3 className="font-editorial text-base font-semibold text-[#141B24] group-hover:text-[#0072BC] transition-colors line-clamp-2">
                            {sanitizeHumanText(ev.title)}
                          </h3>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0072BC] shrink-0 self-center" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="px-6 py-4 border-t border-stone-200 bg-[#F7F6F2]/70 flex justify-end">
                <Link
                  href={isStaff ? "/kalender" : "/publik/kalender"}
                  className="min-h-[40px] px-4 rounded-[6px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <span>{isStaff ? "Buka Kalender Kerja" : "Lihat Kalender Lengkap"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right: Progres Rapor per Kelas */}
            <div className="bg-[#FFFFFF] border border-stone-200 rounded-[8px] overflow-hidden min-w-0">
              <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-2">
                <h2 className="font-editorial text-xl font-bold text-[#0B2545] truncate">
                  {isStaff ? "Progres Rapor per Kelas" : "Rapor Hasil Belajar"}
                </h2>
                <span className="text-xs font-semibold text-[#64748B] shrink-0 tabular-nums">
                  {classProgress.length} Kelas
                </span>
              </div>

              <div className="p-6 space-y-5">
                {classProgress.length === 0 ? (
                  <p className="text-sm font-medium text-[#64748B] text-center py-6">
                    Belum ada data rapor kelas terdaftar.
                  </p>
                ) : (
                  classProgress.map((cls) => (
                    <div key={cls.className} className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-editorial text-base font-bold text-[#141B24]">
                          Kelas {cls.className}
                        </span>
                        <span className="text-xs font-semibold text-[#0072BC]">
                          {cls.summaryText}
                        </span>
                      </div>

                      <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0B2545] transition-all duration-300"
                          style={{ width: `${cls.pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#64748B]">
                        <span>{cls.total} siswa terdaftar</span>
                        <span className="font-semibold text-[#0B2545] tabular-nums">{cls.pct}%</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="px-6 py-4 border-t border-stone-200 bg-[#F7F6F2]/70 flex justify-end">
                <Link
                  href="/rapor"
                  className="min-h-[40px] px-4 rounded-[6px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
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
                  <span className="px-3 py-1 text-xs font-bold rounded-full bg-[#F59E0B] text-[#0F172A] whitespace-nowrap shrink-0">
                    {CURRICULUM_META[selectedEvent.curriculum].shortLabel}
                  </span>
                  {selectedEvent.grade && (
                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white/15 border border-white/25 text-white whitespace-nowrap shrink-0">
                      {formatHumanLabel(selectedEvent.grade)}
                    </span>
                  )}
                  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white/15 border border-white/25 text-[#BAE6FD] whitespace-nowrap shrink-0">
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
