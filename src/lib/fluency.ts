import type { AppData, Lesson } from './types';

export interface FluencyPoint {
  date: string;
  lessonId: string;
  read: number;
  errors: number;
  /** Words correct in the minute. */
  wcpm: number;
}

/** A lesson's saved drill results, by student. An older result with no student counts for a lesson with one student. */
export function lessonFluency(lesson: Lesson): { studentId: string; read: number; errors: number }[] {
  const out: { studentId: string; read: number; errors: number }[] = [];
  for (const part of lesson.parts) {
    if (part.fluencyResults?.length) out.push(...part.fluencyResults);
    else if (part.fluencyResult && lesson.studentIds.length === 1) out.push({ studentId: lesson.studentIds[0], ...part.fluencyResult });
  }
  return out;
}

/** One student's words correct per minute over time, oldest first. */
export function fluencyHistory(data: Pick<AppData, 'lessons'>, studentId: string): FluencyPoint[] {
  const points: FluencyPoint[] = [];
  for (const lesson of data.lessons) {
    for (const r of lessonFluency(lesson)) {
      if (r.studentId !== studentId) continue;
      points.push({ date: lesson.date, lessonId: lesson.id, read: r.read, errors: r.errors, wcpm: Math.max(0, r.read - r.errors) });
    }
  }
  return points.sort((a, b) => a.date.localeCompare(b.date) || a.lessonId.localeCompare(b.lessonId));
}

/** Plain-text table of the points, for copying or reading without the chart. */
export function fluencyText(name: string, points: FluencyPoint[]): string {
  return [`${name}: words correct per minute`, ...points.map((p) => `${p.date}  ${p.wcpm} (${p.read} read, ${p.errors} errors)`)].join('\n');
}
