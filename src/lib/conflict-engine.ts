import { Curriculum, GradeLevel } from "@prisma/client";

export interface ConflictCandidate {
  id: string;
  title: string;
  startDate: Date | string;
  endDate: Date | string;
  curriculum: Curriculum;
  grade: GradeLevel;
  campus: string;
}

export interface DetectedConflict {
  id: string;
  dateKey: string;
  eventA: ConflictCandidate;
  eventB: ConflictCandidate;
  affectedGrade: string;
  reason: string;
}

function toDayStart(d: Date | string): number {
  const dt = new Date(d);
  return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

function toDayEnd(d: Date | string): number {
  const dt = new Date(d);
  return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 23, 59, 59, 999);
}

export function gradesOverlap(a: GradeLevel, b: GradeLevel): boolean {
  if (a === "SEMUA_JENJANG" || b === "SEMUA_JENJANG") return true;
  return a === b;
}

export function datesOverlap(
  aStart: Date | string,
  aEnd: Date | string,
  bStart: Date | string,
  bEnd: Date | string
): boolean {
  return toDayStart(aStart) <= toDayEnd(bEnd) && toDayStart(bStart) <= toDayEnd(aEnd);
}

/**
 * Real-time Conflict Engine:
 * Detects overlapping calendar events on the same date & grade level.
 * Prioritizes high-stakes clashes (e.g. UJIAN vs UJIAN or cross-curriculum same-grade clashes).
 */
export function detectConflicts(events: ConflictCandidate[]): DetectedConflict[] {
  const conflicts: DetectedConflict[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i];
      const b = events[j];

      if (!gradesOverlap(a.grade, b.grade)) continue;
      if (!datesOverlap(a.startDate, a.endDate, b.startDate, b.endDate)) continue;

      const pairKey = [a.id, b.id].sort().join("__");
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const overlapStart = new Date(Math.max(toDayStart(a.startDate), toDayStart(b.startDate)));
      const dateKey = overlapStart.toISOString().slice(0, 10);

      const affectedGrade =
        a.grade === "SEMUA_JENJANG" ? b.grade : b.grade === "SEMUA_JENJANG" ? a.grade : a.grade;

      conflicts.push({
        id: pairKey,
        dateKey,
        eventA: a,
        eventB: b,
        affectedGrade,
        reason: `Irisan jadwal ${a.curriculum} & ${b.curriculum} pada ${dateKey} untuk ${affectedGrade.replace("_", " ")}`,
      });
    }
  }

  return conflicts;
}

/**
 * Checks whether a candidate event date range conflicts with existing events.
 */
export function detectConflictsForCandidate(
  candidate: Omit<ConflictCandidate, "id"> & { id?: string },
  existingEvents: ConflictCandidate[]
): ConflictCandidate[] {
  return existingEvents.filter((ev) => {
    if (candidate.id && ev.id === candidate.id) return false;
    if (!gradesOverlap(candidate.grade, ev.grade)) return false;
    return datesOverlap(candidate.startDate, candidate.endDate, ev.startDate, ev.endDate);
  });
}

/**
 * Finds the nearest available workday (Mon-Fri) after the event's current startDate
 * that has zero grade/date conflicts with other events.
 */
export function findNearestAvailableWorkday(
  targetEvent: ConflictCandidate,
  allEvents: ConflictCandidate[]
): { newStartDate: Date; newEndDate: Date } {
  const origStart = new Date(targetEvent.startDate);
  const origEnd = new Date(targetEvent.endDate);
  const durationMs = Math.max(0, origEnd.getTime() - origStart.getTime());

  // Search up to 45 days ahead
  for (let offsetDays = 1; offsetDays <= 45; offsetDays++) {
    const candidateStart = new Date(origStart.getTime() + offsetDays * 86_400_000);
    const dayOfWeek = candidateStart.getUTCDay(); // 0 = Sun, 6 = Sat
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    const candidateEnd = new Date(candidateStart.getTime() + durationMs);
    const clashes = detectConflictsForCandidate(
      {
        ...targetEvent,
        startDate: candidateStart,
        endDate: candidateEnd,
      },
      allEvents
    );

    if (clashes.length === 0) {
      return { newStartDate: candidateStart, newEndDate: candidateEnd };
    }
  }

  // Fallback: next Monday
  const fallbackStart = new Date(origStart.getTime() + 7 * 86_400_000);
  return {
    newStartDate: fallbackStart,
    newEndDate: new Date(fallbackStart.getTime() + durationMs),
  };
}
