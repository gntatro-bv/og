// Summaries of logged misses, for checking progress and writing notes.

import type { AppData, LessonComponent, MissRecord, Word } from './types';
import { COMPONENT_LABEL } from './lesson';
import { wordsForSkill } from './gating';
import { isRedWord } from './words';

export interface ReportFilter {
  studentIds: string[];
  from: string; // YYYY-MM-DD, inclusive
  to: string; // YYYY-MM-DD, inclusive
  components: LessonComponent[] | 'all';
}

export interface CountRow {
  key: string;
  label: string;
  count: number;
}

export function filterMisses(data: AppData, f: ReportFilter): MissRecord[] {
  const who = new Set(f.studentIds);
  return data.misses.filter(
    (m) =>
      who.has(m.studentId) &&
      m.date >= f.from &&
      m.date <= f.to &&
      (f.components === 'all' || f.components.includes(m.component)),
  );
}

function tally(misses: MissRecord[], keyOf: (m: MissRecord) => string[], labelOf: (k: string) => string): CountRow[] {
  const counts = new Map<string, number>();
  for (const m of misses) for (const k of keyOf(m)) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts.entries()]
    .map(([key, count]) => ({ key, label: labelOf(key), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function bySpelling(data: AppData, misses: MissRecord[]): CountRow[] {
  return tally(
    misses,
    (m) => [m.skillId ? `${m.skillId}|${m.grapheme}` : `|${m.grapheme}`],
    (k) => {
      const [skillId, grapheme] = k.split('|');
      const skill = data.skills.find((s) => s.id === skillId);
      return skill ? `${grapheme} (skill ${skill.position})` : `${grapheme} (whole word)`;
    },
  );
}

export function byReason(data: AppData, misses: MissRecord[]): CountRow[] {
  return tally(
    misses,
    (m) => (m.reasonIds.length ? m.reasonIds : ['none']),
    (k) => (k === 'none' ? 'No reason ticked' : (data.missReasons.find((r) => r.id === k)?.label ?? 'Removed reason')),
  );
}

export function byPart(misses: MissRecord[]): CountRow[] {
  return tally(misses, (m) => [m.component], (k) => COMPONENT_LABEL[k as LessonComponent] ?? k);
}

export function byStudent(data: AppData, misses: MissRecord[]): CountRow[] {
  return tally(misses, (m) => [m.studentId], (k) => data.students.find((s) => s.id === k)?.name ?? 'Removed student');
}

/** How many drill or lesson-part sessions each student was in, in the date range. */
export function sessionCount(data: AppData, f: ReportFilter): number {
  const who = new Set(f.studentIds);
  return data.sessions.filter(
    (s) =>
      s.date >= f.from &&
      s.date <= f.to &&
      s.studentIds.some((id) => who.has(id)) &&
      (f.components === 'all' || f.components.includes(s.component)),
  ).length;
}

/** Plain-text summary to paste into notes. */
export function summaryText(data: AppData, f: ReportFilter): string {
  const misses = filterMisses(data, f);
  const names = f.studentIds.map((id) => data.students.find((s) => s.id === id)?.name ?? 'Removed student');
  const lines = [
    `${names.join(', ')}: ${f.from} to ${f.to}`,
    `${sessionCount(data, f)} drills or lesson parts, ${misses.length} misses logged.`,
  ];
  const top = bySpelling(data, misses).slice(0, 8);
  if (top.length) lines.push(`Most missed: ${top.map((r) => `${r.label} ×${r.count}`).join('; ')}.`);
  const reasons = byReason(data, misses).filter((r) => r.key !== 'none').slice(0, 5);
  if (reasons.length) lines.push(`Common reasons: ${reasons.map((r) => `${r.label} ×${r.count}`).join('; ')}.`);
  return lines.join('\n');
}

/** Every miss as CSV rows, for a spreadsheet. */
export function missesCsv(data: AppData, misses: MissRecord[]): string {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const header = ['date', 'student', 'part', 'spelling', 'skill number', 'word', 'reasons'];
  const rows = [...misses]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((m) => [
      m.date,
      data.students.find((s) => s.id === m.studentId)?.name ?? 'Removed student',
      COMPONENT_LABEL[m.component] ?? m.component,
      m.grapheme,
      String(data.skills.find((s) => s.id === m.skillId)?.position ?? ''),
      m.word ?? '',
      m.reasonIds.map((id) => data.missReasons.find((r) => r.id === id)?.label ?? 'Removed reason').join('; '),
    ]);
  return [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
}

export interface PracticeList {
  skillId: string;
  label: string;
  misses: number;
  words: Word[];
}

/**
 * Word lists for the most-missed skills, e.g. SH words after a student misses
 * SH. Only words that use skills in play for this group or student. Misses
 * with no skill (handwriting, whole words) are left out.
 */
export function practiceLists(data: AppData, misses: MissRecord[], inPlay: Set<string>, limit = 5): PracticeList[] {
  const counts = new Map<string, number>();
  for (const m of misses) if (m.skillId && m.component !== 'handwriting') counts.set(m.skillId, (counts.get(m.skillId) ?? 0) + 1);
  const words = data.words.filter((w) => !isRedWord(w));
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([skillId, n]) => {
      const skill = data.skills.find((s) => s.id === skillId);
      return {
        skillId,
        label: skill ? `${skill.position}. ${skill.name}` : 'Removed skill',
        misses: n,
        words: wordsForSkill(words, skillId, inPlay).sort((a, b) => a.text.localeCompare(b.text)),
      };
    });
}

export function practiceText(lists: PracticeList[]): string {
  return lists.map((l) => `${l.label}: ${l.words.map((w) => w.text).join(', ') || '(no words yet)'}`).join('\n');
}
