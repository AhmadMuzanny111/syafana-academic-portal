import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { transitionRaporSchema } from "@/lib/security/schemas";
import {
  assertValidRaporTransition,
  guardErrorResponse,
  requireActor,
} from "@/lib/security/guards";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "rapor-transition-post", 30, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    const { id } = await context.params;

    const existing = await prisma.reportCard.findUnique({
      where: { id },
      include: { student: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Rapor siswa tidak ditemukan." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = transitionRaporSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data transisi rapor tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    assertValidRaporTransition(existing.status, parsed.data.targetStatus, actor.role);

    const updateData: {
      status: typeof parsed.data.targetStatus;
      waliKelasNote?: string;
      vpNote?: string;
      principalNote?: string;
      publishedAt?: Date;
    } = {
      status: parsed.data.targetStatus,
    };

    if (parsed.data.targetStatus === "REVIEW_VP" && parsed.data.note) {
      updateData.waliKelasNote = parsed.data.note;
    } else if (parsed.data.targetStatus === "PENGESAHAN_PRINCIPAL" && parsed.data.note) {
      updateData.vpNote = parsed.data.note;
    } else if (parsed.data.targetStatus === "DITERBITKAN_ORTU") {
      if (parsed.data.note) updateData.principalNote = parsed.data.note;
      updateData.publishedAt = new Date();
    }

    const updated = await prisma.reportCard.update({
      where: { id },
      data: updateData,
      include: {
        student: true,
        academicYear: { select: { code: true, label: true } },
        subjects: { orderBy: { curriculum: "asc" } },
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: existing.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "RAPOR_TRANSITION",
        entityType: "RAPOR",
        entityId: id,
        summary: `Transisi Rapor ${existing.student.name}: ${existing.status} -> ${updated.status}`,
        beforeSnapshot: { status: existing.status },
        afterSnapshot: { status: updated.status, publishedAt: updated.publishedAt },
      },
    });

    return NextResponse.json({ reportCard: updated });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
