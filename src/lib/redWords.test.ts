import { describe, expect, it } from 'vitest';
import { sampleData } from './seed';
import { parseRedWords, pickRedWords, redAdvice, redRows, redStatus, setRedOrder } from './redWords';
import type { AppData, Lesson } from './types';
import { isRedWord } from './words';

describe('red word order', () => {
  it('reads lists, one word a line, commas and spreadsheet rows', () => {
    expect(parseRedWords('List 1: the, a, said\nList 2: was\nof\n# Set 3\nto\nthe')).toEqual([
      { text: 'the', list: 'List 1' },
      { text: 'a', list: 'List 1' },
      { text: 'said', list: 'List 1' },
      { text: 'was', list: 'List 2' },
      { text: 'of', list: 'List 2' },
      { text: 'to', list: 'Set 3' },
    ]);
    expect(parseRedWords('Word\n1\tthe\n2\tsaid')).toEqual([{ text: 'the' }, { text: 'said' }]);
    expect(parseRedWords('1\tList A\tfrom\n2\tList A\twhat')).toEqual([
      { text: 'from', list: 'List A' },
      { text: 'what', list: 'List A' },
    ]);
    expect(parseRedWords('1. said\n2) were')).toEqual([{ text: 'said' }, { text: 'were' }]);
  });

  it('puts every red word in the word bank, tagged red word', () => {
    const data = setRedOrder(sampleData(), [{ text: 'said' }, { text: 'zzyzx' }]);
    expect(data.redWords.map((r) => r.text)).toEqual(['said', 'zzyzx']);
    const added = data.words.find((w) => w.text === 'zzyzx')!;
    expect(isRedWord(added)).toBe(true);
    expect(added.skillIds).toEqual([]);
  });
});

describe('red word tracking', () => {
  const setup = () => {
    let data: AppData = setRedOrder(
      sampleData(),
      ['the', 'said', 'was', 'of', 'to', 'from', 'what'].map((text) => ({ text })),
    );
    const student = data.students[0];
    const target = { kind: 'student' as const, studentId: student.id };
    data = { ...data, students: data.students.map((s) => (s.id === student.id ? { ...s, useOwnSettings: true } : s)) };
    const lesson = (n: number, words: string[]): Lesson => ({
      id: `l${n}`,
      date: `2026-12-${String(n).padStart(2, '0')}`,
      createdAt: `2026-12-${String(n).padStart(2, '0')}`,
      groupId: null,
      studentIds: [student.id],
      newSkillId: null,
      parts: [{ component: 'red-words', done: true, notes: '', items: words, sessionId: `s${n}` }],
    });
    const addLesson = (d: AppData, n: number, words: string[], missed: string[] = []): AppData => ({
      ...d,
      lessons: [...d.lessons, lesson(n, words)],
      misses: [
        ...d.misses,
        ...missed.map((w) => ({
          id: `m${n}${w}`,
          sessionId: `s${n}`,
          component: 'red-words' as const,
          date: lesson(n, []).date,
          studentId: student.id,
          cardId: 'whole',
          skillId: '',
          grapheme: w,
          word: w,
          reasonIds: [],
          createdAt: lesson(n, []).date,
        })),
      ],
    });
    return { data, student, target, addLesson };
  };

  it('a word is known after 3 clean lessons in a row', () => {
    expect(redStatus([])).toBe('new');
    expect(redStatus([true, true])).toBe('practicing');
    expect(redStatus([false, true, true, true])).toBe('known');
    expect(redStatus([true, true, true, false])).toBe('practicing');
    const { student, addLesson, data: start } = setup();
    let data = start;
    data = addLesson(data, 1, ['the', 'said'], ['said']);
    data = addLesson(data, 2, ['the', 'said']);
    data = addLesson(data, 3, ['the', 'said']);
    const rows = redRows(data, student.id);
    expect(rows.map((r) => [r.word.text, r.status])).toEqual([
      ['the', 'known'],
      ['said', 'practicing'],
      ['was', 'new'],
      ['of', 'new'],
      ['to', 'new'],
    ]);
  });

  it('lessons pick words not yet known first, and the pointer moves on once all are known', () => {
    const { target, addLesson, data: start } = setup();
    let data = start;
    const inPlay = ['the', 'said', 'was', 'of', 'to'];
    for (let n = 1; n <= 3; n++) data = addLesson(data, n, ['the', 'said', 'was', 'of']);
    const picked = pickRedWords(data, target, 2, () => 0.5).map((w) => w.text);
    expect(picked).toContain('to');
    expect(picked).toHaveLength(2);
    expect(redAdvice(data, target).ready).toBe(false);
    for (let n = 4; n <= 6; n++) data = addLesson(data, n, inPlay);
    const advice = redAdvice(data, target);
    expect(advice.ready).toBe(true);
    expect(advice.next.map((r) => r.text)).toEqual(['from', 'what']);
  });
});

describe('the starting HFW list', () => {
  it('is Garrett\'s 205 words in his order, by grade, and new data starts with it', async () => {
    const { HFW_LIST, defaultRedWords } = await import('./hfw');
    expect(HFW_LIST).toHaveLength(205);
    const order = defaultRedWords();
    expect(order.slice(0, 5).map((r) => r.text)).toEqual(['I', 'a', 'the', 'to', 'play']);
    expect(order[75]).toMatchObject({ text: 'of', list: '1st grade' });
    expect(order[204]).toMatchObject({ text: 'carry', list: '3rd grade' });
    expect(new Set(order.map((r) => r.text.toLowerCase())).size).toBe(205);
    const data = sampleData();
    expect(data.redWords).toHaveLength(205);
    for (const r of data.redWords) expect(data.words.some((w) => w.text.toLowerCase() === r.text.toLowerCase())).toBe(true);
  });
});

describe('red only until the skill is taught', () => {
  it('leaves a word to phonics once its skill is in play, and keeps irregular words red', async () => {
    const { decodableNow, isRedFor, moveRedPointer, redWordsInPlay } = await import('./redWords');
    let data = sampleData();
    const target = { kind: 'group' as const, groupId: data.groups[0].id };
    const play = data.redWords.find((r) => r.text === 'play')!;
    const the = data.redWords.find((r) => r.text === 'the')!;
    expect(play.skillId).toBe('sk-ay');
    expect(the.skillId).toBeNull();
    expect(isRedFor(the, new Set(data.skills.map((s) => s.id)))).toBe(true);
    // The sample group's pointer is at sh, before ay: play is still a red word.
    expect(redWordsInPlay(data, target).map((r) => r.text)).toEqual(['I', 'a', 'the', 'to', 'play']);
    data = {
      ...data,
      groups: data.groups.map((g) => (g.id === target.groupId ? { ...g, settings: { ...g.settings, pointerSkillId: 'sk-ay' } } : g)),
    };
    expect(redWordsInPlay(data, target).map((r) => r.text)).toEqual(['I', 'a', 'the', 'to']);
    expect(decodableNow(data, target).map((r) => r.text)).toEqual(['play']);
    // The bank word for play has its skills, so phonics can use it.
    expect(data.words.find((w) => w.text === 'play')!.skillIds).toContain('sk-ay');
    // Moving the pointer on counts only words still red for them.
    // Through "you": see (ee) and like (i-e) come before ay, so they're phonics now; for (or) comes after.
    data = moveRedPointer(data, target, data.redWords[9].id);
    const red = redWordsInPlay(data, target).map((r) => r.text);
    expect(red).toEqual(['I', 'a', 'the', 'to', 'for', 'have', 'you']);
  });
});
