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
/** A copy of the saved data from before wh /w/ was added as skill 10 (Dec 2026). */
export const BACKUP_BEFORE_WH_KEY = 'structured-literacy:v1:backup-before-wh';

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
      const parsed = JSON.parse(raw);
      // Keep a copy of the old data before wh is added and every later skill moves up one.
      if (needsWh(parsed)) {
        try {
          if (!this.storage?.getItem(BACKUP_BEFORE_WH_KEY)) this.storage?.setItem(BACKUP_BEFORE_WH_KEY, raw);
        } catch {
          // No room for the copy: carry on; the move itself keeps every pointer on its skill.
        }
      }
      return migrate(parsed);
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

/** Saved data from before Dec 26, 2026 has th but no wh skill. */
export function needsWh(raw: unknown): boolean {
  const skills = (raw as Partial<AppData> | null)?.skills;
  return Array.isArray(skills) && skills.some((s) => s?.id === 'sk-th') && !skills.some((s) => s?.id === 'sk-wh');
}

/**
 * Add wh /w/ as skill 10, right after th, and move every later skill up one
 * (Garrett, Dec 26, 2026). Pointers, ticks and logged errors are saved by skill
 * id, so a group at -all stays at -all, which is now skill 31. Returns the
 * groups and students whose reading pointer was already past th: the app now
 * counts wh as covered for them, though it hasn't been taught.
 */
export function addWhSkill(data: Pick<AppData, 'skills' | 'groups' | 'students'>): { skills: AppData['skills']; pastWh: string[] } {
  const sorted = [...data.skills].sort((a, b) => a.position - b.position);
  const th = sorted.findIndex((s) => s.id === 'sk-th');
  const wh = sampleData().skills.find((s) => s.id === 'sk-wh');
  if (th < 0 || !wh || sorted.some((s) => s.id === 'sk-wh')) return { skills: data.skills, pastWh: [] };
  const thPos = sorted[th].position;
  const pos = new Map(sorted.map((s) => [s.id, s.position]));
  const past = (id: string | null | undefined) => !!id && (pos.get(id) ?? 0) > thPos;
  const pastWh = [
    ...data.groups.filter((g) => past(g.settings?.pointerSkillId)).map((g) => g.name),
    ...data.students.filter((s) => s.useOwnSettings && past(s.settings?.pointerSkillId)).map((s) => s.name),
  ];
  const skills = [...sorted.slice(0, th + 1), wh, ...sorted.slice(th + 1)].map((s, i) => ({ ...s, position: i + 1 }));
  return { skills, pastWh };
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
  const added = addWhSkill({ skills: list(input.skills, base.skills), groups: list(input.groups, []), students: list(input.students, []) });
  const skills = added.skills;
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
    prefs: {
      ...base.prefs,
      ...prefs,
      handwriting: { ...base.prefs.handwriting, ...(prefs.handwriting ?? {}) },
      ...(added.pastWh.length ? { whAddedNotice: added.pastWh } : {}),
    },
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
