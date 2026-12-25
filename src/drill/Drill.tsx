import { useEffect, useMemo, useState } from 'react';
import { useChoiceField, useScreens, useSendToScreens } from '../lib/useScreens';
import WhoPicker from '../ui/WhoPicker';
import { buildMisses, drillCards, startSession, summarizeMisses, type DrillCard, type DrillTarget } from '../lib/drill';
import { auditoryCount, buildAuditoryQueue, SOURCE_LABEL, type QueuedCard } from '../lib/auditory';
import type { AppData, DrillSession } from '../lib/types';
import type { ScreenStyle } from '../lib/screens';
import ScreenText from '../ui/ScreenText';

export type DrillKind = 'visual-drill' | 'auditory-drill';

const TITLE: Record<DrillKind, string> = { 'visual-drill': 'Visual drill', 'auditory-drill': 'Auditory drill' };

function cardsFor(data: AppData, kind: DrillKind, target: DrillTarget): DrillCard[] {
  return kind === 'auditory-drill' ? buildAuditoryQueue(data, target) : drillCards(data, target);
}

function shuffleOn(data: AppData, kind: DrillKind): boolean {
  return kind === 'auditory-drill' ? data.prefs.shuffleAuditoryDrill : data.prefs.shuffleVisualDrill;
}
import type { PageProps } from '../settings/SettingsPage';

/**
 * Visual or auditory drill. Pick a group or student, then flip through the
 * cards. Only misses are logged: tap "Missed" (or tap a card in the grid), tap
 * who missed it, tick why, save. The auditory drill shows the teacher the
 * spelling to say the sound for, picked by the priority queue.
 */
export default function Drill({
  data,
  update,
  kind = 'visual-drill',
  target: fixedTarget,
  lessonId,
  onDone,
}: PageProps & {
  kind?: DrillKind;
  /** Inside a lesson: the group or student is already chosen. */
  target?: DrillTarget;
  lessonId?: string;
  /** Inside a lesson: called with the session when the drill's summary is closed. */
  onDone?: (sessionId: string) => void;
}) {
  const [active, setActive] = useState<{ session: DrillSession; cards: DrillCard[] } | null>(null);
  const [finished, setFinished] = useState<DrillSession | null>(null);

  if (active) {
    return (
      <DrillRun
        kind={kind}
        data={data}
        update={update}
        session={active.session}
        cards={active.cards}
        onSkipCard={(cardId) => {
          // A skipped card wasn't given, so it leaves the session (and the mastery check).
          const session = { ...active.session, cardIds: active.session.cardIds.filter((id) => id !== cardId) };
          setActive({ session, cards: active.cards.filter((c) => c.card.id !== cardId) });
          update((d) => ({ ...d, sessions: d.sessions.map((s) => (s.id === session.id ? session : s)) }));
        }}
        onFinish={() => {
          setFinished(active.session);
          setActive(null);
        }}
      />
    );
  }

  return (
    <>
      {finished && (
        <Summary
          data={data}
          session={finished}
          closeLabel={onDone ? 'Back to the lesson' : 'Back to start'}
          onClose={() => {
            setFinished(null);
            onDone?.(finished.id);
          }}
        />
      )}
      {!finished && (
        <Setup
          kind={kind}
          data={data}
          update={update}
          fixedTarget={fixedTarget}
          onStart={(target) => {
            const started = startSession(data, target, {
              shuffle: shuffleOn(data, kind),
              component: kind,
              cards: cardsFor(data, kind, target),
            });
            if (lessonId) started.session.lessonId = lessonId;
            update((d) => ({ ...d, sessions: [...d.sessions, started.session] }));
            setActive(started);
          }}
        />
      )}
    </>
  );
}

