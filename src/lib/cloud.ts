// Saving to Supabase (the same project as the student data app), locked.
//
// Like the student data app, this talks to Supabase's REST API with plain
// fetch, using the project address and its public (anon) key, which the
// teacher types into Settings -> Supabase. The data is locked on the device
// with the vault code (see vault.ts) before it is sent, so Supabase only ever
// holds scrambled text.

import { migrate } from './store';
import type { AppData } from './types';
import { parseCode, seal, unseal, vaultId } from './vault';

export interface CloudConfig {
  url: string;
  anonKey: string;
  /** The vault code, kept on this device only. */
  code: string;
}

const CONFIG_KEY = 'structured-literacy:cloud';

export function loadConfig(): CloudConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as CloudConfig;
    return c.url && c.anonKey && c.code ? c : null;
  } catch {
    return null;
  }
}

export function saveConfig(c: CloudConfig | null): void {
  try {
    if (c) localStorage.setItem(CONFIG_KEY, JSON.stringify(c));
    else localStorage.removeItem(CONFIG_KEY);
  } catch {
    /* storage blocked: the connection lasts until the page closes */
  }
}

export function cleanUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
}

async function rpc<T>(c: CloudConfig, fn: string, body: Record<string, string>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${cleanUrl(c.url)}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        apikey: c.anonKey.trim(),
        Authorization: `Bearer ${c.anonKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach Supabase. Check the address and the internet connection.");
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (res.status === 404 || /sl_vault|function .* does not exist|Could not find the function/i.test(text))
      throw new Error('The Structured Literacy tables are not in Supabase yet. Run supabase/migrations/0001_structured_literacy.sql first.');
    if (res.status === 401 || /Invalid API key|JWT/i.test(text)) throw new Error('Supabase did not accept that anon key.');
    throw new Error(`Supabase said: ${text.slice(0, 200) || res.statusText}`);
  }
  return (await res.json()) as T;
}

function secretOf(c: CloudConfig): Uint8Array<ArrayBuffer> {
  const s = parseCode(c.code);
  if (!s) throw new Error("That vault code isn't complete. It should be 13 groups of 4 letters and numbers.");
  return s;
}

export interface Remote {
  data: AppData;
  updatedAt: string;
}

export async function loadRemote(c: CloudConfig): Promise<Remote | null> {
  const secret = secretOf(c);
  const rows = await rpc<{ payload: string; updated_at: string }[]>(c, 'sl_vault_get', { p_id: await vaultId(secret) });
  if (!rows.length) return null;
  const data = await unseal<Partial<AppData>>(secret, rows[0].payload);
  return { data: migrate(data), updatedAt: rows[0].updated_at };
}

export async function saveRemote(c: CloudConfig, appData: AppData): Promise<string> {
  const secret = secretOf(c);
  return rpc<string>(c, 'sl_vault_put', { p_id: await vaultId(secret), p_payload: await seal(secret, appData) });
}
