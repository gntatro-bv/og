import { describe, expect, it } from 'vitest';
import { qrModules, qrPath } from './qr';
import { joinLink, parseJoinHash } from './useScreens';

describe('join QR codes', () => {
  it('draws a square code with its three corner markers', () => {
    const m = qrModules('https://gntatro-bv.github.io/og/#screen=ABCD-EFGH-JKMN-PQRS&n=2');
    const n = m.length;
    expect(m.every((row) => row.length === n)).toBe(true);
    // Finder pattern corners are dark.
    expect([m[0][0], m[0][n - 1], m[n - 1][0]]).toEqual([true, true, true]);
    expect(qrPath(m)).toMatch(/^M\d+ \d+h1v1h-1z/);
  });

  it('a link for one screen opens straight to that screen', () => {
    const link = joinLink('https://example.org/og/', { code: 'ABCD-EFGH-JKMN-PQRS', name: 'Screen 3' });
    expect(link).toContain('n=3');
    expect(parseJoinHash(link.split('#')[1])).toEqual({ code: 'ABCD-EFGH-JKMN-PQRS', name: 'Screen 3' });
    expect(parseJoinHash('#screen=ABCD-EFGH-JKMN-PQRS&n=9')).toEqual({ code: 'ABCD-EFGH-JKMN-PQRS' });
  });
});
