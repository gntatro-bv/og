import { describe, expect, it } from 'vitest';
import { buildAuditoryQueue } from './auditory';
import { sampleData } from './seed';
import type { AppData, MissRecord } from './types';

const target = { kind: 'group', groupId: 'gr-1' } as const;

function miss(cardId: string, date: string, component: MissRecord['component'], studentId = 'st-1'): MissRecord {
  return {
    id: `m-${cardId}-${date}-${component}`,
    sessionId: 's',
    component,
    date,
    studentId,
    cardId,
    skillId: 'x',
    grapheme: cardId,
    reasonIds: [],
    createdAt: `${date}T15:00:00Z`,
  };
}

describe('auditory drill queue', () => {
  it('fills in priority order: yesterday, vowels, visual misses, then rotation', () => {
    const data: AppData = sampleData();
    data.groups[0].settings.auditoryCount = 6;
    data.groups[0].settings.priorityVowelCardIds = ['card-tpnam-a'];
    data.misses = [
      miss('card-sh-sh', '2026-12-18', 'auditory-drill'),
      miss('card-dgsih-d', '2026-12-18', 'visual-drill', 'st-2'),
      miss('card-blroc-b', '2026-12-10', 'visual-drill'),
      miss('card-blroc-b', '2026-12-19', 'visual-drill'), // today: not counted yet
      miss('card-dgsih-g', '2026-12-18', 'visual-drill', 'st-4'), // not in the group
    ];
    const q = buildAuditoryQueue(data, target, '2026-12-19');
    expect(q.map((c) => [c.card.grapheme, c.source])).toEqual([
      ['sh', 'yesterday'],
      ['d', 'yesterday'],
      ['a', 'vowels'],
      ['b', 'visual'],
      ['t', 'rotation'],
      ['p', 'rotation'],
    ]);
  });

  it('uses the last day with misses, so Monday picks up Friday', () => {
    const data = sampleData();
    data.misses = [miss('card-ch-ch', '2026-12-11', 'visual-drill'), miss('card-dgsih-s', '2026-12-04', 'auditory-drill')];
    const q = buildAuditoryQueue(data, target, '2026-12-14');
    expect(q[0]).toMatchObject({ source: 'yesterday' });
    expect(q[0].card.grapheme).toBe('ch');
    expect(q.filter((c) => c.source === 'yesterday')).toHaveLength(1);
  });

  it('rotates the rest evenly: cards given most recently go last', () => {
    const data = sampleData();
    data.groups[0].settings.auditoryCount = 3;
    data.sessions = [
      {
        id: 's1',
        component: 'auditory-drill',
        startedAt: '2026-12-18T15:00:00Z',
        date: '2026-12-18',
        groupId: 'gr-1',
        studentIds: ['st-1', 'st-2', 'st-3'],
        cardIds: ['card-tpnam-t', 'card-tpnam-p', 'card-tpnam-n'],
      },
    ];
    const q = buildAuditoryQueue(data, target, '2026-12-19');
    expect(q.map((c) => c.card.grapheme)).toEqual(['a', 'm', 'd']);
  });

  it('never goes past the pointer and never repeats a card', () => {
    const data = sampleData();
    data.groups[0].settings.auditoryCount = 500;
    data.misses = [miss('card-ck-ck', '2026-12-18', 'visual-drill')]; // ck is past the group pointer (sh)
    const q = buildAuditoryQueue(data, target, '2026-12-19');
    const ids = q.map((c) => c.card.id);
    expect(ids).not.toContain('card-ck-ck');
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('follows a changed priority order', () => {
    const data = sampleData();
    data.prefs.auditoryQueueOrder = ['vowels', 'yesterday', 'visual', 'rotation'];
    data.groups[0].settings.priorityVowelCardIds = ['card-tpnam-a'];
    data.misses = [miss('card-sh-sh', '2026-12-18', 'auditory-drill')];
    const q = buildAuditoryQueue(data, target, '2026-12-19');
    expect(q.slice(0, 2).map((c) => c.card.grapheme)).toEqual(['a', 'sh']);
  });
});
