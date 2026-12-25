import { describe, expect, it } from 'vitest';
import { progressSnapshot, snapshotText, weeklyAccuracy, weekStart } from './progress';
import { logLessonService } from './service';
import { buildLesson, DEFAULT_COUNTS } from './lesson';
import { sampleData } from './seed';
import type { AppData } from './types';

function drill(d: AppData, id: string, date: string, component: 'visual-drill' | 'auditory-drill', cards: number) {
  d.sessions.push({
    id,
    component,
    startedAt: `${date}T15:00:00Z`,
    date,
    groupId: 'gr-1',
    studentIds: ['st-1', 'st-2', 'st-3'],
    cardIds: Array.from({ length: cards }, (_, i) => `c${i}`),
  });
}
const miss = (sessionId: string, studentId: string, grapheme = 'sh') => ({
  id: `${sessionId}-${studentId}-${grapheme}-${Math.random()}`,
  sessionId,
  component: 'visual-drill' as const,
  date: '2026-12-01',
  studentId,
  cardId: 'card-sh-sh',
  skillId: 'sk-sh',
  grapheme,
  reasonIds: [],
  createdAt: '2026-12-01T15:00:00Z',
});

describe('progress snapshot', () => {
  it('finds the Monday of a week', () => {
    expect(weekStart('2026-12-24')).toBe('2026-12-21');
    expect(weekStart('2026-12-21')).toBe('2026-12-21');
    expect(weekStart('2026-12-20')).toBe('2026-12-14');
  });

  it('works out share right by week for one student', () => {
    const d = sampleData();
    drill(d, 'a', '2026-12-01', 'visual-drill', 10);
    drill(d, 'b', '2026-12-08', 'visual-drill', 10);
    d.misses.push(miss('a', 'st-1'), miss('a', 'st-1', 'ch'), miss('a', 'st-2'));
    const weeks = weeklyAccuracy(d, 'st-1', '2026-11-30', '2026-12-31', 'reading');
    expect(weeks.map((w) => [w.week, w.accuracy])).toEqual([
      ['2026-11-30', 0.8],
      ['2026-12-07', 1],
    ]);
  });

  it('writes a summary to paste into a progress report', () => {
    const d = sampleData();
    d.students[0].paGoal = { label: 'Segments CVC words', kind: 'percent' };
    drill(d, 'a', '2026-12-01', 'visual-drill', 10);
    drill(d, 'b', '2026-12-08', 'visual-drill', 10);
    drill(d, 'c', '2026-12-08', 'auditory-drill', 10);
    d.misses.push(miss('a', 'st-1'), miss('a', 'st-1', 'ch'));
    d.paScores.push({ id: 'p1', date: '2026-12-02', studentId: 'st-1', goalLabel: 'Segments CVC words', value: 60, correct: 3, total: 5 } as AppData['paScores'][number]);
    d.paScores.push({ id: 'p2', date: '2026-12-09', studentId: 'st-1', goalLabel: 'Segments CVC words', value: 80, correct: 4, total: 5 } as AppData['paScores'][number]);
    const lesson = buildLesson(d, { kind: 'group', groupId: 'gr-1' }, { parts: ['visual-drill'], newSkillId: 'sk-sh', counts: DEFAULT_COUNTS, date: '2026-12-08' });
    const withService = logLessonService(d, lesson, 30, []);
    const s = progressSnapshot(withService, 'st-1', '2026-11-30', '2026-12-31')!;
    expect(s.drills).toBe(3);
    expect(s.readingOverall).toBeCloseTo(0.9);
    expect(s.spellingOverall).toBe(1);
    expect(s.readingPointer?.id).toBe('sk-sh');
    const text = snapshotText(s);
    expect(text).toContain('Avery (sample), 2026-11-30 to 2026-12-31.');
    expect(text).toContain('read taught sound cards correctly 90% of the time, up from 80% in the first week to 100% in the last');
    expect(text).toContain('Reading is working on skill');
    expect(text).toContain('Phonological awareness (Segments CVC words): 60 on 2026-12-02, 80 on 2026-12-09.');
    expect(text).toContain('Service: 30 minutes over 1 session.');
  });
});
