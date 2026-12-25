import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanUrl, loadRemote, saveRemote } from './cloud';
import { sampleData } from './seed';
import { formatCode, randomSecret } from './vault';

// A pretend Supabase that keeps rows in memory and answers the two functions.
function fakeSupabase() {
  const rows = new Map<string, { payload: string; updated_at: string }>();
  const calls: { url: string; headers: Record<string, string>; body: Record<string, string> }[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    calls.push({ url, headers: init.headers as Record<string, string>, body });
    if (url.endsWith('/rpc/sl_vault_put')) {
      const at = '2026-12-19T03:00:00+00:00';
      rows.set(body.p_id, { payload: body.p_payload, updated_at: at });
      return new Response(JSON.stringify(at), { status: 200 });
    }
    if (url.endsWith('/rpc/sl_vault_get')) {
      const row = rows.get(body.p_id);
      return new Response(JSON.stringify(row ? [row] : []), { status: 200 });
    }
    return new Response('not found', { status: 404 });
  });
  return { rows, calls };
}

afterEach(() => vi.unstubAllGlobals());

describe('cloud', () => {
  it('cleans up a pasted project address', () => {
    expect(cleanUrl(' https://abc.supabase.co/rest/v1/ ')).toBe('https://abc.supabase.co');
  });

  it('saves locked data and reads it back with the same code', async () => {
    const { rows, calls } = fakeSupabase();
    const config = { url: 'https://abc.supabase.co', anonKey: 'anon-key', code: formatCode(randomSecret()) };
    expect(await loadRemote(config)).toBeNull();
    await saveRemote(config, sampleData());
    const [stored] = [...rows.values()];
    expect(stored.payload.startsWith('v1.')).toBe(true);
    expect(stored.payload).not.toContain('Avery');
    expect(calls[1].headers.apikey).toBe('anon-key');
    const back = await loadRemote(config);
    expect(back!.data.students.map((s) => s.name)).toContain('Avery (sample)');
  });

  it('a different code finds nothing', async () => {
    fakeSupabase();
    await saveRemote({ url: 'https://abc.supabase.co', anonKey: 'k', code: formatCode(randomSecret()) }, sampleData());
    expect(await loadRemote({ url: 'https://abc.supabase.co', anonKey: 'k', code: formatCode(randomSecret()) })).toBeNull();
  });

  it('explains when the SQL has not been run', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"message":"Could not find the function public.sl_vault_get"}', { status: 404 }));
    await expect(loadRemote({ url: 'https://abc.supabase.co', anonKey: 'k', code: formatCode(randomSecret()) })).rejects.toThrow(
      'Run supabase/migrations/0001_structured_literacy.sql first',
    );
  });
});
