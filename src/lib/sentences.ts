// Sentences for the reading part of a lesson.
//
// A sentence is only offered when students can read every word in it: each
// word is either a red word, or needs only skills that are in play. A word's
// skills come from the word bank when it's there, otherwise they're guessed
// from the scope and sequence the same way the word bank guesses them.

import { shuffle } from './gating';
import { newId } from './store';
import { isRedWord, parseTags, suggestSkillIds } from './words';
import type { AppData, Sentence, Skill, Word } from './types';

/** The words in a sentence, lowercase, without punctuation. "Sam's" stays "sam's". */
export function sentenceWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-z']+|[^a-z']+$/g, '').replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

/** Text split into words and the bits between them, so each word can be tapped. */
export function sentenceTokens(text: string): { text: string; word: string | null }[] {
  return text
    .split(/(\s+)/)
    .filter((t) => t.length > 0)
    .map((t) => {
      const word = t.toLowerCase().replace(/^[^a-z']+|[^a-z']+$/g, '').replace(/^'+|'+$/g, '');
      return { text: t, word: /\S/.test(t) && word ? word : null };
    });
}

export interface WordCheck {
  word: string;
  red: boolean;
  skillIds: string[];
  /** In the word bank, or guessed from the sequence. */
  fromBank: boolean;
}

export function checkWord(word: string, words: Word[], skills: Skill[]): WordCheck {
  const bank = words.find((w) => w.text.toLowerCase() === word);
  if (bank) return { word, red: isRedWord(bank), skillIds: bank.skillIds, fromBank: true };
  return { word, red: false, skillIds: suggestSkillIds(word, skills), fromBank: false };
}

/** Words students can't read yet with these skills in play (empty means the sentence is ready). */
export function blockedWords(
  text: string,
  data: Pick<AppData, 'words' | 'skills'>,
  inPlay: Set<string>,
  redOk?: (word: string) => boolean,
): string[] {
  const out: string[] = [];
  for (const word of sentenceWords(text)) {
    // A red word that's been taught is fine, even before it's decodable.
    if (redOk?.(word)) continue;
    const c = checkWord(word, data.words, data.skills);
    if (c.red) {
      // Without a taught list, any red word is fine; with one, it has to be on it.
      if (!redOk) continue;
      out.push(word);
      continue;
    }
    if (c.skillIds.length === 0 || !c.skillIds.every((id) => inPlay.has(id))) out.push(word);
  }
  return [...new Set(out)];
}

export function usesSkill(text: string, data: Pick<AppData, 'words' | 'skills'>, skillId: string): boolean {
  return sentenceWords(text).some((w) => checkWord(w, data.words, data.skills).skillIds.includes(skillId));
}

/**
 * Sentences students can read, ones that use the new concept first.
 * `inPlay` should already include the new skill.
 */
export function pickSentences(
  data: Pick<AppData, 'words' | 'skills' | 'sentences'>,
  inPlay: Set<string>,
  newSkillId: string | null,
  count: number,
  random = Math.random,
  redOk?: (word: string) => boolean,
): Sentence[] {
  const ready = shuffle(
    data.sentences.filter((s) => blockedWords(s.text, data, inPlay, redOk).length === 0),
    random,
  );
  const withNew = newSkillId ? ready.filter((s) => usesSkill(s.text, data, newSkillId)) : [];
  const rest = ready.filter((s) => !withNew.includes(s));
  return [...withNew, ...rest].slice(0, count);
}

/** One sentence per line. Tags can follow a | at the end of the line: "Sam had a hat. | short a". */
export function parseSentenceLines(input: string, existing: Sentence[]): { added: Sentence[]; duplicates: string[] } {
  const have = new Set(existing.map((s) => s.text.trim().toLowerCase()));
  const added: Sentence[] = [];
  const duplicates: string[] = [];
  for (const raw of input.split(/\r?\n/)) {
    const [textPart, tagPart = ''] = raw.split('|');
    const text = textPart.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const key = text.toLowerCase();
    if (have.has(key)) {
      duplicates.push(text);
      continue;
    }
    have.add(key);
    added.push({ id: newId('sen'), text, tags: parseTags(tagPart) });
  }
  return { added, duplicates };
}
