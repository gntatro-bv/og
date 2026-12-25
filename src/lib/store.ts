// Where the app keeps its data.
//
// For now everything is saved in this browser's own storage, on this device.
// The Store interface is the seam where a Supabase version plugs in later
// (see supabase/migrations and the README), without changing the screens.

import { sampleData } from './seed';
import { addRedWordsToBank, defaultRedWords, fixHfwBankWords, hfwSkill } from './hfw';
import { redIntroSkill } from './redIntro';
import type { AppData } from './types';

export interface Store {
  load(): AppData;
  save(data: AppData): void;
}

const KEY = 'structured-literacy:v1';

/** This browser's storage, or null if the browser blocks it (some embedded pages do). */
function browserStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = `${KEY}:probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export class BrowserStore implements Store {
  private storage: Storage | null;
  /** False when nothing can be saved; the app still works until the page is closed. */
  readonly canSave: boolean;

  constructor(storage: Storage | null = browserStorage()) {
    this.storage = storage;
    this.canSave = storage !== null;
  }

  load(): AppData {
    let raw: string | null = null;
    try {
      raw = this.storage?.getItem(KEY) ?? null;
    } catch {
      raw = null;
    }
    if (!raw) return sampleData();
    try {
      return migrate(JSON.parse(raw));
    } catch {
      return sampleData();
    }
  }

  save(data: AppData): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage full or blocked: keep working with what's in memory.
    }
  }
}

/** Fill in anything missing from older saved data so the app never crashes on load. */
/** Does this look like Structured Literacy data (from a backup file or saved copy)? */
export function looksLikeAppData(x: unknown): x is Partial<AppData> {
  return !!x && typeof x === 'object' && !Array.isArray(x) && Array.isArray((x as Partial<AppData>).skills);
}

/** Fill in anything missing or damaged, so older or partial data still opens. */
export function migrate(raw: unknown): AppData {
  const base = sampleData();
  const input: Partial<AppData> = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Partial<AppData>) : {};
  const list = <T,>(x: T[] | undefined, fallback: T[]): T[] => (Array.isArray(x) ? x : fallback);
  const reasons = list(input.missReasons, base.missReasons);
  // Data from before the red word order gets Garrett's HFW list to start, with its words in the bank.
  const startRed = !Array.isArray(input.redWords);
  const redWords = list(input.redWords, defaultRedWords())
    .filter(
      (r): r is AppData['redWords'][number] => !!r && typeof r.id === 'string' && typeof r.text === 'string' && !!r.text.trim(),
    )
    // Words from the HFW list saved before skills were added get theirs.
    .map((r) => (r.skillId === undefined && /^hfw-\d+$/.test(r.id) ? { ...r, skillId: hfwSkill(r.text) ?? null } : r))
    .map((r) => (r.introSkillId === undefined ? { ...r, introSkillId: redIntroSkill(r.text) ?? null } : r));
  const skills = list(input.skills, base.skills);
  const words = fixHfwBankWords(list(input.words, []), skills);
  const prefs = input.prefs && typeof input.prefs === 'object' ? input.prefs : ({} as Partial<AppData['prefs']>);
  return {
    version: 1,
    skills,
    students: list(input.students, []),
    groups: list(input.groups, []),
    words: startRed ? addRedWordsToBank(words, redWords, (r) => `word-${r.id}`, skills) : words,
    // Data saved before the reading part had no sentences: start with the samples.
    sentences: list(input.sentences, base.sentences),
    // Keep the teacher's reasons, and add any new built-in ones they don't have yet.
    missReasons: [...reasons, ...base.missReasons.filter((r) => !reasons.some((x) => x.id === r.id))],
    sessions: list(input.sessions, []),
    misses: list(input.misses, []),
    lessons: list(input.lessons, []),
    paScores: list(input.paScores, []),
    serviceLog: list(input.serviceLog, []),
    pictures: list(input.pictures, []),
    redWords,
    prefs: { ...base.prefs, ...prefs, handwriting: { ...base.prefs.handwriting, ...(prefs.handwriting ?? {}) } },
  };
}

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}-${rand}`;
}

/** Local calendar date as YYYY-MM-DD (not UTC, so evening sessions land on the right day). */
export function localDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
