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
  const fromCards = segmentWord(text, skills).flatMap((s) => (s.skillId ? [s.skillId] : []));
  const ids = new Set(skills.map((k) => k.id));
  const concepts = conceptSkillIds(text).filter((id) => ids.has(id));
  // -ed only says /əd/ after t or d: drop that card's skill when another -ed skill applies.
  const ed = concepts.some((id) => id === 'sk-ed-d' || id === 'sk-ed-t');
  const w = text.trim().toLowerCase();
  // Silent gn and mb are only silent at the start or end (gnat, sign, lamb), not in magnet or number.
  const notHere = (id: string) =>
    (id === 'sk-gn' && !/^gn|gn$/.test(w)) ||
    (id === 'sk-mb' && !/mb$/.test(w)) ||
    (id === 'sk-soft-g' && hardG(w)) ||
    (ed && id === 'sk-ed-ed');
  return [...new Set([...fromCards.filter((id) => !notHere(id)), ...concepts])];
}

// Common words where g before e, i or y is still hard, as in get and girl.
const HARD_G = new Set(['get', 'gets', 'give', 'gives', 'gift', 'gifts', 'girl', 'girls', 'gear', 'geese', 'gig', 'begin', 'target', 'forget', 'together', 'tiger', 'finger', 'hunger', 'anger', 'eager', 'gecko', 'girth', 'gild', 'gimp', 'giddy', 'giggle']);
function hardG(w: string): boolean {
  if (HARD_G.has(w)) return true;
  // gg before e, i or y is hard too (bigger, foggy), when it's the only g that would be soft.
  return /gg[eiy]/.test(w) && !/(^|[^g])g[eiy]/.test(w);
}

const VOWEL = /[aeiouy]/;
const INITIAL_3 = ['scr', 'spl', 'spr', 'str', 'squ', 'thr', 'shr'];
const INITIAL_S = ['sc', 'sk', 'sm', 'sn', 'sp', 'st', 'sw'];
const INITIAL_L = ['bl', 'cl', 'fl', 'gl', 'pl', 'sl'];
const INITIAL_R = ['br', 'cr', 'dr', 'fr', 'gr', 'pr', 'tr'];
const FINAL_S = ['sk', 'sp', 'st'];
const FINAL_L = ['ld', 'lf', 'lk', 'lp', 'lt'];
/** Two different consonant sounds at the end (nest, jump, milk, bench), not a digraph or a double letter. */
function finalBlend(word: string): boolean {
  // A plural or verb -s isn't a blend: chips, shops, cats (but nests still ends in st).
  const base = /[^aeiouys]s$/.test(word) && word.length > 3 ? word.slice(0, -1) : word;
  const tail = base.replace(/(tch|ch|sh|th|ck|ng|nk|ph|wh)$/, (d) => (d === 'ch' || d === 'tch' ? '#' : d === 'sh' || d === 'th' ? '%' : ''));
  // A consonant before a ch/sh/th ending (bench, filth) counts too.
  const m = tail.match(/([bcdfghjklmnpqrstvwxz])([bcdfghjklmnpqrstvwxz#%])$/);
  if (!m) return false;
  const [, a, b] = m;
  if (a === b) return false; // ll, ss, ff...
  if (base.endsWith('ng') || base.endsWith('nk')) return false; // their own skills
  if (FINAL_L.includes(a + b)) return true;
  return a !== 'r' && a !== 'w' && a !== 'y'; // ar, or, er... and vowel teams aren't blends
}

const NOT_ED = new Set(['hundred', 'indeed', 'kindred', 'sacred', 'bed', 'red', 'fed', 'led', 'wed', 'shed', 'sled', 'fled', 'sped', 'bled', 'bred', 'ted', 'need', 'seed', 'feed', 'weed', 'reed', 'speed', 'greed', 'breed']);

/**
 * Skills a word needs that aren't one spelling, which the cards alone can't
 * show: blends (fr in frog, st in nest), and -ed endings (/əd/, /d/ or /t/, with
 * doubling as in hopped). Skill ids are the 97-skill sequence's.
 */
export function conceptSkillIds(text: string): string[] {
  const word = text.trim().toLowerCase().replace(/[^a-z]/g, '');
  const out: string[] = [];
  if (word.length < 3) return out;
  let base = word;
  if (word.endsWith('ed') && word.length > 4 && !NOT_ED.has(word) && VOWEL.test(word.slice(0, -2))) {
    base = word.slice(0, -2);
    const last = base.slice(-1);
    if (last === 't' || last === 'd') out.push('sk-ed-ed');
    else if (/[pkfx]$|ss$|sh$|ch$|ck$|c$/.test(base)) out.push('sk-ed-t');
    else out.push('sk-ed-d');
    // Doubling: hopped, napped (but not -ll/-ss/-ff/-zz words like yelled).
    if (/([bdgmnprt])\1$/.test(base)) {
      out.push('sk-gsr-1');
      base = base.slice(0, -1);
    }
  }
  const start = base.slice(0, 3);
  if (INITIAL_3.includes(start)) out.push('sk-initial-3-blends');
  else if (INITIAL_S.includes(base.slice(0, 2))) out.push('sk-initial-s-blends');
  else if (INITIAL_L.includes(base.slice(0, 2))) out.push('sk-initial-l-blends');
  else if (INITIAL_R.includes(base.slice(0, 2))) out.push('sk-initial-r-blends');
  // Final blend after the last vowel, in one-syllable words (no silent e).
  const end = base.slice(-2);
  const oneSyllable = (base.match(/[aeiou]+/g) ?? []).length === 1 && !base.endsWith('e');
  if (oneSyllable && FINAL_S.includes(end)) out.push('sk-final-s-blends');
  else if (oneSyllable && !/(ild|ind|old|olt|ost|oll)$/.test(base) && finalBlend(base)) {
    // Final l-blends, and (Garrett, Dec 2026) every other final blend (mp, nd, nt, ft, pt...), which his
    // sequence teaches with final blends though it doesn't name them.
    out.push('sk-final-l-blends');
  }
  return out;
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
