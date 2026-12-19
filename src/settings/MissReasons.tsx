import { useState } from 'react';
import { newId } from '../lib/store';
import type { LessonComponent, MissReason } from '../lib/types';
import type { PageProps } from './SettingsPage';

// Lesson parts that use miss checkboxes.
const COMPONENTS: { id: LessonComponent; label: string }[] = [
  { id: 'visual-drill', label: 'Visual drill' },
  { id: 'auditory-drill', label: 'Auditory drill' },
  { id: 'blending-drill', label: 'Blending drill' },
  { id: 'review-words', label: 'Review words' },
  { id: 'new-words', label: 'New words' },
  { id: 'red-words', label: 'Red words' },
  { id: 'review-spelling', label: 'Review spelling' },
  { id: 'new-spelling', label: 'New spelling' },
  { id: 'dictation', label: 'Dictation' },
  { id: 'handwriting', label: 'Handwriting (coming later)' },
];

export default function MissReasons({ data, update }: PageProps) {
  const [label, setLabel] = useState('');

  const save = (r: MissReason) =>
    update((d) => ({ ...d, missReasons: d.missReasons.map((x) => (x.id === r.id ? r : x)) }));

  const add = () => {
    if (!label.trim()) return;
    update((d) => ({
      ...d,
      missReasons: [
        ...d.missReasons,
        { id: newId('mr'), label: label.trim(), components: ['visual-drill'], active: true },
      ],
    }));
    setLabel('');
  };

  const toggleComponent = (r: MissReason, c: LessonComponent) =>
    save({
      ...r,
      components: r.components.includes(c) ? r.components.filter((x) => x !== c) : [...r.components, c],
    });

  return (
    <section>
      <h2>Miss checkboxes</h2>
      <p className="hint">
        These are the reasons you can tick when a student misses a card. Turning one off hides it while teaching but
        keeps it on past records.
      </p>
      {data.missReasons.map((r) => (
        <div key={r.id} className={r.active ? 'form-card' : 'form-card off'}>
          <div className="card-head">
            <input
              className="title-input"
              value={r.label}
              onChange={(e) => save({ ...r, label: e.target.value })}
              aria-label="Checkbox label"
            />
            <label className="check">
              <input type="checkbox" checked={r.active} onChange={(e) => save({ ...r, active: e.target.checked })} /> On
            </label>
          </div>
          <div className="chip-row">
            {COMPONENTS.map((c) => (
              <button
                key={c.id}
                className={r.components.includes(c.id) ? 'chip on' : 'chip'}
                onClick={() => toggleComponent(r, c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="inline-add">
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="New miss reason" />
        <button className="primary" onClick={add}>
          + Add
        </button>
      </div>
    </section>
  );
}
