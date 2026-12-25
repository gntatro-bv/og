import { describe, expect, it } from 'vitest';
import resources from '../materials/resources.json';
import { MATERIALS } from '../lib/materials';

// The PDFs in public/, found without Node's file tools.
const inApp = new Set(Object.keys(import.meta.glob('/public/materials/**/*.pdf')).map((k) => k.replace('/public/', '')));

describe('resources', () => {
  it('every listed PDF is in the app (run tools/materials/publish.py after changing materials)', () => {
    const paths = [
      ...resources.kinds.map((k) => k.all),
      ...resources.skills.flatMap((s) => [s.all, ...Object.values(s.files)]),
      resources.redWords.all,
      ...resources.redWords.grades.map((g) => g.file),
    ];
    for (const p of paths) expect(inApp.has(p), p).toBe(true);
  });

  it('red word cards are their own section, by grade', () => {
    expect(resources.redWords.grades.map((g) => g.grade)).toEqual(['K', '1', '2', '3']);
    expect(resources.kinds.find((k) => k.id === 'word-cards')?.about).not.toMatch(/red/i);
  });

  it('every skill with materials has printables', () => {
    expect(resources.skills.map((s) => s.skillId).sort()).toEqual(MATERIALS.map((m) => m.skillId).sort());
  });
});