function Setup({
  kind,
  data,
  update,
  onStart,
  fixedTarget,
}: PageProps & { kind: DrillKind; onStart: (t: DrillTarget) => void; fixedTarget?: DrillTarget }) {
  const initial = fixedTarget
    ? fixedTarget.kind === 'group'
      ? `g:${fixedTarget.groupId}`
      : `s:${fixedTarget.studentId}`
    : data.groups[0]
      ? `g:${data.groups[0].id}`
      : data.students[0]
        ? `s:${data.students[0].id}`
        : '';
  const [choice, setChoice] = useState(initial);
  const target: DrillTarget | null = choice.startsWith('g:')
    ? { kind: 'group', groupId: choice.slice(2) }
    : choice.startsWith('s:')
      ? { kind: 'student', studentId: choice.slice(2) }
      : null;
  const preview = target ? cardsFor(data, kind, target) : [];
  const prefKey = kind === 'auditory-drill' ? 'shuffleAuditoryDrill' : 'shuffleVisualDrill';

  return (
    <section className="drill-setup">
      {!fixedTarget && <h2 className="page-title">{TITLE[kind]}</h2>}
      {!fixedTarget && <WhoPicker data={data} value={choice} onChange={setChoice} label="Who is this drill for?" />}
      <label className="check">
        <input
          type="checkbox"
          checked={shuffleOn(data, kind)}
          onChange={(e) => update((d) => ({ ...d, prefs: { ...d.prefs, [prefKey]: e.target.checked } }))}
        />
        {kind === 'auditory-drill'
          ? 'Mix up the card order (off = priority order)'
          : 'Mix up the card order (off = scope and sequence order)'}
      </label>
      {kind === 'auditory-drill' && target ? (
        <>
          <p className="hint">
            {preview.length} of {auditoryCount(data, target)} cards, filled by priority (change the order and count in
            Settings):
          </p>
          <div className="queue">
            {(preview as QueuedCard[]).map((c) => (
              <span key={c.card.id} className={`queue-item src-${c.source}`} title={SOURCE_LABEL[c.source]}>
                <strong>{c.card.grapheme}</strong> <small>{SOURCE_LABEL[c.source]}</small>
              </span>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="hint">
            {preview.length} card{preview.length === 1 ? '' : 's'} in play
          </p>
          <div className="cards preview-cards">
            {preview.map((c) => (
              <span key={c.card.id} className={c.card.isVowel ? 'mini-card vowel' : 'mini-card'}>
                {c.card.grapheme}
              </span>
            ))}
          </div>
        </>
      )}
      {preview.length === 0 && (
        <p className="empty">No cards yet. Set a mastery pointer under Settings → Groups &amp; students.</p>
      )}
      <button className="primary big wide" disabled={!target || preview.length === 0} onClick={() => target && onStart(target)}>
        Start drill
      </button>
    </section>
  );
}

function DrillRun({
  kind,
  data,
  update,
  session,
  cards,
  onSkipCard,
  onFinish,
}: PageProps & {
  kind: DrillKind;
  session: DrillSession;
  cards: DrillCard[];
  onSkipCard: (cardId: string) => void;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [missCard, setMissCard] = useState<DrillCard | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [studentView, setStudentView] = useState(false);

  const current = cards[index];
  // Visual drill only: in the auditory drill students write the spelling, so the screens stay blank.
  const pool = useMemo(() => cards.map((c) => c.card.grapheme), [cards]);
  // The auditory drill only goes to the screens in choose mode: students hear the sound and pick the spelling.
  const choosing = (useScreens()?.setup.choices ?? 0) >= 2;
  useSendToScreens(
    kind === 'visual-drill' || choosing ? current?.card.grapheme : null,
    current?.card.isVowel ? 'vowel' : 'card',
    pool,
  );
  const sessionMisses = data.misses.filter((m) => m.sessionId === session.id);

  // On a laptop: → or space for next, ← for back, M for missed.
  useEffect(() => {
    if (missCard || studentView || showGrid) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        if (index < cards.length - 1) setIndex(index + 1);
        else onFinish();
      } else if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      else if ((e.key === 'm' || e.key === 'M') && current) setMissCard(current);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [missCard, studentView, showGrid, index, cards.length, current, onFinish]);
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
        <span className="drill-count">
          <strong>
            Card {index + 1} of {cards.length}
          </strong>{' '}
          · {sessionMisses.length} miss{sessionMisses.length === 1 ? '' : 'es'}
        </span>
        <span className="keys-hint hint">Keys: → next · ← back · M missed</span>
        <button className="quiet" onClick={undoLast} disabled={sessionMisses.length === 0}>
          Undo last miss
        </button>
        <button className="quiet" onClick={() => setShowGrid((v) => !v)}>
          {showGrid ? 'Back to one card' : 'Show all cards'}
        </button>
        <button className="quiet" onClick={() => setStudentView(true)}>
          Student view
        </button>
        <button
          className="quiet"
          disabled={!current || showGrid}
          onClick={() => {
            if (!current) return;
            onSkipCard(current.card.id);
            // Skipping the last card ends the drill; otherwise the next card slides into place.
            if (index >= cards.length - 1) onFinish();
          }}
        >
          Skip card
        </button>
        <button className="primary" onClick={onFinish}>
          Finish
        </button>
      </div>

      {!showGrid && current && (
        <>
          {kind === 'auditory-drill' && (
            <p className="say-hint">
              Say the sound{current.skill.name !== current.card.grapheme ? ` (${current.skill.name})` : ''}. Students
              write or say the spelling:
            </p>
          )}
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

      {studentView && current && (
        <StudentView
          text={current.card.grapheme}
          vowel={current.card.isVowel}
          pool={pool}
          sendToScreens={false}
          onBack={() => setIndex((i) => Math.max(0, i - 1))}
          onNext={() => setIndex((i) => Math.min(cards.length - 1, i + 1))}
          onClose={() => setStudentView(false)}
        />
      )}

      {missCard && (
        <MissPanel
          kind={kind}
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
  kind,
  data,
  session,
  card,
  onCancel,
  onSave,
}: {
  kind: DrillKind;
  data: AppData;
  session: DrillSession;
  card: DrillCard;
  onCancel: () => void;
  onSave: (studentIds: string[], reasonIds: string[]) => void;
}) {
  const single = session.studentIds.length === 1;
  const [who, setWho] = useState<string[]>(single ? [...session.studentIds] : []);
  const [why, setWhy] = useState<string[]>([]);
  const reasons = data.missReasons.filter((r) => r.active && r.components.includes(kind));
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

function Summary({
  data,
  session,
  onClose,
  closeLabel = 'Back to start',
}: {
  data: AppData;
  session: DrillSession;
  onClose: () => void;
  closeLabel?: string;
}) {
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
        {closeLabel}
      </button>
    </section>
  );
}

function reasonLabels(data: AppData, ids: string[]): string {
  return ids.map((id) => data.missReasons.find((r) => r.id === id)?.label ?? 'removed reason').join('; ');
}

/**
 * Just the card, filling the screen, for students to look at (or for mirroring
 * the screen to a TV). Tap the right side for the next card, the left side to
 * go back; arrow keys work too. Esc or the corner button closes it.
 */
export function StudentView({
  text,
  vowel,
  pool,
  style: forcedStyle,
  sendToScreens = true,
  onBack,
  onNext,
  onClose,
}: {
  text: string;
  vowel?: boolean;
  /** Others to choose from in choose mode (cards or words in play). */
  pool?: string[];
  /** Passage or fluency grid; otherwise picked from the text. */
  style?: ScreenStyle;
  /** Off when the page around it already sends to the student screens. */
  sendToScreens?: boolean;
  onBack: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const style: ScreenStyle = forcedStyle ?? (vowel ? 'vowel' : text.length <= 3 ? 'card' : text.includes(' ') ? 'sentence' : 'word');
  useSendToScreens(sendToScreens ? text : null, style, pool);
  const screens = useScreens();
  const choices = useChoiceField(text, pool);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [text]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') onNext();
      else if (e.key === 'ArrowLeft') onBack();
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack, onNext, onClose]);

  return (
    <div
      className={vowel && !choices ? 'student-view vowel' : 'student-view'}
      role="dialog"
      aria-label="Student view"
      onClick={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        if (e.clientX - r.left > r.width / 2) onNext();
        else onBack();
      }}
    >
      {choices ? (
        <div className={`choice-field n${choices.length}`} onClick={(e) => e.stopPropagation()}>
          {choices.map((c) => (
            <button
              key={c}
              className={picked === c ? (c === text ? 'choice right' : 'choice wrong') : 'choice'}
              onClick={() => setPicked(c)}
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <ScreenText text={text} style={style} />
      )}
      <div className="student-tools" onClick={(e) => e.stopPropagation()}>
        {pool && screens && (
          <span className="choice-size" role="group" aria-label="Choices to show">
            {([0, 2, 3, 4] as const).map((n) => (
              <button
                key={n}
                className={(screens.setup.choices ?? 0) === n ? 'chip on' : 'chip'}
                aria-pressed={(screens.setup.choices ?? 0) === n}
                onClick={() => screens.change({ choices: n })}
              >
                {n === 0 ? 'Show it' : `Pick from ${n}`}
              </button>
            ))}
          </span>
        )}
        <button className="chip" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
