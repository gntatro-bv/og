// Student screens: the teacher's device shows a card, word or sentence on
// student iPads.
//
// A screen code links the teacher's device and the student screens. Messages
// are locked with a key made from the code (AES-256-GCM, like the vault), so
// only devices with the code can read them. Two ways to carry them:
//   - Supabase: Supabase Realtime "broadcast" over a websocket. Nothing is
//     stored and no table is needed; messages pass straight through.
//   - This device only: other tabs or windows on the same device (for trying
//     it out, or a second monitor). Uses the browser's BroadcastChannel.
//
// Only what's on the screen is sent (a card, a word or a sentence), never a
// student's name.

import { cleanUrl } from './cloud';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One lesson part on the visual schedule. */
export interface ScheduleItem {
  title: string;
  state: 'done' | 'now' | 'next';
}

/** What a divider page shows. */
export interface DividerContent {
  title: string;
  step?: string;
  picture?: string;
  schedule?: ScheduleItem[];
}

/** A token board: tokens filled out of total, and the picture being worked for. */
export interface TokenBoard {
  total: number;
  filled: number;
  reward?: string;
  rewardName?: string;
}

export const TOKEN_TOTALS = [3, 4, 5, 6, 8, 10] as const;

/** Keep a token board from a message within sensible bounds. */
export function cleanTokens(m: { total?: unknown; filled?: unknown; reward?: unknown; rewardName?: unknown }): TokenBoard | null {
  const total = Math.round(Number(m.total));
  if (!Number.isFinite(total) || total <= 0) return null;
  const t = Math.min(total, 10);
  const filled = Math.max(0, Math.min(t, Math.round(Number(m.filled) || 0)));
  return {
    total: t,
    filled,
    ...(typeof m.reward === 'string' ? { reward: m.reward } : {}),
    ...(typeof m.rewardName === 'string' ? { rewardName: m.rewardName.slice(0, 60) } : {}),
  };
}

/** Keep only well-formed schedule items from a message. */
export function cleanSchedule(raw: unknown): ScheduleItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items = raw
    .filter(
      (x): x is ScheduleItem =>
        !!x && typeof x === 'object' && typeof (x as ScheduleItem).title === 'string' && ['done', 'now', 'next'].includes((x as ScheduleItem).state),
    )
    .slice(0, 20)
    .map((x) => ({ title: x.title.slice(0, 60), state: x.state }));
  return items.length ? items : undefined;
}

export type ScreenStyle = 'card' | 'vowel' | 'word' | 'sentence' | 'passage' | 'grid';

const SCREEN_STYLES: readonly ScreenStyle[] = ['card', 'vowel', 'word', 'sentence', 'passage', 'grid'];

/** A style from a message, or 'word' when it isn't one we know. */
export function cleanStyle(style: unknown): ScreenStyle {
  return SCREEN_STYLES.includes(style as ScreenStyle) ? (style as ScreenStyle) : 'word';
}

export type ScreenMessage =
  /** choices: when set, the screen shows these to pick from instead of the text itself. */
  | { type: 'show'; to: string; text: string; style: ScreenStyle; choices?: string[] }
  | { type: 'clear'; to: string }
  /** A page between lesson parts: the part's name, and a reminder picture if one is picked. */
  | ({ type: 'divider'; to: string } & DividerContent)
  /** Sound boxes: the student puts letter tiles in the boxes to spell `word`. */
  | { type: 'tiles'; to: string; word: string; boxes: number; tiles: string[] }
  /** The token board along the top of the screen; total 0 takes it away. */
  | ({ type: 'tokens'; to: string } & TokenBoard)
  | { type: 'hello'; screen: string }
  /** A student screen's pick, sent back to the teacher's device. */
  | { type: 'answer'; screen: string; target: string; picked: string };

export interface ScreenLinkConfig {
  code: string;
  /** Leave out to use this device only. */
  cloud?: { url: string; anonKey: string } | null;
}

export type LinkStatus = 'connecting' | 'open' | 'closed' | 'error';

export interface ScreenLink {
  send(m: ScreenMessage): Promise<void>;
  close(): void;
}

/** A new screen code: 10 random bytes as 16 letters and numbers, "ABCD-EFGH-JKMN-PQRS". */
export function newScreenCode(random: Uint8Array = crypto.getRandomValues(new Uint8Array(10))): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of random) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out.match(/.{1,4}/g)!.join('-');
}

/** Tidy a typed code: uppercase, O as 0, I and L as 1, dashes every 4. Null if it isn't a code. */
export function cleanScreenCode(code: string): string | null {
  const clean = code.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (clean.length !== 16 || [...clean].some((c) => !ALPHABET.includes(c))) return null;
  return clean.match(/.{1,4}/g)!.join('-');
}

async function hash(label: string, code: string): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = new TextEncoder().encode(label + code);
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

/** The channel name: a one-way hash of the code, so the code itself is never sent. */
export async function channelName(code: string): Promise<string> {
  const h = await hash('og-screen-id:', code);
  return 'og-screens-' + [...h.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function keyFor(code: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', await hash('og-screen-key:', code), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function lockMessage(key: CryptoKey, m: ScreenMessage): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(m))));
  return `v1.${b64(iv)}.${b64(ct)}`;
}

export async function unlockMessage(key: CryptoKey, sealed: string): Promise<ScreenMessage | null> {
  try {
    const [v, iv, ct] = sealed.split('.');
    if (v !== 'v1') return null;
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct));
    const m = JSON.parse(new TextDecoder().decode(plain)) as ScreenMessage;
    return m && typeof m === 'object' && 'type' in m ? m : null;
  } catch {
    return null; // wrong code or damaged message
  }
}

