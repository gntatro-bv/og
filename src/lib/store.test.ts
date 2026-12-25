import { describe, expect, it } from 'vitest';
import { looksLikeAppData, migrate } from './store';
import { sampleData } from './seed';

describe('opening saved data', () => {
  it('fills in anything missing or damaged instead of breaking', () => {
    const d = migrate({ skills: sampleData().skills, words: 'oops', misses: null, prefs: 7 });
    // Older data gets the starting red word order, with its words added to the bank as red words.
    expect(d.redWords).toHaveLength(205);
    expect(d.words).toHaveLength(205);
    expect(d.words.every((w) => w.tags.includes('red word'))).toBe(true);
    const cleared = migrate({ skills: sampleData().skills, words: [], redWords: [] });
    expect(cleared.redWords).toEqual([]);
    expect(cleared.words).toEqual([]);
    expect(d.misses).toEqual([]);
    expect(d.sentences.length).toBeGreaterThan(0);
    expect(d.prefs.handwriting.sequence).toHaveLength(26);
    expect(migrate(null).skills.length).toBe(97);
    expect(migrate([1, 2]).students).toEqual([]);
  });

  it('keeps the teacher\'s miss reasons and adds new built-in ones', () => {
    const d = migrate({ skills: [], missReasons: [{ id: 'mine', label: 'Mine', components: ['visual-drill'], active: true }] });
    expect(d.missReasons[0].id).toBe('mine');
    expect(d.missReasons.some((r) => r.id === 'mr-read-skip')).toBe(true);
  });

  it('only treats real OG Lessons data as a backup', () => {
    expect(looksLikeAppData(sampleData())).toBe(true);
    expect(looksLikeAppData({ foo: 1 })).toBe(false);
    expect(looksLikeAppData([])).toBe(false);
    expect(looksLikeAppData(null)).toBe(false);
  });
});
