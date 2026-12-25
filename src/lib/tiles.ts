// Sound boxes and letter tiles: a word split into its spellings, one box for
// each, with a few extra tiles from the other words in play to choose from.

import type { Skill } from './types';
import { segmentWord } from './words';

export interface TilesTask {
  word: string;
  /** The spellings in order, one box each. */
  answer: string[];
  /** The tiles to choose from, mixed up (the answer's plus a few others). */
  tiles: string[];
}

export const EXTRA_TILES = 3;
export const MAX_BOXES = 8;

function mix<T>(xs: T[], random: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function spellings(word: string, skills: Skill[]): string[] {
  return segmentWord(word, skills)
    .map((s) => s.text)
    .filter(Boolean);
}

/** Boxes and tiles for one word. Extra tiles come from the other words' spellings. */
export function makeTiles(word: string, pool: string[], skills: Skill[], random: () => number = Math.random): TilesTask | null {
  const answer = spellings(word, skills);
  if (answer.length === 0 || answer.length > MAX_BOXES) return null;
  const own = new Set(answer);
  const others = [...new Set(pool.filter((w) => w !== word).flatMap((w) => spellings(w, skills)))].filter((t) => !own.has(t));
  const extra = mix(others, random).slice(0, EXTRA_TILES);
  return { word: word.trim().toLowerCase(), answer, tiles: mix([...answer, ...extra], random) };
}

/** Keep a tiles message within bounds: up to 8 boxes, up to 12 short tiles. */
export function cleanTiles(m: { word?: unknown; boxes?: unknown; tiles?: unknown }): { word: string; boxes: number; tiles: string[] } | null {
  const boxes = Math.round(Number(m.boxes));
  if (typeof m.word !== 'string' || !Number.isFinite(boxes) || boxes < 1 || boxes > MAX_BOXES) return null;
  if (!Array.isArray(m.tiles)) return null;
  const tiles = m.tiles.filter((t): t is string => typeof t === 'string' && t.length > 0 && t.length <= 6).slice(0, 12);
  if (tiles.length < boxes) return null;
  return { word: m.word.slice(0, 40), boxes, tiles };
}
