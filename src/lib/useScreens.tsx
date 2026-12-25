// The teacher's side of student screens: one link shared by the whole app, so
// a drill, a game or the student view can send what's showing.

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { loadConfig } from './cloud';
import { cleanScreenCode, newScreenCode, openScreenLink, type LinkStatus, type ScreenLink, type ScreenMessage, type ScreenStyle } from './screens';

export interface ScreensSetup {
  code: string;
  /** 'device' = other tabs on this device; 'supabase' = Supabase Realtime. */
  mode: 'device' | 'supabase';
  on: boolean;
}

const SETUP_KEY = 'og-lesson-app:screens';
const JOIN_KEY = 'og-lesson-app:screen-join';

export function loadSetup(): ScreensSetup {
  try {
    const s = JSON.parse(localStorage.getItem(SETUP_KEY) ?? 'null') as ScreensSetup | null;
    if (s && cleanScreenCode(s.code)) return s;
  } catch {
    /* fall through */
  }
  return { code: newScreenCode(), mode: 'device', on: false };
}

function saveSetup(s: ScreensSetup) {
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify(s));
  } catch {
    /* storage blocked */
  }
}

/** What a student screen needs to join. */
export interface JoinInfo {
  code: string;
  url?: string;
  anonKey?: string;
}

export function joinLink(base: string, info: JoinInfo): string {
  const params = new URLSearchParams({ screen: info.code });
  if (info.url && info.anonKey) {
    params.set('u', info.url);
    params.set('k', info.anonKey);
  }
  return `${base.split('#')[0]}#${params.toString()}`;
}

/** Read a join link's hash, e.g. "#screen=ABCD-...&u=...&k=...". */
export function parseJoinHash(hash: string): JoinInfo | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const code = cleanScreenCode(params.get('screen') ?? '');
  if (!code) return null;
  const url = params.get('u') ?? undefined;
  const anonKey = params.get('k') ?? undefined;
  return url && anonKey ? { code, url, anonKey } : { code };
}

export function loadJoin(): JoinInfo | null {
  try {
    const j = JSON.parse(localStorage.getItem(JOIN_KEY) ?? 'null') as Partial<JoinInfo> | null;
    const code = j && typeof j.code === 'string' ? cleanScreenCode(j.code) : null;
    if (!j || !code) return null;
    return typeof j.url === 'string' && typeof j.anonKey === 'string' ? { code, url: j.url, anonKey: j.anonKey } : { code };
  } catch {
    return null;
  }
}

export function saveJoin(info: JoinInfo | null) {
  try {
    if (info) localStorage.setItem(JOIN_KEY, JSON.stringify(info));
    else localStorage.removeItem(JOIN_KEY);
  } catch {
    /* storage blocked: lasts until the page closes */
  }
}

interface ScreensApi {
  setup: ScreensSetup;
  status: LinkStatus | 'off';
  /** Screens that said hello since the link opened, in order. */
  screens: string[];
  /** Send to every screen ('all') or one screen. */
  target: string;
  setTarget: (t: string) => void;
  change: (s: Partial<ScreensSetup>) => void;
  newCode: () => void;
  show: (text: string, style: ScreenStyle) => void;
  clear: () => void;
  /** Supabase address and key, when the Supabase choice can be used. */
  cloud: { url: string; anonKey: string } | null;
}

const ScreensContext = createContext<ScreensApi | null>(null);

export function ScreensProvider({ children }: { children: ReactNode }) {
  const [setup, setSetup] = useState<ScreensSetup>(loadSetup);
  const [status, setStatus] = useState<LinkStatus | 'off'>('off');
  const [screens, setScreens] = useState<string[]>([]);
  const [target, setTarget] = useState('all');
  const link = useRef<ScreenLink | null>(null);
  const last = useRef<Map<string, ScreenMessage>>(new Map()); // newest message per target
  const cloudConfig = loadConfig();
  const cloud = cloudConfig ? { url: cloudConfig.url, anonKey: cloudConfig.anonKey } : null;
  const cloudKey = cloud ? `${cloud.url}|${cloud.anonKey}` : '';

  const change = useCallback((c: Partial<ScreensSetup>) => {
    setSetup((s) => {
      const next = { ...s, ...c };
      saveSetup(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!setup.on || (setup.mode === 'supabase' && !cloud)) {
      setStatus('off');
      return;
    }
    let cancelled = false;
    let opened: ScreenLink | null = null;
    setScreens([]);
    openScreenLink(
      { code: setup.code, cloud: setup.mode === 'supabase' ? cloud : null },
      (m) => {
        if (m.type !== 'hello') return;
        setScreens((list) => (list.includes(m.screen) ? list : [...list, m.screen]));
        // Catch a screen up on what's showing.
        for (const msg of last.current.values()) if (msg.type === 'show' && (msg.to === 'all' || msg.to === m.screen)) void opened?.send(msg);
      },
      (s) => !cancelled && setStatus(s),
    )
      .then((l) => {
        if (cancelled) l.close();
        else {
          opened = l;
          link.current = l;
        }
      })
      .catch(() => {
        // Locking needs a secure (https) page; without it, screens can't start.
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
      opened?.close();
      link.current = null;
    };
    // cloudKey stands in for the cloud object, which is new each render.
  }, [setup.on, setup.mode, setup.code, cloudKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback((m: ScreenMessage) => {
    if (m.type !== 'hello') {
      if (m.to === 'all') last.current.clear();
      last.current.set(m.to, m);
    }
    void link.current?.send(m);
  }, []);

  const show = useCallback((text: string, style: ScreenStyle) => send({ type: 'show', to: target, text, style }), [send, target]);
  const clear = useCallback(() => send({ type: 'clear', to: target }), [send, target]);

  const api: ScreensApi = {
    setup,
    status,
    screens,
    target,
    setTarget,
    change,
    newCode: () => change({ code: newScreenCode(), on: false }),
    show,
    clear,
    cloud,
  };
  return <ScreensContext.Provider value={api}>{children}</ScreensContext.Provider>;
}

export function useScreens(): ScreensApi | null {
  return useContext(ScreensContext);
}

/** Send `text` to the student screens whenever it changes, if screens are on. */
export function useSendToScreens(text: string | null | undefined, style: ScreenStyle) {
  const screens = useScreens();
  const on = screens?.status === 'open';
  const show = screens?.show;
  useEffect(() => {
    if (on && show && text) show(text, style);
  }, [on, show, text, style]);
}
