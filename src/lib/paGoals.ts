// Phonological awareness goal link.
//
// PA scores belong to each child's PA goal in the student data app. That app
// keeps its data on the device (locked when it syncs), so the Structured Literacy app can't
// read it directly. Instead the teacher links each student once, by picking
// the goal from the student app's goal data CSV (Students -> a student ->
// save goal data) or by typing its name. The Structured Literacy app then keeps each lesson's
// PA score, and can copy them out to enter in the student app.

import type { AppData, PaGoal, PaScore } from './types';
import { parseTable } from './importWords';

export interface FoundGoal {
  student: string;
  goal: string;
  kind: PaGoal['kind'];
  max?: number;
}

/**
 * Read the student app's goal data CSV (columns start "Student, Goal, Type,
 * Baseline, Goal, Graph top, ..."), one row per score, and list each goal once.
 */
export function goalsFromCsv(text: string): FoundGoal[] {
  const table = parseTable(text);
  if (!table.length) return [];
  const header = table[0].map((h) => h.toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const s = col('student');
  const g = col('goal'); // the first "Goal" column is the goal's name
  const t = col('type');
  const top = col('graph top');
  if (s < 0 || g < 0) return [];
  const seen = new Map<string, FoundGoal>();
  for (const row of table.slice(1)) {
    const student = row[s] ?? '';
    const goal = row[g] ?? '';
    if (!goal) continue;
    const type = (row[t] ?? '').toLowerCase();
    const kind: PaGoal['kind'] = type.includes('percent') || type.includes('%') || !type ? 'percent' : 'numeric';
    const max = Number(row[top]);
    const key = `${student}|${goal}`;
    if (!seen.has(key)) seen.set(key, { student, goal, kind, ...(kind === 'numeric' && max > 0 ? { max } : {}) });
  }
  return [...seen.values()];
}

/** Goals that look like phonological awareness first. */
export function looksLikePa(goal: string): boolean {
  return /phonolog|phonem|\bpa\b|rhym|syllab|segment|blend|onset|rime|isolat|manipulat|delet|substitut/i.test(goal);
}

export function percentScore(correct: number, total: number): number {
  return total > 0 ? Math.round((correct / total) * 100) : 0;
}

/** PA scores as rows to enter or paste into the student app. */
export function paScoresCsv(data: AppData, scores: PaScore[]): string {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = [...scores]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((p) => [
      data.students.find((s) => s.id === p.studentId)?.name ?? 'Removed student',
      p.goalLabel,
      p.date,
      String(p.value),
      p.total !== undefined ? `${p.correct}/${p.total}` : '',
    ]);
  return [['Student', 'Goal', 'Date', 'Score', 'Correct / tries'], ...rows].map((r) => r.map(esc).join(',')).join('\n');
}
