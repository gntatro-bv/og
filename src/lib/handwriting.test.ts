import { describe, expect, it } from 'vitest';
import { letterOfTheDay, parseSequence, schoolDaysBetween } from './handwriting';

const prefs = { sequence: ['c', 'a', 'd', 'g'], startDate: '2027-01-04', daysOff: ['2027-01-18'] }; // Jan 4 2027 is a Monday

describe('letter of the day', () => {
  it('moves one letter each school day and skips weekends', () => {
    expect(letterOfTheDay('2027-01-04', prefs)).toBe('c');
    expect(letterOfTheDay('2027-01-05', prefs)).toBe('a');
    expect(letterOfTheDay('2027-01-08', prefs)).toBe('c'); // Fri: 4 school days in, goes round
    expect(letterOfTheDay('2027-01-11', prefs)).toBe('a'); // Mon after the weekend
  });
  it('skips days off', () => {
    expect(schoolDaysBetween('2027-01-04', '2027-01-19', prefs)).toBe(10); // Jan 18 off
    expect(letterOfTheDay('2027-01-19', prefs)).toBe('d');
  });
  it('works before the start date too', () => {
    expect(letterOfTheDay('2027-01-01', prefs)).toBe('g');
  });
  it('reads the sequence typed with or without spaces', () => {
    expect(parseSequence('c a d g')).toEqual(['c', 'a', 'd', 'g']);
    expect(parseSequence('cadg')).toEqual(['c', 'a', 'd', 'g']);
    expect(parseSequence('c, a, d, qu')).toEqual(['c', 'a', 'd', 'qu']);
  });
});
