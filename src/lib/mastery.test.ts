import { describe, expect, it } from 'vitest';
import { movePointer, pointerAdvice, skillChecks } from './mastery';
import { sampleData } from './seed';
import type { AppData, DrillSession, MissRecord } from './types';

const group = { kind: 'group', groupId: 'gr-1' } as const; // Avery, Jordan, Sam; pointer at sh

function drill(d: AppData, n: number, cardIds: string[]): DrillSession {
  const s: DrillSession = {
    id: `ses-${n}`,
    component: 'visual-drill',
    startedAt: `2026-12-1${n}T15:00:00Z`,
    date: `2026-12-1${n}`,
    groupId: 'gr-1',
    studentIds: ['st-1', 'st-2', 'st-3'],
    cardIds,
  };
  d.sessions.push(s);
  return s;
}

const miss = (sessionId: string, studentId: string): MissRecord => ({
  id: `${sessionId}-${studentId}`,
  sessionId,
  component: 'visual-drill',
  date: '2026-12-15',
  studentId,
  cardId: 'card-sh-sh',
  skillId: 'sk-sh',
  grapheme: 'sh',
  reasonIds: [],
  createdAt: '2026-12-15T15:00:00Z',
});

describe('mastery check', () => {
  it('counts chances from cards shown and misses on them', () => {
    const d = sampleData();
    const a = drill(d, 1, ['card-sh-sh', 'card-ch-ch']);
    drill(d, 2, ['card-ch-ch']);
    d.misses.push(miss(a.id, 'st-2'));
    const sh = skillChecks(d, group, '2026-12-01', '2026-12-31').find((c) => c.skill.id === 'sk-sh')!;
    expect(sh).toMatchObject({ drills: 1, chances: 3, misses: 1 });
    expect(sh.accuracy).toBeCloseTo(2 / 3);
  });

  it('says ready after 3 drills at 90% or better, and moves the pointer on', () => {
    const d = sampleData();
    const advice0 = pointerAdvice(d, group, '2026-12-01', '2026-12-31')!;
    expect(advice0.ready).toBe(false);
    for (let n = 1; n <= 3; n++) drill(d, n, ['card-sh-sh']);
    const advice = pointerAdvice(d, group, '2026-12-01', '2026-12-31')!;
    expect(advice.ready).toBe(true);
    expect(advice.current.id).toBe('sk-sh');
    const moved = movePointer(d, group, advice.next!.id);
    expect(moved.groups[0].settings.pointerSkillId).toBe(advice.next!.id);

    d.misses.push(miss('ses-1', 'st-1'));
    expect(pointerAdvice(d, group, '2026-12-01', '2026-12-31')!.ready).toBe(false); // 8 of 9 = 89%
  });
});

describe('two pointers', () => {
  it('moving reading on leaves spelling where it was; spelling moves on its own', () => {
    const d = sampleData();
    const moved = movePointer(d, group, 'sk-th');
    expect(moved.groups[0].settings).toMatchObject({ pointerSkillId: 'sk-th', spellingPointerSkillId: 'sk-sh' });
    const both = movePointer(moved, group, 'sk-th', 'spelling');
    expect(both.groups[0].settings).toMatchObject({ pointerSkillId: 'sk-th', spellingPointerSkillId: 'sk-th' });
  });
});
