import { CalendarStatus, Curriculum, GradeLevel, RaporStatus, Role } from "@prisma/client";

export const SYAFANA_CAMPUSES = [
  "Semua Cabang",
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
    badgeClass: "bg-[#0072BC] text-white border border-[#0072BC]",
    dotColor: "#0072BC",
  },
  CAMBRIDGE: {
    label: "Cambridge",
    shortLabel: "Cambridge",
    badgeClass: "bg-[#004A87] text-white border border-[#004A87]",
    dotColor: "#004A87",
  },
  AL_AZHAR: {
    label: "Al-Azhar",
    shortLabel: "Al-Azhar",
    badgeClass: "bg-[#E0F2FE] text-[#004A87] border border-[#38A3E2]",
    dotColor: "#38A3E2",
  },
};

export const GRADE_LABELS: Record<GradeLevel, string> = {
  GRADE_7: "Kelas 7",
  GRADE_8: "Kelas 8",
  GRADE_9: "Kelas 9",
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
    shortLabel: "Guru Bidang Studi",
    demoEmail: "guru@syafana.sch.id",
    description: "Tinjauan kalender dan pengisian nilai rapor",
  },
  WALI_KELAS: {
    label: "Wali Kelas",
    shortLabel: "Wali Kelas",
    demoEmail: "walikelas@syafana.sch.id",
    description: "Verifikasi rapor dan catatan siswa",
  },
  HEAD_LEVEL: {
    label: "Koordinator Jenjang",
    shortLabel: "Koordinator Jenjang",
    demoEmail: "headlevel@syafana.sch.id",
    description: "Koordinator jenjang Kelas 7 hingga 9",
  },
  VP_AKADEMIK: {
    label: "Wakil Kepala Akademik",
    shortLabel: "Wakil Kepala Akademik",
    demoEmail: "vp@syafana.sch.id",
    description: "Pengajuan kalender dan tinjauan rapor",
  },
  PRINCIPAL: {
    label: "Kepala Sekolah",
    shortLabel: "Kepala Sekolah",
    demoEmail: "principal@syafana.sch.id",
    description: "Pengesahan rapor dan kalender sekolah",
  },
  YAYASAN: {
    label: "Ketua Yayasan",
    shortLabel: "Ketua Yayasan",
    demoEmail: "yayasan@syafana.sch.id",
    description: "Pengesahan final kalender akademik",
  },
  ORANG_TUA: {
    label: "Orang Tua / Wali",
    shortLabel: "Orang Tua / Wali",
    demoEmail: "ortu.ahmad@syafana.sch.id",
    description: "Akses jadwal resmi dan rapor anak",
  },
};

export const CALENDAR_STATUS_LABELS: Record<CalendarStatus, string> = {
  DRAFT: "Draf Admin",
  REVIEW_GURU: "Tinjauan Guru",
  PENGAJUAN_VP: "Pengajuan Wakil Kepala",
  APPROVED: "Disetujui Yayasan",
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
  REVIEW_VP: "3. Tinjauan Wakil Kepala",
  PENGESAHAN_PRINCIPAL: "4. Pengesahan Kepala Sekolah",
  DITERBITKAN_ORTU: "5. Diterbitkan",
};

