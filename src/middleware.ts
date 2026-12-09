import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = [
  "/kalender",
  "/review",
  "/approval",
  "/publikasi",
  "/rapor",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasSessionCookie =
    Boolean(req.cookies.get("authjs.session-token")?.value) ||
    Boolean(req.cookies.get("__Secure-authjs.session-token")?.value);

  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    loginUrl.searchParams.set("reason", "auth_required");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/kalender/:path*",
    "/review/:path*",
    "/approval/:path*",
    "/publikasi/:path*",
    "/rapor/:path*",
  ],
};
