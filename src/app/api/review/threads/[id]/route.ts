import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createReplySchema, updateThreadStatusSchema } from "@/lib/security/schemas";
import { guardErrorResponse, requireActor, requireRole } from "@/lib/security/guards";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "review-reply-post", 40, 60_000);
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

    const { id } = await context.params;
    const thread = await prisma.reviewThread.findUnique({ where: { id } });
    if (!thread) {
      return NextResponse.json({ error: "Utas diskusi tidak ditemukan." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = createReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Isi balasan tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const reply = await prisma.reviewReply.create({
      data: {
        threadId: id,
        authorId: actor.id,
        authorRole: actor.role,
        body: parsed.data.body,
      },
      include: {
        author: { select: { id: true, name: true, role: true } },
      },
    });

    await prisma.reviewThread.update({
      where: { id },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ reply }, { status: 201 });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "review-status-patch", 30, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await requireActor();
    requireRole(actor, ["ADMIN_AKADEMIK", "HEAD_LEVEL", "VP_AKADEMIK", "PRINCIPAL"]);
    const { id } = await context.params;

    const existing = await prisma.reviewThread.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Utas tidak ditemukan." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updateThreadStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Status tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await prisma.reviewThread.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    await prisma.auditLog.create({
      data: {
        academicYearId: existing.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "REVIEW_STATUS_UPDATED",
        entityType: "REVIEW_THREAD",
        entityId: id,
        summary: `Mengubah status utas "${existing.title}" menjadi ${parsed.data.status}`,
        beforeSnapshot: { status: existing.status },
        afterSnapshot: { status: parsed.data.status },
      },
    });

    return NextResponse.json({ thread: updated });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "review-thread-delete", 20, 60_000);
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
    const { id } = await context.params;

    const existing = await prisma.reviewThread.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Utas tidak ditemukan." }, { status: 404 });
    }

    const isPrivileged = ["ADMIN_AKADEMIK", "VP_AKADEMIK", "PRINCIPAL"].includes(actor.role);
    if (!isPrivileged && existing.authorId !== actor.id) {
      return NextResponse.json(
        { error: "Hanya pembuat utas atau Admin/VP/Kepala Sekolah yang dapat menghapus utas ini." },
        { status: 403 }
      );
    }

    await prisma.reviewThread.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        academicYearId: existing.academicYearId,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "REVIEW_THREAD_DELETED",
        entityType: "REVIEW_THREAD",
        entityId: id,
        summary: `Menghapus utas diskusi "${existing.title}"`,
        beforeSnapshot: { title: existing.title, status: existing.status },
      },
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
