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

export class BrowserStore implements Store {
  constructor(private storage: Storage = window.localStorage) {}

  load(): AppData {
    const raw = this.storage.getItem(KEY);
    if (!raw) return sampleData();
    try {
      return migrate(JSON.parse(raw));
    } catch {
      return sampleData();
    }
  }

  save(data: AppData): void {
    this.storage.setItem(KEY, JSON.stringify(data));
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
    missReasons: input.missReasons ?? base.missReasons,
    sessions: input.sessions ?? [],
    misses: input.misses ?? [],
    prefs: { ...base.prefs, ...(input.prefs ?? {}) },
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