/**
 * A field of `size` choices: the answer plus others from the pool, mixed up.
 * Others of the same length come first, so a card isn't given away by its size.
 * Fewer than `size` when the pool is small; null when there's nothing to choose from.
 */
export function choiceField(answer: string, pool: string[], size: number, random: () => number = Math.random): string[] | null {
  if (size < 2) return null;
  const others = [...new Set(pool.filter((p) => p && p !== answer))];
  if (others.length === 0) return null;
  const mix = <T,>(xs: T[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const near = mix(others.filter((o) => Math.abs(o.length - answer.length) <= 1));
  const far = mix(others.filter((o) => Math.abs(o.length - answer.length) > 1));
  return mix([answer, ...[...near, ...far].slice(0, size - 1)]);
}

/** Does a message meant for `to` apply to this screen? */
export function isForScreen(to: string, screen: string): boolean {
  return to === 'all' || to === screen;
}

/**
 * Open a link. `onMessage` gets each message from the other devices (never
 * this device's own). `onStatus` reports the connection.
 */
export async function openScreenLink(
  config: ScreenLinkConfig,
  onMessage: (m: ScreenMessage) => void,
  onStatus: (s: LinkStatus) => void,
): Promise<ScreenLink> {
  const key = await keyFor(config.code);
  const channel = await channelName(config.code);
  const receive = async (sealed: unknown) => {
    if (typeof sealed !== 'string') return;
    const m = await unlockMessage(key, sealed);
    if (m) onMessage(m);
  };
  const link = config.cloud ? realtimeLink(config.cloud, channel, key, receive, onStatus) : localLink(channel, key, receive, onStatus);
  // Locking takes a moment and can finish out of turn, so send one at a time, in order.
  let last: Promise<void> = Promise.resolve();
  return {
    ...link,
    send: (m) => {
      const next = last.then(() => link.send(m));
      last = next.catch(() => {});
      return next;
    },
  };
}

function localLink(
  channel: string,
  key: CryptoKey,
  receive: (sealed: unknown) => void,
  onStatus: (s: LinkStatus) => void,
): ScreenLink {
  if (typeof BroadcastChannel === 'undefined') {
    onStatus('error');
    return { send: async () => {}, close: () => {} };
  }
  const bc = new BroadcastChannel(channel);
  bc.onmessage = (e) => receive((e.data as { c?: unknown })?.c);
  onStatus('open');
  let closed = false;
  return {
    send: async (m) => {
      const c = await lockMessage(key, m);
      // The link may have closed while the message was being locked.
      if (!closed) bc.postMessage({ c });
    },
    close: () => {
      closed = true;
      bc.close();
      onStatus('closed');
    },
  };
}

/** Supabase Realtime broadcast, spoken directly over its websocket (Phoenix channels). */
function realtimeLink(
  cloud: { url: string; anonKey: string },
  channel: string,
  key: CryptoKey,
  receive: (sealed: unknown) => void,
  onStatus: (s: LinkStatus) => void,
): ScreenLink {
  const topic = `realtime:${channel}`;
  const wsUrl =
    cleanUrl(cloud.url).replace(/^http/, 'ws') + `/realtime/v1/websocket?apikey=${encodeURIComponent(cloud.anonKey)}&vsn=1.0.0`;
  let ref = 0;
  let ws: WebSocket | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let closed = false;
  let joined = false;
  // While connecting, keep the newest frame of each kind (what's showing, the token board, an answer...).
  const queue = new Map<string, string>();

  const raw = (event: string, payload: unknown, t = topic) =>
    JSON.stringify({ topic: t, event, payload, ref: String(++ref), join_ref: t === topic ? '1' : undefined });

  const connect = () => {
    onStatus('connecting');
    joined = false;
    ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      ws!.send(
        JSON.stringify({
          topic,
          event: 'phx_join',
          payload: {
            config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false },
            // Only an old-style anon key is a token; a new sb_publishable_ key goes in the address alone.
            ...(cloud.anonKey.startsWith('eyJ') ? { access_token: cloud.anonKey } : {}),
          },
          ref: String(++ref),
          join_ref: '1',
        }),
      );
      heartbeat = setInterval(() => ws?.readyState === 1 && ws.send(raw('heartbeat', {}, 'phoenix')), 25000);
    };
    ws.onmessage = (e) => {
      let msg: { topic?: string; event?: string; payload?: { status?: string; payload?: { c?: unknown } } };
      try {
        msg = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (msg.topic !== topic) return;
      if (msg.event === 'phx_reply' && msg.payload?.status === 'ok' && !joined) {
        joined = true;
        onStatus('open');
        for (const f of queue.values()) ws!.send(f);
        queue.clear();
      } else if (msg.event === 'phx_reply' && msg.payload?.status === 'error') {
        onStatus('error');
      } else if (msg.event === 'broadcast') {
        receive(msg.payload?.payload?.c);
      }
    };
    ws.onclose = () => {
      if (heartbeat) clearInterval(heartbeat);
      heartbeat = null;
      if (closed) return;
      onStatus('error');
      retry = setTimeout(connect, 3000); // try again until closed
    };
  };
  connect();

  return {
    send: async (m) => {
      const frame = raw('broadcast', { type: 'broadcast', event: 'screen', payload: { c: await lockMessage(key, m) } });
      if (joined && ws?.readyState === 1) ws.send(frame);
      else {
        const kind = m.type === 'show' || m.type === 'divider' || m.type === 'tiles' || m.type === 'clear' ? 'screen' : m.type;
        queue.delete(kind);
        queue.set(kind, frame);
      }
    },
    close: () => {
      closed = true;
      if (retry) clearTimeout(retry);
      if (heartbeat) clearInterval(heartbeat);
      ws?.close();
      onStatus('closed');
    },
  };
}
