// Adding many words at once from a spreadsheet.
//
// Garrett copies rows out of Google Sheets or Excel and pastes them in (that
// comes through as tab-separated text), or picks a .csv file. The first row
// names the columns:
//   word      (required) the word itself
//   skill     optional: the skill number (1-97) or name it practises
//   tags      optional: characteristics, separated by commas
//   anything else becomes a characteristic too:
//     - an "x", "yes" or "true" in a column named "red word" adds the tag "red word"
//     - a number in a column named "syllables" adds the tag "syllables: 2"
//     - any other text is added as it is ("closed syllable")
// With no header row, column 1 is the word and column 2 is tags.

import { sortedSkills } from './gating';
import { newId } from './store';
import type { AppData, Skill, Word } from './types';
import { parseTags, suggestSkillIds } from './words';

export type RowStatus = 'new' | 'duplicate' | 'repeat' | 'skip';

export interface ImportRow {
  line: number;
  text: string;
  skillIds: string[];
  /** The skill named in the sheet's skill column, if any. */
  sheetSkillId?: string;
  tags: string[];
  status: RowStatus;
  note?: string;
  existingId?: string;
}

/** Split pasted spreadsheet text or a CSV file into rows of cells. */
export function parseTable(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const firstLine = text.split('\n', 1)[0] ?? '';
  const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ''));
}

const WORD_HEADERS = ['word', 'words'];
const SKILL_HEADERS = ['skill', 'skill #', 'skill number', 'skill no', 'skill no.', 'skill num'];
const TAG_HEADERS = ['tags', 'tag', 'characteristics', 'characteristic'];
const YES = new Set(['x', 'yes', 'y', 'true', '✓', '✔']);
const NO = new Set(['no', 'n', 'false', '-']);

type Column = { kind: 'word' } | { kind: 'skill' } | { kind: 'tags' } | { kind: 'extra'; name: string };

function columnsFor(header: string[]): Column[] | null {
  const lower = header.map((h) => h.toLowerCase());
  if (!lower.some((h) => WORD_HEADERS.includes(h))) return null;
  return header.map((h, i) => {
    const l = lower[i];
    if (WORD_HEADERS.includes(l)) return { kind: 'word' };
    if (SKILL_HEADERS.includes(l)) return { kind: 'skill' };
    if (TAG_HEADERS.includes(l)) return { kind: 'tags' };
    return { kind: 'extra', name: h };
  });
}

/** Find a skill by its number in the sequence, its name, or one of its cards. */
export function findSkill(skills: Skill[], value: string): Skill | undefined {
  const v = value.trim().toLowerCase().replace(/^skill\s*/, '');
  if (!v) return undefined;
  const ordered = sortedSkills(skills);
  if (/^\d+$/.test(v)) return ordered.find((s) => s.position === Number(v));
  return (
    ordered.find((s) => s.name.toLowerCase() === v) ??
    ordered.find((s) => s.cards.some((c) => c.grapheme.toLowerCase() === v.replace('-', '_')))
  );
}

function extraTag(name: string, value: string): string | null {
  const v = value.trim();
  const l = v.toLowerCase();
  if (!v || NO.has(l)) return null;
  if (YES.has(l)) return name.trim().toLowerCase();
  if (/^\d+$/.test(v)) return `${name.trim().toLowerCase()}: ${v}`;
  return v;
}

/** Work out what each pasted row would do, without changing anything yet. */
export function previewImport(input: string, data: Pick<AppData, 'skills' | 'words'>): ImportRow[] {
  const table = parseTable(input);
  if (table.length === 0) return [];
  const header = columnsFor(table[0]);
  const columns: Column[] = header ?? [{ kind: 'word' }, { kind: 'tags' }];
  const body = header ? table.slice(1) : table;
  const existing = new Map(data.words.map((w) => [w.text.toLowerCase(), w]));
  const seen = new Set<string>();

  return body.map((cells, i) => {
    const line = i + (header ? 2 : 1);
    let text = '';
    const tags: string[] = [];
    let skillCell = '';
    columns.forEach((col, c) => {
      const value = cells[c] ?? '';
      if (col.kind === 'word') text = value.toLowerCase();
      else if (col.kind === 'skill') skillCell = value;
      else if (col.kind === 'tags') tags.push(...parseTags(value));
      else {
        const t = extraTag(col.name, value);
        if (t) tags.push(t);
      }
    });

    const row: ImportRow = { line, text, skillIds: [], tags: [...new Set(tags)], status: 'new' };
    if (!text) return { ...row, status: 'skip', note: 'No word in this row' };
    if (!/^[a-z][a-z'-]*$/.test(text)) return { ...row, status: 'skip', note: 'Not a single word' };

    row.skillIds = suggestSkillIds(text, data.skills);
    if (skillCell) {
      const skill = findSkill(data.skills, skillCell);
      if (skill) {
        row.sheetSkillId = skill.id;
        if (!row.skillIds.includes(skill.id)) row.skillIds.push(skill.id);
      } else row.note = `Skill "${skillCell}" not found, so I guessed from the spelling`;
    }

    if (seen.has(text)) return { ...row, status: 'repeat', note: 'Already earlier in this paste' };
    seen.add(text);
    const match = existing.get(text);
    if (match) return { ...row, status: 'duplicate', existingId: match.id };
    return row;
  });
}

/**
 * Add the previewed rows to the word bank. New words are added. For words
 * already in the bank, "merge" adds any new characteristics (and a skill from
 * the sheet) to the existing word; "skip" leaves them alone.
 */
export function applyImport(data: AppData, rows: ImportRow[], duplicates: 'merge' | 'skip'): AppData {
  const added: Word[] = rows
    .filter((r) => r.status === 'new')
    .map((r) => ({ id: newId('w'), text: r.text, skillIds: r.skillIds, tags: r.tags }));
  const merges = duplicates === 'merge' ? rows.filter((r) => r.status === 'duplicate' && r.existingId) : [];
  const words = data.words.map((w) => {
    const m = merges.find((r) => r.existingId === w.id);
    if (!m) return w;
    return {
      ...w,
      tags: [...new Set([...w.tags, ...m.tags])],
      // Keep the word's own skills (they may have been fixed by hand); only add the one the sheet names.
      skillIds: m.sheetSkillId && !w.skillIds.includes(m.sheetSkillId) ? [...w.skillIds, m.sheetSkillId] : w.skillIds,
    };
  });
  return { ...data, words: [...words, ...added] };
}

export const TEMPLATE = [
  ['word', 'skill', 'tags', 'syllables', 'red word'],
  ['ship', '8', 'closed syllable', '1', ''],
  ['rabbit', '18', 'closed syllable, VC/CV', '2', ''],
  ['said', '', '', '1', 'x'],
]
  .map((r) => r.join('\t'))
  .join('\n');
