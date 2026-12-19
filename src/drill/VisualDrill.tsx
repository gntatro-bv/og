import { useMemo, useState } from 'react';
import { buildMisses, drillCards, startSession, summarizeMisses, type DrillCard, type DrillTarget } from '../lib/drill';
import type { AppData, DrillSession } from '../lib/types';
import type { PageProps } from '../settings/SettingsPage';

/**
 * Visual drill. Pick a group or student, then flip through the cards.
 * Only misses are logged: tap "Missed" (or tap a card in the grid), tap who
 * missed it, tick why, save.
 */
export default function VisualDrill({ data, update }: PageProps) {
  const [active, setActive] = useState<{ session: DrillSession; cards: DrillCard[] } | null>(null);
  const [finished, setFinished] = useState<DrillSession | null>(null);

  if (active) {
    return (
      <DrillRun
        data={data}
        update={update}
        session={active.session}
        cards={active.cards}
        onFinish={() => {
          setFinished(active.session);
          setActive(null);
        }}
      />
    );
  }

  return (
    <>
      {finished && <Summary data={data} session={finished} onClose={() => setFinished(null)} />}
      {!finished && (
        <Setup
          data={data}
          update={update}
          onStart={(target) => {
            const started = startSession(data, target, { shuffle: data.prefs.shuffleVisualDrill });
            update((d) => ({ ...d, sessions: [...d.sessions, started.session] }));
            setActive(started);
          }}
        />
      )}
    </>
  );
}

