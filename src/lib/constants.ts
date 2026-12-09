import { CalendarStatus, Curriculum, GradeLevel, RaporStatus, Role } from "@prisma/client";

export const SYAFANA_CAMPUSES = [
  "Semua Kampus",
  "Secondary BSD",
  "Primary BSD",
  "Gading Serpong",
  "Graha Raya",
  "Paradise Serpong City",
  "Ciputat",
  "Pamulang",
] as const;

export const CURRICULUM_META: Record<
  Curriculum,
  { label: string; shortLabel: string; badgeClass: string; dotColor: string }
> = {
  NASIONAL: {
    label: "Kurikulum Nasional",
    shortLabel: "Nasional",
    badgeClass: "bg-[#1F567D]/10 text-[#1F567D] border-[#1F567D]/25",
    dotColor: "#1F567D",
  },
  CAMBRIDGE: {
    label: "Cambridge Assessment",
    shortLabel: "Cambridge",
    badgeClass: "bg-[#2B7BB9]/10 text-[#2B7BB9] border-[#2B7BB9]/25",
    dotColor: "#2B7BB9",
  },
  AL_AZHAR: {
    label: "Al-Azhar & Tahfidz",
    shortLabel: "Al-Azhar",
    badgeClass: "bg-[#FB9344]/15 text-[#B45309] border-[#FB9344]/35",
    dotColor: "#FB9344",
  },
};

export const GRADE_LABELS: Record<GradeLevel, string> = {
  GRADE_7: "Grade 7",
  GRADE_8: "Grade 8",
  GRADE_9: "Grade 9",
  SEMUA_JENJANG: "Semua Jenjang",
};

export const ROLE_META: Record<
  Role,
  { label: string; shortLabel: string; demoEmail: string; description: string }
> = {
  ADMIN_AKADEMIK: {
    label: "Admin Akademik",
    shortLabel: "Admin",
    demoEmail: "admin@syafana.sch.id",
    description: "Penyusun draf kalender & operator SPARK",
  },
  GURU: {
    label: "Guru Bidang Studi",
    shortLabel: "Guru",
    demoEmail: "guru@syafana.sch.id",
    description: "Review kalender & input nilai rapor 2.5",
  },
  WALI_KELAS: {
    label: "Wali Kelas",
    shortLabel: "Wali Kelas",
    demoEmail: "walikelas@syafana.sch.id",
    description: "Verifikasi rapor & catatan perkembangan siswa",
  },
  HEAD_LEVEL: {
    label: "Head Level",
    shortLabel: "Head Level",
    demoEmail: "headlevel@syafana.sch.id",
    description: "Koordinator jenjang Grade 7-9",
  },
  VP_AKADEMIK: {
    label: "VP Akademik",
    shortLabel: "VP Akademik",
    demoEmail: "vp@syafana.sch.id",
    description: "Pengajuan kalender & review rapor lintas kurikulum",
  },
  PRINCIPAL: {
    label: "Principal Secondary",
    shortLabel: "Principal",
    demoEmail: "principal@syafana.sch.id",
    description: "Pengesahan rapor & penandatangan kalender",
  },
  YAYASAN: {
    label: "Ketua Yayasan",
    shortLabel: "Yayasan",
    demoEmail: "yayasan@syafana.sch.id",
    description: "Pengesahan final kalender & pembukaan revisi kebijakan",
  },
  ORANG_TUA: {
    label: "Orang Tua / Wali",
    shortLabel: "Orang Tua",
    demoEmail: "ortu.ahmad@syafana.sch.id",
    description: "Akses jadwal resmi & rapor anak (Anti-IDOR)",
  },
};

export const CALENDAR_STATUS_LABELS: Record<CalendarStatus, string> = {
  DRAFT: "Draft Admin",
  REVIEW_GURU: "Review Guru",
  PENGAJUAN_VP: "Pengajuan VP",
  APPROVED: "Disahkan Yayasan",
  REJECTED: "Revisi Ditolak",
  ARCHIVED: "Arsip",
};

export const RAPOR_STAGE_ORDER: RaporStatus[] = [
  "INPUT_GURU",
  "VERIFIKASI_WALIKELAS",
  "REVIEW_VP",
  "PENGESAHAN_PRINCIPAL",
  "DITERBITKAN_ORTU",
];

export const RAPOR_STAGE_LABELS: Record<RaporStatus, string> = {
  INPUT_GURU: "1. Input Guru Bidang Studi",
  VERIFIKASI_WALIKELAS: "2. Verifikasi Wali Kelas",
  REVIEW_VP: "3. Review VP Akademik",
  PENGESAHAN_PRINCIPAL: "4. Pengesahan Principal",
  DITERBITKAN_ORTU: "5. Diterbitkan ke Orang Tua",
};
