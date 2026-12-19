import { SOURCE_LABEL } from '../lib/auditory';
import { DEFAULT_QUEUE_ORDER, type QueueSource } from '../lib/types';
import type { PageProps } from './SettingsPage';

const SOURCE_HELP: Record<QueueSource, string> = {
  yesterday: 'Cards missed in the last day of visual or auditory drill',
  vowels: 'The vowels ticked for the group or student (Groups & students)',
  visual: 'Cards missed in earlier visual drills, most recent first',
  rotation: 'Everything else in play, the cards given longest ago first',
};

export default function DrillSettings({ data, update }: PageProps) {
  const order = data.prefs.auditoryQueueOrder?.length ? data.prefs.auditoryQueueOrder : DEFAULT_QUEUE_ORDER;
  const setOrder = (next: QueueSource[]) => update((d) => ({ ...d, prefs: { ...d.prefs, auditoryQueueOrder: next } }));
  const move = (i: number, delta: number) => {
    const j = i + delta;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };

  return (
    <section>
      <h2>Auditory drill order</h2>
      <p className="hint">
        The auditory drill fills its cards from the top of this list down, and stops at the card count (set for each
        group or student under Groups &amp; students).
      </p>
      <ol className="skill-list">
        {order.map((source, i) => (
          <li key={source} className="order-row">
            <span className="pos">{i + 1}</span>
            <span>
              <strong>{SOURCE_LABEL[source]}</strong>
              <br />
              <span className="hint">{SOURCE_HELP[source]}</span>
            </span>
            <span className="row-actions">
              <button aria-label={`Move ${SOURCE_LABEL[source]} up`} onClick={() => move(i, -1)} disabled={i === 0}>
                ↑
              </button>
              <button
                aria-label={`Move ${SOURCE_LABEL[source]} down`}
                onClick={() => move(i, 1)}
                disabled={i === order.length - 1}
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      <button onClick={() => setOrder([...DEFAULT_QUEUE_ORDER])}>Reset to the usual order</button>
      <label className="check">
        <input
          type="checkbox"
          checked={data.prefs.shuffleAuditoryDrill}
          onChange={(e) => update((d) => ({ ...d, prefs: { ...d.prefs, shuffleAuditoryDrill: e.target.checked } }))}
        />
        Mix up the auditory cards each time (off = show them in the order above)
      </label>
    </section>
  );
}
