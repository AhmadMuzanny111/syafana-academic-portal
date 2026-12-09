import { NextRequest, NextResponse } from "next/server";
import { demoSwitchSchema } from "@/lib/security/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getActiveActor, guardErrorResponse } from "@/lib/security/guards";

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "demo-switch-get", 120, 60_000);
  if (!rl.allowed) return rl.response!;

  try {
    const actor = await getActiveActor();
    return NextResponse.json({ actor });
  } catch (err) {
    return guardErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "demo-switch-post", 30, 60_000);
  if (!rl.allowed) return rl.response!;

  if (process.env.NEXT_PUBLIC_ENABLE_DEMO_SWITCHER === "false") {
    return NextResponse.json(
      { error: "Mode simulasi demo dinonaktifkan.", code: "DEMO_DISABLED" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = demoSwitchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Peran tidak valid.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const res = NextResponse.json({ ok: true, role: parsed.data.role, isDemo: true });
    res.cookies.set("syafana_demo_role", parsed.data.role, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch (err) {
    return guardErrorResponse(err);
  }
}
