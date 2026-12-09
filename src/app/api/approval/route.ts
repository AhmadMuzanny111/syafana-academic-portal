import { NextRequest, NextResponse } from "next/server";
import { CalendarStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { approvalActionSchema } from "@/lib/security/schemas";
import {
  GuardError,
  guardErrorResponse,
  requireActor,
  requireRole,
} from "@/lib/security/guards";
import { detectConflicts } from "@/lib/conflict-engine";

function bumpMinorVersion(version: string): string {
  const match = version.match(/^v(\d+)\.(\d+)$/);
  if (!match) return "v1.1";
  const major = Number(match[1]);
  const minor = Number(match[2]) + 1;
  return `v${major}.${minor}`;
}

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "approval-get", 100, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    await requireActor();
    const academicYear = await prisma.academicYear.findFirst({
      where: { isCurrent: true },
    });

    if (!academicYear) {
      return NextResponse.json({ academicYear: null, auditLogs: [], conflictCount: 0 });
    }

    const [auditLogs, events] = await Promise.all([
      prisma.auditLog.findMany({
        where: { academicYearId: academicYear.id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.calendarEvent.findMany({
        where: { academicYearId: academicYear.id },
      }),
    ]);

    const conflicts = detectConflicts(events);

    return NextResponse.json({
      academicYear,
      auditLogs,
      conflictCount: conflicts.length,
      eventCount: events.length,
    });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "approval-post", 25, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    const body = await req.json();
    const parsed = approvalActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Permintaan aksi pengesahan tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const academicYear = parsed.data.academicYearId
      ? await prisma.academicYear.findUnique({ where: { id: parsed.data.academicYearId } })
      : await prisma.academicYear.findFirst({ where: { isCurrent: true } });

    if (!academicYear) {
      return NextResponse.json({ error: "Tahun ajaran tidak ditemukan." }, { status: 404 });
    }

    const { action, note } = parsed.data;
    const beforeSnapshot = {
      status: academicYear.status,
      version: academicYear.version,
      lockedAt: academicYear.lockedAt,
      approvedBy: academicYear.approvedBy,
    };

    let nextStatus: CalendarStatus = academicYear.status;
    let nextVersion = academicYear.version;
    let lockedAt = academicYear.lockedAt;
    let approvedBy = academicYear.approvedBy;
    let rejectionNote = academicYear.rejectionNote;
    let auditAction = "STATUS_TRANSITION";
    let summary = "";

    if (action === "SUBMIT_TO_REVIEW") {
      requireRole(actor, ["ADMIN_AKADEMIK", "HEAD_LEVEL"]);
      if (academicYear.status !== "DRAFT" && academicYear.status !== "REJECTED") {
        throw new GuardError(
          `Tidak dapat mengajukan ke Review Guru dari status ${academicYear.status}.`,
          409,
          "INVALID_WORKFLOW_STATE"
        );
      }
      nextStatus = "REVIEW_GURU";
      rejectionNote = null;
      summary = "Mengajukan draf kalender ke tahap Review Guru & Head Level.";
    } else if (action === "SUBMIT_TO_VP") {
      requireRole(actor, ["HEAD_LEVEL", "VP_AKADEMIK", "ADMIN_AKADEMIK"]);
      if (academicYear.status !== "REVIEW_GURU") {
        throw new GuardError(
          `Kalender harus berada pada tahap Review Guru sebelum diajukan ke VP Akademik.`,
          409,
          "INVALID_WORKFLOW_STATE"
        );
      }
      nextStatus = "PENGAJUAN_VP";
      summary = "Mengajukan kalender tervalidasi ke VP Akademik & Yayasan untuk pengesahan.";
    } else if (action === "APPROVE") {
      requireRole(actor, ["YAYASAN", "PRINCIPAL"]);
      if (academicYear.status !== "PENGAJUAN_VP") {
        throw new GuardError(
          "Pengesahan Yayasan hanya dapat dilakukan setelah tahap Pengajuan VP.",
          409,
          "INVALID_WORKFLOW_STATE"
        );
      }
      nextStatus = "APPROVED";
      lockedAt = new Date();
      approvedBy = `${actor.name} (${actor.role})`;
      rejectionNote = null;
      auditAction = "CALENDAR_APPROVED";
      summary = `Mengesahkan Kalender Akademik ${academicYear.code} (${academicYear.version}) menjadi APPROVED & terkunci read-only.`;
    } else if (action === "REJECT") {
      requireRole(actor, ["YAYASAN", "PRINCIPAL", "VP_AKADEMIK"]);
      if (!note || note.length < 5) {
        throw new GuardError(
          "Catatan revisi wajib diisi minimal 5 karakter saat menolak pengajuan.",
          400,
          "REJECTION_NOTE_REQUIRED"
        );
      }
      nextStatus = "REJECTED";
      lockedAt = null;
      rejectionNote = note;
      auditAction = "CALENDAR_REJECTED";
      summary = `Mengembalikan draf kalender dengan catatan revisi: "${note}"`;
    } else if (action === "POLICY_REVISION") {
      requireRole(actor, ["YAYASAN", "VP_AKADEMIK"]);
      if (academicYear.status !== "APPROVED") {
        throw new GuardError(
          "Policy Revision hanya berlaku untuk kalender berstatus APPROVED.",
          409,
          "INVALID_WORKFLOW_STATE"
        );
      }
      nextStatus = "DRAFT";
      nextVersion = bumpMinorVersion(academicYear.version);
      lockedAt = null;
      approvedBy = null;
      auditAction = "POLICY_REVISION";
      summary = `Membuka Policy Revision baru (${academicYear.version} -> ${nextVersion}). Kalender dibuka kembali ke status DRAFT.`;
    }

    const updated = await prisma.academicYear.update({
      where: { id: academicYear.id },
      data: {
        status: nextStatus,
        version: nextVersion,
        lockedAt,
        approvedBy,
        rejectionNote,
      },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: academicYear.id,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: auditAction,
        entityType: "ACADEMIC_YEAR",
        entityId: academicYear.id,
        summary,
        beforeSnapshot,
        afterSnapshot: {
          status: updated.status,
          version: updated.version,
          lockedAt: updated.lockedAt,
          approvedBy: updated.approvedBy,
          rejectionNote: updated.rejectionNote,
        },
      },
    });

    return NextResponse.json({ academicYear: updated });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
