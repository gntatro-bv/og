// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleData } from './seed';
import type { AppData } from './types';

const session = { user: { id: 'teacher-1', email: 'teacher@example.com' } };
const mocks = vi.hoisted(() => ({
  loadRemote: vi.fn(),
  saveRemote: vi.fn(),
}));

vi.mock('./cloud', () => ({
  cloudConfigured: () => true,
  cloud: () => ({
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => {},
    },
  }),
  loadRemote: mocks.loadRemote,
  saveRemote: mocks.saveRemote,
}));

import { useCloudSync } from './useCloudSync';

beforeEach(() => {
  mocks.loadRemote.mockReset();
  mocks.saveRemote.mockReset().mockResolvedValue('2026-12-19T03:00:00Z');
  localStorage.clear();
});

describe('useCloudSync', () => {
  it('uses the Supabase copy when there is one, and sets this device’s copy aside', async () => {
    const remote = { ...sampleData(), words: [] };
    mocks.loadRemote.mockResolvedValue({ data: remote, updatedAt: '2026-12-18T20:00:00Z' });
    const replace = vi.fn();
    const local = sampleData();
    const { result } = renderHook(() => useCloudSync(local, replace));
    await waitFor(() => expect(replace).toHaveBeenCalledWith(remote));
    expect(result.current.status).toEqual({ kind: 'saved', at: '2026-12-18T20:00:00Z' });
    expect(result.current.email).toBe('teacher@example.com');
    expect(JSON.parse(localStorage.getItem('og-lesson-app:v1:before-first-sync')!).words.length).toBe(local.words.length);
    expect(mocks.saveRemote).not.toHaveBeenCalled();
  });

  it('saves this device’s data as the first copy when Supabase has none, then saves changes', async () => {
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

  it('shows a plain error when saving fails', async () => {
    mocks.loadRemote.mockRejectedValue(new Error('The og_app_state table is not in Supabase yet.'));
    const { result } = renderHook(() => useCloudSync(sampleData(), vi.fn()));
    await waitFor(() => expect(result.current.status.kind).toBe('error'));
  });
});
