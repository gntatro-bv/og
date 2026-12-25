// A take-home sheet: the words and sentences a student worked on this week,
// for families to practice at home.

import { localDate } from './store';
import { weekStart } from './progress';
import type { AppData, Lesson, LessonComponent, LessonPart } from './types';

export interface TakeHomeSheet {
  studentName: string;
  weekOf: string;
  /** "sh as in ship" style names of the week's new concepts. */
  newConcepts: string[];
  read: string[];
  heart: string[];
  spell: string[];
  sentences: string[];
}

export const DEFAULT_FAMILY_NOTE =
  'Practice a few minutes each day. Read the words together, and have your child tap a finger under each sound, then sweep under the word to read it. Heart words have a part to learn by heart.';

const READ_PARTS: LessonComponent[] = ['review-words', 'new-words', 'game'];
const SPELL_PARTS: LessonComponent[] = ['review-spelling', 'new-spelling'];

function partItems(data: AppData, part: LessonPart): string[] {
  const items = part.items ?? (part.wordIds ?? []).map((id) => data.words.find((w) => w.id === id)?.text ?? '').filter(Boolean);
  const skipped = new Set(part.skippedItems ?? []);
  return part.skipped ? [] : items.filter((x) => !skipped.has(x));
}

function addUnique(list: string[], items: string[]) {
  for (const x of items) if (!list.some((y) => y.toLowerCase() === x.toLowerCase())) list.push(x);
}

export function weekDates(date: string): { from: string; to: string } {
  const from = weekStart(date);
  const [y, m, d] = from.split('-').map(Number);
  return { from, to: localDate(new Date(y, m - 1, d + 6)) };
}

export function lessonsForWeek(data: AppData, studentId: string, date: string): Lesson[] {
  const { from, to } = weekDates(date);
  return data.lessons
    .filter((l) => l.studentIds.includes(studentId) && l.date >= from && l.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function takeHomeSheet(data: AppData, studentId: string, date: string): TakeHomeSheet {
  const sheet: TakeHomeSheet = {
    studentName: data.students.find((s) => s.id === studentId)?.name ?? '',
    weekOf: weekDates(date).from,
    newConcepts: [],
    read: [],
    heart: [],
    spell: [],
    sentences: [],
  };
  for (const lesson of lessonsForWeek(data, studentId, date)) {
    const skill = data.skills.find((s) => s.id === lesson.newSkillId);
    if (skill && !sheet.newConcepts.includes(skill.name)) sheet.newConcepts.push(skill.name);
    for (const part of lesson.parts) {
      if (READ_PARTS.includes(part.component)) addUnique(sheet.read, partItems(data, part));
      else if (part.component === 'red-words') addUnique(sheet.heart, partItems(data, part));
      else if (SPELL_PARTS.includes(part.component)) addUnique(sheet.spell, partItems(data, part));
      else if (part.component === 'reading') addUnique(sheet.sentences, partItems(data, part));
    }
  }
  return sheet;
}

export function isEmptySheet(s: TakeHomeSheet): boolean {
  return !s.read.length && !s.heart.length && !s.spell.length && !s.sentences.length;
}
