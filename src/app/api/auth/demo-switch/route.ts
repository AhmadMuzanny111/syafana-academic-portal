import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getActiveActor, guardErrorResponse } from "@/lib/security/guards";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "demo-switch-get", 120, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const session = await auth();
    const isAuthenticated = Boolean(session?.user?.id);
    const actor = isAuthenticated ? await getActiveActor() : null;

    let pendingApprovalCount = 0;
    if (isAuthenticated) {
      const currentYear = await prisma.academicYear.findFirst({
        where: { isCurrent: true },
        select: { status: true },
      });
      if (
        currentYear &&
        ["DRAFT", "REVIEW_GURU", "PENGAJUAN_VP", "REJECTED"].includes(currentYear.status)
      ) {
        pendingApprovalCount = 1;
      }
    }

    return NextResponse.json({ actor, isAuthenticated, pendingApprovalCount });
  } catch (err) {
    return guardErrorResponse(err);
  }
}
