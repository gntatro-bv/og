// The app was called OG Lessons before Dec 2026. Anything it saved in this
// browser under the old names moves to the new ones, once, so nothing is lost.

const OLD = 'og-lesson-app:';
const NEW = 'structured-literacy:';

export function moveOldKeys(storage: Storage = localStorage): number {
  let moved = 0;
  try {
    const old: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k?.startsWith(OLD)) old.push(k);
    }
    for (const k of old) {
      const next = NEW + k.slice(OLD.length);
      const value = storage.getItem(k);
      if (value !== null && storage.getItem(next) === null) {
        storage.setItem(next, value);
        moved++;
      }
      storage.removeItem(k);
    }
  } catch {
    /* storage blocked: nothing to move */
  }
  return moved;
}
