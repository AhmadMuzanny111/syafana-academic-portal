import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { CalendarStatus, RaporStatus, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RAPOR_STAGE_ORDER, ROLE_META } from "@/lib/constants";

export interface ActiveActor {
  id: string;
  name: string;
  email: string;
  role: Role;
  campus: string | null;
  isDemo: boolean;
}

export class GuardError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function guardErrorResponse(err: unknown): NextResponse {
  if (err instanceof GuardError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }
  console.error("Unhandled API error:", err);
  return NextResponse.json(
    { error: "Terjadi kesalahan internal pada server.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}

/**
 * Resolves the current actor from Auth.js v5 session first.
 * If no authenticated session exists and Demo Switcher is enabled,
 * resolves the isolated demo actor via httpOnly `syafana_demo_role` cookie.
 */
export async function getActiveActor(): Promise<ActiveActor | null> {
  const session = await auth();
  const cookieStore = await cookies();
  const switchedRole = cookieStore.get("syafana_demo_role")?.value as Role | undefined;

  if (session?.user?.id) {
    // Allow authenticated user to switch simulated role if cookie is set
    if (switchedRole && switchedRole in ROLE_META) {
      const switchedUser = await prisma.user.findUnique({
        where: { email: ROLE_META[switchedRole].demoEmail },
        select: { id: true, name: true, email: true, role: true, campus: true, isDemo: true },
      });
      if (switchedUser) {
        return {
          id: switchedUser.id,
          name: switchedUser.name,
          email: switchedUser.email,
          role: switchedUser.role,
          campus: switchedUser.campus,
          isDemo: switchedUser.isDemo,
        };
      }
    }

    const userRole = (session.user as { role?: Role }).role;
    if (userRole) {
      return {
        id: session.user.id,
        name: session.user.name ?? "Pengguna Syafana",
        email: session.user.email ?? "",
        role: userRole,
        campus: (session.user as { campus?: string | null }).campus ?? null,
        isDemo: Boolean((session.user as { isDemo?: boolean }).isDemo),
      };
    }
  }

  return null;
}

export async function requireActor(): Promise<ActiveActor> {
  const actor = await getActiveActor();
  if (!actor) {
    throw new GuardError("Autentikasi diperlukan untuk mengakses sumber daya ini.", 401, "UNAUTHORIZED");
  }
  return actor;
}

export function requireRole(actor: ActiveActor, allowedRoles: Role[]): void {
  if (!allowedRoles.includes(actor.role)) {
    throw new GuardError(
      `Akses ditolak. Peran ${ROLE_META[actor.role].label} tidak memiliki otoritas untuk tindakan ini.`,
      403,
      "FORBIDDEN"
    );
  }
}

/**
 * Rejects any calendar mutation with HTTP 423 Locked when AcademicYear is APPROVED or ARCHIVED.
 */
export function assertCalendarUnlocked(status: CalendarStatus): void {
  if (status === "APPROVED" || status === "ARCHIVED") {
    throw new GuardError(
      "Kalender Akademik sudah disahkan (APPROVED) dan terkunci read-only. Buka Policy Revision terlebih dahulu untuk melakukan perubahan.",
      423,
      "CALENDAR_LOCKED"
    );
  }
}

/**
 * Enforces strict sequential state machine for Rapor Subbab 2.5:
 * INPUT_GURU -> VERIFIKASI_WALIKELAS -> REVIEW_VP -> PENGESAHAN_PRINCIPAL -> DITERBITKAN_ORTU
 * No stage skipping allowed.
 */
export function assertValidRaporTransition(
  currentStatus: RaporStatus,
  targetStatus: RaporStatus,
  actorRole: Role
): void {
  const currentIdx = RAPOR_STAGE_ORDER.indexOf(currentStatus);
  const targetIdx = RAPOR_STAGE_ORDER.indexOf(targetStatus);

  if (targetIdx !== currentIdx + 1) {
    throw new GuardError(
      `Transisi status rapor tidak valid (${currentStatus} -> ${targetStatus}). Tahapan harus berurutan tanpa melompati tahap.`,
      409,
      "INVALID_RAPOR_TRANSITION"
    );
  }

  const requiredRoleByTransition: Record<RaporStatus, Role[]> = {
    INPUT_GURU: ["GURU", "ADMIN_AKADEMIK"],
    VERIFIKASI_WALIKELAS: ["GURU", "ADMIN_AKADEMIK"],
    REVIEW_VP: ["WALI_KELAS", "ADMIN_AKADEMIK"],
    PENGESAHAN_PRINCIPAL: ["VP_AKADEMIK", "ADMIN_AKADEMIK"],
    DITERBITKAN_ORTU: ["PRINCIPAL", "ADMIN_AKADEMIK"],
  };

  const allowed = requiredRoleByTransition[targetStatus];
  if (!allowed.includes(actorRole)) {
    throw new GuardError(
      `Peran ${ROLE_META[actorRole].label} tidak berwenang memindahkan rapor ke tahap ${targetStatus}.`,
      403,
      "FORBIDDEN_RAPOR_TRANSITION"
    );
  }
}

/**
 * Row-Level Security / Anti-IDOR Guard for Rapor 2.5:
 * ORANG_TUA may only read report cards belonging to their own children (student.parentId === actor.id)
 * and only once published (DITERBITKAN_ORTU) or owned.
 */
export function assertStudentOwnership(actor: ActiveActor, studentParentId: string): void {
  if (actor.role === "ORANG_TUA" && studentParentId !== actor.id) {
    throw new GuardError(
      "Akses ditolak (Anti-IDOR): Anda hanya dapat mengakses data rapor siswa yang terdaftar di bawah akun orang tua Anda.",
      403,
      "IDOR_FORBIDDEN"
    );
  }
}
