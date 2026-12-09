import { z } from "zod";
import { sanitizeText } from "./sanitize";

const safeString = (min: number, max: number) =>
  z.string().trim().min(min).max(max).transform(sanitizeText);

export const CurriculumEnum = z.enum(["NASIONAL", "CAMBRIDGE", "AL_AZHAR"]);
export const GradeLevelEnum = z.enum(["GRADE_7", "GRADE_8", "GRADE_9", "SEMUA_JENJANG"]);
export const EventCategoryEnum = z.enum([
  "UJIAN",
  "AKADEMIK",
  "LIBUR",
  "KEAGAMAAN",
  "KEGIATAN_SISWA",
  "RAPOR",
]);
export const RoleEnum = z.enum([
  "ADMIN_AKADEMIK",
  "GURU",
  "WALI_KELAS",
  "HEAD_LEVEL",
  "VP_AKADEMIK",
  "PRINCIPAL",
  "YAYASAN",
  "ORANG_TUA",
]);

export const createEventSchema = z
  .object({
    academicYearId: z.string().min(1).max(64).optional(),
    title: safeString(3, 180),
    description: z.string().trim().max(1000).transform(sanitizeText).optional().nullable(),
    startDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
    endDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
    curriculum: CurriculumEnum,
    grade: GradeLevelEnum,
    campus: safeString(2, 80),
    category: EventCategoryEnum.default("AKADEMIK"),
    isPublished: z.boolean().optional().default(true),
  })
  .refine(
    (data) => new Date(data.endDate).getTime() >= new Date(data.startDate).getTime(),
    { message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai", path: ["endDate"] }
  );

export const updateEventSchema = z.object({
  title: safeString(3, 180).optional(),
  description: z.string().trim().max(1000).transform(sanitizeText).optional().nullable(),
  startDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}/))
    .optional(),
  endDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}/))
    .optional(),
  curriculum: CurriculumEnum.optional(),
  grade: GradeLevelEnum.optional(),
  campus: safeString(2, 80).optional(),
  category: EventCategoryEnum.optional(),
  isPublished: z.boolean().optional(),
});

export const autoResolveConflictSchema = z.object({
  eventId: z.string().min(1).max(64),
});

export const createThreadSchema = z.object({
  academicYearId: z.string().min(1).max(64).optional(),
  eventId: z.string().min(1).max(64).optional().nullable(),
  title: safeString(4, 200),
  initialBody: safeString(3, 2000),
});

export const createReplySchema = z.object({
  body: safeString(2, 2000),
});

export const updateThreadStatusSchema = z.object({
  status: z.enum(["NEEDS_FOLLOWUP", "RESOLVED"]),
});

export const approvalActionSchema = z.object({
  academicYearId: z.string().min(1).max(64).optional(),
  action: z.enum([
    "SUBMIT_TO_REVIEW",
    "SUBMIT_TO_VP",
    "APPROVE",
    "REJECT",
    "POLICY_REVISION",
  ]),
  note: z.string().trim().max(1000).transform(sanitizeText).optional(),
});

export const updateDistributionSchema = z.object({
  status: z.enum(["TERKIRIM", "MENUNGGU", "DIKONFIRMASI"]),
  notes: z.string().trim().max(500).transform(sanitizeText).optional(),
});

export const updateRaporScoreSchema = z.object({
  scoreId: z.string().min(1).max(64),
  score: z.number().int().min(0).max(100),
  competencyNote: safeString(3, 500),
});

export const transitionRaporSchema = z.object({
  targetStatus: z.enum([
    "INPUT_GURU",
    "VERIFIKASI_WALIKELAS",
    "REVIEW_VP",
    "PENGESAHAN_PRINCIPAL",
    "DITERBITKAN_ORTU",
  ]),
  note: z.string().trim().max(600).transform(sanitizeText).optional(),
});

export const demoSwitchSchema = z.object({
  role: RoleEnum,
});
