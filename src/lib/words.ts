// Helpers for the word bank.

import { sortedSkills } from './gating';
import type { Skill } from './types';

/**
 * Suggest which skills a word uses, by matching its spelling against the
 * cards in the scope and sequence. Longer graphemes win ("sh" before "s").
 * Split patterns written like "a_e" match a vowel, one consonant (not r,
 * so care/here/more go to -are/-ere/-ore), then e. Suffix cards like "ed"
 * only match at the end after a vowel (so "bed" is not b + -ed).
 * This is only a starting guess; the teacher can fix it on the word.
 */
export function suggestSkillIds(text: string, skills: Skill[]): string[] {
  const word = text.trim().toLowerCase();
  if (!word) return [];
  const found = new Set<string>();
  const covered = new Array(word.length).fill(false);

  // Split patterns first (a_e, i_e ...).
  for (const skill of sortedSkills(skills)) {
    for (const card of skill.cards) {
      const g = card.grapheme.toLowerCase();
      if (!g.includes('_')) continue;
      const [before, after] = g.split('_');
      const re = new RegExp(`${escape(before)}([^aeiour])${escape(after)}`, 'g');
      let m: RegExpExecArray | null;
      while ((m = re.exec(word))) {
        found.add(skill.id);
        covered[m.index] = true;
        covered[m.index + before.length + 1] = true;
      }
    }
  }

  // Contiguous graphemes, longest first.
  const pieces = sortedSkills(skills)
    .flatMap((skill) =>
      skill.cards
        .filter((c) => !c.grapheme.includes('_'))
        .map((c) => ({ g: c.grapheme.toLowerCase(), skillId: skill.id, suffix: skill.category === 'suffix' })),
    )
    .filter((p) => p.g.length > 0)
    .sort((a, b) => b.g.length - a.g.length);

  let i = 0;
  while (i < word.length) {
    if (covered[i]) {
      i++;
      continue;
    }
    const match = pieces.find(
      (p) =>
        word.startsWith(p.g, i) &&
        !covered.slice(i, i + p.g.length).some(Boolean) &&
        (!p.suffix || (i + p.g.length === word.length && /[aeiouy]/.test(word.slice(0, i)))),
    );
    if (match) {
      found.add(match.skillId);
      i += match.g.length;
    } else {
      i++;
    }
  }
  return [...found];
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Parse a comma-separated tag string into clean, unique tags. */
export function parseTags(input: string): string[] {
  return [...new Set(input.split(',').map((t) => t.trim()).filter(Boolean))];
}
