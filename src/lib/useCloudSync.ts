import { useCallback, useEffect, useRef, useState } from 'react';
import { loadConfig, loadRemote, saveConfig, saveRemote, type CloudConfig } from './cloud';
import type { AppData } from './types';

export type CloudStatus =
  | { kind: 'off' } // not connected on this device
  | { kind: 'loading' }
  | { kind: 'saved'; at: string }
  | { kind: 'saving' }
  | { kind: 'error'; message: string };

const BEFORE_SYNC_KEY = 'structured-literacy:v1:before-first-sync';

/**
 * Keeps a locked copy of the app's data in Supabase while connected.
 * On connecting (and each time the app opens): if Supabase already has data
 * for this vault code, that is used, and this device's copy is set aside in
 * the browser just in case. If not, this device's data becomes the first copy.
 * After that, every change is saved about a second later.
 */
export function useCloudSync(data: AppData, replace: (d: AppData) => void) {
  const [config, setConfig] = useState<CloudConfig | null>(() => loadConfig());
  const [status, setStatus] = useState<CloudStatus>(config ? { kind: 'loading' } : { kind: 'off' });
  const ready = useRef(false); // true once the first load for this config is done
  const skipNext = useRef(false); // don't save straight back what we just loaded
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(data);
  latest.current = data;
  const replaceRef = useRef(replace);
  replaceRef.current = replace;

  // First load whenever the connection changes.
  useEffect(() => {
    ready.current = false;
    if (!config) {
      setStatus({ kind: 'off' });
      return;
    }
    let cancelled = false;
    setStatus({ kind: 'loading' });
    (async () => {
      try {
        const remote = await loadRemote(config);
        if (cancelled) return;
        if (remote) {
          try {
            localStorage.setItem(BEFORE_SYNC_KEY, JSON.stringify(latest.current));
          } catch {
            /* storage blocked: nothing to set aside */
          }
          skipNext.current = true;
          replaceRef.current(remote.data);
          setStatus({ kind: 'saved', at: remote.updatedAt });
        } else {
          const at = await saveRemote(config, latest.current);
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
  }, [config]);

  // Save changes about a second after they stop.
  useEffect(() => {
    if (!config || !ready.current) return;
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setStatus({ kind: 'saving' });
    timer.current = setTimeout(async () => {
      try {
        setStatus({ kind: 'saved', at: await saveRemote(config, data) });
      } catch (e) {
        setStatus({ kind: 'error', message: (e as Error).message });
      }
    }, 1000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [data, config]);

  const connect = useCallback((c: CloudConfig) => {
    saveConfig(c);
    setConfig({ ...c });
  }, []);

  const disconnect = useCallback(() => {
    saveConfig(null);
    setConfig(null);
  }, []);

  /** Load the newest copy from Supabase again (e.g. after using another device). */
  const reload = useCallback(() => {
    if (config) setConfig({ ...config });
  }, [config]);

  return { status, config, connect, disconnect, reload };
}
