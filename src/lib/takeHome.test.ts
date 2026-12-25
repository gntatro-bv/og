import { describe, expect, it } from 'vitest';
import { sampleData } from './seed';
import { takeHomeSheet, weekDates } from './takeHome';
import type { Lesson } from './types';

describe('take-home sheets', () => {
  it('collects the week\'s words by kind, leaving out skipped words and other weeks', () => {
    const data = sampleData();
    const student = data.students[0];
    const lesson = (date: string, extra: Partial<Lesson> = {}): Lesson => ({
      id: `l-${date}`,
      date,
      createdAt: date,
      groupId: null,
      studentIds: [student.id],
      newSkillId: null,
      parts: [
        { component: 'review-words', done: true, notes: '', items: ['ship', 'chat', 'fish'], skippedItems: ['chat'] },
        { component: 'red-words', done: true, notes: '', items: ['said'] },
        { component: 'new-spelling', done: true, notes: '', items: ['shop'] },
        { component: 'reading', done: true, notes: '', items: ['The fish is in the dish.'] },
        { component: 'game', done: true, notes: '', items: ['ship', 'shed'], skipped: true },
      ],
      ...extra,
    });
    data.lessons = [lesson('2026-12-21'), lesson('2026-12-23'), lesson('2026-12-14', { parts: [{ component: 'review-words', done: true, notes: '', items: ['old'] }] })];
    const s = takeHomeSheet(data, student.id, '2026-12-25');
    expect(s.weekOf).toBe('2026-12-21');
    expect(s.read).toEqual(['ship', 'fish']);
    expect(s.heart).toEqual(['said']);
    expect(s.spell).toEqual(['shop']);
    expect(s.sentences).toEqual(['The fish is in the dish.']);
    expect(weekDates('2026-12-27')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
  });
});
