import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { updateRaporScoreSchema } from "@/lib/security/schemas";
import {
  GuardError,
  assertStudentOwnership,
  guardErrorResponse,
  requireActor,
  requireRole,
} from "@/lib/security/guards";

function computePredicate(score: number): string {
  if (score >= 88) return "A";
  if (score >= 76) return "B";
  return "C";
}

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "rapor-get", 100, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");

    // Anti-IDOR: if studentId is specified, verify ownership when role is ORANG_TUA
    if (studentId) {
      const targetStudent = await prisma.student.findUnique({ where: { id: studentId } });
      if (!targetStudent) {
        return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
      }
      assertStudentOwnership(actor, targetStudent.parentId);
    }

    const reportCards = await prisma.reportCard.findMany({
      where: {
        ...(studentId ? { studentId } : {}),
        ...(actor.role === "ORANG_TUA"
          ? {
              student: { parentId: actor.id },
              status: "DITERBITKAN_ORTU",
            }
          : {}),
      },
      include: {
        student: true,
        academicYear: { select: { code: true, label: true } },
        subjects: { orderBy: { curriculum: "asc" } },
      },
      orderBy: { student: { name: "asc" } },
    });

    return NextResponse.json({ reportCards });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  const rl = checkRateLimit(req, "rapor-score-patch", 40, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, ["GURU", "ADMIN_AKADEMIK"]);

    const body = await req.json();
    const parsed = updateRaporScoreSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data nilai rapor tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const subjectScore = await prisma.reportSubjectScore.findUnique({
      where: { id: parsed.data.scoreId },
      include: { reportCard: { include: { student: true } } },
    });

    if (!subjectScore) {
      return NextResponse.json({ error: "Data nilai mata pelajaran tidak ditemukan." }, { status: 404 });
    }

    if (subjectScore.reportCard.status !== "INPUT_GURU") {
      throw new GuardError(
        `Nilai hanya dapat diubah pada tahap INPUT_GURU. Status saat ini: ${subjectScore.reportCard.status}.`,
        409,
        "RAPOR_STAGE_LOCKED"
      );
    }

    const updated = await prisma.reportSubjectScore.update({
      where: { id: subjectScore.id },
      data: {
        score: parsed.data.score,
        predicate: computePredicate(parsed.data.score),
        competencyNote: parsed.data.competencyNote,
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: subjectScore.reportCard.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "RAPOR_GRADE_UPDATED",
        entityType: "RAPOR",
        entityId: subjectScore.reportCardId,
        summary: `Memperbarui nilai ${subjectScore.subjectName} (${subjectScore.reportCard.student.name}): ${subjectScore.score} -> ${updated.score}`,
        beforeSnapshot: { score: subjectScore.score, predicate: subjectScore.predicate },
        afterSnapshot: { score: updated.score, predicate: updated.predicate },
      },
    });

    return NextResponse.json({ subjectScore: updated });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
