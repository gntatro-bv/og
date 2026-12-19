import { describe, expect, it } from 'vitest';
import { buildLesson, DEFAULT_COUNTS, inPlaySkillIds } from './lesson';
import { sampleData } from './seed';
import { blockedWords, parseSentenceLines, pickSentences, sentenceTokens, sentenceWords } from './sentences';

const group = { kind: 'group', groupId: 'gr-1' } as const; // pointer at sh
const riley = { kind: 'student', studentId: 'st-4' } as const; // earlier pointer
const seq = (n = 0) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);

describe('sentences', () => {
  const data = sampleData();

  it('splits a sentence into words without punctuation', () => {
    expect(sentenceWords('Did the ship sink? "Yes!" Sam\'s hat.')).toEqual(['did', 'the', 'ship', 'sink', 'yes', "sam's", 'hat']);
    const tokens = sentenceTokens('Sam sat.');
    expect(tokens.map((t) => t.word)).toEqual(['sam', null, 'sat']);
    expect(tokens.map((t) => t.text).join('')).toBe('Sam sat.');
  });

  it('only counts a sentence as ready when every word uses skills in play; red words always count', () => {
    const inPlay = inPlaySkillIds(data, group);
    expect(blockedWords('The fish is in the dish.', data, inPlay)).toEqual([]);
    expect(blockedWords('Kate rode the bike home.', data, inPlay)).toEqual(['kate', 'rode', 'bike', 'home']);
    expect(blockedWords('The fish is in the dish.', data, inPlaySkillIds(data, riley))).toEqual(['fish', 'dish']);
  });

  it('picks ready sentences, ones with the new concept first', () => {
    const inPlay = inPlaySkillIds(data, group);
    const picks = pickSentences(data, inPlay, 'sk-sh', 3, seq()).map((s) => s.text);
    expect(picks).toHaveLength(3);
    expect(picks.slice(0, 2).every((t) => /sh/i.test(t))).toBe(true);
    expect(picks).not.toContain('Kate rode the bike home.');
  });

  it('adds pasted lines, with tags after a bar, and skips ones already there', () => {
    const { added, duplicates } = parseSentenceLines('Sam had a red hat.\nA fox ran. | short o, x\n\n', data.sentences);
    expect(duplicates).toEqual(['Sam had a red hat.']);
    expect(added.map((s) => [s.text, s.tags])).toEqual([['A fox ran.', ['short o', 'x']]]);
  });

  it('a lesson gets reading sentences and game words', () => {
    const lesson = buildLesson(data, group, { parts: ['game', 'reading'], newSkillId: 'sk-sh', counts: DEFAULT_COUNTS, random: seq() });
    const reading = lesson.parts.find((p) => p.component === 'reading')!;
    const game = lesson.parts.find((p) => p.component === 'game')!;
    expect(reading.items!.length).toBe(DEFAULT_COUNTS.sentences);
    expect(new Set(game.wordIds).size).toBe(game.wordIds!.length);
    expect(game.wordIds!.length).toBeGreaterThan(4);
    expect(game).toMatchObject({ scores: {}, played: 0 });
  });
});
