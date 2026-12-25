// A progress snapshot for one student, for IEP progress reports: drill
// accuracy by week (reading from visual drills, spelling from auditory drills),
// where the pointers are, what's missed most, PA scores and service minutes.

import { effectiveStudentSettings, sortedSkills, trackSettings, type Track } from './gating';
import { serviceTotals } from './service';
import { localDate } from './store';
import type { AppData, PaScore, Skill } from './types';

export interface WeekPoint {
  /** Monday of the week (YYYY-MM-DD). */
  week: string;
  chances: number;
  misses: number;
  accuracy: number | null;
}

const DRILL_FOR: Record<Track, string> = { reading: 'visual-drill', spelling: 'auditory-drill' };

/** The Monday on or before a date. */
export function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return localDate(dt);
}

/** Share right each week for one student: one chance is one card shown to them in a drill. */
export function weeklyAccuracy(data: AppData, studentId: string, from: string, to: string, track: Track): WeekPoint[] {
  const sessions = data.sessions.filter(
    (s) => s.component === DRILL_FOR[track] && s.studentIds.includes(studentId) && s.date >= from && s.date <= to,
  );
  const weeks = new Map<string, { chances: number; misses: number }>();
  for (const s of sessions) {
    const w = weekStart(s.date);
    const e = weeks.get(w) ?? { chances: 0, misses: 0 };
    e.chances += s.cardIds.length;
    e.misses += data.misses.filter((m) => m.sessionId === s.id && m.studentId === studentId).length;
    weeks.set(w, e);
  }
  return [...weeks.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, e]) => ({ week, ...e, accuracy: e.chances ? Math.max(0, e.chances - e.misses) / e.chances : null }));
}

function overall(points: WeekPoint[]): number | null {
  const chances = points.reduce((n, p) => n + p.chances, 0);
  const misses = points.reduce((n, p) => n + p.misses, 0);
  return chances ? Math.max(0, chances - misses) / chances : null;
}

export interface Snapshot {
  name: string;
  from: string;
  to: string;
  readingPointer: Skill | null;
  spellingPointer: Skill | null;
  reading: WeekPoint[];
  spelling: WeekPoint[];
  readingOverall: number | null;
  spellingOverall: number | null;
  drills: number;
  topMissed: { grapheme: string; count: number }[];
  pa: PaScore[];
  paGoal: string | null;
  service: { delivered: number; missed: number; sessions: number; missedSessions: number; reasons: string[] };
}

export function progressSnapshot(data: AppData, studentId: string, from: string, to: string): Snapshot | null {
  const student = data.students.find((s) => s.id === studentId);
  if (!student) return null;
  const settings = effectiveStudentSettings(data, student);
  const skills = sortedSkills(data.skills);
  const find = (id: string | null | undefined) => skills.find((s) => s.id === id) ?? null;
  const reading = weeklyAccuracy(data, studentId, from, to, 'reading');
  const spelling = weeklyAccuracy(data, studentId, from, to, 'spelling');
  const misses = data.misses.filter((m) => m.studentId === studentId && m.date >= from && m.date <= to && m.component !== 'handwriting');
  const counts = new Map<string, number>();
  for (const m of misses) counts.set(m.grapheme, (counts.get(m.grapheme) ?? 0) + 1);
  const service = data.serviceLog.filter((e) => e.studentId === studentId && e.date >= from && e.date <= to);
  const t = serviceTotals(service, [studentId])[0];
  return {
    name: student.name,
    from,
    to,
    readingPointer: find(settings.pointerSkillId),
    spellingPointer: find(trackSettings(settings, 'spelling').pointerSkillId),
    reading,
    spelling,
    readingOverall: overall(reading),
    spellingOverall: overall(spelling),
    drills: data.sessions.filter(
      (s) => (s.component === 'visual-drill' || s.component === 'auditory-drill') && s.studentIds.includes(studentId) && s.date >= from && s.date <= to,
    ).length,
    topMissed: [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([grapheme, count]) => ({ grapheme, count })),
    pa: data.paScores.filter((p) => p.studentId === studentId && p.date >= from && p.date <= to).sort((a, b) => a.date.localeCompare(b.date)),
    paGoal: student.paGoal ? student.paGoal.label : null,
    service: {
      delivered: t.delivered,
      missed: t.missed,
      sessions: t.sessions,
      missedSessions: t.missedSessions,
      reasons: [...new Set(service.filter((e) => e.status === 'missed').map((e) => e.reason ?? 'Other'))],
    },
  };
}

const pct = (x: number | null) => (x === null ? 'no data' : `${Math.round(x * 100)}%`);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function trend(points: WeekPoint[]): string {
  const real = points.filter((p) => p.accuracy !== null);
  if (real.length < 2) return '';
  const first = real[0].accuracy!;
  const last = real[real.length - 1].accuracy!;
  const diff = Math.round((last - first) * 100);
  if (Math.abs(diff) < 5) return `, steady across ${plural(real.length, 'week')}`;
  return `, ${diff > 0 ? 'up' : 'down'} from ${pct(first)} in the first week to ${pct(last)} in the last`;
}

/** A short paragraph to paste into a progress report. */
export function snapshotText(s: Snapshot): string {
  const lines: string[] = [];
  lines.push(`${s.name}, ${s.from} to ${s.to}.`);
  if (s.drills === 0) lines.push('No visual or auditory drills were logged in these dates.');
  else {
    lines.push(
      `Across ${plural(s.drills, 'drill')}, ${s.name} read taught sound cards correctly ${pct(s.readingOverall)} of the time${trend(s.reading)}.`,
    );
    if (s.spellingOverall !== null) {
      lines.push(`Writing the spelling for a taught sound was correct ${pct(s.spellingOverall)} of the time${trend(s.spelling)}.`);
    }
  }
  if (s.readingPointer) {
    const sp = s.spellingPointer && s.spellingPointer.id !== s.readingPointer.id ? ` Spelling is working on skill ${s.spellingPointer.position}, ${s.spellingPointer.name}.` : '';
    lines.push(`Reading is working on skill ${s.readingPointer.position}, ${s.readingPointer.name}, in the scope and sequence.${sp}`);
  }
  if (s.topMissed.length) lines.push(`Most missed: ${s.topMissed.map((m) => m.grapheme).join(', ')}.`);
  if (s.paGoal && s.pa.length) {
    const first = s.pa[0].value;
    const last = s.pa[s.pa.length - 1].value;
    lines.push(
      s.pa.length > 1
        ? `Phonological awareness (${s.paGoal}): ${first} on ${s.pa[0].date}, ${last} on ${s.pa[s.pa.length - 1].date}.`
        : `Phonological awareness (${s.paGoal}): ${last} on ${s.pa[0].date}.`,
    );
  }
  if (s.service.sessions || s.service.missedSessions) {
    lines.push(
      `Service: ${s.service.delivered} minutes over ${plural(s.service.sessions, 'session')}` +
        (s.service.missedSessions ? `; ${plural(s.service.missedSessions, 'missed session')} (${s.service.reasons.join(', ').toLowerCase()}).` : '.'),
    );
  }
  return lines.join(' ');
}
