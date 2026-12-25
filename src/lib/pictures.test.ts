import { describe, expect, it } from 'vitest';
import { dividerPicture, isPictureUrl } from './pictures';
import { sampleData } from './seed';
import type { LessonPart } from './types';

describe('reminder pictures', () => {
  it('only accepts picture data addresses', () => {
    expect(isPictureUrl('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
    expect(isPictureUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isPictureUrl('https://example.com/a.png')).toBe(false);
    expect(isPictureUrl('javascript:alert(1)')).toBe(false);
  });

  it('picks the lesson choice, then the part default, then the default for all', () => {
    const data = sampleData();
    data.pictures = [
      { id: 'a', name: 'Quiet hands', dataUrl: 'data:image/png;base64,AA==' },
      { id: 'b', name: 'Eyes on me', dataUrl: 'data:image/png;base64,AA==' },
    ];
    const part: LessonPart = { component: 'red-words', done: false, notes: '' };
    expect(dividerPicture(data, part)).toBeNull();
    data.prefs.dividerPicture = 'a';
    expect(dividerPicture(data, part)?.id).toBe('a');
    data.prefs.dividerPictureByPart = { 'red-words': 'b' };
    expect(dividerPicture(data, part)?.id).toBe('b');
    expect(dividerPicture(data, { ...part, pictureId: '' })).toBeNull();
    expect(dividerPicture(data, { ...part, pictureId: 'a' })?.id).toBe('a');
  });
});
