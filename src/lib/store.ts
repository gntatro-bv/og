// Where the app keeps its data.
//
// For now everything is saved in this browser's own storage, on this device.
// The Store interface is the seam where a Supabase version plugs in later
// (see supabase/migrations and the README), without changing the screens.

import { sampleData } from './seed';
import type { AppData } from './types';

export interface Store {
  load(): AppData;
  save(data: AppData): void;
}

const KEY = 'og-lesson-app:v1';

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
export function migrate(input: Partial<AppData>): AppData {
  const base = sampleData();
  return {
    version: 1,
    skills: input.skills ?? base.skills,
    students: input.students ?? [],
    groups: input.groups ?? [],
    words: input.words ?? [],
    // Data saved before the reading part had no sentences: start with the samples.
    sentences: input.sentences ?? base.sentences,
    // Keep the teacher's reasons, and add any new built-in ones they don't have yet.
    missReasons: input.missReasons
      ? [...input.missReasons, ...base.missReasons.filter((r) => !input.missReasons!.some((x) => x.id === r.id))]
      : base.missReasons,
    sessions: input.sessions ?? [],
    misses: input.misses ?? [],
    lessons: input.lessons ?? [],
    paScores: input.paScores ?? [],
    prefs: { ...base.prefs, ...(input.prefs ?? {}), handwriting: { ...base.prefs.handwriting, ...(input.prefs?.handwriting ?? {}) } },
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
