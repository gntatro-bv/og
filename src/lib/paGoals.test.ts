import { describe, expect, it } from 'vitest';
import { goalsFromCsv, looksLikePa, paScoresCsv, percentScore } from './paGoals';
import { sampleData } from './seed';

// Shaped like the student app's goal data CSV; made-up names.
const csv = [
  'Student,Goal,Type,Baseline,Goal,Graph top,Date,Score',
  'Sample Kid,Segments CVC words into phonemes,percent,20,80,100,2026-12-01,40',
  'Sample Kid,Segments CVC words into phonemes,percent,20,80,100,2026-12-03,55',
  'Sample Kid,Counts syllables,numeric,1,4,5,2026-12-02,3',
  'Sample Kid,Requests a break with AAC,count,0,10,10,2026-12-02,2',
].join('\r\n');

describe('PA goal link', () => {
  it('lists each goal once from the goal data CSV', () => {
    const goals = goalsFromCsv(csv);
    expect(goals.map((g) => g.goal)).toEqual(['Segments CVC words into phonemes', 'Counts syllables', 'Requests a break with AAC']);
    expect(goals[0]).toMatchObject({ student: 'Sample Kid', kind: 'percent' });
    expect(goals[1]).toMatchObject({ kind: 'numeric', max: 5 });
  });
  it('spots goals that look like phonological awareness', () => {
    expect(looksLikePa('Segments CVC words into phonemes')).toBe(true);
    expect(looksLikePa('Requests a break with AAC')).toBe(false);
  });
  it('turns a tally into a percent, and copies scores out', () => {
    expect(percentScore(7, 10)).toBe(70);
    expect(percentScore(0, 0)).toBe(0);
    const data = sampleData();
    const out = paScoresCsv(data, [
      { id: 'p1', studentId: 'st-1', date: '2026-12-18', lessonId: 'l', goalLabel: 'Segments, blends', value: 70, correct: 7, total: 10 },
    ]);
    expect(out.split('\n')).toEqual(['Student,Goal,Date,Score,Correct / tries', 'Avery (sample),"Segments, blends",2026-12-18,70,7/10']);
  });
});
