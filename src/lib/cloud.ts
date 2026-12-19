// Saving to Supabase (the same project as the student data app).
//
// The app only talks to Supabase when the project's address and public
// (anon) key are set in a .env.local file on the computer that runs it:
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_ANON_KEY=...
// Without them (like the test link), everything stays in the browser.
// Each teacher's data is one row in og_app_state; row level security means
// only the signed-in teacher can see their row.

import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { migrate } from './store';
import type { AppData } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let client: SupabaseClient | null = null;

export function cloud(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  if (!client) {
    client = createClient(url, anonKey, {
      // A separate storage key so signing in here never touches the student app's sign-in.
      auth: { storageKey: 'og-lesson-app-auth', persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}

export function cloudConfigured(): boolean {
  return Boolean(url && anonKey);
}

export interface Remote {
  data: AppData;
  updatedAt: string;
}

export async function loadRemote(session: Session): Promise<Remote | null> {
  const sb = cloud();
  if (!sb) return null;
  const { data, error } = await sb
    .from('og_app_state')
    .select('data, updated_at')
    .eq('owner_id', session.user.id)
    .maybeSingle();
  if (error) throw new Error(friendly(error.message));
  if (!data) return null;
  return { data: migrate(data.data as Partial<AppData>), updatedAt: data.updated_at as string };
}

export async function saveRemote(session: Session, appData: AppData): Promise<string> {
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not set up on this computer.');
  const updatedAt = new Date().toISOString();
  const { error } = await sb
    .from('og_app_state')
    .upsert({ owner_id: session.user.id, data: appData, updated_at: updatedAt }, { onConflict: 'owner_id' });
  if (error) throw new Error(friendly(error.message));
  return updatedAt;
}

function friendly(message: string): string {
  if (/relation .*og_app_state.* does not exist|Could not find the table/i.test(message))
    return 'The og_app_state table is not in Supabase yet. Run supabase/migrations/0001_og_first_slice.sql first.';
  return message;
}
