// Garrett's high-frequency (red) word order: "HFW Tracker - Word List" (Dec 2026),
// 205 words in his order, by grade (K, 1, 2, 3). Loaded as the starting red
// word order; it can be changed or replaced under Settings → Red words.

import type { RedWord, Skill, Word } from './types';
import { suggestSkillIds } from './words';
import { redIntroSkill } from './redIntro';

export type HfwGrade = 'K' | '1' | '2' | '3';

/**
 * Each word, its grade, and the phonics skill that makes it decodable (null:
 * always a red word). A word is a red word for a group only until that skill
 * is in play for them (Garrett, Dec 2026: "If they appear before the skill is
 * introduced, it is a red word"). Skills are Claude's best reading of each
 * word against the 98-skill sequence, and can be changed in Settings → Red words.
 */
export const HFW_LIST: [word: string, grade: HfwGrade, skillId: string | null][] = [
  ['I', 'K', null],
  ['a', 'K', null],
  ['the', 'K', null],
  ['to', 'K', null],
  ['play', 'K', 'sk-ay'],
  ['see', 'K', 'sk-ee'],
  ['for', 'K', 'sk-or'],
  ['like', 'K', 'sk-i_e'],
  ['have', 'K', null],
  ['you', 'K', null],
  ['who', 'K', null],
  ['what', 'K', null],
  ['where', 'K', null],
  ['go', 'K', 'sk-open-syllable'],
  ['so', 'K', 'sk-open-syllable'],
  ['look', 'K', 'sk-oo-short'],
  ['want', 'K', null],
  ['come', 'K', null],
  ['said', 'K', null],
  ['saw', 'K', 'sk-aw'],
  ['be', 'K', 'sk-open-syllable'],
  ['he', 'K', 'sk-open-syllable'],
  ['she', 'K', 'sk-open-syllable'],
  ['me', 'K', 'sk-open-syllable'],
  ['we', 'K', 'sk-open-syllable'],
  ['black', 'K', 'sk-ck'],
  ['blue', 'K', 'sk-ue-oo'],
  ['brown', 'K', 'sk-ow-ou'],
  ['yellow', 'K', 'sk-ow-long-o'],
  ['are', 'K', null],
  ['little', 'K', 'sk-c-le'],
  ['with', 'K', 'sk-th'],
  ['find', 'K', 'sk-wild-old-1'],
  ['no', 'K', 'sk-open-syllable'],
  ['they', 'K', null],
  ['help', 'K', 'sk-final-l-blends'],
  ['jump', 'K', 'sk-final-l-blends'],
  ['was', 'K', null],
  ['will', 'K', 'sk-floss'],
  ['went', 'K', 'sk-final-l-blends'],
  ['one', 'K', null],
  ['two', 'K', null],
  ['three', 'K', 'sk-ee'],
  ['four', 'K', null],
  ['that', 'K', 'sk-th'],
  ['this', 'K', 'sk-th'],
  ['there', 'K', null],
  ['do', 'K', null],
  ['my', 'K', 'sk-y-long-i'],
  ['too', 'K', 'sk-oo-long'],
  ['am', 'K', 'sk-tpnam'],
  ['down', 'K', 'sk-ow-ou'],
  ['must', 'K', 'sk-final-s-blends'],
  ['can', 'K', 'sk-blroc'],
  ['at', 'K', 'sk-tpnam'],
  ['now', 'K', 'sk-ow-ou'],
  ['well', 'K', 'sk-floss'],
  ['new', 'K', 'sk-ew'],
  ['not', 'K', 'sk-blroc'],
  ['all', 'K', 'sk-all'],
  ['good', 'K', 'sk-oo-short'],
  ['say', 'K', 'sk-ay'],
  ['our', 'K', 'sk-ou'],
  ['out', 'K', 'sk-ou'],
  ['eat', 'K', 'sk-ea-long-e'],
  ['soon', 'K', 'sk-oo-long'],
  ['please', 'K', 'sk-ea-long-e'],
  ['ride', 'K', 'sk-i_e'],
  ['white', 'K', 'sk-i_e'],
  ['under', 'K', 'sk-er'],
  ['into', 'K', null],
  ['pretty', 'K', null],
  ['funny', 'K', 'sk-y-long-e'],
  ['away', 'K', 'sk-schwa-initial'],
  ['came', 'K', 'sk-a_e'],
  ['of', '1', null],
  ['his', '1', null], // s says /z/: Garrett keeps his and as red (Dec 26)
  ['her', '1', 'sk-er'],
  ['him', '1', 'sk-dgsih'],
  ['had', '1', 'sk-dgsih'],
  ['some', '1', null],
  ['as', '1', null],
  ['then', '1', 'sk-th'],
  ['could', '1', null],
  ['when', '1', 'sk-wh'],
  ['were', '1', null],
  ['them', '1', 'sk-th'],
  ['ask', '1', 'sk-final-s-blends'],
  ['an', '1', 'sk-tpnam'],
  ['over', '1', 'sk-er'],
  ['just', '1', 'sk-final-s-blends'],
  ['from', '1', 'sk-initial-r-blends'],
  ['any', '1', null],
  ['how', '1', 'sk-ow-ou'],
  ['know', '1', 'sk-kn'],
  ['put', '1', null],
  ['take', '1', 'sk-a_e'],
  ['may', '1', 'sk-ay'],
  ['every', '1', 'sk-er'],
  ['old', '1', 'sk-wild-old-1'],
  ['by', '1', 'sk-y-long-i'],
  ['after', '1', 'sk-er'],
  ['think', '1', 'sk-nk'],
  ['let', '1', 'sk-fjwzke'],
  ['going', '1', 'sk-open-syllable'],
  ['walk', '1', null],
  ['again', '1', null],
  ['your', '1', null],
  ['stop', '1', 'sk-initial-s-blends'],
  ['fly', '1', 'sk-y-long-i'],
  ['round', '1', 'sk-ou'],
  ['give', '1', null],
  ['once', '1', null],
  ['open', '1', 'sk-open-syllable'],
  ['has', '1', null], // s says /z/: Garrett teaches has as red from skill 2, its first use (Dec 26)
  ['live', '1', null],
  ['thank', '1', 'sk-nk'],
  ['pull', '1', null],
  ['sit', '1', 'sk-dgsih'],
  ['tell', '1', 'sk-floss'],
  ['best', '1', 'sk-final-s-blends'],
  ['both', '1', null],
  ['fast', '1', 'sk-final-s-blends'],
  ['wash', '1', null],
  ['wish', '1', 'sk-sh'],
  ['call', '1', 'sk-all'],
  ['cold', '1', 'sk-wild-old-1'],
  ['sing', '1', 'sk-ng'],
  ['five', '1', 'sk-i_e'],
  ['gave', '1', 'sk-a_e'],
  ['made', '1', 'sk-a_e'],
  ['write', '1', 'sk-wr'],
  ['why', '1', 'sk-y-long-i'],
  ['would', '1', null],
  ['very', '1', 'sk-y-long-e'],
  ['use', '1', 'sk-u_e'],
  ['been', '1', null],
  ['before', '1', 'sk-ore'],
  ['always', '1', 'sk-ay'],
  ['friend', '1', null],
  ['buy', '1', null],
  ['these', '1', 'sk-e_e'],
  ['those', '1', 'sk-o_e'],
  ['does', '1', null],
  ['goes', '1', 'sk-oe'],
  ['its', '2', 'sk-dgsih'],
  ['right', '2', 'sk-igh'],
  ['around', '2', 'sk-schwa-initial'],
  ["don't", '2', null],
  ['green', '2', 'sk-ee'],
  ['sleep', '2', 'sk-ee'],
  ['their', '2', null],
  ['us', '2', 'sk-yvqux'],
  ['or', '2', 'sk-or'],
  ['which', '2', 'sk-wh'],
  ['many', '2', null],
  ['found', '2', 'sk-ou'],
  ['because', '2', null],
  ['upon', '2', 'sk-v-cv'],
  ['read', '2', 'sk-ea-long-e'],
  ['work', '2', 'sk-wicked-w'],
  ['first', '2', 'sk-ir'],
  ['off', '2', 'sk-floss'],
  ['if', '3', 'sk-fjwzke'],
  ['pick', '3', 'sk-ck'],
  ['long', '3', 'sk-ng'],
  ['got', '3', 'sk-blroc'],
  ['light', '3', 'sk-igh'],
  ['keep', '3', 'sk-ee'],
  ['start', '3', 'sk-ar'],
  ['show', '3', 'sk-ow-long-o'],
  ['hurt', '3', 'sk-ur'],
  ['far', '3', 'sk-ar'],
  ['six', '3', 'sk-yvqux'],
  ['seven', '3', 'sk-v-cv'],
  ['eight', '3', null],
  ['much', '3', 'sk-ch'],
  ['about', '3', 'sk-schwa-initial'],
  ['done', '3', null],
  ['together', '3', null],
  ['ten', '3', 'sk-fjwzke'],
  ['bring', '3', 'sk-ng'],
  ['drink', '3', 'sk-nk'],
  ['hold', '3', 'sk-wild-old-1'],
  ['full', '3', null],
  ['people', '3', null],
  ['hot', '3', 'sk-blroc'],
  ['never', '3', 'sk-er'],
  ['laugh', '3', null],
  ['shall', '3', 'sk-floss'],
  ['cut', '3', 'sk-yvqux'],
  ['kind', '3', 'sk-wild-old-1'],
  ['try', '3', 'sk-y-long-i'],
  ['today', '3', 'sk-ay'],
  ['myself', '3', 'sk-y-long-i'],
  ['only', '3', 'sk-y-long-e'],
  ['better', '3', 'sk-er'],
  ['warm', '3', 'sk-wicked-w'],
  ['own', '3', 'sk-ow-long-o'],
  ['clean', '3', 'sk-ea-long-e'],
  ['draw', '3', 'sk-aw'],
  ['grow', '3', 'sk-ow-long-o'],
  ['fall', '3', 'sk-all'],
  ['small', '3', 'sk-all'],
  ['carry', '3', null],
];

