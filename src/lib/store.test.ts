import { describe, expect, it } from 'vitest';
import { looksLikeAppData, migrate } from './store';
import { sampleData } from './seed';

describe('opening saved data', () => {
  it('fills in anything missing or damaged instead of breaking', () => {
    const d = migrate({ skills: sampleData().skills, words: 'oops', misses: null, prefs: 7 });
    // Older data gets the starting red word order, with its words added to the bank as red words.
    expect(d.redWords).toHaveLength(205);
    expect(d.words).toHaveLength(205);
    // Always-red words are tagged red word; the rest are tagged hfw with the skills that make them decodable.
    expect(d.words.find((w) => w.text === 'said')).toMatchObject({ tags: ['red word'], skillIds: [] });
    expect(d.words.find((w) => w.text === 'see')!.skillIds).toContain('sk-ee');
    expect(d.words.find((w) => w.text === 'see')!.tags).toEqual(['hfw']);
    const cleared = migrate({ skills: sampleData().skills, words: [], redWords: [] });
    expect(cleared.redWords).toEqual([]);
    expect(cleared.words).toEqual([]);
    expect(d.misses).toEqual([]);
    expect(d.sentences.length).toBeGreaterThan(0);
    expect(d.prefs.handwriting.sequence).toHaveLength(26);
    expect(migrate(null).skills.length).toBe(97);
    expect(migrate([1, 2]).students).toEqual([]);
  });

  it('gives HFW words saved before skills were added their skills', () => {
    const d = migrate({
      skills: sampleData().skills,
      words: [{ id: 'word-hfw-6', text: 'see', skillIds: [], tags: ['red word'] }],
      redWords: [{ id: 'hfw-6', text: 'see', list: 'Kindergarten' }, { id: 'hfw-19', text: 'said' }],
    });
    expect(d.redWords.map((r) => r.skillId)).toEqual(['sk-ee', null]);
    expect(d.words[0].tags).toEqual(['hfw']);
    expect(d.words[0].skillIds).toContain('sk-ee');
  });

  it('drops wrongly guessed later skills from saved HFW words', () => {
    const d = migrate({
      skills: sampleData().skills,
      words: [{ id: 'word-hfw-135', text: 'very', skillIds: ['sk-yvqux', 'sk-er', 'sk-y-long-e'], tags: ['hfw'] }],
      redWords: [{ id: 'hfw-135', text: 'very', skillId: 'sk-y-long-e' }],
    });
    expect(d.words[0].skillIds).not.toContain('sk-er');
    expect(d.words[0].skillIds).toContain('sk-y-long-e');
  });

  it('keeps the teacher\'s miss reasons and adds new built-in ones', () => {
    const d = migrate({ skills: [], missReasons: [{ id: 'mine', label: 'Mine', components: ['visual-drill'], active: true }] });
    expect(d.missReasons[0].id).toBe('mine');
    expect(d.missReasons.some((r) => r.id === 'mr-read-skip')).toBe(true);
  });

  it('only treats real Structured Literacy data as a backup', () => {
    expect(looksLikeAppData(sampleData())).toBe(true);
    expect(looksLikeAppData({ foo: 1 })).toBe(false);
    expect(looksLikeAppData([])).toBe(false);
    expect(looksLikeAppData(null)).toBe(false);
  });
});
