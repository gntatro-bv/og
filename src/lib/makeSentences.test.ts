import { describe, expect, it } from 'vitest';
import { buildLesson, DEFAULT_COUNTS, inPlaySkillIds } from './lesson';
import { makeSentences, wordsForSlots } from './makeSentences';
import { sampleData } from './seed';
import { blockedWords } from './sentences';

const seq = (n = 0) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);
const group = { kind: 'group', groupId: 'gr-1' } as const;
const riley = { kind: 'student', studentId: 'st-4' } as const;

describe('made sentences', () => {
  it('only uses words the students can read, and none already in the list', () => {
    const d = sampleData();
    for (const t of [group, riley]) {
      const inPlay = inPlaySkillIds(d, t);
      const made = makeSentences(d, inPlay, 10, null, seq());
      expect(made.length).toBeGreaterThanOrEqual(8);
      for (const s of made) {
        expect(blockedWords(s, d, inPlay)).toEqual([]);
        expect(s[0]).toBe(s[0].toUpperCase());
        expect(/[.?]$/.test(s)).toBe(true);
      }
      expect(new Set(made).size).toBe(made.length);
    }
  });

  it('puts sentences using the new skill first', () => {
    const d = sampleData();
    const made = makeSentences(d, inPlaySkillIds(d, group), 6, 'sk-sh', seq(3));
    expect(/sh/i.test(made[0])).toBe(true);
  });

  it('word bank words tagged as nouns and adjectives join in', () => {
    const d = sampleData();
    d.words.push({ id: 'w-x', text: 'jug', tags: ['noun'], skillIds: [] });
    expect(wordsForSlots(d).thing).toContain('jug');
  });

  it('a lesson tops up reading with made sentences when the list runs short', () => {
    const d = sampleData();
    d.sentences = [];
    const lesson = buildLesson(d, group, { parts: ['reading'], newSkillId: 'sk-sh', counts: DEFAULT_COUNTS, random: seq() });
    expect(lesson.parts[0].items).toHaveLength(DEFAULT_COUNTS.sentences);
  });
});
