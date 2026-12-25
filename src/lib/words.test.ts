import { describe, expect, it } from 'vitest';
import { sampleSkills } from './seed';
import { parseTags, suggestSkillIds } from './words';

const skills = sampleSkills();

describe('suggestSkillIds', () => {
  it('prefers digraphs over single letters', () => {
    expect(suggestSkillIds('ship', skills).sort()).toEqual(['sk-dgsih', 'sk-sh', 'sk-tpnam'].sort());
  });
  it('finds split vowel patterns', () => {
    expect(suggestSkillIds('cake', skills).sort()).toEqual(['sk-a_e', 'sk-blroc', 'sk-fjwzke'].sort());
  });
  it('handles floss endings', () => {
    expect(suggestSkillIds('bell', skills).sort()).toEqual(['sk-blroc', 'sk-fjwzke', 'sk-floss'].sort());
  });
  it('only treats -ed as a suffix at the end after a vowel', () => {
    expect(suggestSkillIds('bed', skills).sort()).toEqual(['sk-blroc', 'sk-dgsih', 'sk-fjwzke'].sort());
    // jumped says /t/ at the end, so it needs -ed /t/, not -ed /əd/.
    expect(suggestSkillIds('jumped', skills)).toContain('sk-ed-t');
    expect(suggestSkillIds('jumped', skills)).not.toContain('sk-ed-ed');
    expect(suggestSkillIds('rested', skills)).toContain('sk-ed-ed');
    expect(suggestSkillIds('yelled', skills)).toContain('sk-ed-d');
    expect(suggestSkillIds('hopped', skills)).toEqual(expect.arrayContaining(['sk-ed-t', 'sk-gsr-1']));
  });
  it('knows blends, which no single card shows', () => {
    expect(suggestSkillIds('frog', skills)).toContain('sk-initial-r-blends');
    expect(suggestSkillIds('glad', skills)).toContain('sk-initial-l-blends');
    expect(suggestSkillIds('swim', skills)).toContain('sk-initial-s-blends');
    expect(suggestSkillIds('strap', skills)).toContain('sk-initial-3-blends');
    expect(suggestSkillIds('nest', skills)).toContain('sk-final-s-blends');
    expect(suggestSkillIds('milk', skills)).toContain('sk-final-l-blends');
    expect(suggestSkillIds('ship', skills)).not.toContain('sk-initial-s-blends');
    expect(suggestSkillIds('cold', skills)).not.toContain('sk-final-l-blends');
    // Other final blends wait for final blends too (Garrett, Dec 2026).
    for (const w of ['jump', 'sand', 'tent', 'soft', 'bench']) expect(suggestSkillIds(w, skills)).toContain('sk-final-l-blends');
    for (const w of ['duck', 'sing', 'pink', 'bell', 'farm', 'box']) expect(suggestSkillIds(w, skills)).not.toContain('sk-final-l-blends');
  });
  it('sends care to -are, not a-e', () => {
    expect(suggestSkillIds('care', skills).sort()).toEqual(['sk-are', 'sk-blroc'].sort());
  });
});

describe('parseTags', () => {
  it('trims, drops blanks and duplicates', () => {
    expect(parseTags(' CVC, closed syllable,,CVC ')).toEqual(['CVC', 'closed syllable']);
  });
});

import { segmentWord } from './words';

describe('segmentWord', () => {
  it('splits a word into its spellings in order', () => {
    expect(segmentWord('shine', skills).map((s) => [s.text, s.grapheme])).toEqual([
      ['sh', 'sh'],
      ['i', 'i_e'],
      ['n', 'n'],
      ['e', 'i_e'],
    ]);
  });
  it('keeps letters with no card', () => {
    expect(segmentWord('ox', skills.filter((s) => s.id !== 'sk-yvqux')).map((s) => [s.text, s.cardId ?? null])).toEqual([
      ['o', 'card-blroc-o'],
      ['x', null],
    ]);
  });
});

describe('soft c and soft g', () => {
  const skills = sampleSkills();
  const has = (w: string, id: string) => suggestSkillIds(w, skills).includes(id);
  it('c or g before e, i or y is soft, in silent-e words too', () => {
    for (const w of ['cell', 'city', 'fancy', 'face', 'ice', 'juice', 'dance', 'since']) expect(has(w, 'sk-soft-c'), w).toBe(true);
    for (const w of ['gem', 'gym', 'giant', 'magic', 'page', 'stage', 'large', 'engine']) expect(has(w, 'sk-soft-g'), w).toBe(true);
  });
  it('words that break the rule wait for soft g; only red words come earlier', () => {
    for (const w of ['get', 'girl', 'begin', 'gift']) expect(has(w, 'sk-soft-g'), w).toBe(true);
  });
  it('nge is n and a soft g, not ng', () => {
    for (const w of ['range', 'change', 'hinge', 'plunge', 'angel', 'danger']) {
      expect(has(w, 'sk-soft-g'), w).toBe(true);
      expect(has(w, 'sk-ng'), w).toBe(false);
    }
  });
  it('keeps hard spellings hard: gg, dge, and ng before an ending', () => {
    for (const w of ['bigger', 'foggy', 'digging', 'badge', 'singer', 'longer', 'bringing', 'cat', 'cup']) {
      expect(has(w, 'sk-soft-g') || has(w, 'sk-soft-c'), w).toBe(false);
    }
  });
});

describe('patterns that only look like a skill', () => {
  const skills = sampleSkills();
  const has = (w: string, id: string) => suggestSkillIds(w, skills).includes(id);
  it('leaves out skills whose sound the word does not have', () => {
    expect(has('children', 'sk-wild-old-1')).toBe(false);
    expect(has('kind', 'sk-wild-old-1')).toBe(true);
    expect(has('colder', 'sk-wild-old-1')).toBe(true);
    expect(has('cost', 'sk-wild-old-2')).toBe(false);
    expect(has('most', 'sk-wild-old-2')).toBe(true);
    expect(has('shall', 'sk-all')).toBe(false);
    expect(has('uphill', 'sk-ph')).toBe(false);
    expect(has('ruin', 'sk-ui')).toBe(false);
    expect(has('hundred', 'sk-ed-ed')).toBe(false);
    expect(has('added', 'sk-gsr-1')).toBe(false);
    expect(has('hopped', 'sk-gsr-1')).toBe(true);
  });
});
