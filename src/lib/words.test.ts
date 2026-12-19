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
    expect(suggestSkillIds('jumped', skills)).toContain('sk-ed-ed');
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
