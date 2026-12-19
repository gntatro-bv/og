import { useState } from 'react';
import { goalsFromCsv, looksLikePa, type FoundGoal } from '../lib/paGoals';
import type { PaGoal } from '../lib/types';

/**
 * Link a student's phonological awareness goal once. Pick it from the student
 * app's goal data CSV, or type its name. "No PA goal" is a real answer too:
 * that student gets notes only in the PA part of a lesson.
 */
export default function PaGoalEditor({ value, onChange }: { value: PaGoal | null | undefined; onChange: (g: PaGoal | null | undefined) => void }) {
  const [picking, setPicking] = useState(false);
  const [found, setFound] = useState<FoundGoal[]>([]);
  const [error, setError] = useState('');

  const read = (text: string) => {
    const goals = goalsFromCsv(text);
    setFound(goals);
    setError(goals.length ? '' : "I couldn't find any goals in that. Use the goal data CSV from the student app.");
  };

  return (
    <div className="pa-goal">
      <p className="label">Phonological awareness goal</p>
      <div className="mode">
        <label className="check">
          <input type="radio" checked={value === undefined} onChange={() => onChange(undefined)} /> Not set yet
        </label>
        <label className="check">
          <input type="radio" checked={value === null} onChange={() => onChange(null)} /> No PA goal
        </label>
        <label className="check">
          <input
            type="radio"
            checked={!!value}
            onChange={() => onChange(value || { label: '', kind: 'percent' })}
          />{' '}
          Has a PA goal
        </label>
      </div>
      {value && (
        <>
          <label>
            Goal (as it's named in the student app)
            <input value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
          </label>
          <div className="mode">
            <label className="check">
              <input type="radio" checked={value.kind === 'percent'} onChange={() => onChange({ label: value.label, kind: 'percent' })} />
              Percent from a +/− tally
            </label>
            <label className="check">
              <input type="radio" checked={value.kind === 'numeric'} onChange={() => onChange({ ...value, kind: 'numeric' })} />
              A number
            </label>
            {value.kind === 'numeric' && (
              <label className="inline-number">
                Highest score
                <input
                  type="number"
                  min={1}
                  value={value.max ?? ''}
                  onChange={(e) => onChange({ ...value, max: parseInt(e.target.value, 10) || undefined })}
                />
              </label>
            )}
          </div>
          {!picking ? (
            <button onClick={() => setPicking(true)}>Pick from the student app's goal data</button>
          ) : (
            <div className="form-card">
              <p className="hint">
                In the student app, save this student's goal data as a CSV, then choose that file or paste it here. The
                file stays on this device.
              </p>
              <label className="file-button">
                Choose the goal data CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) read(await f.text());
                    e.target.value = '';
                  }}
                />
              </label>
              <label>
                Or paste it
                <textarea rows={3} onChange={(e) => read(e.target.value)} />
              </label>
              {error && <p className="notice error">{error}</p>}
              <div className="chip-row">
                {[...found]
                  .sort((a, b) => Number(looksLikePa(b.goal)) - Number(looksLikePa(a.goal)))
                  .map((g) => (
                    <button
                      key={`${g.student}|${g.goal}`}
                      className={looksLikePa(g.goal) ? 'chip on' : 'chip'}
                      onClick={() => {
                        onChange({ label: g.goal, kind: g.kind, ...(g.max ? { max: g.max } : {}) });
                        setPicking(false);
                        setFound([]);
                      }}
                    >
                      {g.goal}
                    </button>
                  ))}
              </div>
              <button onClick={() => setPicking(false)}>Close</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
