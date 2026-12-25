// Red (heart) words in the teacher's own order, with their own pointer and
// mastery check, apart from the phonics skills.

import { targetSettings, targetStudentIds, type DrillTarget } from './drill';
import { activeSkills, shuffle } from './gating';
import { newId } from './store';
import type { AppData, Lesson, RedWord, SkillSettings, Word } from './types';
import { isRedWord } from './words';
import { addRedWordsToBank, hfwSkill } from './hfw';
import { redIntroSkill } from './redIntro';

/** Read right this many times in a row (in lessons) and a red word is known. */
export const KNOWN_AFTER = 3;
/** With no pointer set, this many words from the top of the order are in play. */
export const START_COUNT = 5;

export type RedStatus = 'known' | 'practicing' | 'new';

const HEADER_WORDS = new Set(['word', 'words', 'red word', 'red words', 'heart word', 'heart words', 'list', 'set', 'order', '#']);
const clean = (s: string) => s.replace(/[“”"]/g, '').trim();
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Read a pasted red word order: one word a line, or several split by commas.
 * A line like "List 2:" or "# Set 2" names the list the next words are in.
 * Rows pasted from a spreadsheet can have a number, a list name and the word.
 */
export function parseRedWords(text: string): { text: string; list?: string }[] {
  const out: { text: string; list?: string }[] = [];
  let list: string | undefined;
  const add = (w: string) => {
    const word = clean(w);
    if (!word || HEADER_WORDS.has(word.toLowerCase()) || /^\d+$/.test(word)) return;
    if (!out.some((x) => same(x.text, word))) out.push(list ? { text: word, list } : { text: word });
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      list = clean(line.replace(/^#+/, '')) || undefined;
      continue;
    }
    if (line.includes('\t')) {
      const cells = line.split('\t').map(clean).filter((c) => c && !/^\d+\.?$/.test(c));
      if (cells.length === 0) continue;
      if (cells.length >= 2) list = cells[0];
      cells.slice(cells.length >= 2 ? 1 : 0).forEach((c) => c.split(',').forEach(add));
      continue;
    }
    const colon = line.match(/^([^:,]+):\s*(.*)$/);
    if (colon) {
      list = clean(colon[1]) || undefined;
      colon[2].split(',').forEach(add);
      continue;
    }
    line.replace(/^\d+[.)]\s*/, '').split(',').forEach(add);
  }
  return out;
}

/**
 * Make the order, keeping ids for words already in it. Words not in the word
 * bank yet are added, tagged red word; words already there stay as they are.
 */
export function setRedOrder(
  data: AppData,
  words: { text: string; list?: string; skillId?: string | null; introSkillId?: string | null }[],
): AppData {
  const redWords: RedWord[] = words.map((w) => {
    const old = data.redWords.find((r) => same(r.text, w.text));
    // Keep a skill the word already has; else take it from the HFW list; else it's always red.
    const skillId = 'skillId' in w ? w.skillId : old && old.skillId !== undefined ? old.skillId : (hfwSkill(w.text) ?? null);
    // When it's taught: kept, else lined up with the scope and sequences.
    const introSkillId =
      'introSkillId' in w ? w.introSkillId : old && old.introSkillId !== undefined ? old.introSkillId : (redIntroSkill(w.text) ?? null);
    return {
      id: old?.id ?? newId('red'),
      text: w.text,
      ...(w.list ? { list: w.list } : {}),
      skillId: skillId ?? null,
      introSkillId: introSkillId ?? null,
    };
  });
  return { ...data, redWords, words: addRedWordsToBank(data.words, redWords, () => newId('word'), data.skills) };
}

/** How far the red word pointer reaches: its place in the order, counting from 1. */
export function redReach(data: Pick<AppData, 'redWords'>, settings: Pick<SkillSettings, 'redPointerId'> | null): number {
  if (!data.redWords.length) return 0;
  const at = settings?.redPointerId ? data.redWords.findIndex((r) => r.id === settings.redPointerId) : -1;
  return at >= 0 ? at + 1 : Math.min(START_COUNT, data.redWords.length);
}

/** The phonics skills in play for a group or student (their reading pointer). */
export function skillsInPlay(data: AppData, target: DrillTarget): Set<string> {
  const settings = targetSettings(data, target);
  return new Set(settings ? activeSkills(data.skills, settings).map((s) => s.id) : []);
}

/** A word is a red word until the skill that makes it decodable is in play; some are always red. */
export function isRedFor(word: RedWord, inPlay: Set<string>): boolean {
  return !word.skillId || !inPlay.has(word.skillId);
}

/** Red words in play for this target: up to the red word pointer, leaving out words they can now decode. */
export function redWordsInPlay(data: AppData, target: DrillTarget): RedWord[] {
  const inPlay = skillsInPlay(data, target);
  return data.redWords.slice(0, redReach(data, targetSettings(data, target))).filter((r) => isRedFor(r, inPlay));
}

/** Words up to the red word pointer that are decodable now, so phonics has them. */
export function decodableNow(data: AppData, target: DrillTarget): RedWord[] {
  const inPlay = skillsInPlay(data, target);
  return data.redWords.slice(0, redReach(data, targetSettings(data, target))).filter((r) => !isRedFor(r, inPlay));
}

function byDate(a: Lesson, b: Lesson) {
  return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
}

/** Each time the word came up in a finished red word part for this student: read right (true) or missed (false). */
export function redResults(data: AppData, studentId: string, word: string): boolean[] {
  const out: boolean[] = [];
  for (const lesson of [...data.lessons].filter((l) => l.studentIds.includes(studentId)).sort(byDate)) {
    for (const part of lesson.parts) {
      if (part.component !== 'red-words' || !part.done || part.skipped) continue;
      const items = part.items ?? (part.wordIds ?? []).map((id) => data.words.find((w) => w.id === id)?.text ?? '');
      if (!items.some((t) => same(t, word)) || (part.skippedItems ?? []).some((t) => same(t, word))) continue;
      const missed = data.misses.some(
        (m) => m.sessionId === part.sessionId && m.studentId === studentId && !!m.word && same(m.word, word),
      );
      out.push(!missed);
    }
  }
  return out;
}

export function redStatus(results: boolean[]): RedStatus {
  if (results.length === 0) return 'new';
  const last = results.slice(-KNOWN_AFTER);
  return last.length === KNOWN_AFTER && last.every(Boolean) ? 'known' : 'practicing';
}

export interface RedRow {
  word: RedWord;
  results: boolean[];
  status: RedStatus;
}

/** One student's red words in play, with how each is going. */
export function redRows(data: AppData, studentId: string, target: DrillTarget = { kind: 'student', studentId }): RedRow[] {
  return redWordsInPlay(data, target).map((word) => {
    const results = redResults(data, studentId, word.text);
    return { word, results, status: redStatus(results) };
  });
}

/** Red words for a lesson: from the order when there is one (not yet known first), else any red words in the bank. */
export function pickRedWords(data: AppData, target: DrillTarget, count: number, random = Math.random): Word[] {
  const bankWord = (text: string) => data.words.find((w) => same(w.text, text));
  if (!data.redWords.length) return shuffle(data.words.filter(isRedWord), random).slice(0, count);
  const students = targetStudentIds(data, target);
  const inPlay = redWordsInPlay(data, target);
  const knownByAll = (r: RedWord) => students.length > 0 && students.every((s) => redStatus(redResults(data, s, r.text)) === 'known');
  const learning = inPlay.filter((r) => !knownByAll(r));
  const review = shuffle(inPlay.filter(knownByAll), random);
  // Mostly words still being learned, plus one known word to keep it fresh.
  const chosen = [...learning.slice(0, Math.max(0, count - (review.length ? 1 : 0))), ...review].slice(0, count);
  return shuffle(
    chosen.map((r) => bankWord(r.text)).filter((w): w is Word => !!w),
    random,
  );
}

/** When everyone has every red word in play known: the next few words to move the pointer to. */
export function redAdvice(data: AppData, target: DrillTarget, step = START_COUNT): { ready: boolean; next: RedWord[] } {
  const reach = redReach(data, targetSettings(data, target));
  const students = targetStudentIds(data, target);
  const skills = skillsInPlay(data, target);
  const inPlay = redWordsInPlay(data, target);
  const ready =
    reach > 0 &&
    students.length > 0 &&
    inPlay.every((r) => students.every((s) => redStatus(redResults(data, s, r.text)) === 'known'));
  // The next few words that are still red words for them (decodable ones are left to phonics).
  return { ready, next: data.redWords.slice(reach).filter((r) => isRedFor(r, skills)).slice(0, step) };
}

/** Set the red word pointer for a group, or a student who has their own settings. */
export function moveRedPointer(data: AppData, target: DrillTarget, redPointerId: string): AppData {
  if (target.kind === 'group')
    return { ...data, groups: data.groups.map((g) => (g.id === target.groupId ? { ...g, settings: { ...g.settings, redPointerId } } : g)) };
  return {
    ...data,
    students: data.students.map((s) => (s.id === target.studentId ? { ...s, settings: { ...s.settings, redPointerId } } : s)),
  };
}

/**
 * Which red words are taught by now: words taught at a skill in play, words up
 * to the red word pointer, and red words in the bank that aren't on the red
 * word list (tagged by hand). Used to keep sentences and passages to taught red words.
 */
export function taughtRedWords(
  data: Pick<AppData, 'redWords' | 'words'>,
  inPlay: Set<string>,
  extra: RedWord[] = [],
): (word: string) => boolean {
  const key = (w: string) => w.trim().toLowerCase();
  const onList = new Set(data.redWords.map((r) => key(r.text)));
  const ok = new Set<string>([
    ...data.redWords.filter((r) => r.introSkillId && inPlay.has(r.introSkillId)).map((r) => key(r.text)),
    ...extra.map((r) => key(r.text)),
    ...data.words.filter((w) => isRedWord(w) && !onList.has(key(w.text))).map((w) => key(w.text)),
  ]);
  return (word) => ok.has(key(word));
}