const HUMAN_LABEL_DICTIONARY: Record<string, string> = {
  RAPOR_TRANSITION: "Perubahan Status Rapor",
  RAPOR_GRADE_UPDATED: "Pembaruan Nilai Rapor",
  CONFLICT_AUTO_RESOLVED: "Penyesuaian Jadwal Bentrok",
  CALENDAR_CREATED: "Penambahan Agenda",
  CALENDAR_INITIALIZED: "Inisialisasi Kalender",
  EVENT_CREATED: "Penambahan Agenda",
  EVENT_UPDATED: "Pembaruan Jadwal",
  EVENT_DELETED: "Penghapusan Agenda",
  CALENDAR_LOCKED: "Pengesahan Kalender",
  CALENDAR_APPROVED: "Pengesahan Kalender",
  CALENDAR_REJECTED: "Penolakan Draf Kalender",
  STATUS_TRANSITION: "Perubahan Tahap Kalender",
  POLICY_REVISION: "Pembukaan Revisi Kebijakan",
  REVIEW_THREAD_OPENED: "Pembukaan Utas Tinjauan",
  REVIEW_STATUS_UPDATED: "Pembaruan Status Tinjauan",
  DISTRIBUTION_UPDATED: "Pembaruan Distribusi Unit",
  ADMIN_AKADEMIK: "Admin Akademik",
  GURU: "Guru Bidang Studi",
  GURU_BIDANG_STUDI: "Guru Bidang Studi",
  WALI_KELAS: "Wali Kelas",
  HEAD_LEVEL: "Koordinator Jenjang",
  VP_AKADEMIK: "Wakil Kepala Akademik",
  PRINCIPAL: "Kepala Sekolah",
  PRINCIPAL_SECONDARY: "Kepala Sekolah",
  YAYASAN: "Ketua Yayasan",
  KETUA_YAYASAN: "Ketua Yayasan",
  ORANG_TUA: "Orang Tua / Wali",
  DRAFT: "Draf Admin",
  DRAFT_ADMIN: "Draf Admin",
  REVIEW_GURU: "Tinjauan Guru",
  REVIEW_HEAD_LEVEL: "Tinjauan Koordinator",
  PENGAJUAN_VP: "Pengajuan Wakil Kepala",
  APPROVED: "Disetujui Yayasan",
  APPROVED_YAYASAN: "Disetujui Yayasan",
  REJECTED: "Revisi Ditolak",
  ARCHIVED: "Arsip",
  PUBLISHED: "Diterbitkan",
  INPUT_GURU: "Input Guru",
  VERIFIKASI_WALIKELAS: "Verifikasi Wali Kelas",
  REVIEW_VP: "Tinjauan Wakil Kepala",
  PENGESAHAN_PRINCIPAL: "Pengesahan Kepala Sekolah",
  DITERBITKAN_ORTU: "Diterbitkan untuk Orang Tua",
  NEEDS_FOLLOWUP: "Perlu Tindak Lanjut",
  RESOLVED: "Selesai",
  TERKIRIM: "Terkirim",
  MENUNGGU: "Menunggu",
  DIKONFIRMASI: "Dikonfirmasi",
  GRADE_7: "Kelas 7",
  GRADE_8: "Kelas 8",
  GRADE_9: "Kelas 9",
  SEMUA_JENJANG: "Semua Jenjang",
  NASIONAL: "Nasional",
  CAMBRIDGE: "Cambridge",
  AL_AZHAR: "Al-Azhar",
  KEGIATAN_SISWA: "Kegiatan Siswa",
  UJIAN: "Ujian",
  AKADEMIK: "Akademik",
  LIBUR: "Libur",
  KEAGAMAAN: "Keagamaan",
  RAPOR: "Rapor",
  "Semua Kampus": "Semua Cabang",
  "Semua Cabang": "Semua Cabang",
  "Secondary BSD": "Secondary BSD",
  "Primary BSD": "Primary BSD",
  status: "Status",
  title: "Judul Agenda",
  startDate: "Tanggal Mulai",
  endDate: "Tanggal Selesai",
  curriculum: "Kurikulum",
  grade: "Jenjang",
  campus: "Cabang",
  version: "Versi",
  lockedAt: "Waktu Penguncian",
  approvedBy: "Disahkan Oleh",
  rejectionNote: "Catatan Revisi",
  conflictStatus: "Status Bentrok",
  date: "Tanggal",
  score: "Nilai",
  predicate: "Predikat",
  publishedAt: "Tanggal Terbit",
};

/**
 * Global human-readable formatter. Guarantees 0% underscore (_) characters
 * ever appear in user-facing UI text, while preserving uppercase acronyms like BSD.
 */
export function formatHumanLabel(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (trimmed in HUMAN_LABEL_DICTIONARY) {
    return HUMAN_LABEL_DICTIONARY[trimmed];
  }
  if (!trimmed.includes("_") && /[a-z]/.test(trimmed)) {
    return trimmed;
  }
  return trimmed
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bBsd\b/g, "BSD");
}

/**
 * Sanitizes free-text summaries, event titles, and audit descriptions
 * so no underscores, technical terms (SPARK), version codes (v1.0/v2.4),
 * or "Kampus" ever appear on screen.
 */
export function sanitizeHumanText(text: string | null | undefined): string {
  if (!text) return "";
  let out = text;

  // Replace curriculum+grade parentheses like (NASIONAL - SEMUA_JENJANG)
  out = out.replace(
    /\((NASIONAL|CAMBRIDGE|AL_AZHAR)\s*[-–—]\s*([A-Z0-9_]+)\)/g,
    (_, curr: string, gr: string) =>
      `(Kurikulum ${formatHumanLabel(curr)} — ${formatHumanLabel(gr)})`
  );

  // Replace known phrases
  out = out
    .replace(/Membuka utas review:/gi, "Membuka utas tinjauan:")
    .replace(/\s*&\s*Orientasi SPARK/gi, "")
    .replace(/\s*\(SPARK Showcase\)/gi, "")
    .replace(/\bSPARK\b/gi, "")
    .replace(/\s*\(v\d+\.\d+\)/gi, "")
    .replace(/\bv\d+\.\d+\b/gi, "")
    .replace(/7\s+Kampus/g, "7 Cabang")
    .replace(/7\s+kampus/g, "7 cabang")
    .replace(/\bKampus\b/g, "Cabang")
    .replace(/\bkampus\b/g, "cabang");

  // Replace any remaining UPPER_SNAKE_CASE or ALL_CAPS enum tokens
  out = out.replace(
    /\b(PENGESAHAN_PRINCIPAL|DITERBITKAN_ORTU|REVIEW_VP|VERIFIKASI_WALIKELAS|INPUT_GURU|SEMUA_JENJANG|GRADE_7|GRADE_8|GRADE_9|NEEDS_FOLLOWUP|DIKONFIRMASI|TERKIRIM|MENUNGGU|APPROVED|DRAFT|REJECTED|ARCHIVED|RESOLVED|[A-Z]{2,}_[A-Z0-9_]+)\b/g,
    (match) => formatHumanLabel(match)
  );

  return out.replace(/\s{2,}/g, " ").trim();
}

/**
 * Formats timestamps into natural Indonesian reading format:
 * e.g. "9 Desember 2026, 11.07 WIB"
 */
export function formatNaturalDateTime(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "-";
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  })
    .format(date)
    .replace(":", ".");
  return `${datePart}, ${timePart} WIB`;
}

export function formatNaturalDate(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
