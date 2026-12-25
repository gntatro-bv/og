import { afterEach, describe, expect, it, vi } from 'vitest';
import { channelName, cleanStyle, choiceField, cleanScreenCode, newScreenCode, openScreenLink, type ScreenMessage } from './screens';
import { joinLink, parseJoinHash } from './useScreens';

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe('screen codes', () => {
  it('makes a 16-character code and reads typed codes back', () => {
    const code = newScreenCode(new Uint8Array(10).fill(255));
    expect(code).toBe('ZZZZ-ZZZZ-ZZZZ-ZZZZ');
    expect(newScreenCode()).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
    expect(cleanScreenCode('zzzz zzzz-zzzz zzzz')).toBe('ZZZZ-ZZZZ-ZZZZ-ZZZZ');
    expect(cleanScreenCode('0OIL-0000-0000-0000')).toBe('0011-0000-0000-0000');
    expect(cleanScreenCode('too-short')).toBeNull();
  });

  it('names the channel with a hash, not the code', async () => {
    const name = await channelName('MNPQ-RSTV-WXYZ-2345');
    expect(name).toMatch(/^og-screens-[0-9a-f]{32}$/);
    expect(name).not.toContain('ABCD');
  });

  it('puts the code (and Supabase address and key, if given) in a join link', () => {
    const link = joinLink('https://example.test/app#old', { code: 'MNPQ-RSTV-WXYZ-2345', url: 'https://x.supabase.co', anonKey: 'anon' });
    expect(link.startsWith('https://example.test/app#screen=MNPQ-RSTV-WXYZ-2345')).toBe(true);
    expect(parseJoinHash(link.slice(link.indexOf('#')))).toEqual({ code: 'MNPQ-RSTV-WXYZ-2345', url: 'https://x.supabase.co', anonKey: 'anon' });
    expect(parseJoinHash('#screen=MNPQ-RSTV-WXYZ-2345')).toEqual({ code: 'MNPQ-RSTV-WXYZ-2345' });
    expect(parseJoinHash('#nothing')).toBeNull();
  });
});

describe('this-device link', () => {
  it('carries locked messages between tabs with the same code only', async () => {
    const got: ScreenMessage[] = [];
    const other: ScreenMessage[] = [];
    const teacher = await openScreenLink({ code: 'MNPQ-RSTV-WXYZ-2345' }, () => {}, () => {});
    const student = await openScreenLink({ code: 'MNPQ-RSTV-WXYZ-2345' }, (m) => got.push(m), () => {});
    const stranger = await openScreenLink({ code: 'ZZZZ-ZZZZ-ZZZZ-ZZZZ' }, (m) => other.push(m), () => {});
    await teacher.send({ type: 'show', to: 'all', text: 'sh', style: 'card' });
    // Locking and unlocking take a moment, longer when the computer is busy.
    for (let i = 0; i < 50 && got.length === 0; i++) await tick(20);
    await tick(50);
    expect(got).toEqual([{ type: 'show', to: 'all', text: 'sh', style: 'card' }]);
    expect(other).toEqual([]);
    teacher.close();
    student.close();
    stranger.close();
  });
});

describe('Supabase Realtime link', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('joins the channel, sends locked broadcasts, and reads ones it gets', async () => {
    const sockets: FakeSocket[] = [];
    class FakeSocket {
      readyState = 0;
      sent: string[] = [];
      onopen: (() => void) | null = null;
      onmessage: ((e: { data: string }) => void) | null = null;
      onclose: (() => void) | null = null;
      constructor(public url: string) {
        sockets.push(this);
        setTimeout(() => {
          this.readyState = 1;
          this.onopen?.();
        }, 0);
      }
      send(s: string) {
        this.sent.push(s);
      }
      close() {
        this.readyState = 3;
        this.onclose?.();
      }
    }
    vi.stubGlobal('WebSocket', FakeSocket);
    const statuses: string[] = [];
    const got: ScreenMessage[] = [];
    const code = 'MNPQ-RSTV-WXYZ-2345';
    const link = await openScreenLink({ code, cloud: { url: 'https://x.supabase.co/', anonKey: 'anon-key' } }, (m) => got.push(m), (s) => statuses.push(s));
    await tick();
    const ws = sockets[0];
    expect(ws.url).toBe('wss://x.supabase.co/realtime/v1/websocket?apikey=anon-key&vsn=1.0.0');
    const join = JSON.parse(ws.sent[0]);
    const topic = `realtime:${await channelName(code)}`;
    expect(join).toMatchObject({ topic, event: 'phx_join' });

    // Sent before the join is answered: held, then sent once joined.
    await link.send({ type: 'show', to: 'all', text: 'ship', style: 'word' });
    expect(ws.sent).toHaveLength(1);
    ws.onmessage!({ data: JSON.stringify({ topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: '1' }) });
    expect(statuses).toContain('open');
    const frame = JSON.parse(ws.sent[1]);
    expect(frame).toMatchObject({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'screen' } });
    expect(frame.payload.payload.c).toMatch(/^v1\./);
    expect(ws.sent[1]).not.toContain('ship');

    // A broadcast from another device comes back unlocked.
    ws.onmessage!({ data: JSON.stringify({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'screen', payload: frame.payload.payload } }) });
    await tick();
    expect(got).toEqual([{ type: 'show', to: 'all', text: 'ship', style: 'word' }]);
    link.close();
    expect(statuses.at(-1)).toBe('closed');
  });
});

describe('pick from 2, 3 or 4', () => {
  it('makes a field with the answer and others, same-length ones first', () => {
    for (const size of [2, 3, 4]) {
      const field = choiceField('sh', ['t', 'sh', 'ch', 'th', 'a', 'ck', 'shop'], size)!;
      expect(field).toHaveLength(size);
      expect(field).toContain('sh');
      expect(new Set(field).size).toBe(size);
      expect(field).not.toContain('shop'); // enough same-size cards without it
    }
    expect(choiceField('sh', ['sh'], 3)).toBeNull();
    expect(choiceField('sh', ['ch'], 4)).toHaveLength(2);
    expect(choiceField('sh', ['ch', 'th'], 0)).toBeNull();
  });
});

describe('screen styles', () => {
  it('keeps known styles and turns anything else into a plain word', () => {
    expect(cleanStyle('passage')).toBe('passage');
    expect(cleanStyle('grid')).toBe('grid');
    expect(cleanStyle('x" onload')).toBe('word');
    expect(cleanStyle(undefined)).toBe('word');
  });
});
