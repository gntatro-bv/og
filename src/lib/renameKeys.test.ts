// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { moveOldKeys } from './renameKeys';

describe('moving saved data from the old name', () => {
  it('copies each old key to the new name once and keeps anything newer', () => {
    localStorage.clear();
    localStorage.setItem('og-lesson-app:v1', '{"old":1}');
    localStorage.setItem('og-lesson-app:para-view', 'on');
    localStorage.setItem('structured-literacy:para-view', 'off');
    localStorage.setItem('other-app', 'x');
    expect(moveOldKeys()).toBe(1);
    expect(localStorage.getItem('structured-literacy:v1')).toBe('{"old":1}');
    expect(localStorage.getItem('structured-literacy:para-view')).toBe('off');
    expect(localStorage.getItem('og-lesson-app:v1')).toBeNull();
    expect(localStorage.getItem('other-app')).toBe('x');
    expect(moveOldKeys()).toBe(0);
  });
});
