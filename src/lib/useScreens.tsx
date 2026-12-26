// The teacher's side of student screens: one link shared by the whole app, so
// a drill, a game or the student view can send what's showing.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadConfig } from './cloud';
import {
  choiceField,
  cleanScreenCode,
  newScreenCode,
  openScreenLink,
  type LinkStatus,
  type ScreenLink,
  type ScreenMessage,
  type ScreenStyle,
  type DividerContent,
  type TokenBoard,
} from './screens';

export interface ScreensSetup {
  code: string;
  /** 'device' = other tabs on this device; 'supabase' = Supabase Realtime. */
  mode: 'device' | 'supabase';
  on: boolean;
  /**
   * Choose mode: 0 shows the card or word itself; 2, 3 or 4 shows that many to
   * pick from (you say it, the student points or taps), for AAC users.
   */
  choices?: 0 | 2 | 3 | 4;
}

const SETUP_KEY = 'structured-literacy:screens';
const JOIN_KEY = 'structured-literacy:screen-join';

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
  /** A link for one screen ("Screen 2") opens straight to it. */
  name?: string;
}

export function joinLink(base: string, info: JoinInfo): string {
  const params = new URLSearchParams({ screen: info.code });
  if (info.url && info.anonKey) {
    params.set('u', info.url);
    params.set('k', info.anonKey);
  }
  const n = info.name?.match(/^Screen ([1-8])$/)?.[1];
  if (n) params.set('n', n);
  return `${base.split('#')[0]}#${params.toString()}`;
}

/** Read a join link's hash, e.g. "#screen=ABCD-...&u=...&k=...". */
export function parseJoinHash(hash: string): JoinInfo | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const code = cleanScreenCode(params.get('screen') ?? '');
  if (!code) return null;
  const url = params.get('u') ?? undefined;
  const anonKey = params.get('k') ?? undefined;
  const n = params.get('n');
  const name = n && /^[1-8]$/.test(n) ? { name: `Screen ${n}` } : {};
  return url && anonKey ? { code, url, anonKey, ...name } : { code, ...name };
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

export interface ScreenAnswer {
  screen: string;
  target: string;
  picked: string;
  at: number;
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
  show: (text: string, style: ScreenStyle, choices?: string[] | null) => void;
  /** The newest pick from each student screen, newest first. */
  answers: ScreenAnswer[];
  clear: () => void;
  /** Show a divider page (part name, reminder picture, schedule) on the student screens. */
  divider: (content: DividerContent) => void;
  /** Sound boxes with letter tiles on the student screens. */
  tiles: (task: { word: string; boxes: number; tiles: string[] }) => void;
  /** Show the token board on every student screen (total 0 takes it away). */
  tokens: (board: TokenBoard) => void;
  /** Supabase address and key, when the Supabase choice can be used. */
  cloud: { url: string; anonKey: string } | null;
}

const ScreensContext = createContext<ScreensApi | null>(null);

export function ScreensProvider({ children }: { children: ReactNode }) {
  const [setup, setSetup] = useState<ScreensSetup>(loadSetup);
  const [status, setStatus] = useState<LinkStatus | 'off'>('off');
  const [screens, setScreens] = useState<string[]>([]);
  const [target, setTarget] = useState('all');
  const [answers, setAnswers] = useState<ScreenAnswer[]>([]);
  const link = useRef<ScreenLink | null>(null);
  const last = useRef<Map<string, ScreenMessage>>(new Map()); // newest message per target
  const lastTokens = useRef(new Map<string, ScreenMessage>());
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
        if (m.type === 'answer') {
          setAnswers((list) => [{ ...m, at: Date.now() }, ...list.filter((a) => a.screen !== m.screen)].slice(0, 8));
          return;
        }
        if (m.type !== 'hello') return;
        setScreens((list) => (list.includes(m.screen) ? list : [...list, m.screen]));
        // Catch a screen up on what's showing.
        for (const msg of [...last.current.values(), ...lastTokens.current.values()])
          if (
            (msg.type === 'show' || msg.type === 'divider' || msg.type === 'tiles' || msg.type === 'tokens') &&
            (msg.to === 'all' || msg.to === m.screen)
          )
            void opened?.send(msg);
      },
      (s) => !cancelled && setStatus(s),
    )
      .then((l) => {
        if (cancelled) l.close();
        else {
          opened = l;
          link.current = l;
          // A same-device link opens before this point, so a card sent then went nowhere: send what's showing now.
          for (const msg of [...last.current.values(), ...lastTokens.current.values()]) void l.send(msg);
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
    if (m.type === 'show' || m.type === 'clear' || m.type === 'divider' || m.type === 'tiles') {
      if (m.to === 'all') last.current.clear();
      last.current.set(m.to, m);
      setAnswers([]);
    }
    if (m.type === 'tokens') {
      if (m.to === 'all') lastTokens.current.clear();
      lastTokens.current.set(m.to, m);
    }
    void link.current?.send(m);
  }, []);

  const show = useCallback(
    (text: string, style: ScreenStyle, choices?: string[] | null) =>
      send({ type: 'show', to: target, text, style, ...(choices ? { choices } : {}) }),
    [send, target],
  );
  const clear = useCallback(() => send({ type: 'clear', to: target }), [send, target]);
  const divider = useCallback((content: DividerContent) => send({ type: 'divider', to: target, ...content }), [send, target]);
  const tiles = useCallback(
    (task: { word: string; boxes: number; tiles: string[] }) => send({ type: 'tiles', to: target, ...task }),
    [send, target],
  );
  const tokens = useCallback((board: TokenBoard) => send({ type: 'tokens', to: 'all', ...board }), [send]);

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
    divider,
    tiles,
    tokens,
    cloud,
    answers,
  };
  return <ScreensContext.Provider value={api}>{children}</ScreensContext.Provider>;
}

export function useScreens(): ScreensApi | null {
  return useContext(ScreensContext);
}

/**
 * The choices to show for `text`, when choose mode is on and there's a pool to
 * draw from. Stays the same while the text is the same.
 */
export function useChoiceField(text: string | null | undefined, pool: string[] | undefined): string[] | null {
  const size = useScreens()?.setup.choices ?? 0;
  const poolKey = pool?.join('\u0001') ?? '';
  return useMemo(
    () => (text && pool && size >= 2 ? choiceField(text, pool, size) : null),
    // poolKey stands in for the pool array, which is new each render.
    [text, poolKey, size], // eslint-disable-line react-hooks/exhaustive-deps
  );
}

/**
 * Send `text` to the student screens whenever it changes, if screens are on.
 * With a pool and choose mode on, the screens show a field to pick from.
 */
export function useSendToScreens(text: string | null | undefined, style: ScreenStyle, pool?: string[]) {
  const screens = useScreens();
  const on = screens?.status === 'open';
  const show = screens?.show;
  const choices = useChoiceField(text, pool);
  useEffect(() => {
    if (on && show && text) show(text, style, choices);
  }, [on, show, text, style, choices]);
}
