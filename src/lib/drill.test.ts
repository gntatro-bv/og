import { describe, expect, it } from 'vitest';
import { buildMisses, drillCards, startSession, summarizeMisses } from './drill';
import { sampleData } from './seed';

describe('visual drill', () => {
  const data = sampleData();

  it('group drill shows cards up to the group pointer (sh)', () => {
    const graphemes = drillCards(data, { kind: 'group', groupId: 'gr-1' }).map((c) => c.card.grapheme);
    expect(graphemes).toContain('sh');
    expect(graphemes).not.toContain('ck');
    expect(graphemes[0]).toBe('t');
  });

  it('a student with their own pointer gets their own cards (up to b, l, r, o, c)', () => {
    const graphemes = drillCards(data, { kind: 'student', studentId: 'st-4' }).map((c) => c.card.grapheme);
    expect(graphemes.at(-1)).toBe('c');
    expect(graphemes).not.toContain('f');
  });

  it('a group member following the group gets the group cards', () => {
    const graphemes = drillCards(data, { kind: 'student', studentId: 'st-1' }).map((c) => c.card.grapheme);
    expect(graphemes.at(-1)).toBe('sh');
  });

  it('records one miss per student with reasons and the local date', () => {
    const now = new Date(2026, 11, 18, 21, 30); // evening, local time
    const { session, cards } = startSession(data, { kind: 'group', groupId: 'gr-1' }, { shuffle: false, now });
    expect(session.date).toBe('2026-12-18');
    const misses = buildMisses(session, cards[0], ['st-1', 'st-2'], ['mr-schwa'], now);
    expect(misses).toHaveLength(2);
    expect(misses[0]).toMatchObject({ grapheme: 't', component: 'visual-drill', reasonIds: ['mr-schwa'] });
    const summary = summarizeMisses(misses);
    expect(summary.get('st-2')?.get('t')).toHaveLength(1);
  });
});
