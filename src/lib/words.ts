// Helpers for the word bank.

import { sortedSkills } from './gating';
import type { Skill, Word } from './types';

/** One piece of a word, matched to a card in the scope and sequence when possible. */
export interface Segment {
  text: string;
  cardId?: string;
  skillId?: string;
  grapheme?: string;
}

/**
 * Split a word into its spellings by matching it against the cards in the
 * scope and sequence. Longer graphemes win ("sh" before "s"). Split patterns
 * written like "a_e" match a vowel, one consonant (not r, so care/here/more go
 * to -are/-ere/-ore), then e; both letters point at the same card. Suffix
 * cards like "ed" only match at the end after a vowel (so "bed" is not b + -ed).
 * Letters that match no card come back on their own, with no card.
 */
export function segmentWord(text: string, skills: Skill[]): Segment[] {
  const word = text.trim().toLowerCase();
  if (!word) return [];
  const at: (Segment | undefined)[] = new Array(word.length);

  // Split patterns first (a_e, i_e ...).
  for (const skill of sortedSkills(skills)) {
    for (const card of skill.cards) {
      const g = card.grapheme.toLowerCase();
      if (!g.includes('_')) continue;
      const [before, after] = g.split('_');
      const re = new RegExp(`${escape(before)}([^aeiour])${escape(after)}`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(word))) {
        const a = m.index;
        const e = m.index + before.length + 1;
        if (at[a] || at[e]) continue;
        const seg = { cardId: card.id, skillId: skill.id, grapheme: card.grapheme };
        at[a] = { ...seg, text: word.slice(a, a + before.length) };
        at[e] = { ...seg, text: word.slice(e, e + after.length) };
      }
    }
  }

  // Contiguous graphemes, longest first.
  const pieces = sortedSkills(skills)
    .flatMap((skill) =>
      skill.cards
        .filter((c) => !c.grapheme.includes('_'))
        .map((c) => ({ g: c.grapheme.toLowerCase(), card: c, skill, suffix: skill.category === 'suffix' })),
    )
    .filter((p) => p.g.length > 0)
    .sort((a, b) => b.g.length - a.g.length);

  const out: Segment[] = [];
  let i = 0;
  while (i < word.length) {
    if (at[i]) {
      out.push(at[i]!);
      i += at[i]!.text.length || 1;
      continue;
    }
    const match = pieces.find(
      (p) =>
        word.startsWith(p.g, i) &&
        !at.slice(i, i + p.g.length).some(Boolean) &&
        (!p.suffix || (i + p.g.length === word.length && /[aeiouy]/.test(word.slice(0, i)))),
    );
    if (match) {
      out.push({ text: match.g, cardId: match.card.id, skillId: match.skill.id, grapheme: match.card.grapheme });
      i += match.g.length;
    } else {
      out.push({ text: word[i] });
      i++;
    }
  }
  return out;
}

/**
 * Suggest which skills a word uses, from how it splits into spellings.
 * This is only a starting guess; the teacher can fix it on the word.
 */
export function suggestSkillIds(text: string, skills: Skill[]): string[] {
  return [...new Set(segmentWord(text, skills).flatMap((s) => (s.skillId ? [s.skillId] : [])))];
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Parse a comma-separated tag string into clean, unique tags. */
export function parseTags(input: string): string[] {
  return [...new Set(input.split(',').map((t) => t.trim()).filter(Boolean))];
}

/** Red (heart) words are tagged "red word" or "heart word". */
export function isRedWord(w: Word): boolean {
  return w.tags.some((t) => /^(red|heart)[ -]?words?$/i.test(t.trim()));
}
