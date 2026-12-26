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
  const soft = softCG(w);
  const notHere = (id: string) =>
    (id === 'sk-gn' && !/^gn|gn$/.test(w)) ||
    (id === 'sk-mb' && !/mb$/.test(w)) ||
    (id === 'sk-soft-c' && !soft.c) ||
    (id === 'sk-soft-g' && !soft.g) ||
    (id === 'sk-ng' && soft.notNg) ||
    (id === 'sk-wild-old-1' && !/(ild|ind|old)(s|er|est|ly|ed|ing|ness)?$/.test(w)) ||
    (id === 'sk-wild-old-2' && !/(olt|ost|oll)(s|er|est|ly|ed|ing)?$/.test(w)) ||
    (/^sk-ed-/.test(id) && NOT_ED.has(w)) ||
    NOT_PATTERN[id]?.has(w) ||
    (ed && id === 'sk-ed-ed');
  const add = [...(soft.c && ids.has('sk-soft-c') ? ['sk-soft-c'] : []), ...(soft.g && ids.has('sk-soft-g') ? ['sk-soft-g'] : [])];
  return [...new Set([...fromCards.filter((id) => !notHere(id)), ...concepts, ...add])];
}

// Garrett (Dec 2026): c or g before e, i or y is soft, with no exceptions but red words, which
// come from his red word list instead. So get, girl and begin wait for soft g like gem does.
// The spelling rules that keep a letter hard still count: the first c of cc (soccer), gg (bigger,
// foggy), the g of dge (its own skill), and a g that is the end of ng before -ing, -er, -est or -y
// on an ng word (singing, longer, strongest, which keep the ng sound).
// Words where a pattern's letters are there but its sound isn't (found checking his word sheet,
// Dec 2026): short o in cost and doll, short a in shall, p and h split in uphill, u and i split
// in fluid and ruin. Wild Old Words only count at the end of a word or before an ending, so
// children (chil-dren) isn't one.
const NOT_PATTERN: Record<string, Set<string>> = {
  'sk-wild-old-2': new Set(['cost', 'costs', 'lost', 'frost', 'doll', 'dolls', 'moll']),
  'sk-all': new Set(['shall']),
  'sk-er': new Set(['serene']),
  'sk-ph': new Set(['uphill', 'upheld', 'uphold']),
  'sk-ui': new Set(['fluid', 'fluids', 'ruin', 'ruins', 'ruined', 'druid']),
};
const NG_SOFT = new Set(['danger', 'dangers', 'stranger', 'strangers', 'ranger', 'rangers', 'manger', 'challenger', 'passenger', 'messenger', 'scavenger', 'avenger', 'changing', 'arranging', 'ranging', 'plunging', 'challenging']);
export function softCG(text: string): { c: boolean; g: boolean; notNg: boolean } {
  const w = text.trim().toLowerCase().replace(/[^a-z]/g, '');
  const c = /c[eiy]/.test(w);
  let g = false;
  let softNg = 0;
  for (let i = 0; i < w.length - 1; i++) {
    if (w[i] !== 'g' || !/[eiy]/.test(w[i + 1])) continue;
    const before = w[i - 1];
    if (before === 'g' || before === 'd') continue;
    if (before === 'n') {
      const rest = w.slice(i + 1);
      const ngSuffix = /^(ing|er|ers|est|y|ier|iest|ingly)$/.test(rest) && !NG_SOFT.has(w);
      if (ngSuffix) continue; // singer, longer, bringing: the ng sound, not a soft g
      softNg++;
    }
    g = true;
  }
  // Drop ng when every ng in the word is n + soft g (range, hinge, angel), not when another ng
  // is left (changing ends in -ing).
  const ngCount = (w.match(/ng/g) ?? []).length;
  return { c, g, notNg: softNg > 0 && ngCount <= softNg && !/ng$/.test(w) };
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

const NOT_ED = new Set(['alfred', 'mildred', 'winifred', 'manfred', 'hundred', 'indeed', 'kindred', 'sacred', 'bed', 'red', 'fed', 'led', 'wed', 'shed', 'sled', 'fled', 'sped', 'bled', 'bred', 'ted', 'need', 'seed', 'feed', 'weed', 'reed', 'speed', 'greed', 'breed']);

/**
 * Skills a word needs that aren't one spelling, which the cards alone can't
 * show: blends (fr in frog, st in nest), and -ed endings (/əd/, /d/ or /t/, with
 * doubling as in hopped). Skill ids are the 98-skill sequence's.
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
    if (/([bdgmnprt])\1$/.test(base) && base.length > 3) {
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
