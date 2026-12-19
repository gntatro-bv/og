import { describe, expect, it } from 'vitest';
import { sampleData, sampleSkills, withSequence } from './seed';

describe('the 95% scope and sequence', () => {
  const skills = sampleSkills();

  it('has all 119 skills from the PDF, in order', () => {
    expect(skills).toHaveLength(119);
    expect(skills.slice(0, 5).map((s) => s.name)).toEqual(['t', 'p', 'n', 'a /ă/', 'm']);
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
    data.groups[0].settings.tickedSkillIds = ['sk-t', 'sk-old-skill'];
    const next = withSequence(data, sampleSkills());
    expect(next.groups[0].settings.pointerSkillId).toBeNull();
    expect(next.groups[0].settings.tickedSkillIds).toEqual(['sk-t']);
    expect(next.students.find((s) => s.id === 'st-4')!.settings.pointerSkillId).toBe('sk-o');
  });
});
