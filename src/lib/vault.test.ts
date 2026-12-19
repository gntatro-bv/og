import { describe, expect, it } from 'vitest';
import { formatCode, parseCode, randomSecret, seal, unseal, vaultId } from './vault';

describe('vault', () => {
  it('turns the secret into a code and back, forgiving dashes, case and look-alike letters', () => {
    const s = randomSecret();
    const code = formatCode(s);
    expect(code).toMatch(/^([0-9A-Z]{4}-){12}[0-9A-Z]{4}$/);
    expect(parseCode(code)).toEqual(s);
    expect(parseCode(code.toLowerCase().replace(/-/g, ' '))).toEqual(s);
    expect(parseCode('too short')).toBeNull();
  });

  it('locks and unlocks data; the locked text holds none of it', async () => {
    const s = randomSecret();
    const data = { students: [{ name: 'Avery (sample)' }] };
    const sealed = await seal(s, data);
    expect(sealed.startsWith('v1.')).toBe(true);
    expect(sealed).not.toContain('Avery');
    expect(await unseal(s, sealed)).toEqual(data);
  });

  it('a different code cannot unlock it', async () => {
    const sealed = await seal(randomSecret(), { a: 1 });
    await expect(unseal(randomSecret(), sealed)).rejects.toThrow("doesn't open");
  });

  it('the vault id is fixed for a code and reveals nothing about it', async () => {
    const s = randomSecret();
    const id = await vaultId(s);
    expect(id).toMatch(/^[0-9a-f]{64}$/);
    expect(await vaultId(s)).toBe(id);
    expect(await vaultId(randomSecret())).not.toBe(id);
  });
});
