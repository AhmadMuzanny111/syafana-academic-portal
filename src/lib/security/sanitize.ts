/**
 * Strips dangerous HTML/script payloads and control characters from user input
 * to prevent stored XSS and injection attacks.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

export function sanitizeOptionalText(input?: string | null): string | null {
  if (input === undefined || input === null) return null;
  const cleaned = sanitizeText(input);
  return cleaned.length > 0 ? cleaned : null;
}
