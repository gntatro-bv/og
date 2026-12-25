// Ready-made materials for each skill: sentences, three decodable passages, a
// fluency drill and dictation phrases and sentences. The same files make the
// printable PDFs (tools/materials/make_materials.py), so the app and the
// paper always match. Words use only that skill and the ones before it, plus
// the red words allowed by then.

import skill01 from '../materials/skill-01.json';
import skill02 from '../materials/skill-02.json';
import skill03 from '../materials/skill-03.json';
import skill04 from '../materials/skill-04.json';
import skill05 from '../materials/skill-05.json';
import skill06 from '../materials/skill-06.json';
import { shuffle, sortedSkills } from './gating';
import type { Skill } from './types';

export interface SkillMaterials {
  skillId: string;
  label: string;
  /** Real words for the fluency drill. */
  words: string[];
  /** Made-up words for the second fluency drill. */
  nonsense: string[];
  red_words: string[];
  sentences: string[];
  /** Three decodable passages per skill. */
  passages: { title: string; lines: string[] }[];
  dictation: { sounds: string[]; words: string[]; phrases: string[]; sentences: string[] };
}

export const MATERIALS: SkillMaterials[] = [skill01, skill02, skill03, skill04, skill05, skill06] as SkillMaterials[];

export function materialsFor(skillId: string | null | undefined): SkillMaterials | undefined {
  return skillId ? MATERIALS.find((m) => m.skillId === skillId) : undefined;
}

/** The materials for the newest skill in play that has them. */
export function newestMaterials(skills: Skill[], inPlay: Set<string>): SkillMaterials | undefined {
  const order = sortedSkills(skills).filter((s) => inPlay.has(s.id));
  for (let i = order.length - 1; i >= 0; i--) {
    const m = materialsFor(order[i].id);
    if (m) return m;
  }
  return undefined;
}

/** A fluency grid: rows of words, never the same word twice in a row. */
export function fluencyRows(pool: string[], rows = 8, cols = 5, random = Math.random): string[][] {
  if (pool.length === 0) return [];
  const out: string[][] = [];
  let last = '';
  let bag: string[] = [];
  for (let r = 0; r < rows; r++) {
    const row: string[] = [];
    for (let c = 0; c < cols; c++) {
      if (bag.length === 0) bag = shuffle(pool, random);
      let i = bag.findIndex((w) => w !== last);
      if (i < 0) i = 0;
      const [w] = bag.splice(i, 1);
      row.push(w);
      last = w;
    }
    out.push(row);
  }
  return out;
}
