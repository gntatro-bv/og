import { describe, expect, it } from 'vitest';
import { existsSync } from 'fs';
import { join } from 'path';
import resources from '../materials/resources.json';
import { MATERIALS } from '../lib/materials';

const root = join(__dirname, '..', '..', 'public');

describe('resources', () => {
  it('every listed PDF is in the app (run tools/materials/publish.py after changing materials)', () => {
    const paths = [
      ...resources.kinds.map((k) => k.all),
      ...resources.skills.flatMap((s) => [s.all, ...Object.values(s.files)]),
    ];
    for (const p of paths) expect(existsSync(join(root, p)), p).toBe(true);
  });

  it('every skill with materials has printables', () => {
    expect(resources.skills.map((s) => s.skillId).sort()).toEqual(MATERIALS.map((m) => m.skillId).sort());
  });
});
