import { useState } from 'react';
import { letterOfTheDay, parseSequence } from '../lib/handwriting';
import { localDate } from '../lib/store';
import type { HandwritingPrefs } from '../lib/types';
import type { PageProps } from './SettingsPage';

export default function HandwritingSettings({ data, update }: PageProps) {
  const hw = data.prefs.handwriting;
  const [text, setText] = useState(hw.sequence.join(' '));
  const [dayOff, setDayOff] = useState('');
  const save = (change: Partial<HandwritingPrefs>) =>
    update((d) => ({ ...d, prefs: { ...d.prefs, handwriting: { ...d.prefs.handwriting, ...change } } }));
  const today = localDate();

  return (
    <section>
      <h2>Handwriting</h2>
      <p className="hint">
        Letter of the day moves one letter each school day (weekdays, skipping your days off) from the start date, and
        starts over after the last letter. Each group or student can use letter of the day or the whole alphabet (set
        under Groups &amp; students).
      </p>
      <div className="form-card">
        <label>
          Letter order (separate with spaces)
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              save({ sequence: parseSequence(e.target.value) });
            }}
          />
        </label>
        <label>
          First day (gets the first letter)
          <input type="date" value={hw.startDate} onChange={(e) => e.target.value && save({ startDate: e.target.value })} />
        </label>
        <p className="notice">Today's letter: {letterOfTheDay(today, hw) ?? '(no letters set)'}</p>
      </div>
      <div className="form-card">
        <h3>Days off</h3>
        <p className="hint">Weekends are skipped already. Add snow days, breaks and holidays so the letters don't skip ahead.</p>
        <div className="inline-add">
          <input type="date" value={dayOff} onChange={(e) => setDayOff(e.target.value)} aria-label="Day off" />
          <button
            className="primary"
            disabled={!dayOff}
            onClick={() => {
              save({ daysOff: [...new Set([...hw.daysOff, dayOff])].sort() });
              setDayOff('');
            }}
          >
            + Add day off
          </button>
        </div>
        <div className="chip-row">
          {hw.daysOff.map((d) => (
            <button key={d} className="chip" onClick={() => save({ daysOff: hw.daysOff.filter((x) => x !== d) })} title="Remove">
              {d} ✕
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
