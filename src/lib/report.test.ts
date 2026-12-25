import { describe, expect, it } from 'vitest';
import { byReason, bySpelling, filterMisses, missesCsv, practiceLists, practiceText, summaryText } from './report';
import { inPlaySkillIds } from './lesson';
import { sampleData } from './seed';
import type { MissRecord } from './types';

const m = (over: Partial<MissRecord>): MissRecord => ({
  id: Math.random().toString(36),
  sessionId: 's1',
  component: 'visual-drill',
  date: '2026-12-15',
  studentId: 'st-1',
  cardId: 'card-sh-sh',
  skillId: 'sk-sh',
  grapheme: 'sh',
  reasonIds: [],
  createdAt: '2026-12-15T15:00:00Z',
  ...over,
});

describe('reports', () => {
  const data = sampleData();
  data.misses = [
    m({ reasonIds: ['mr-schwa'] }),
    m({ date: '2026-12-16', reasonIds: ['mr-schwa'] }),
    m({ grapheme: 'b', skillId: 'sk-blroc', cardId: 'card-blroc-b', reasonIds: ['mr-similar'] }),
    m({ component: 'new-words', word: 'ship', date: '2026-12-17' }),
    m({ studentId: 'st-2' }),
    m({ date: '2026-11-01' }),
  ];
  data.sessions = [
    { id: 's1', component: 'visual-drill', startedAt: '', date: '2026-12-15', groupId: 'gr-1', studentIds: ['st-1'], cardIds: [] },
  ];
  const f = { studentIds: ['st-1'], from: '2026-12-01', to: '2026-12-31', components: 'all' as const };

  it('filters by student and dates', () => {
    expect(filterMisses(data, f)).toHaveLength(4);
    expect(filterMisses(data, { ...f, components: ['new-words'] })).toHaveLength(1);
  });

  it('counts by spelling and reason, most first', () => {
    const misses = filterMisses(data, f);
    expect(bySpelling(data, misses)[0]).toMatchObject({ label: 'sh (skill 8)', count: 3 });
    expect(byReason(data, misses)[0]).toMatchObject({ key: 'mr-schwa', count: 2 });
  });

  it('writes a short summary and a CSV', () => {
    const text = summaryText(data, f);
    expect(text).toContain('Avery (sample): 2026-12-01 to 2026-12-31');
    expect(text).toContain('1 drills or lesson parts, 4 misses logged.');
    expect(text).toContain('sh (skill 8) ×3');
    const csv = missesCsv(data, filterMisses(data, f)).split('\n');
    expect(csv[0]).toBe('date,student,part,spelling,skill number,word,reasons');
    expect(csv).toHaveLength(5);
    expect(csv.at(-1)).toBe('2026-12-17,Avery (sample),New words,sh,8,ship,');
  });
});

describe('practice word lists', () => {
  it('lists in-play words for the most-missed skills, most misses first', () => {
    const data = sampleData();
    const misses = [
      m({}),
      m({}),
      m({ grapheme: 'ch', skillId: 'sk-ch', cardId: 'card-ch-ch' }),
      m({ component: 'handwriting', skillId: '', grapheme: 'b' }),
    ];
    const lists = practiceLists(data, misses, inPlaySkillIds(data, { kind: 'group', groupId: 'gr-1' }));
    expect(lists.map((l) => [l.skillId, l.misses])).toEqual([
      ['sk-sh', 2],
      ['sk-ch', 1],
    ]);
    expect(lists[0].words.map((w) => w.text)).toEqual(['fish', 'mash', 'ship', 'shop', 'wish']);
    expect(lists[1].words.map((w) => w.text)).toContain('chop');
    expect(lists[1].words.map((w) => w.text)).not.toContain('the');
    expect(practiceText(lists).split('\n')[0]).toMatch(/: fish, mash, ship, shop, wish$/);
  });
});
