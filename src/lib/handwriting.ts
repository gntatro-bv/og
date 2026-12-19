// Handwriting: letter of the day.
//
// The letter comes from the handwriting sequence, moving on one letter each
// school day (weekdays that aren't marked as days off) from the start date,
// and going round again after the last letter. Handwriting misses are kept
// for reporting only: they don't change what the drills or word lists pick.

import { localDate } from './store';
import type { HandwritingPrefs } from './types';

function parse(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isSchoolDay(date: string, prefs: HandwritingPrefs): boolean {
  const day = parse(date).getDay();
  return day !== 0 && day !== 6 && !prefs.daysOff.includes(date);
}

/** School days from the start date up to (not including) the given date. Negative before the start. */
export function schoolDaysBetween(start: string, date: string, prefs: HandwritingPrefs): number {
  if (date === start) return 0;
  const forward = date > start;
  let count = 0;
  const d = parse(forward ? start : date);
  const end = forward ? date : start;
  for (let guard = 0; localDate(d) < end && guard < 4000; guard++) {
    if (isSchoolDay(localDate(d), prefs)) count++;
    d.setDate(d.getDate() + 1);
  }
  return forward ? count : -count;
}

export function letterOfTheDay(date: string, prefs: HandwritingPrefs): string | null {
  if (!prefs.sequence.length) return null;
  const n = schoolDaysBetween(prefs.startDate, date, prefs);
  const len = prefs.sequence.length;
  return prefs.sequence[((n % len) + len) % len];
}

/** "a b c, d" or "abc" -> letters, keeping the teacher's order. */
export function parseSequence(input: string): string[] {
  const parts = /[\s,]/.test(input.trim()) ? input.split(/[\s,]+/) : input.trim().split('');
  return parts.map((p) => p.trim()).filter(Boolean);
}
