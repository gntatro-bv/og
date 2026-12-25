import type { DrillTarget } from '../lib/drill';
import { decodableNow, KNOWN_AFTER, moveRedPointer, redAdvice, redRows, type RedRow } from '../lib/redWords';
import type { AppData } from '../lib/types';
import type { PageProps } from '../settings/SettingsPage';

const STATUS_LABEL = { known: 'known', practicing: 'practicing', new: 'not given yet' } as const;

function Dots({ results }: { results: boolean[] }) {
  const last = results.slice(-KNOWN_AFTER);
  return (
    <span className="red-dots" aria-hidden="true">
      {Array.from({ length: KNOWN_AFTER }, (_, i) => {
        const r = last[i];
        return <span key={i} className={r === undefined ? 'dot' : r ? 'dot right' : 'dot wrong'} />;
      })}
    </span>
  );
}

function StudentRow({ name, rows }: { name: string; rows: RedRow[] }) {
  const known = rows.filter((r) => r.status === 'known').length;
  const practicing = rows.filter((r) => r.status === 'practicing').length;
  const fresh = rows.length - known - practicing;
  const pct = (n: number) => `${rows.length ? (n / rows.length) * 100 : 0}%`;
  return (
    <div className="red-student">
      <div className="red-student-head">
        <strong>{name}</strong>
        <span className="hint">
          {known} of {rows.length} known{practicing ? ` · ${practicing} practicing` : ''}
          {fresh ? ` · ${fresh} not given yet` : ''}
        </span>
      </div>
      <div className="red-bar" aria-hidden="true">
        <span className="known" style={{ width: pct(known) }} />
        <span className="practicing" style={{ width: pct(practicing) }} />
      </div>
      <ul className="red-chips">
        {rows.map((r) => (
          <li
            key={r.word.id}
            className={`red-chip ${r.status}`}
            title={`${r.word.text}: ${STATUS_LABEL[r.status]}${r.results.length ? `, given ${r.results.length} time${r.results.length === 1 ? '' : 's'}` : ''}`}
          >
            <span>{r.word.text}</span>
            {r.status !== 'new' && <Dots results={r.results} />}
            <span className="visually-hidden"> ({STATUS_LABEL[r.status]})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function RedWordCard({
  data,
  update,
  target,
  studentIds,
  ownPointer,
}: Pick<PageProps, 'data'> & {
  update?: PageProps['update'];
  target: DrillTarget;
  studentIds: string[];
  ownPointer: boolean;
}) {
  if (!data.redWords.length) return null;
  const name = (id: string) => data.students.find((s) => s.id === id)?.name ?? 'Unknown';
  const advice = redAdvice(data, target);
  const last = advice.next[advice.next.length - 1];
  return (
    <div className="form-card">
      <h3>Red words</h3>
      {advice.ready && last && (
        <div className="notice ready-box">
          <p>
            <strong>Ready for more red words?</strong> Every red word in play is known. Next: {advice.next.map((r) => r.text).join(', ')}.
          </p>
          {ownPointer && update ? (
            <button className="primary" onClick={() => update((d: AppData) => moveRedPointer(d, target, last.id))}>
              Add the next {advice.next.length}
            </button>
          ) : (
            <p className="hint">This student follows their group's pointers. Move them from the group.</p>
          )}
        </div>
      )}
      {advice.ready && !last && <p className="notice">Every red word in your order is known. Nicely done.</p>}
      {studentIds.map((id) => (
        <StudentRow key={id} name={name(id)} rows={redRows(data, id, target)} />
      ))}
      {(() => {
        const now = decodableNow(data, target);
        return now.length > 0 ? (
          <p className="red-decodable">
            Decodable now, so they come up in phonics instead: {now.map((r) => r.text).join(', ')}.
          </p>
        ) : null;
      })()}
      <p className="hint">
        <span className="red-chip known inline">known</span> read right the last {KNOWN_AFTER} lessons ·{' '}
        <span className="red-chip practicing inline">practicing</span> · <span className="red-chip new inline">not given yet</span>.
        Dots show the last {KNOWN_AFTER} times: green right, red missed. Counts every lesson, not just these dates.
      </p>
    </div>
  );
}
