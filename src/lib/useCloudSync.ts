import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { cloud, cloudConfigured, loadRemote, saveRemote } from './cloud';
import type { AppData } from './types';

export type CloudStatus =
  | { kind: 'off' } // no Supabase settings on this computer
  | { kind: 'signed-out' }
  | { kind: 'loading' }
  | { kind: 'saved'; at: string }
  | { kind: 'saving' }
  | { kind: 'error'; message: string };

const BEFORE_SYNC_KEY = 'og-lesson-app:v1:before-first-sync';

/**
 * Keeps the app's data in Supabase while signed in.
 * On sign-in: if Supabase already has this teacher's data, that is used (and
 * this device's copy is set aside in the browser, just in case). If not, this
 * device's data is saved up as the first copy. After that, every change is
 * saved about a second later.
 */
export function useCloudSync(data: AppData, replace: (d: AppData) => void) {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<CloudStatus>(cloudConfigured() ? { kind: 'signed-out' } : { kind: 'off' });
  const ready = useRef(false); // true once the first load after sign-in is done
  const skipNext = useRef(false); // don't save straight back what we just loaded
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const sb = cloud();
    if (!sb) return;
    sb.auth.getSession().then(({ data: d }) => setSession(d.session));
    const { data: sub } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // First load after signing in.
  const userId = session?.user.id;
  useEffect(() => {
    if (!session) {
      ready.current = false;
      if (cloudConfigured()) setStatus({ kind: 'signed-out' });
      return;
    }
    let cancelled = false;
    setStatus({ kind: 'loading' });
    (async () => {
      try {
        const remote = await loadRemote(session);
        if (cancelled) return;
        if (remote) {
          try {
            localStorage.setItem(BEFORE_SYNC_KEY, JSON.stringify(data));
          } catch {
            /* storage blocked: nothing to set aside */
          }
          skipNext.current = true;
          replace(remote.data);
          setStatus({ kind: 'saved', at: remote.updatedAt });
        } else {
          const at = await saveRemote(session, data);
          if (!cancelled) setStatus({ kind: 'saved', at });
        }
        ready.current = true;
      } catch (e) {
        if (!cancelled) setStatus({ kind: 'error', message: (e as Error).message });
      }
    })();
    return () => {
      cancelled = true;
    };
    // Only when the signed-in teacher changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Save changes about a second after they stop.
  useEffect(() => {
    if (!session || !ready.current) return;
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setStatus({ kind: 'saving' });
    timer.current = setTimeout(async () => {
      try {
        const at = await saveRemote(session, data);
        setStatus({ kind: 'saved', at });
      } catch (e) {
        setStatus({ kind: 'error', message: (e as Error).message });
      }
    }, 1000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [data, session]);

  const signIn = useCallback(async (email: string, password: string) => {
    const sb = cloud();
    if (!sb) return 'Supabase is not set up on this computer.';
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }, []);

  const sendLink = useCallback(async (email: string) => {
    const sb = cloud();
    if (!sb) return 'Supabase is not set up on this computer.';
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: window.location.href },
    });
    return error ? error.message : null;
  }, []);

  const signOut = useCallback(async () => {
    await cloud()?.auth.signOut();
  }, []);

  return { status, email: session?.user.email ?? null, signIn, sendLink, signOut };
}
