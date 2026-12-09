import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { autoResolveConflictSchema } from "@/lib/security/schemas";
import {
  assertCalendarUnlocked,
  guardErrorResponse,
  requireActor,
  requireRole,
} from "@/lib/security/guards";
import { findNearestAvailableWorkday } from "@/lib/conflict-engine";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "conflict-resolve", 30, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, ["ADMIN_AKADEMIK", "VP_AKADEMIK", "HEAD_LEVEL"]);

    const body = await req.json();
    const parsed = autoResolveConflictSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ID agenda tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const targetEvent = await prisma.calendarEvent.findUnique({
      where: { id: parsed.data.eventId },
      include: { academicYear: true },
    });

    if (!targetEvent) {
      return NextResponse.json({ error: "Agenda tidak ditemukan." }, { status: 404 });
    }

    assertCalendarUnlocked(targetEvent.academicYear.status);

    const allEvents = await prisma.calendarEvent.findMany({
      where: { academicYearId: targetEvent.academicYearId },
    });

    const { newStartDate, newEndDate } = findNearestAvailableWorkday(targetEvent, allEvents);

    const updated = await prisma.calendarEvent.update({
      where: { id: targetEvent.id },
      data: {
        startDate: newStartDate,
        endDate: newEndDate,
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: targetEvent.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "CONFLICT_AUTO_RESOLVED",
        entityType: "CALENDAR_EVENT",
        entityId: targetEvent.id,
        summary: `Resolusi otomatis bentrok "${targetEvent.title}" ke hari kerja kosong ${newStartDate.toISOString().slice(0, 10)}`,
        beforeSnapshot: {
          startDate: targetEvent.startDate.toISOString(),
          endDate: targetEvent.endDate.toISOString(),
        },
        afterSnapshot: {
          startDate: newStartDate.toISOString(),
          endDate: newEndDate.toISOString(),
        },
      },
    });

    return NextResponse.json({ event: updated });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
