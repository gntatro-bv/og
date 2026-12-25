// Building a lesson for a group or one student.
//
// A lesson runs the parts in Garrett's order. Parts that use words get their
// words picked when the lesson is made, so the plan stays the same while
// teaching:
//   new words / new spelling - words that use the new concept skill
//   review words / review spelling / dictation - words that only use skills
//     in play, not the new skill; words with a recently missed skill first
//   red words - words tagged "red word" (or "heart word")
//   blending drill - made-up syllables from the cards in play
//   game - a mix of new and review words to read for points
//   reading - sentences students can read, ones with the new concept first

import { activeSkills, cardsForSkills, isWordInPlay, shuffle, sortedSkills, type Track } from './gating';
import { targetSettings, targetStudentIds, type DrillTarget } from './drill';
import { localDate, newId } from './store';
import { isRedWord } from './words';
import { blockedWords, pickSentences } from './sentences';
import { fluencyRows, materialsFor, newestMaterials } from './materials';
import { makeSentences } from './makeSentences';
import { pickRedWords, redWordsInPlay, taughtRedWords } from './redWords';
import { LESSON_COMPONENTS, type AppData, type Lesson, type LessonComponent, type LessonPart, type Word } from './types';

export const COMPONENT_LABEL: Record<LessonComponent, string> = {
  handwriting: 'Handwriting',
  'visual-drill': 'Visual drill',
  'auditory-drill': 'Auditory drill',
  'blending-drill': 'Blending drill',
  'phonological-awareness': 'Phonological awareness',
  'review-words': 'Review words',
  'review-spelling': 'Review spelling',
  'red-words': 'Red words',
  'new-concept': 'New concept',
  'new-words': 'New words',
  'new-spelling': 'New spelling',
  dictation: 'Dictation',
  game: 'Game',
  reading: 'Reading',
};

/** Parts where the teacher shows or says words and logs misses inside them. */
export const WORD_PARTS: LessonComponent[] = [
  'review-words',
  'review-spelling',
  'red-words',
  'new-words',
  'new-spelling',
  'dictation',
  'blending-drill',
];

/** Parts where the teacher says the word and students spell it. */
export const SPELLING_PARTS: LessonComponent[] = ['review-spelling', 'new-spelling', 'dictation'];

export interface LessonOptions {
  parts: LessonComponent[];
  newSkillId: string | null;
  counts: { review: number; fresh: number; red: number; dictation: number; blending: number; game: number; sentences: number };
  date?: string;
  random?: () => number;
}

export const DEFAULT_COUNTS: LessonOptions['counts'] = { review: 8, fresh: 6, red: 3, dictation: 4, blending: 8, game: 12, sentences: 4 };

export { isRedWord };

/** The newest skill in play: the default new concept. */
export function defaultNewSkill(data: AppData, target: DrillTarget, track: Track = 'reading'): string | null {
  const settings = targetSettings(data, target, track);
  if (!settings) return null;
  const active = activeSkills(data.skills, settings);
  return active.length ? active[active.length - 1].id : null;
}

export function inPlaySkillIds(data: AppData, target: DrillTarget, track: Track = 'reading'): Set<string> {
  const settings = targetSettings(data, target, track);
  return new Set(settings ? activeSkills(data.skills, settings).map((s) => s.id) : []);
}

