import { describe, expect, it } from 'vitest';
import { blendingItems, buildLesson, DEFAULT_COUNTS, defaultNewSkill, pickNewWords, pickReviewWords } from './lesson';
import { sampleData } from './seed';
import { LESSON_COMPONENTS } from './types';

const target = { kind: 'group', groupId: 'gr-1' } as const; // pointer at sh (skill 8)
const seq = (n = 0) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);

describe('lesson word picks', () => {
  const data = sampleData();

  it('the default new concept is the pointer skill', () => {
    expect(defaultNewSkill(data, target)).toBe('sk-sh');
  });

  it('new words use the new skill and nothing past the pointer', () => {
    const words = pickNewWords(data, target, 'sk-sh', 10, seq()).map((w) => w.text).sort();
    expect(words).toEqual(['fish', 'mash', 'ship', 'shop', 'wish']);
  });

  it('review words leave out the new skill and put recently missed skills first', () => {
    const d = sampleData();
    d.misses = [
      {
        id: 'm1',
        sessionId: 's',
        component: 'visual-drill',
        date: '2026-12-18',
        studentId: 'st-1',
        cardId: 'card-ch-ch',
        skillId: 'sk-ch',
        grapheme: 'ch',
        reasonIds: [],
        createdAt: '2026-12-18T15:00:00Z',
      },
    ];
    const words = pickReviewWords(d, target, 'sk-sh', 50, '2026-12-19', seq());
    expect(words.map((w) => w.text)).not.toContain('ship');
    expect(words[0].text.includes('ch')).toBe(true);
    expect(words[1].text.includes('ch')).toBe(true);
  });

  it('blending items are made from cards in play', () => {
    const items = blendingItems(data, target, 8, seq());
    expect(items.length).toBe(8);
    for (const item of items) expect(item).toMatch(/^(t|p|n|m|d|g|s|h|b|l|r|c|f|j|w|z|k|y|v|qu|ch|sh)[aeiou][a-z]{1,2}$/);
  });
});

describe('buildLesson', () => {
  it('keeps parts in the lesson order and freezes the word picks', () => {
    const data = sampleData();
    const lesson = buildLesson(data, target, {
      parts: [...LESSON_COMPONENTS].reverse(),
      newSkillId: 'sk-sh',
      counts: DEFAULT_COUNTS,
      date: '2026-12-19',
      random: seq(),
    });
    expect(lesson.parts.map((p) => p.component)).toEqual([...LESSON_COMPONENTS]);
    expect(lesson.studentIds).toEqual(['st-1', 'st-2', 'st-3']);
    const newWords = lesson.parts.find((p) => p.component === 'new-words')!.wordIds!;
    const review = lesson.parts.find((p) => p.component === 'review-words')!.wordIds!;
    expect(newWords.length).toBeGreaterThan(0);
    expect(review.some((id) => newWords.includes(id))).toBe(false);
    expect(lesson.parts.find((p) => p.component === 'blending-drill')!.items!.length).toBe(8);
  });
});

describe('reading and spelling pointers', () => {
  it('spelling parts and the auditory drill follow the spelling pointer when it is behind', async () => {
    const { buildAuditoryQueue } = await import('./auditory');
    const { drillCards } = await import('./drill');
    const data = sampleData();
    data.groups[0].settings.spellingPointerSkillId = 'sk-blroc'; // spelling behind reading (sh)
    const lesson = buildLesson(data, target, { parts: [...LESSON_COMPONENTS], newSkillId: 'sk-sh', counts: DEFAULT_COUNTS, random: seq() });
    const words = (c: string) =>
      lesson.parts.find((p) => p.component === c)!.wordIds!.map((id) => data.words.find((w) => w.id === id)!.text);
    expect(words('new-words').every((w) => w.includes('sh'))).toBe(true);
    for (const c of ['review-spelling', 'new-spelling', 'dictation']) expect(words(c).some((w) => /sh|ch|th|ck/.test(w))).toBe(false);
    const visual = drillCards(data, target).map((c) => c.card.grapheme);
    const auditory = buildAuditoryQueue(data, target, '2026-12-20').map((c) => c.card.grapheme);
    expect(visual).toContain('sh');
    expect(auditory).not.toContain('sh');
  });
});
