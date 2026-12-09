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
    label: "Nasional",
    shortLabel: "Nasional",
    badgeClass: "bg-[#DBEAFE] text-[#1E40AF] border-blue-200",
    dotColor: "#1E40AF",
  },
  CAMBRIDGE: {
    label: "Cambridge",
    shortLabel: "Cambridge",
    badgeClass: "bg-[#E0E7FF] text-[#3730A3] border-indigo-200",
    dotColor: "#3730A3",
  },
  AL_AZHAR: {
    label: "Al-Azhar",
    shortLabel: "Al-Azhar",
    badgeClass: "bg-[#FEF3C7] text-[#B45309] border-amber-200",
    dotColor: "#B45309",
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
    shortLabel: "Admin Akademik",
    demoEmail: "admin@syafana.sch.id",
    description: "Penyusun draf kalender akademik",
  },
  GURU: {
    label: "Guru Bidang Studi",
    shortLabel: "Guru",
    demoEmail: "guru@syafana.sch.id",
    description: "Tinjauan kalender & input nilai rapor",
  },
  WALI_KELAS: {
    label: "Wali Kelas",
    shortLabel: "Wali Kelas",
    demoEmail: "walikelas@syafana.sch.id",
    description: "Verifikasi rapor & catatan siswa",
  },
  HEAD_LEVEL: {
    label: "Koordinator Jenjang",
    shortLabel: "Koord. Jenjang",
    demoEmail: "headlevel@syafana.sch.id",
    description: "Koordinator jenjang Kelas 7–9",
  },
  VP_AKADEMIK: {
    label: "Wakil Kepala Akademik",
    shortLabel: "Waka Akademik",
    demoEmail: "vp@syafana.sch.id",
    description: "Pengajuan kalender & tinjauan rapor",
  },
  PRINCIPAL: {
    label: "Kepala Sekolah",
    shortLabel: "Kepala Sekolah",
    demoEmail: "principal@syafana.sch.id",
    description: "Pengesahan rapor & kalender sekolah",
  },
  YAYASAN: {
    label: "Ketua Yayasan",
    shortLabel: "Yayasan",
    demoEmail: "yayasan@syafana.sch.id",
    description: "Pengesahan final kalender akademik",
  },
  ORANG_TUA: {
    label: "Orang Tua / Wali",
    shortLabel: "Orang Tua",
    demoEmail: "ortu.ahmad@syafana.sch.id",
    description: "Akses jadwal resmi & rapor anak",
  },
};

export const CALENDAR_STATUS_LABELS: Record<CalendarStatus, string> = {
  DRAFT: "Draf Admin",
  REVIEW_GURU: "Tinjauan Guru",
  PENGAJUAN_VP: "Pengajuan Waka",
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
  INPUT_GURU: "1. Input Guru",
  VERIFIKASI_WALIKELAS: "2. Verifikasi Wali Kelas",
  REVIEW_VP: "3. Tinjauan Waka",
  PENGESAHAN_PRINCIPAL: "4. Pengesahan Kepsek",
  DITERBITKAN_ORTU: "5. Diterbitkan",
};
