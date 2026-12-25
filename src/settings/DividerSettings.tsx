import { useRef, useState } from 'react';
import { COMPONENT_LABEL } from '../lib/lesson';
import { shrinkPicture } from '../lib/pictures';
import { newId } from '../lib/store';
import { LESSON_COMPONENTS, type AppData, type LessonComponent } from '../lib/types';
import { useConfirm } from '../lib/confirm';
import type { PageProps } from './SettingsPage';

type Prefs = AppData['prefs'];

export default function DividerSettings({ data, update }: PageProps) {
  const confirm = useConfirm();
  const fileInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const on = data.prefs.dividers !== false;
  const byPart = data.prefs.dividerPictureByPart ?? {};
  const savePrefs = (change: Partial<Prefs>) => update((d) => ({ ...d, prefs: { ...d.prefs, ...change } }));

  const add = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const dataUrl = await shrinkPicture(file);
      const label = name.trim() || file.name.replace(/\.[^.]+$/, '') || 'Picture';
      update((d) => ({ ...d, pictures: [...d.pictures, { id: newId('pic'), name: label, dataUrl }] }));
      setName('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That picture could not be added.');
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const remove = async (id: string, label: string) => {
    if (!(await confirm(`Remove the picture "${label}"?`))) return;
    update((d) => {
      const by = { ...(d.prefs.dividerPictureByPart ?? {}) };
      for (const k of Object.keys(by) as LessonComponent[]) if (by[k] === id) delete by[k];
      return {
        ...d,
        pictures: d.pictures.filter((p) => p.id !== id),
        prefs: {
          ...d.prefs,
          dividerPicture: d.prefs.dividerPicture === id ? undefined : d.prefs.dividerPicture,
          dividerPictureByPart: by,
        },
      };
    });
  };

  const pictureSelect = (value: string, onChange: (id: string) => void, label: string, emptyLabel = 'No picture') => (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{emptyLabel}</option>
      {data.pictures.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );

  return (
    <section>
      <h2>Divider pages</h2>
      <p className="hint">
        When the lesson moves to a new part, the student screens show the part's name, with a reminder picture if you pick
        one. The divider stays up until you show the next word or card. The Divider button in a lesson shows it on this
        device too, and lets you change the picture for that part.
      </p>
      <div className="form-card">
        <label className="check">
          <input type="checkbox" checked={on} onChange={(e) => savePrefs({ dividers: e.target.checked })} />
          Show a divider page between parts on student screens
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={data.prefs.schedule !== false}
            onChange={(e) => savePrefs({ schedule: e.target.checked })}
          />
          Show the lesson schedule on divider pages, with a check by each part that's done
        </label>
      </div>

      <div className="form-card">
        <h3>Your reminder pictures</h3>
        <p className="hint">
          Pictures are made small and kept on this device (and in backups). Symbols or drawings work well. Leave out photos
          of students.
        </p>
        <label>
          Name for the next picture (like "Quiet hands")
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Quiet hands" />
        </label>
        <label className="file-button add-picture">
          {busy ? 'Adding…' : 'Add a picture'}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => void add(e.target.files?.[0])}
          />
        </label>
        {error && <p className="notice error">{error}</p>}
        {data.pictures.length === 0 ? (
          <p className="empty">No pictures yet.</p>
        ) : (
          <ul className="picture-list">
            {data.pictures.map((p) => (
              <li key={p.id}>
                <img src={p.dataUrl} alt="" />
                <input
                  aria-label={`Name of ${p.name}`}
                  value={p.name}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      pictures: d.pictures.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)),
                    }))
                  }
                />
                <button className="quiet" onClick={() => void remove(p.id, p.name)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {data.pictures.length > 0 && (
        <div className="form-card">
          <h3>Which picture shows</h3>
          <label>
            Picture on every divider
            {pictureSelect(data.prefs.dividerPicture ?? '', (id) => savePrefs({ dividerPicture: id || undefined }), 'Picture on every divider')}
          </label>
          <details className="more">
            <summary>Pick a different picture for certain parts</summary>
            <div className="part-pictures">
              {LESSON_COMPONENTS.map((c) => (
                <label key={c}>
                  {COMPONENT_LABEL[c]}
                  {pictureSelect(
                    byPart[c] ?? '',
                    (id) => {
                      const by = { ...byPart };
                      if (id) by[c] = id;
                      else delete by[c];
                      savePrefs({ dividerPictureByPart: by });
                    },
                    `Picture for ${COMPONENT_LABEL[c]}`,
                    'Same as every divider',
                  )}
                </label>
              ))}
            </div>
          </details>
          <p className="hint">You can also change the picture for one part during a lesson with the Divider button.</p>
        </div>
      )}
    </section>
  );
}
