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
