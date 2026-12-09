import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createThreadSchema } from "@/lib/security/schemas";
import { guardErrorResponse, requireActor, requireRole } from "@/lib/security/guards";

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "review-threads-get", 100, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, [
      "ADMIN_AKADEMIK",
      "GURU",
      "WALI_KELAS",
      "HEAD_LEVEL",
      "VP_AKADEMIK",
      "PRINCIPAL",
      "YAYASAN",
    ]);

    const currentYear = await prisma.academicYear.findFirst({
      where: { isCurrent: true },
    });

    if (!currentYear) {
      return NextResponse.json({ threads: [] });
    }

    const threads = await prisma.reviewThread.findMany({
      where: { academicYearId: currentYear.id },
      include: {
        author: { select: { id: true, name: true, role: true } },
        event: { select: { id: true, title: true, startDate: true, curriculum: true, grade: true } },
        replies: {
          include: {
            author: { select: { id: true, name: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    });

    return NextResponse.json({ threads, academicYear: currentYear });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "review-threads-post", 30, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, [
      "ADMIN_AKADEMIK",
      "GURU",
      "WALI_KELAS",
      "HEAD_LEVEL",
      "VP_AKADEMIK",
      "PRINCIPAL",
    ]);

    const body = await req.json();
    const parsed = createThreadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data utas diskusi tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const currentYear = parsed.data.academicYearId
      ? await prisma.academicYear.findUnique({ where: { id: parsed.data.academicYearId } })
      : await prisma.academicYear.findFirst({ where: { isCurrent: true } });

    if (!currentYear) {
      return NextResponse.json({ error: "Tahun ajaran tidak ditemukan." }, { status: 404 });
    }

    const thread = await prisma.reviewThread.create({
      data: {
        academicYearId: currentYear.id,
        eventId: parsed.data.eventId ?? null,
        title: parsed.data.title,
        authorId: actor.id,
        authorRole: actor.role,
        status: "NEEDS_FOLLOWUP",
        replies: {
          create: {
            authorId: actor.id,
            authorRole: actor.role,
            body: parsed.data.initialBody,
          },
        },
      },
      include: {
        author: { select: { id: true, name: true, role: true } },
        event: { select: { id: true, title: true, startDate: true, curriculum: true, grade: true } },
        replies: {
          include: {
            author: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: currentYear.id,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "REVIEW_THREAD_OPENED",
        entityType: "REVIEW_THREAD",
        entityId: thread.id,
        summary: `Membuka utas review: "${thread.title}"`,
        afterSnapshot: { status: "NEEDS_FOLLOWUP", title: thread.title },
      },
    });

    return NextResponse.json({ thread }, { status: 201 });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
