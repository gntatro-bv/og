// Service minutes: what each student got each day, and missed sessions with why.
// Kept separate from lessons so a missed day with no lesson can be logged too.

import { newId } from './store';
import type { AppData, Lesson, ServiceEntry } from './types';

export const MISSED_REASONS = [
  'Student absent',
  'Teacher absent',
  'School event or assembly',
  'Testing',
  'Student unavailable (behavior or health)',
  'Other',
];

export const DEFAULT_MINUTES = 30;

/** Minutes since the lesson was made, if it was today and that's sensible; otherwise the usual length. */
export function suggestedMinutes(lesson: Lesson, now: Date = new Date()): number {
  const started = new Date(lesson.createdAt).getTime();
  const mins = Math.round((now.getTime() - started) / 60000);
  return mins >= 5 && mins <= 120 ? mins : DEFAULT_MINUTES;
}

/**
 * The service entries for a lesson: minutes for each student who was there,
 * a missed session for each who wasn't. Replaces any earlier entries for it.
 */
export function logLessonService(
  data: AppData,
  lesson: Lesson,
  minutes: number,
  absent: { studentId: string; reason: string }[],
): AppData {
  const away = new Map(absent.map((a) => [a.studentId, a.reason]));
  const entries: ServiceEntry[] = lesson.studentIds.map((studentId) =>
    away.has(studentId)
      ? { id: newId('svc'), date: lesson.date, studentId, minutes, status: 'missed', reason: away.get(studentId), lessonId: lesson.id }
      : { id: newId('svc'), date: lesson.date, studentId, minutes, status: 'delivered', lessonId: lesson.id },
  );
  return {
    ...data,
    serviceLog: [...data.serviceLog.filter((e) => e.lessonId !== lesson.id), ...entries],
  };
}

/** A missed session with no lesson, for each of these students. */
export function logMissed(
  data: AppData,
  date: string,
  studentIds: string[],
  minutes: number,
  reason: string,
  note = '',
): AppData {
  const entries: ServiceEntry[] = studentIds.map((studentId) => ({
    id: newId('svc'),
    date,
    studentId,
    minutes,
    status: 'missed',
    reason,
    ...(note.trim() ? { note: note.trim() } : {}),
  }));
  return { ...data, serviceLog: [...data.serviceLog, ...entries] };
}

export interface ServiceTotals {
  studentId: string;
  delivered: number;
  missed: number;
  sessions: number;
  missedSessions: number;
}

export function serviceTotals(entries: ServiceEntry[], studentIds: string[]): ServiceTotals[] {
  return studentIds.map((studentId) => {
    const mine = entries.filter((e) => e.studentId === studentId);
    const got = mine.filter((e) => e.status === 'delivered');
    const lost = mine.filter((e) => e.status === 'missed');
    return {
      studentId,
      delivered: got.reduce((n, e) => n + e.minutes, 0),
      missed: lost.reduce((n, e) => n + e.minutes, 0),
      sessions: got.length,
      missedSessions: lost.length,
    };
  });
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function serviceCsv(data: AppData, entries: ServiceEntry[]): string {
  const name = (id: string) => data.students.find((s) => s.id === id)?.name ?? 'Removed student';
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date) || name(a.studentId).localeCompare(name(b.studentId)))
    .map((e) => [e.date, name(e.studentId), e.status === 'delivered' ? 'Delivered' : 'Missed', e.minutes, e.reason ?? '', e.note ?? '']);
  return [['Date', 'Student', 'Service', 'Minutes', 'Reason', 'Note'], ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}