/** Skills these students missed in the last 14 days, most misses first. */
export function recentlyMissedSkills(data: AppData, studentIds: string[], today: string): string[] {
  const since = shiftDate(today, -14);
  const who = new Set(studentIds);
  const counts = new Map<string, number>();
  for (const m of data.misses) {
    if (!who.has(m.studentId) || m.date < since || m.date >= today || !m.skillId) continue;
    counts.set(m.skillId, (counts.get(m.skillId) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export function pickNewWords(
  data: AppData,
  target: DrillTarget,
  newSkillId: string | null,
  count: number,
  random = Math.random,
  track: Track = 'reading',
): Word[] {
  if (!newSkillId) return [];
  const inPlay = inPlaySkillIds(data, target, track);
  inPlay.add(newSkillId);
  const words = data.words.filter((w) => !isRedWord(w) && w.skillIds.includes(newSkillId) && isWordInPlay(w, inPlay));
  return shuffle(words, random).slice(0, count);
}

export function pickReviewWords(
  data: AppData,
  target: DrillTarget,
  newSkillId: string | null,
  count: number,
  today: string,
  random = Math.random,
  exclude: Set<string> = new Set(),
  track: Track = 'reading',
): Word[] {
  const inPlay = inPlaySkillIds(data, target, track);
  if (newSkillId) inPlay.delete(newSkillId);
  const missed = recentlyMissedSkills(data, targetStudentIds(data, target), today);
  const weight = (w: Word) => {
    const i = Math.min(...w.skillIds.map((id) => missed.indexOf(id)).filter((x) => x >= 0));
    return Number.isFinite(i) ? i : Infinity;
  };
  const words = shuffle(
    data.words.filter((w) => !isRedWord(w) && !exclude.has(w.id) && isWordInPlay(w, inPlay)),
    random,
  );
  // Stable sort keeps the shuffle among words with the same weight.
  return words.sort((a, b) => weight(a) - weight(b)).slice(0, count);
}


/** Made-up consonant-vowel-consonant syllables from the cards in play. */
export function blendingItems(data: AppData, target: DrillTarget, count: number, random = Math.random): string[] {
  const settings = targetSettings(data, target);
  if (!settings) return [];
  const cards = cardsForSkills(activeSkills(data.skills, settings)).map((c) => c.card);
  const vowels = cards.filter((c) => c.isVowel && /^[aeiou]$/.test(c.grapheme)).map((c) => c.grapheme);
  const consonants = cards.filter((c) => !c.isVowel && /^[a-z]{1,2}$/.test(c.grapheme)).map((c) => c.grapheme);
  const starts = consonants.filter((g) => g !== 'ck' && g !== 'x' && !['ff', 'll', 'ss', 'zz'].includes(g));
  const ends = consonants.filter((g) => !['qu', 'h', 'w', 'y', 'j', 'v'].includes(g));
  if (!vowels.length || !starts.length || !ends.length) return [];
  const pick = (list: string[]) => list[Math.floor(random() * list.length)];
  const out = new Set<string>();
  for (let tries = 0; out.size < count && tries < count * 20; tries++) {
    out.add(pick(starts) + pick(vowels) + pick(ends));
  }
  return [...out];
}

/**
 * The new concept for spelling parts: the lesson's new concept when spelling has
 * reached it, otherwise the newest skill in play for spelling.
 */
export function spellingNewSkill(data: AppData, target: DrillTarget, newSkillId: string | null): string | null {
  const spelling = inPlaySkillIds(data, target, 'spelling');
  if (newSkillId && spelling.has(newSkillId)) return newSkillId;
  return defaultNewSkill(data, target, 'spelling');
}

export function buildLesson(data: AppData, target: DrillTarget, opts: LessonOptions): Lesson {
  const random = opts.random ?? Math.random;
  const date = opts.date ?? localDate();
  const chosen = new Set(opts.parts);
  const fresh = pickNewWords(data, target, opts.newSkillId, opts.counts.fresh, random);
  const taken = new Set(fresh.map((w) => w.id));
  const review = pickReviewWords(data, target, opts.newSkillId, opts.counts.review, date, random, taken);
  review.forEach((w) => taken.add(w.id));
  // Spelling parts follow the spelling pointer, which can be behind reading.
  const spellingNew = spellingNewSkill(data, target, opts.newSkillId);
  const reviewSpelling = pickReviewWords(data, target, spellingNew, opts.counts.review, date, random, taken, 'spelling');
  reviewSpelling.forEach((w) => taken.add(w.id));
  const dictation = [
    ...pickNewWords(data, target, spellingNew, opts.counts.dictation, random, 'spelling').filter((w) => !taken.has(w.id)),
    ...pickReviewWords(data, target, spellingNew, opts.counts.dictation, date, random, taken, 'spelling'),
  ].slice(0, opts.counts.dictation);

  // The game mixes the new words with review words, shuffled.
  const gameWords = shuffle(
    [
      ...pickNewWords(data, target, opts.newSkillId, Math.ceil(opts.counts.game / 2), random),
      ...pickReviewWords(data, target, opts.newSkillId, opts.counts.game, date, random),
    ].filter((w, i, all) => all.findIndex((x) => x.id === w.id) === i),
    random,
  ).slice(0, opts.counts.game);
  const readingInPlay = inPlaySkillIds(data, target);
  if (opts.newSkillId) readingInPlay.add(opts.newSkillId);
  // Red words in sentences: ones taught by the new skill, or up to the red word pointer.
  const redOk = taughtRedWords(data, readingInPlay, redWordsInPlay(data, target));
  // This skill's own sentences come first, then the sentence list.
  const ownSentences = shuffle(materialsFor(opts.newSkillId)?.sentences ?? [], random).filter(
    (t) => blockedWords(t, data, readingInPlay, redOk).length === 0,
  );
  const fromBank = [
    ...ownSentences,
    ...pickSentences(data, readingInPlay, opts.newSkillId, opts.counts.sentences, random, redOk)
      .map((s) => s.text)
      .filter((t) => !ownSentences.includes(t)),
  ].slice(0, opts.counts.sentences);
  const readingMaterials = newestMaterials(data.skills, readingInPlay);
  const spellingInPlay = inPlaySkillIds(data, target, 'spelling');
  if (spellingNew) spellingInPlay.add(spellingNew);
  const dictationMaterials = newestMaterials(data.skills, spellingInPlay);
  // Not enough in the sentence list for these students: make the rest from patterns.
  const sentences =
    fromBank.length >= opts.counts.sentences
      ? fromBank
      : [
          ...fromBank,
          ...makeSentences(data, readingInPlay, opts.counts.sentences - fromBank.length, opts.newSkillId, random, redOk).filter(
            (t) => !fromBank.includes(t),
          ),
        ];

  const words: Partial<Record<LessonComponent, Word[]>> = {
    'new-words': fresh,
    'new-spelling': pickNewWords(data, target, spellingNew, opts.counts.fresh, random, 'spelling'),
    'review-words': review,
    'review-spelling': reviewSpelling,
    'red-words': pickRedWords(data, target, opts.counts.red, random),
    dictation,
    game: gameWords,
  };

  const parts: LessonPart[] = LESSON_COMPONENTS.filter((c) => chosen.has(c)).map((component) => ({
    component,
    done: false,
    notes: '',
    ...(words[component] ? { wordIds: words[component]!.map((w) => w.id) } : {}),
    ...(component === 'blending-drill' ? { items: blendingItems(data, target, opts.counts.blending, random) } : {}),
    ...(component === 'reading' ? { items: sentences } : {}),
    ...(component === 'reading' && readingMaterials
      ? {
          passages: readingMaterials.passages.map((x) => ({ title: x.title, lines: x.lines })),
          fluency: fluencyRows([...readingMaterials.words, ...readingMaterials.nonsense], 8, 5, random),
        }
      : {}),
    ...(component === 'dictation' && dictationMaterials
      ? {
          phrases: shuffle(dictationMaterials.dictation.phrases, random).slice(0, 2),
          dictSentences: shuffle(dictationMaterials.dictation.sentences, random).slice(0, 2),
        }
      : {}),
    ...(component === 'game' ? { scores: {}, played: 0 } : {}),
  }));

  return {
    id: newId('les'),
    date,
    createdAt: new Date().toISOString(),
    groupId: target.kind === 'group' ? target.groupId : null,
    studentIds: targetStudentIds(data, target),
    newSkillId: opts.newSkillId,
    parts,
  };
}

export function lessonTarget(lesson: Lesson): DrillTarget {
  return lesson.groupId ? { kind: 'group', groupId: lesson.groupId } : { kind: 'student', studentId: lesson.studentIds[0] };
}

export function skillName(data: AppData, id: string | null): string {
  if (!id) return 'none';
  const s = sortedSkills(data.skills).find((x) => x.id === id);
  return s ? `${s.position}. ${s.name}` : 'removed skill';
}

function shiftDate(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return localDate(dt);
}