export const GRADE_LIST: Record<HfwGrade, string> = {
  K: 'Kindergarten',
  '1': '1st grade',
  '2': '2nd grade',
  '3': '3rd grade',
};

/** The starting red word order, with steady ids so it's the same on every device. */
export function defaultRedWords(): RedWord[] {
  return HFW_LIST.map(([text, grade, skillId], i) => ({
    id: `hfw-${i + 1}`,
    text,
    list: GRADE_LIST[grade],
    skillId,
    introSkillId: redIntroSkill(text) ?? null,
  }));
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Add red words that aren't in the word bank yet, tagged red word. Words
 * already in the bank are left as they are, so a decodable word on the list
 * (like "black") still comes up in the phonics parts too.
 */
/**
 * The skills an HFW word needs in the word bank: its own skill, plus the
 * guessed ones that come before it. Later guesses are dropped, since the word's
 * skill says when it's decodable ("very" isn't an er word).
 */
export function hfwSkillIds(text: string, skillId: string, skills: Skill[]): string[] {
  const at = skills.find((k) => k.id === skillId)?.position ?? Infinity;
  const before = suggestSkillIds(text, skills).filter((id) => (skills.find((k) => k.id === id)?.position ?? Infinity) <= at);
  return [...new Set([...before, skillId])];
}

/** The skill each word on the HFW list needs, by the word. */
export function hfwSkill(text: string): string | null | undefined {
  const row = HFW_LIST.find(([w]) => w.toLowerCase() === text.trim().toLowerCase());
  return row ? row[2] : undefined;
}

/**
 * Add red words that aren't in the word bank yet. A word that is always red is
 * tagged red word. A word that is red only until its skill comes is tagged hfw
 * and given the skills it needs, so the phonics parts use it once they're in
 * play. Words already in the bank are left as they are.
 */
export function addRedWordsToBank(
  words: Word[],
  red: RedWord[],
  newWordId: (r: RedWord) => string,
  skills: Skill[] = [],
): Word[] {
  const missing = red
    .filter((r) => !words.some((w) => same(w.text, r.text)))
    .map(
      (r): Word =>
        r.skillId
          ? {
              id: newWordId(r),
              text: r.text,
              skillIds: hfwSkillIds(r.text, r.skillId, skills),
              tags: ['hfw'],
            }
          : { id: newWordId(r), text: r.text, skillIds: [], tags: ['red word'] },
    );
  return missing.length ? [...words, ...missing] : words;
}

/** Bank words added from the HFW list before skills were known: give the decodable ones their skills. */
export function fixHfwBankWords(words: Word[], skills: Skill[]): Word[] {
  return words.map((w) => {
    if (!/^word-hfw-\d+$/.test(w.id)) return w;
    const added = w.tags.join() === 'red word' && !w.skillIds.length; // added before skills were known
    if (!added && w.tags.join() !== 'hfw') return w; // the teacher changed it: leave it
    const skillId = hfwSkill(w.text);
    return skillId ? { ...w, skillIds: hfwSkillIds(w.text, skillId, skills), tags: ['hfw'] } : w;
  });
}
