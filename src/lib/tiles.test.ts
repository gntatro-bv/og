import { describe, expect, it } from 'vitest';
import { sampleData } from './seed';
import { cleanTiles, makeTiles } from './tiles';

describe('sound boxes', () => {
  const skills = sampleData().skills;
  it('makes one box per spelling, with extra tiles from the other words', () => {
    const t = makeTiles('ship', ['ship', 'chat', 'black'], skills)!;
    expect(t.answer).toEqual(['sh', 'i', 'p']);
    expect([...t.tiles].sort()).toEqual(expect.arrayContaining(['sh', 'i', 'p']));
    expect(t.tiles.length).toBe(6);
    expect(t.tiles.filter((x) => x === 'sh')).toHaveLength(1);
  });
  it('keeps a message within bounds', () => {
    expect(cleanTiles({ word: 'ship', boxes: 3, tiles: ['sh', 'i', 'p'] })).toEqual({ word: 'ship', boxes: 3, tiles: ['sh', 'i', 'p'] });
    expect(cleanTiles({ word: 'ship', boxes: 4, tiles: ['sh', 'i', 'p'] })).toBeNull();
    expect(cleanTiles({ word: 'ship', boxes: 99, tiles: [] })).toBeNull();
    expect(cleanTiles({ word: 'ship', boxes: 2, tiles: ['a', 'toolongtile', 'b'] })).toEqual({ word: 'ship', boxes: 2, tiles: ['a', 'b'] });
  });
});
