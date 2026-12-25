// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleData } from './seed';
import type { AppData } from './types';

const config = { url: 'https://example.supabase.co', anonKey: 'anon-key-for-tests-only-xxxxxxxx', code: 'CODE' };
const mocks = vi.hoisted(() => ({
  loadRemote: vi.fn(),
  saveRemote: vi.fn(),
  stored: null as unknown,
}));

vi.mock('./cloud', () => ({
  loadConfig: () => mocks.stored,
  saveConfig: (c: unknown) => {
    mocks.stored = c;
  },
  loadRemote: mocks.loadRemote,
  saveRemote: mocks.saveRemote,
}));

import { useCloudSync } from './useCloudSync';

beforeEach(() => {
  mocks.loadRemote.mockReset();
  mocks.saveRemote.mockReset().mockResolvedValue('2026-12-19T03:00:00Z');
  mocks.stored = null;
  localStorage.clear();
});

describe('useCloudSync', () => {
  it('stays on this device until connected', () => {
    const data = sampleData();
    const { result } = renderHook(() => useCloudSync(data, vi.fn()));
    expect(result.current.status).toEqual({ kind: 'off' });
    expect(mocks.loadRemote).not.toHaveBeenCalled();
  });

  it('on connecting, uses the copy in Supabase and sets this device’s copy aside', async () => {
    const remote = { ...sampleData(), words: [] };
    mocks.loadRemote.mockResolvedValue({ data: remote, updatedAt: '2026-12-18T20:00:00Z' });
    const replace = vi.fn();
    const local = sampleData();
    const { result } = renderHook(() => useCloudSync(local, replace));
    act(() => result.current.connect(config));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(remote));
    expect(result.current.status).toEqual({ kind: 'saved', at: '2026-12-18T20:00:00Z' });
    expect(mocks.stored).toEqual(config);
    expect(JSON.parse(localStorage.getItem('structured-literacy:v1:before-first-sync')!).words.length).toBe(local.words.length);
    expect(mocks.saveRemote).not.toHaveBeenCalled();
  });

  it('when Supabase has nothing yet, saves this device’s data, then saves each change', async () => {
    mocks.stored = config;
    mocks.loadRemote.mockResolvedValue(null);
    let data: AppData = sampleData();
    const { result, rerender } = renderHook(({ d }) => useCloudSync(d, vi.fn()), { initialProps: { d: data } });
    await waitFor(() => expect(mocks.saveRemote).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.status.kind).toBe('saved'));

    vi.useFakeTimers();
    data = { ...data, words: [] };
    rerender({ d: data });
    expect(result.current.status.kind).toBe('saving');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1100);
    });
    vi.useRealTimers();
    expect(mocks.saveRemote).toHaveBeenCalledTimes(2);
    expect(mocks.saveRemote.mock.calls[1][1].words).toEqual([]);
  });

  it('shows a plain error, and stops on disconnect', async () => {
    mocks.stored = config;
    mocks.loadRemote.mockRejectedValue(new Error('The Structured Literacy tables are not in Supabase yet.'));
    const data = sampleData();
    const replace = vi.fn();
    const { result } = renderHook(() => useCloudSync(data, replace));
    await waitFor(() => expect(result.current.status.kind).toBe('error'));
    act(() => result.current.disconnect());
    expect(result.current.status).toEqual({ kind: 'off' });
    expect(mocks.stored).toBeNull();
  });
});
