import { useRef, useState } from 'react';
import { localDate, migrate } from '../lib/store';
import { sampleData } from '../lib/seed';
import type { AppData } from '../lib/types';
import { useConfirm } from '../lib/confirm';

export default function Backup({ data, replace }: { data: AppData; replace: (d: AppData) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const confirm = useConfirm();

  const download = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `og-lessons-backup-${localDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const load = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      if (!(await confirm('Replace everything in the app with this backup?', 'Replace'))) return;
      replace(migrate(parsed));
      setMessage('Backup loaded.');
    } catch {
      setMessage('That file could not be read as a backup.');
    }
  };

  const reset = async () => {
    if (!(await confirm('Erase everything and start over with the sample data? Download a backup first if unsure.', 'Start over')))
      return;
    replace(sampleData());
    setMessage('Reset to the sample data.');
  };

  return (
    <section>
      <h2>Backup</h2>
      <p className="hint">
        Right now everything is saved in this browser on this device only. Download a backup now and then. Once the
        app is connected to Supabase, this moves to your account.
      </p>
      <p className="hint">
        Saved here: {data.skills.length} skills, {data.groups.length} groups, {data.students.length} students,{' '}
        {data.words.length} words, {data.misses.length} logged misses.
      </p>
      <div className="form-actions">
        <button className="primary" onClick={download}>
          Download backup
        </button>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(JSON.stringify(data));
              setMessage('Backup copied. Paste it into a note or file to keep it.');
            } catch {
              setMessage('This browser would not let me copy. Try Download backup instead.');
            }
          }}
        >
          Copy backup
        </button>
        <button onClick={() => fileRef.current?.click()}>Load a backup file</button>
        <button className="danger" onClick={reset}>
          Start over with sample data
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f);
          e.target.value = '';
        }}
      />
      {message && <p className="notice">{message}</p>}
    </section>
  );
}
