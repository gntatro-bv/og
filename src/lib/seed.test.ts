import { describe, expect, it } from 'vitest';
import { sampleData, sampleSkills, withSequence } from './seed';

describe('the 95% scope and sequence', () => {
  const skills = sampleSkills();

  it('has 97 skills, numbered like the Drive folders', () => {
    expect(skills).toHaveLength(97);
    expect(skills.slice(0, 6).map((s) => s.name)).toEqual([
      't, p, n, a, m',
      'd, g, s, i, h',
      'b, l, r, o, c',
      'f, j, w, z, k, e',
      'y, v, q, u, x',
      'Closed Syllable',
    ]);
    const at = (n: number) => skills[n - 1].name;
    expect(at(16)).toMatch(/^ck/);
    expect(at(28)).toBe('Wild Old Words: ild, ind, old');
    expect(at(29)).toBe('Wild Old Words: olt, ost, oll');
    expect(at(66)).toBe('-air');
    expect(at(76)).toBe('ch/tch');
    expect(at(96)).toBe('ph /f/');
    expect(skills.at(-1)!.name).toBe('ch /k/');
    expect(skills.map((s) => s.position)).toEqual(skills.map((_, i) => i + 1));
  });

  it('shows each spelling only once in the drill', () => {
    const graphemes = skills.flatMap((s) => s.cards.map((c) => c.grapheme));
    expect(new Set(graphemes).size).toBe(graphemes.length);
  });

  it('has unique skill ids', () => {
    expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
  });
});

describe('withSequence', () => {
  it('keeps pointers that still exist and clears ones that do not', () => {
    const data = sampleData();
    data.groups[0].settings.pointerSkillId = 'sk-old-skill';
    data.groups[0].settings.tickedSkillIds = ['sk-tpnam', 'sk-old-skill'];
    const next = withSequence(data, sampleSkills());
    expect(next.groups[0].settings.pointerSkillId).toBeNull();
    expect(next.groups[0].settings.tickedSkillIds).toEqual(['sk-tpnam']);
    expect(next.students.find((s) => s.id === 'st-4')!.settings.pointerSkillId).toBe('sk-blroc');
  });
});
