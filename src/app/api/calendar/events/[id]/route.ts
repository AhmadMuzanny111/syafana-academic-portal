import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { updateEventSchema } from "@/lib/security/schemas";
import {
  assertCalendarUnlocked,
  guardErrorResponse,
  requireActor,
  requireRole,
} from "@/lib/security/guards";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "calendar-event-patch", 40, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, ["ADMIN_AKADEMIK", "VP_AKADEMIK", "HEAD_LEVEL"]);
    const { id } = await context.params;

    const existing = await prisma.calendarEvent.findUnique({
      where: { id },
      include: { academicYear: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Agenda tidak ditemukan." }, { status: 404 });
    }

    assertCalendarUnlocked(existing.academicYear.status);

    const body = await req.json();
    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data pembaruan tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const nextStart = parsed.data.startDate ? new Date(parsed.data.startDate) : existing.startDate;
    const nextEnd = parsed.data.endDate ? new Date(parsed.data.endDate) : existing.endDate;
    if (nextEnd.getTime() < nextStart.getTime()) {
      return NextResponse.json(
        { error: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." },
        { status: 400 }
      );
    }

    const updated = await prisma.calendarEvent.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.startDate !== undefined ? { startDate: nextStart } : {}),
        ...(parsed.data.endDate !== undefined ? { endDate: nextEnd } : {}),
        ...(parsed.data.curriculum !== undefined ? { curriculum: parsed.data.curriculum } : {}),
        ...(parsed.data.grade !== undefined ? { grade: parsed.data.grade } : {}),
        ...(parsed.data.campus !== undefined ? { campus: parsed.data.campus } : {}),
        ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
        ...(parsed.data.isPublished !== undefined ? { isPublished: parsed.data.isPublished } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: existing.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "EVENT_UPDATED",
        entityType: "CALENDAR_EVENT",
        entityId: id,
        summary: `Memperbarui agenda "${updated.title}"`,
        beforeSnapshot: {
          title: existing.title,
          startDate: existing.startDate.toISOString(),
          endDate: existing.endDate.toISOString(),
          curriculum: existing.curriculum,
          grade: existing.grade,
          campus: existing.campus,
        },
        afterSnapshot: {
          title: updated.title,
          startDate: updated.startDate.toISOString(),
          endDate: updated.endDate.toISOString(),
          curriculum: updated.curriculum,
          grade: updated.grade,
          campus: updated.campus,
        },
      },
    });

    return NextResponse.json({ event: updated });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "calendar-event-delete", 30, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, ["ADMIN_AKADEMIK", "VP_AKADEMIK"]);
    const { id } = await context.params;

    const existing = await prisma.calendarEvent.findUnique({
      where: { id },
      include: { academicYear: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Agenda tidak ditemukan." }, { status: 404 });
    }

    assertCalendarUnlocked(existing.academicYear.status);

    await prisma.calendarEvent.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        academicYearId: existing.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "EVENT_DELETED",
        entityType: "CALENDAR_EVENT",
        entityId: id,
        summary: `Menghapus agenda "${existing.title}"`,
        beforeSnapshot: {
          title: existing.title,
          startDate: existing.startDate.toISOString(),
          endDate: existing.endDate.toISOString(),
          curriculum: existing.curriculum,
          grade: existing.grade,
        },
        afterSnapshot: undefined,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
