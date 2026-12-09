import { NextRequest, NextResponse } from "next/server";
import { Curriculum, GradeLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "public-calendar", 100, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const { searchParams } = new URL(req.url);
    const curriculum = searchParams.get("curriculum") as Curriculum | null;
    const grade = searchParams.get("grade") as GradeLevel | null;
    const search = searchParams.get("search")?.trim();

    // Prefer current year if APPROVED, otherwise latest APPROVED academic year
    const approvedYear =
      (await prisma.academicYear.findFirst({
        where: { isCurrent: true, status: "APPROVED" },
      })) ??
      (await prisma.academicYear.findFirst({
        where: { status: "APPROVED" },
        orderBy: { lockedAt: "desc" },
      }));

    if (!approvedYear) {
      return NextResponse.json({ academicYear: null, events: [] });
    }

    const events = await prisma.calendarEvent.findMany({
      where: {
        academicYearId: approvedYear.id,
        isPublished: true,
        ...(curriculum ? { curriculum } : {}),
        ...(grade && grade !== "SEMUA_JENJANG"
          ? { grade: { in: [grade, "SEMUA_JENJANG"] } }
          : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { startDate: "asc" },
    });

    return NextResponse.json({ academicYear: approvedYear, events });
  } catch (err) {
    console.error("Public calendar error:", err);
    return NextResponse.json(
      { error: "Gagal memuat kalender publik." },
      { status: 500 }
    );
  }
}
