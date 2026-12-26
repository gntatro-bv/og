import { useMemo, useState } from 'react';
import { applyImport, previewImport, TEMPLATE, type RowStatus } from '../lib/importWords';
import type { AppData } from '../lib/types';

const STATUS_LABEL: Record<RowStatus, string> = {
  new: 'New',
  duplicate: 'Already in bank',
  repeat: 'Repeat',
  skip: 'Skipped',
};

export default function ImportWords({
  data,
  update,
  onClose,
}: {
  data: AppData;
  update: (change: (d: AppData) => AppData) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [duplicates, setDuplicates] = useState<'merge' | 'skip'>('merge');
  const [message, setMessage] = useState('');

  const rows = useMemo(() => previewImport(text, data), [text, data]);
  const count = (s: RowStatus) => rows.filter((r) => r.status === s).length;
  const skillName = (id: string) => data.skills.find((s) => s.id === id)?.name ?? '?';

  const copyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(TEMPLATE);
      setMessage('Template copied. Paste it into cell A1 of a new sheet.');
    } catch {
      setMessage('This browser would not let me copy. The column names are: word, skill, tags, syllables, red word.');
    }
  };

  const doImport = () => {
    const newCount = count('new');
    const mergeCount = duplicates === 'merge' ? count('duplicate') : 0;
    update((d) => applyImport(d, rows, duplicates));
    setText('');
    setMessage(
      `Added ${newCount} new word${newCount === 1 ? '' : 's'}` +
        (mergeCount ? ` and updated ${mergeCount} already in the bank.` : '.'),
    );
  };

  return (
    <div className="form-card">
      <div className="card-head">
        <h3 style={{ flex: 1, margin: 0 }}>Add words from a spreadsheet</h3>
        <button onClick={onClose}>Close</button>
      </div>
      <p className="hint">
        In Google Sheets or Excel, select your rows (with the header row on top), copy, and paste below. Or choose a
        .csv file. Columns: <strong>word</strong> (needed), <strong>skill</strong> (number 1–98 or name),{' '}
        <strong>tags</strong> (separated by commas), and any other column you like, such as <em>syllables</em> or{' '}
        <em>red word</em> (put an x). Other columns become characteristics.
      </p>
      <div className="form-actions">
        <button onClick={copyTemplate}>Copy a blank template</button>
        <label className="file-button">
          Choose a .csv file
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setText(await f.text());
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <label>
        Paste rows here
        <textarea
          rows={6}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setMessage('');
          }}
          placeholder={'word\tskill\ttags\nship\t8\tclosed syllable'}
        />
      </label>

      {rows.length > 0 && (
        <>
          <p className="hint">
            {count('new')} new · {count('duplicate')} already in the bank · {count('repeat') + count('skip')} skipped
          </p>
          {count('duplicate') > 0 && (
            <div className="mode">
              <label className="check">
                <input type="radio" checked={duplicates === 'merge'} onChange={() => setDuplicates('merge')} />
                Words already in the bank: add the new characteristics to them
              </label>
              <label className="check">
                <input type="radio" checked={duplicates === 'skip'} onChange={() => setDuplicates('skip')} />
                Words already in the bank: leave them alone
              </label>
            </div>
          )}
          <div className="scroll">
            <table className="word-table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Word</th>
                  <th>Skills</th>
                  <th>Characteristics</th>
                  <th>What happens</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 200).map((r) => (
                  <tr key={r.line} className={`import-${r.status}`}>
                    <td>{r.line}</td>
                    <td className="word">{r.text}</td>
                    <td>{r.skillIds.map(skillName).join(', ')}</td>
                    <td>{r.tags.join(', ')}</td>
                    <td>
                      {STATUS_LABEL[r.status]}
                      {r.note && <div className="hint">{r.note}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 200 && <p className="hint">Showing the first 200 rows of {rows.length}.</p>}
          <div className="form-actions">
            <button
              className="primary big"
              disabled={count('new') === 0 && (duplicates === 'skip' || count('duplicate') === 0)}
              onClick={doImport}
            >
              Add to word bank
            </button>
          </div>
        </>
      )}
      {message && <p className="notice">{message}</p>}
    </div>
  );
}
