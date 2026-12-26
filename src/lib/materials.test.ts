import { describe, expect, it } from 'vitest';
import { fluencyRows, MATERIALS, materialsFor, newestMaterials } from './materials';
import { buildLesson, DEFAULT_COUNTS } from './lesson';
import { sampleData } from './seed';
import { blockedWords } from './sentences';
import { RED_INTRO, redIntroSkill } from './redIntro';
import { suggestSkillIds } from './words';
import { LESSON_COMPONENTS } from './types';

const seq = (n = 0) => () => ((n = (n * 9301 + 49297) % 233280), n / 233280);

describe('skill materials', () => {
  const data = sampleData();
  const skillOrder = [...data.skills].sort((a, b) => a.position - b.position).map((s) => s.id);

  // Words Garrett placed himself in his Dec 26, 2026 note that the word checker would hold back
  // (a g before e read hard, and the ir in vi|rus split across syllables). Listed in his report.
  const PLACED_BY_GARRETT: Record<string, string[]> = {
    'sk-wh': ['get'],
    'sk-v-cv': ['virus'],
    'sk-vowel-r-syllable': ['target', 'forget'],
    'sk-ear': ['gear'],
  };

  for (const m of MATERIALS) {
    const placed = new Set(PLACED_BY_GARRETT[m.skillId] ?? []);
    const through = new Set(skillOrder.slice(0, skillOrder.indexOf(m.skillId) + 1));

    it(`${m.label}: every sentence, passage and dictation item uses only skills and red words taught by then`, () => {
      const redOk = (w: string) => {
        const s = redIntroSkill(w);
        return !!s && through.has(s);
      };
      const texts = [
        ...m.sentences,
        ...m.passages.flatMap((p) => [p.title, ...p.lines]),
        ...m.dictation.phrases,
        ...m.dictation.sentences,
        ...m.dictation.words,
      ];
      for (const t of texts) expect(blockedWords(t, data, through, redOk).filter((w) => !placed.has(w.toLowerCase())), t).toEqual([]);
    });

    it(`${m.label}: has sound cards for the quick drill`, () => {
      const cards = (m as unknown as { sound_cards?: { card: string; sound: string; key: string }[] }).sound_cards ?? [];
      expect(cards.length).toBeGreaterThan(0);
      for (const c of cards) expect(c.card && c.sound && c.key, JSON.stringify(c)).toBeTruthy();
    });

    it(`${m.label}: has three passages and lists the red words taught by then`, () => {
      expect(m.passages).toHaveLength(3);
      const taught = RED_INTRO.filter(([, s]) => through.has(s)).map(([w]) => w);
      expect([...m.red_words].sort()).toEqual([...taught].sort());
    });

    it(`${m.label}: fluency, sort and nonsense words use only skills taught by then`, () => {
      const sortWords = (m as unknown as { sort?: { groups: [string, string[]][] } }).sort?.groups.flatMap(([, ws]) => ws) ?? [];
      for (const w of [...m.words, ...m.nonsense, ...sortWords].filter((x) => !placed.has(x))) {
        const ids = suggestSkillIds(w, data.skills);
        expect(ids.length, w).toBeGreaterThan(0);
        expect(ids.every((id) => through.has(id)), w).toBe(true);
      }
    });
  }

  it('finds the newest skill in play that has materials', () => {
    expect(newestMaterials(data.skills, new Set(['sk-tpnam']))?.skillId).toBe('sk-tpnam');
    expect(newestMaterials(data.skills, new Set(['sk-tpnam', 'sk-dgsih']))?.skillId).toBe('sk-dgsih');
    expect(newestMaterials(data.skills, new Set())).toBeUndefined();
    expect(materialsFor('nope')).toBeUndefined();
  });

  it('fluency rows never put the same word twice in a row', () => {
    const rows = fluencyRows(['am', 'an', 'at'], 8, 5, seq());
    expect(rows).toHaveLength(8);
    const flat = rows.flat();
    expect(flat).toHaveLength(40);
    flat.forEach((w, i) => i > 0 && expect(w).not.toBe(flat[i - 1]));
    expect(fluencyRows([], 8, 5)).toEqual([]);
  });

  it('a skill 1 lesson gets its sentences, passage, fluency drill and dictation phrases', () => {
    const d = sampleData();
    const group = d.groups[0];
    group.settings = { ...group.settings, pointerSkillId: 'sk-tpnam', spellingPointerSkillId: undefined };
    const lesson = buildLesson(d, { kind: 'group', groupId: group.id }, {
      parts: [...LESSON_COMPONENTS],
      newSkillId: 'sk-tpnam',
      counts: DEFAULT_COUNTS,
      random: seq(),
    });
    const reading = lesson.parts.find((p) => p.component === 'reading')!;
    const skill1 = materialsFor('sk-tpnam')!;
    expect(reading.items!.length).toBe(DEFAULT_COUNTS.sentences);
    expect(reading.items!.every((t) => skill1.sentences.includes(t))).toBe(true);
    expect(reading.passages?.map((p) => p.title)).toEqual(skill1.passages.map((p) => p.title));
    expect(reading.fluency).toHaveLength(8);
    const dictation = lesson.parts.find((p) => p.component === 'dictation')!;
    expect(dictation.phrases!.length).toBe(2);
    expect(dictation.phrases!.every((t) => skill1.dictation.phrases.includes(t))).toBe(true);
    expect(dictation.dictSentences!.length).toBe(2);
  });
});
