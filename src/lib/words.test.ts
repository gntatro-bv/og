import { describe, expect, it } from 'vitest';
import { sampleSkills } from './seed';
import { parseTags, suggestSkillIds } from './words';

const skills = sampleSkills();

describe('suggestSkillIds', () => {
  it('prefers digraphs over single letters', () => {
    expect(suggestSkillIds('ship', skills).sort()).toEqual(['sk-i', 'sk-p', 'sk-sh'].sort());
  });
  it('finds split vowel patterns', () => {
    expect(suggestSkillIds('cake', skills).sort()).toEqual(['sk-a_e', 'sk-c', 'sk-k'].sort());
  });
  it('handles floss endings', () => {
    expect(suggestSkillIds('bell', skills).sort()).toEqual(['sk-b', 'sk-e', 'sk-ff-ll-ss'].sort());
  });
});

describe('parseTags', () => {
  it('trims, drops blanks and duplicates', () => {
    expect(parseTags(' CVC, closed syllable,,CVC ')).toEqual(['CVC', 'closed syllable']);
  });
});