function Setup({ data, update, onStart }: PageProps & { onStart: (t: DrillTarget) => void }) {
  const [choice, setChoice] = useState(data.groups[0] ? `g:${data.groups[0].id}` : data.students[0] ? `s:${data.students[0].id}` : '');
  const target: DrillTarget | null = choice.startsWith('g:')
    ? { kind: 'group', groupId: choice.slice(2) }
    : choice.startsWith('s:')
      ? { kind: 'student', studentId: choice.slice(2) }
      : null;
  const preview = target ? drillCards(data, target) : [];

  return (
    <section className="drill-setup">
      <h2>Visual drill</h2>
      <label>
        Who is this drill for?
        <select value={choice} onChange={(e) => setChoice(e.target.value)}>
          {data.groups.length > 0 && (
            <optgroup label="Groups">
              {data.groups.map((g) => (
                <option key={g.id} value={`g:${g.id}`}>
                  {g.name}
                </option>
              ))}
            </optgroup>
          )}
          {data.students.length > 0 && (
            <optgroup label="One student">
              {data.students.map((s) => (
                <option key={s.id} value={`s:${s.id}`}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={data.prefs.shuffleVisualDrill}
          onChange={(e) => update((d) => ({ ...d, prefs: { ...d.prefs, shuffleVisualDrill: e.target.checked } }))}
        />
        Mix up the card order (off = scope and sequence order)
      </label>
      <p className="hint">
        {preview.length} card{preview.length === 1 ? '' : 's'} in play:{' '}
        {preview.map((c) => c.card.grapheme).join('  ')}
      </p>
      {preview.length === 0 && (
        <p className="notice">No cards yet. Set a mastery pointer under Settings → Groups &amp; students.</p>
      )}
      <button className="primary big" disabled={!target || preview.length === 0} onClick={() => target && onStart(target)}>
        Start drill
      </button>
    </section>
  );
}

function DrillRun({
  data,
  update,
  session,
  cards,
  onFinish,
}: PageProps & { session: DrillSession; cards: DrillCard[]; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [missCard, setMissCard] = useState<DrillCard | null>(null);
  const [showGrid, setShowGrid] = useState(false);

  const current = cards[index];
  const sessionMisses = data.misses.filter((m) => m.sessionId === session.id);
  const missCountFor = (cardId: string) => sessionMisses.filter((m) => m.cardId === cardId).length;
  const studentName = (id: string) => data.students.find((s) => s.id === id)?.name ?? 'Unknown';

  const undoLast = () => {
    const last = [...sessionMisses].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).at(-1);
    if (!last) return;
    // Undo the whole last save (all students saved together share a timestamp).
    update((d) => ({
      ...d,
      misses: d.misses.filter((m) => !(m.sessionId === session.id && m.createdAt === last.createdAt)),
    }));
  };

  return (
    <section className="drill-run">
      <div className="drill-top">
        <span>
          Card {index + 1} of {cards.length}
        </span>
        <span>{sessionMisses.length} miss{sessionMisses.length === 1 ? '' : 'es'} logged</span>
        <button onClick={undoLast} disabled={sessionMisses.length === 0}>
          Undo last miss
        </button>
        <button onClick={() => setShowGrid((v) => !v)}>{showGrid ? 'Hide all cards' : 'Show all cards'}</button>
        <button className="primary" onClick={onFinish}>
          Finish
        </button>
      </div>

      {!showGrid && current && (
        <>
          <div className={current.card.isVowel ? 'big-card vowel' : 'big-card'}>
            {current.card.grapheme}
            {missCountFor(current.card.id) > 0 && <span className="miss-badge">{missCountFor(current.card.id)}</span>}
          </div>
          <div className="drill-controls">
            <button className="big" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
              ← Back
            </button>
            <button className="big danger" onClick={() => setMissCard(current)}>
              Missed
            </button>
            <button
              className="big primary"
              onClick={() => (index < cards.length - 1 ? setIndex(index + 1) : onFinish())}
            >
              {index < cards.length - 1 ? 'Next →' : 'Done'}
            </button>
          </div>
        </>
      )}

      {showGrid && (
        <>
          <p className="hint">Tap the card that was missed.</p>
          <div className="card-grid">
            {cards.map((c) => (
              <button
                key={c.card.id}
                className={c.card.isVowel ? 'grid-card vowel' : 'grid-card'}
                onClick={() => setMissCard(c)}
              >
                {c.card.grapheme}
                {missCountFor(c.card.id) > 0 && <span className="miss-badge">{missCountFor(c.card.id)}</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {sessionMisses.length > 0 && (
        <div className="recent">
          <h3>Logged this drill</h3>
          <ul>
            {[...sessionMisses].reverse().slice(0, 6).map((m) => (
              <li key={m.id}>
                <strong>{m.grapheme}</strong> · {studentName(m.studentId)}
                {m.reasonIds.length > 0 && ` · ${reasonLabels(data, m.reasonIds)}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      {missCard && (
        <MissPanel
          data={data}
          session={session}
          card={missCard}
          onCancel={() => setMissCard(null)}
          onSave={(studentIds, reasonIds) => {
            const records = buildMisses(session, missCard, studentIds, reasonIds);
            update((d) => ({ ...d, misses: [...d.misses, ...records] }));
            setMissCard(null);
          }}
        />
      )}
    </section>
  );
}

function MissPanel({
  data,
  session,
  card,
  onCancel,
  onSave,
}: {
  data: AppData;
  session: DrillSession;
  card: DrillCard;
  onCancel: () => void;
  onSave: (studentIds: string[], reasonIds: string[]) => void;
}) {
  const single = session.studentIds.length === 1;
  const [who, setWho] = useState<string[]>(single ? [...session.studentIds] : []);
  const [why, setWhy] = useState<string[]>([]);
  const reasons = data.missReasons.filter((r) => r.active && r.components.includes('visual-drill'));
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  return (
    <div className="overlay" role="dialog" aria-label={`Log a miss on ${card.card.grapheme}`}>
      <div className="panel">
        <h3>
          Missed <span className="panel-card">{card.card.grapheme}</span>
        </h3>
        {!single && (
          <>
            <p className="label">Who missed it?</p>
            <div className="chip-row">
              {session.studentIds.map((id) => (
                <button key={id} className={who.includes(id) ? 'chip big on' : 'chip big'} onClick={() => setWho(toggle(who, id))}>
                  {data.students.find((s) => s.id === id)?.name ?? 'Unknown'}
                </button>
              ))}
              <button className="chip big" onClick={() => setWho([...session.studentIds])}>
                Everyone
              </button>
            </div>
          </>
        )}
        <p className="label">Why? (optional)</p>
        <div className="reason-list">
          {reasons.map((r) => (
            <label key={r.id} className={why.includes(r.id) ? 'tick on' : 'tick'}>
              <input type="checkbox" checked={why.includes(r.id)} onChange={() => setWhy(toggle(why, r.id))} />
              {r.label}
            </label>
          ))}
        </div>
        <div className="form-actions">
          <button className="primary big" disabled={who.length === 0} onClick={() => onSave(who, why)}>
            Save miss
          </button>
          <button className="big" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function Summary({ data, session, onClose }: { data: AppData; session: DrillSession; onClose: () => void }) {
  const misses = useMemo(() => data.misses.filter((m) => m.sessionId === session.id), [data.misses, session.id]);
  const byStudent = summarizeMisses(misses);
  return (
    <section>
      <h2>Drill finished</h2>
      <p className="hint">
        {session.cardIds.length} cards shown on {session.date}. {misses.length === 0 ? 'No misses logged.' : ''}
      </p>
      {session.studentIds.map((sid) => {
        const cards = byStudent.get(sid);
        return (
          <div key={sid} className="form-card">
            <h3>{data.students.find((s) => s.id === sid)?.name ?? 'Unknown'}</h3>
            {!cards ? (
              <p>No misses.</p>
            ) : (
              <ul>
                {[...cards.entries()].map(([grapheme, list]) => (
                  <li key={grapheme}>
                    <strong>{grapheme}</strong>
                    {list.length > 1 ? ` ×${list.length}` : ''}
                    {list.some((m) => m.reasonIds.length) &&
                      ` · ${reasonLabels(data, [...new Set(list.flatMap((m) => m.reasonIds))])}`}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      <button className="primary big" onClick={onClose}>
        Back to start
      </button>
    </section>
  );
}

function reasonLabels(data: AppData, ids: string[]): string {
  return ids.map((id) => data.missReasons.find((r) => r.id === id)?.label ?? 'removed reason').join('; ');
}
