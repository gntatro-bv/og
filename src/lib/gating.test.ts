import { describe, expect, it } from 'vitest';
import {
  activeSkills,
  effectiveStudentSettings,
  skillsThroughPointer,
  wordsForSkill,
} from './gating';
import type { Group, Skill, Student, Word } from './types';

const skill = (id: string, position: number, grapheme = id): Skill => ({
  id,
  position,
  name: id,
  category: 'other',
  cards: [{ id: `c-${id}`, grapheme, isVowel: false }],
});

const skills = [skill('m', 1), skill('a', 2), skill('t', 3), skill('sh', 4), skill('ch', 5)];

describe('skillsThroughPointer', () => {
  it('includes everything up to and including the pointer', () => {
    expect(skillsThroughPointer(skills, 't').map((s) => s.id)).toEqual(['m', 'a', 't']);
  });
  it('is empty with no pointer', () => {
    expect(skillsThroughPointer(skills, null)).toEqual([]);
  });
  it('follows position order, not list order', () => {
    const shuffled = [skills[3], skills[0], skills[2], skills[1]];
    expect(skillsThroughPointer(shuffled, 'a').map((s) => s.id)).toEqual(['m', 'a']);
  });
});

describe('activeSkills', () => {
  it('ticked mode narrows the set and ignores ticks past the pointer', () => {
    const result = activeSkills(skills, {
      pointerSkillId: 'sh',
      mode: 'ticked',
      tickedSkillIds: ['a', 'sh', 'ch'],
    });
    expect(result.map((s) => s.id)).toEqual(['a', 'sh']);
  });
});

describe('effectiveStudentSettings', () => {
  const group: Group = {
    id: 'g1',
    name: 'Group',
    studentIds: ['s1'],
    settings: { pointerSkillId: 'sh', mode: 'through-pointer', tickedSkillIds: [] },
  };
  const student: Student = {
    id: 's1',
    name: 'Test Kid',
    useOwnSettings: false,
    settings: { pointerSkillId: 'a', mode: 'through-pointer', tickedSkillIds: [] },
  };
  it('follows the group by default', () => {
    expect(effectiveStudentSettings({ groups: [group] }, student).pointerSkillId).toBe('sh');
  });
  it('uses own settings when turned on', () => {
    expect(
      effectiveStudentSettings({ groups: [group] }, { ...student, useOwnSettings: true }).pointerSkillId,
    ).toBe('a');
  });
});

describe('wordsForSkill', () => {
  const words: Word[] = [
    { id: 'w1', text: 'mash', skillIds: ['m', 'a', 'sh'], tags: [] },
    { id: 'w2', text: 'chat', skillIds: ['ch', 'a', 't'], tags: [] },
    { id: 'w3', text: 'shot', skillIds: ['sh', 'o', 't'], tags: [] },
  ];
  it('pulls words with the target skill that only use skills in play', () => {
    const inPlay = new Set(['m', 'a', 't', 'sh']);
    expect(wordsForSkill(words, 'sh', inPlay).map((w) => w.text)).toEqual(['mash']);
  });
});
