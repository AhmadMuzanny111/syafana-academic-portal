import { NextRequest, NextResponse } from "next/server";
import { Curriculum, GradeLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createEventSchema } from "@/lib/security/schemas";
import {
  assertCalendarUnlocked,
  guardErrorResponse,
  requireActor,
  requireRole,
} from "@/lib/security/guards";
import { detectConflicts } from "@/lib/conflict-engine";

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "calendar-events-get", 120, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    await requireActor();
    const { searchParams } = new URL(req.url);
    const academicYearId = searchParams.get("academicYearId");
    const curriculum = searchParams.get("curriculum") as Curriculum | null;
    const grade = searchParams.get("grade") as GradeLevel | null;
    const campus = searchParams.get("campus");
    const search = searchParams.get("search")?.trim();

    const academicYear = academicYearId
      ? await prisma.academicYear.findUnique({ where: { id: academicYearId } })
      : await prisma.academicYear.findFirst({ where: { isCurrent: true } });

    if (!academicYear) {
      return NextResponse.json({ academicYear: null, events: [], conflicts: [] });
    }

    const allYearEvents = await prisma.calendarEvent.findMany({
      where: { academicYearId: academicYear.id },
      orderBy: { startDate: "asc" },
    });

    const conflicts = detectConflicts(allYearEvents);

    const filteredEvents = allYearEvents.filter((ev) => {
      if (curriculum && ev.curriculum !== curriculum) return false;
      // Selecting a specific grade STILL includes SEMUA_JENJANG events
      if (grade && grade !== "SEMUA_JENJANG") {
        if (ev.grade !== grade && ev.grade !== "SEMUA_JENJANG") return false;
      }
      if (campus && campus !== "Semua Kampus" && campus !== "Semua Cabang") {
        if (
          ev.campus !== campus &&
          ev.campus !== "Semua Kampus" &&
          ev.campus !== "Semua Cabang"
        )
          return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const match =
          ev.title.toLowerCase().includes(q) ||
          (ev.description ?? "").toLowerCase().includes(q) ||
          ev.campus.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return NextResponse.json({
      academicYear,
      events: filteredEvents,
      conflicts,
    });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "calendar-events-post", 40, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, ["ADMIN_AKADEMIK", "VP_AKADEMIK", "HEAD_LEVEL"]);

    const body = await req.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data agenda tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const academicYear = parsed.data.academicYearId
      ? await prisma.academicYear.findUnique({ where: { id: parsed.data.academicYearId } })
      : await prisma.academicYear.findFirst({ where: { isCurrent: true } });

    if (!academicYear) {
      return NextResponse.json({ error: "Tahun ajaran tidak ditemukan." }, { status: 404 });
    }

    // 423 Locked guard
    assertCalendarUnlocked(academicYear.status);

    const created = await prisma.calendarEvent.create({
      data: {
        academicYearId: academicYear.id,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        startDate: new Date(parsed.data.startDate),
        endDate: new Date(parsed.data.endDate),
        curriculum: parsed.data.curriculum,
        grade: parsed.data.grade,
        campus: parsed.data.campus,
        category: parsed.data.category,
        isPublished: parsed.data.isPublished,
        createdById: actor.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: academicYear.id,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "EVENT_CREATED",
        entityType: "CALENDAR_EVENT",
        entityId: created.id,
        summary: `Menambahkan agenda "${created.title}" (${created.curriculum} - ${created.grade})`,
        beforeSnapshot: undefined,
        afterSnapshot: {
          title: created.title,
          startDate: created.startDate.toISOString(),
          endDate: created.endDate.toISOString(),
          curriculum: created.curriculum,
          grade: created.grade,
          campus: created.campus,
        },
      },
    });

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
