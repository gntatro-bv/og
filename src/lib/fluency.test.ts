import { describe, expect, it } from 'vitest';
import { fluencyHistory, fluencyText, lessonFluency } from './fluency';
import type { Lesson } from './types';

const lesson = (id: string, date: string, studentIds: string[], part: Partial<Lesson['parts'][number]>): Lesson =>
  ({ id, date, createdAt: date, groupId: null, studentIds, newSkillId: null, parts: [{ component: 'reading', ...part }] }) as Lesson;

describe('fluency history', () => {
  const lessons = [
    lesson('b', '2026-12-10', ['s1', 's2'], { fluencyResults: [{ studentId: 's1', read: 30, errors: 4 }, { studentId: 's2', read: 20, errors: 1 }] }),
    lesson('a', '2026-12-03', ['s1'], { fluencyResult: { read: 22, errors: 2 } }),
    lesson('c', '2026-12-17', ['s1', 's2'], { fluencyResult: { read: 50, errors: 0 } }),
  ];
  it('lists one student’s words correct per minute, oldest first', () => {
    expect(fluencyHistory({ lessons }, 's1').map((p) => [p.date, p.wcpm])).toEqual([
      ['2026-12-03', 20],
      ['2026-12-10', 26],
    ]);
    expect(fluencyHistory({ lessons }, 's2').map((p) => p.wcpm)).toEqual([19]);
  });
  it('counts an older result with no student only when the lesson had one student', () => {
    expect(lessonFluency(lessons[2])).toEqual([]);
    expect(lessonFluency(lessons[1])).toEqual([{ studentId: 's1', read: 22, errors: 2 }]);
  });
  it('writes the points as text', () => {
    expect(fluencyText('Sam', fluencyHistory({ lessons }, 's2'))).toBe('Sam: words correct per minute\n2026-12-10  19 (20 read, 1 errors)');
  });
});
