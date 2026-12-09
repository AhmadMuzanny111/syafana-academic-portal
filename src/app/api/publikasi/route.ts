import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { updateDistributionSchema } from "@/lib/security/schemas";
import { guardErrorResponse, requireActor, requireRole } from "@/lib/security/guards";

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "publikasi-get", 100, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    await requireActor();
    const currentYear = await prisma.academicYear.findFirst({
      where: { isCurrent: true },
    });

    const archives = await prisma.academicYear.findMany({
      where: { isCurrent: false },
      include: {
        _count: { select: { events: true } },
      },
      orderBy: { code: "desc" },
    });

    if (!currentYear) {
      return NextResponse.json({ currentYear: null, distributions: [], events: [], archives });
    }

    const [distributions, events] = await Promise.all([
      prisma.unitDistribution.findMany({
        where: { academicYearId: currentYear.id },
        orderBy: { unitName: "asc" },
      }),
      prisma.calendarEvent.findMany({
        where: { academicYearId: currentYear.id },
        orderBy: { startDate: "asc" },
      }),
    ]);

    return NextResponse.json({ currentYear, distributions, events, archives });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  const rl = checkRateLimit(req, "publikasi-patch", 30, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, ["ADMIN_AKADEMIK", "VP_AKADEMIK", "PRINCIPAL", "HEAD_LEVEL"]);

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID unit distribusi wajib disertakan." }, { status: 400 });
    }

    const existing = await prisma.unitDistribution.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Unit distribusi tidak ditemukan." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateDistributionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data distribusi tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await prisma.unitDistribution.update({
      where: { id },
      data: {
        status: parsed.data.status,
        confirmedAt: parsed.data.status === "DIKONFIRMASI" ? new Date() : null,
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: existing.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "DISTRIBUTION_UPDATED",
        entityType: "UNIT_DISTRIBUTION",
        entityId: id,
        summary: `Memperbarui status distribusi "${existing.unitName}" menjadi ${parsed.data.status}`,
        beforeSnapshot: { status: existing.status },
        afterSnapshot: { status: updated.status },
      },
    });

    return NextResponse.json({ distribution: updated });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
