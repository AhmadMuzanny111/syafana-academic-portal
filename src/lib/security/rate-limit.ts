import { NextRequest, NextResponse } from "next/server";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

/**
 * Lightweight sliding-window in-memory rate limiter for API routes.
 * Limits abusive bursts per IP + route namespace.
 */
export function checkRateLimit(
  req: NextRequest,
  namespace: string,
  maxRequests = 60,
  windowMs = 60_000
): { allowed: boolean; response?: NextResponse } {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";
  const key = `${namespace}:${ip}`;
  const now = Date.now();

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  existing.count += 1;
  if (existing.count > maxRequests) {
    const retryAfter = Math.ceil((existing.resetAt - now) / 1000);
    return {
      allowed: false,
      response: NextResponse.json(
        {
          error: "Terlalu banyak permintaan. Silakan coba beberapa saat lagi.",
          code: "RATE_LIMIT_EXCEEDED",
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      ),
    };
  }

  return { allowed: true };
}
