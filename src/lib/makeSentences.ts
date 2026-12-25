// Decodable sentences made from simple patterns ("The big cat sat."), filled
// only with words students can read with the skills in play.
//
// Which words fit which slot comes from a small built-in list of common
// decodable words, plus any word in the bank tagged "noun", "adjective",
// "verb" (base form, like "fix") or "past verb" (like "sat").

import { blockedWords } from './sentences';
import type { AppData } from './types';

type Slot = 'name' | 'animal' | 'thing' | 'place' | 'adj' | 'feel' | 'past' | 'action' | 'does';

const BUILT_IN: Record<Slot, string[]> = {
  // Made-up first names only (no students' names), all decodable.
  name: ['Sam', 'Pam', 'Ted', 'Tim', 'Kim', 'Jen', 'Ben', 'Max', 'Meg', 'Dan', 'Jill', 'Ron', 'Gus', 'Liz', 'Bob', 'Nick', 'Beth', 'Chad'],
  animal: ['cat', 'dog', 'pig', 'hen', 'rat', 'bug', 'fox', 'cub', 'pup', 'fish', 'duck', 'chick', 'frog', 'crab', 'ant', 'yak', 'moth', 'slug'],
  thing: [
    'hat', 'cap', 'mat', 'map', 'pot', 'pan', 'pen', 'cup', 'bag', 'box', 'rug', 'van', 'bus', 'log', 'net', 'pin', 'web',
    'jet', 'sock', 'rock', 'dish', 'shell', 'bell', 'egg', 'jam', 'nut', 'bun', 'ball', 'sled', 'drum', 'cake', 'kite', 'bike', 'rope', 'bone',
  ],
  place: ['box', 'bag', 'tub', 'den', 'hut', 'van', 'pen', 'shed', 'shop', 'ship', 'pot', 'bed', 'mud', 'sun', 'pond', 'nest', 'tent', 'sand'],
  // Words that describe things.
  adj: ['big', 'red', 'hot', 'wet', 'tan', 'thick', 'thin', 'fresh', 'soft', 'black', 'pink', 'flat', 'best'],
  // Words that only fit people and animals.
  feel: ['sad', 'mad', 'glad', 'sick', 'fast', 'quick', 'cute', 'fat'],
  past: ['sat', 'ran', 'hid', 'fell', 'dug', 'swam', 'sang', 'slept', 'hopped', 'napped', 'jumped', 'rested', 'yelled'],
  action: ['get', 'fix', 'hit', 'pat', 'rub', 'tug', 'kick', 'lick', 'mop', 'pack', 'grab', 'hug', 'pet', 'dig', 'catch', 'fetch'],
  does: ['sits', 'runs', 'digs', 'naps', 'hops', 'jumps', 'swims', 'rests', 'yells', 'hums', 'sings'],
};

const TAGS: Record<Slot, string[]> = {
  name: ['name'],
  animal: ['animal'],
  thing: ['noun', 'thing'],
  place: ['place'],
  adj: ['adjective', 'adj', 'describing word'],
  feel: ['feeling'],
  past: ['past verb', 'past tense', 'past'],
  action: ['verb', 'action'],
  does: ['verb s', 'present verb'],
};

/** Each pattern: words and {slots}. The first word is capitalised; the end mark is kept. */
const PATTERNS = [
  'The {feel} {animal} {past}.',
  'The {animal} is {feel}.',
  '{name} had a {adj} {thing}.',
  'The {thing} is {adj}.',
  '{name} can {action} the {thing}.',
  'The {animal} {does} in the {place}.',
  'Is the {thing} in the {place}?',
  'A {animal} {past} on the {thing}.',
  '{name} and {name} {past}.',
  'Did the {animal} {action} the {thing}?',
  'The {adj} {thing} is in the {place}.',
  '{name} {past} in the {place}.',
  'Get the {thing} and the {thing}.',
];

export function wordsForSlots(data: Pick<AppData, 'words'>): Record<Slot, string[]> {
  const out = Object.fromEntries(Object.entries(BUILT_IN).map(([k, v]) => [k, [...v]])) as Record<Slot, string[]>;
  for (const w of data.words) {
    const tags = w.tags.map((t) => t.trim().toLowerCase());
    for (const slot of Object.keys(TAGS) as Slot[]) {
      if (TAGS[slot].some((t) => tags.includes(t)) && !out[slot].includes(w.text)) out[slot].push(w.text);
    }
    // A plain noun can also be a place to put things.
    if (tags.includes('noun') && !out.thing.includes(w.text)) out.thing.push(w.text);
  }
  return out;
}

/**
 * Up to `count` new sentences that only use skills in `inPlay` (red words
 * always count), ones using `focusSkillId` first. Skips sentences already in
 * the bank.
 */
export function makeSentences(
  data: Pick<AppData, 'words' | 'skills' | 'sentences'>,
  inPlay: Set<string>,
  count: number,
  focusSkillId: string | null = null,
  random: () => number = Math.random,
  redOk?: (word: string) => boolean,
): string[] {
  const slots = wordsForSlots(data);
  // Only the words students can read right now.
  const readable = Object.fromEntries(
    Object.entries(slots).map(([k, list]) => [k, list.filter((w) => blockedWords(w, data, inPlay, redOk).length === 0)]),
  ) as Record<Slot, string[]>;
  const have = new Set(data.sentences.map((s) => s.text.toLowerCase()));
  const pick = (list: string[]) => list[Math.floor(random() * list.length)];
  const usesFocus = (text: string) =>
    !!focusSkillId && blockedWords(text, data, new Set([...inPlay].filter((id) => id !== focusSkillId)), redOk).length > 0;

  const made = new Set<string>();
  const focused: string[] = [];
  const others: string[] = [];
  // Keep going until there are enough, and (with a new skill) enough that use it.
  const enough = () =>
    focused.length + others.length >= count * 3 && (!focusSkillId || focused.length >= Math.ceil(count / 2));
  for (let tries = 0; tries < count * 60 && !enough(); tries++) {
    const pattern = pick(PATTERNS);
    let ok = true;
    const used = new Set<string>();
    let text = pattern.replace(/\{(\w+)\}/g, (_, slot: Slot) => {
      const options = readable[slot].filter((w) => !used.has(w));
      if (!options.length) {
        ok = false;
        return '';
      }
      const w = pick(options);
      used.add(w);
      return w;
    });
    if (!ok) continue;
    text = text.charAt(0).toUpperCase() + text.slice(1);
    // "a" before a vowel sound reads oddly ("a egg"); skip those.
    if (/\ba [aeiou]/i.test(text)) continue;
    const key = text.toLowerCase();
    if (made.has(key) || have.has(key)) continue;
    if (blockedWords(text, data, inPlay, redOk).length) continue;
    made.add(key);
    (usesFocus(text) ? focused : others).push(text);
  }
  return [...focused, ...others].slice(0, count);
}
