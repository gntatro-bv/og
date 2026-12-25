import { describe, expect, it } from 'vitest';
import { logLessonService, logMissed, serviceCsv, serviceTotals, suggestedMinutes } from './service';
import { buildLesson, DEFAULT_COUNTS } from './lesson';
import { sampleData } from './seed';

describe('service minutes', () => {
  const data = sampleData();
  const lesson = buildLesson(data, { kind: 'group', groupId: 'gr-1' }, { parts: ['visual-drill'], newSkillId: 'sk-sh', counts: DEFAULT_COUNTS, date: '2026-12-14' });

  it('logs minutes for students who were there and a missed session for those who weren\'t, once per lesson', () => {
    let d = logLessonService(data, lesson, 25, [{ studentId: 'st-2', reason: 'Student absent' }]);
    d = logLessonService(d, lesson, 30, [{ studentId: 'st-2', reason: 'Student absent' }]); // saved again: replaces
    expect(d.serviceLog).toHaveLength(3);
    const totals = serviceTotals(d.serviceLog, ['st-1', 'st-2']);
    expect(totals[0]).toMatchObject({ delivered: 30, sessions: 1, missed: 0 });
    expect(totals[1]).toMatchObject({ delivered: 0, missed: 30, missedSessions: 1 });
  });

  it('logs a missed day with no lesson, and copies the log as CSV', () => {
    const d = logMissed(data, '2026-12-15', ['st-1', 'st-3'], 30, 'School event or assembly', 'Winter program');
    const csv = serviceCsv(d, d.serviceLog).split('\n');
    expect(csv[0]).toBe('Date,Student,Service,Minutes,Reason,Note');
    expect(csv[1]).toBe('2026-12-15,Avery (sample),Missed,30,School event or assembly,Winter program');
  });

  it('suggests the time since the lesson started, or 30 minutes', () => {
    const l = { ...lesson, createdAt: '2026-12-14T15:00:00Z' };
    expect(suggestedMinutes(l, new Date('2026-12-14T15:27:00Z'))).toBe(27);
    expect(suggestedMinutes(l, new Date('2026-12-15T15:27:00Z'))).toBe(30);
  });
});
