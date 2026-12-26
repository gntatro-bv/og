// Adding many words at once from a spreadsheet.
//
// Garrett copies rows out of Google Sheets or Excel and pastes them in (that
// comes through as tab-separated text), or picks a .csv file. The first row
// names the columns:
//   word      (required) the word itself
//   skill     optional: the skill number (1-98) or name it practises
//   tags      optional: characteristics, separated by commas
//   anything else becomes a characteristic too:
//     - an "x", "yes" or "true" in a column named "red word" adds the tag "red word"
//     - a number in a column named "syllables" adds the tag "syllables: 2"
//     - any other text is added as it is ("closed syllable")
// With no header row, column 1 is the word and column 2 is tags.
//
// A sheet laid out with one column per skill also works: a top row of "Skill 1",
// "Skill 2"... (an optional second row of skill names), and each skill's words
// down its column, like Garrett's "Words Utilizing Only Introduced Letters and
// Spelling Patterns". Each word gets its column's skill, and a word that needs
// a skill from later in the sequence is flagged.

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

/** Skills in `ids` that come after `skill` in the sequence. */
export function laterSkills(ids: string[], skill: Skill, skills: Skill[]): Skill[] {
  return sortedSkills(skills).filter((k) => ids.includes(k.id) && k.position > skill.position);
}

function extraTag(name: string, value: string): string | null {
  const v = value.trim();
  const l = v.toLowerCase();
  if (!v || NO.has(l)) return null;
  if (YES.has(l)) return name.trim().toLowerCase();
  if (/^\d+$/.test(v)) return `${name.trim().toLowerCase()}: ${v}`;
  return v;
}

/**
 * A sheet with one column per skill ("Skill 1", "Skill 2"... across the top):
 * turned into word and skill rows. Null when the sheet isn't laid out that way.
 */
export function skillColumns(table: string[][], skills: Skill[]): string[][] | null {
  const top = table[0] ?? [];
  const nums = top.map((h) => /^\s*skill\s*(\d+)\s*$/i.exec(h)?.[1] ?? '');
  if (nums.filter(Boolean).length < 2) return null;
  // A second row of skill names ("t,p,n,a,m", "Closed Syllable") isn't words.
  const second = table[1] ?? [];
  const namesRow = second.some((v, c) => {
    if (!nums[c] || !v.trim()) return false;
    const skill = findSkill(skills, nums[c]);
    return /[\s,/–(]/.test(v.trim()) || (!!skill && skill.name.toLowerCase().replace(/\s/g, '') === v.toLowerCase().replace(/\s/g, ''));
  });
  const rows: string[][] = [['word', 'skill']];
  for (const cells of table.slice(namesRow ? 2 : 1)) {
    cells.forEach((v, c) => {
      if (nums[c] && v.trim()) rows.push([v.trim(), nums[c]]);
    });
  }
  // Column by column, so each skill's words stay together.
  const order = new Map(nums.map((n, c) => [n, c]));
  const body = rows.slice(1).sort((a, b) => (order.get(a[1]) ?? 0) - (order.get(b[1]) ?? 0));
  return [rows[0], ...body];
}

/** Work out what each pasted row would do, without changing anything yet. */
export function previewImport(input: string, data: Pick<AppData, 'skills' | 'words'>): ImportRow[] {
  const raw = parseTable(input);
  if (raw.length === 0) return [];
  const byColumn = skillColumns(raw, data.skills);
  const table = byColumn ?? raw;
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
      // Names keep their capital ("Pam"); other words are lowercase.
      if (col.kind === 'word') text = /^[A-Z][a-z'-]+$/.test(value.trim()) && byColumn ? value.trim() : value.trim().toLowerCase();
      else if (col.kind === 'skill') skillCell = value;
      else if (col.kind === 'tags') tags.push(...parseTags(value));
      else {
        const t = extraTag(col.name, value);
        if (t) tags.push(t);
      }
    });

    const row: ImportRow = { line, text, skillIds: [], tags: [...new Set(tags)], status: 'new' };
    if (!text) return { ...row, status: 'skip', note: 'No word in this row' };
    if (!/^[a-zA-Z][a-zA-Z'-]*$/.test(text)) return { ...row, status: 'skip', note: 'Not a single word' };
    if (/^[A-Z]/.test(text)) row.tags = [...new Set([...row.tags, 'name'])];

    row.skillIds = suggestSkillIds(text, data.skills);
    if (skillCell) {
      const skill = findSkill(data.skills, skillCell);
      if (skill) {
        row.sheetSkillId = skill.id;
        if (!row.skillIds.includes(skill.id)) row.skillIds.push(skill.id);
        // The sheet's skill is the teacher's word. A spelling that looks like a later
        // skill (magnet's "gn", girl's "gi") is left off, but flagged to check.
        const later = laterSkills(row.skillIds, skill, data.skills);
        if (later.length) {
          row.skillIds = row.skillIds.filter((id) => !later.some((k) => k.id === id));
          row.note = `Check: looks like ${later.map((k) => `${k.position}. ${k.name}`).join(', ')}, after skill ${skill.position}`;
        }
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
