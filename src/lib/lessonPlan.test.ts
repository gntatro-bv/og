import { describe, expect, it } from 'vitest';
import { buildLesson, DEFAULT_COUNTS } from './lesson';
import { lessonPlan, planText } from './lessonPlan';
import { sampleData } from './seed';
import { LESSON_COMPONENTS } from './types';

const seq = (n = 0) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);

describe('lesson plan', () => {
  it('writes out every part with what to show or say', () => {
    const data = sampleData();
    data.students[0].paGoal = { label: 'Segments CVC words', kind: 'percent' };
    const lesson = buildLesson(data, { kind: 'group', groupId: 'gr-1' }, {
      parts: [...LESSON_COMPONENTS],
      newSkillId: 'sk-sh',
      counts: DEFAULT_COUNTS,
      date: '2027-01-04',
      random: seq(),
    });
    lesson.parts[0].notes = 'Avery needs the slant board';
    const plan = lessonPlan(data, lesson);
    expect(plan.heading).toBe('Sample group · 2027-01-04');
    expect(plan.sub).toContain('Avery (sample), Jordan (sample), Sam (sample)');
    expect(plan.sections.map((s) => s.title)).toHaveLength(14);
    const by = (t: string) => plan.sections.find((s) => s.title === t)!;
    expect(by('Handwriting').items).toEqual(['a']); // first school day of the letter order
    expect(by('Visual drill').items).toContain('sh');
    expect(by('New concept').items).toEqual(['sh']);
    expect(by('Phonological awareness').items[0]).toBe('Avery (sample): Segments CVC words');
    expect(by('Reading').items.length).toBe(DEFAULT_COUNTS.sentences);
    expect(by('New words').items.length).toBeGreaterThan(0);

    const text = planText(plan);
    expect(text.split('\n')[0]).toBe('Sample group · 2027-01-04');
    expect(text).toContain('1. Handwriting (Letter of the day)');
    expect(text).toContain('Notes: Avery needs the slant board');
    expect(text).toMatch(/14\. Reading \(Sentences\)\n {3}- /);
  });
});
