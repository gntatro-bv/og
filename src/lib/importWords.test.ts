import { describe, expect, it } from 'vitest';
import { applyImport, findSkill, parseTable, previewImport } from './importWords';
import { sampleData } from './seed';

describe('parseTable', () => {
  it('reads tab-separated rows pasted from a spreadsheet', () => {
    expect(parseTable('word\ttags\nship\tCVC, closed\n')).toEqual([
      ['word', 'tags'],
      ['ship', 'CVC, closed'],
    ]);
  });
  it('reads CSV with quoted commas', () => {
    expect(parseTable('word,tags\r\nship,"CVC, closed"')).toEqual([
      ['word', 'tags'],
      ['ship', 'CVC, closed'],
    ]);
  });
  it('drops blank rows', () => {
    expect(parseTable('word\n\nship\n\t\n')).toEqual([['word'], ['ship']]);
  });
});

describe('findSkill', () => {
  const { skills } = sampleData();
  it('finds by number, name, or card', () => {
    expect(findSkill(skills, '8')?.name).toBe('sh /sh/');
    expect(findSkill(skills, 'Skill 16')?.id).toBe('sk-ck');
    expect(findSkill(skills, 'ee')?.id).toBe('sk-ee');
    expect(findSkill(skills, 'a-e')?.id).toBe('sk-a_e');
    expect(findSkill(skills, '200')).toBeUndefined();
  });
});

describe('previewImport and applyImport', () => {
  const data = sampleData();
  const sheet = [
    'Word\tSkill\tTags\tSyllables\tRed word\tNotes',
    'chomp\t7\tclosed syllable, blend\t1\t\t',
    'SHIP\t8\tdigraph\t1\t\textra',
    'said\t\t\t1\tx\t',
    'chomp\t\t\t\t\t',
    'two words\t\t\t\t\t',
    'shed\t300\t\t\t\t',
  ].join('\n');

  it('previews each row before anything changes', () => {
    const rows = previewImport(sheet, data);
    expect(rows.map((r) => [r.text, r.status])).toEqual([
      ['chomp', 'new'],
      ['ship', 'duplicate'],
      ['said', 'duplicate'],
      ['chomp', 'repeat'],
      ['two words', 'skip'],
      ['shed', 'new'],
    ]);
    expect(rows[0].tags).toEqual(['closed syllable', 'blend', 'syllables: 1']);
    expect(rows[0].skillIds).toContain('sk-ch');
    expect(rows[2].tags).toEqual(['syllables: 1', 'red word']);
    expect(rows[5].note).toMatch(/not found/);
    expect(rows[0].line).toBe(2);
  });

  it('adds new words and merges tags into ones already there', () => {
    const rows = previewImport(sheet, data);
    const before = data.words.length;
    const merged = applyImport(data, rows, 'merge');
    expect(merged.words.length).toBe(before + 2);
    const ship = merged.words.find((w) => w.text === 'ship')!;
    expect(ship.tags).toEqual(expect.arrayContaining(['digraph', 'closed syllable', 'syllables: 1', 'extra']));
    const skipped = applyImport(data, rows, 'skip');
    expect(skipped.words.find((w) => w.text === 'ship')!.tags).toEqual(data.words.find((w) => w.text === 'ship')!.tags);
  });

  it('with no header row, reads word then tags', () => {
    const rows = previewImport('fox\tCVC\nbox\tCVC, closed syllable', data);
    expect(rows.map((r) => [r.text, r.tags])).toEqual([
      ['fox', ['CVC']],
      ['box', ['CVC', 'closed syllable']],
    ]);
  });
});

describe('one column per skill', () => {
  const data = sampleData();
  const sheet = [
    ['Skill 1', 'Skill 7', 'Skill 18'],
    ['t,p,n,a,m', 'ch /ch/', 'VC/CV Words\n(RABBIT) Words'],
    ['man', 'chip', 'magnet'],
    ['Pam', 'bench', 'dolphin'],
    ['ant', '', ''],
  ]
    .map((r) => r.map((c) => (/[\n,]/.test(c) ? `"${c}"` : c)).join(','))
    .join('\n');

  it("reads each column's words with that skill, skips the names row, and keeps names capitalised", () => {
    const rows = previewImport(sheet, { ...data, words: [] });
    expect(rows.map((r) => r.text)).toEqual(['man', 'Pam', 'ant', 'chip', 'bench', 'magnet', 'dolphin']);
    expect(rows.find((r) => r.text === 'man')!.sheetSkillId).toBe('sk-tpnam');
    expect(rows.find((r) => r.text === 'Pam')!.tags).toContain('name');
  });

  it('flags words that need a later skill, and keeps the sheet skill', () => {
    const rows = previewImport(sheet, { ...data, words: [] });
    expect(rows.find((r) => r.text === 'ant')!.note).toMatch(/13\. final l-blends, after skill 1/);
    expect(rows.find((r) => r.text === 'bench')!.note).toMatch(/after skill 7/);
    // magnet's gn isn't silent, so it isn't flagged.
    expect(rows.find((r) => r.text === 'magnet')!.note).toBeUndefined();
    const dolphin = rows.find((r) => r.text === 'dolphin')!;
    expect(dolphin.note).toMatch(/96\. ph/);
    expect(dolphin.skillIds).not.toContain('sk-ph');
    expect(dolphin.skillIds).toContain('sk-vc-cv');
    expect(rows.find((r) => r.text === 'man')!.note).toBeUndefined();
  });
});
