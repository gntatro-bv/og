import { useState } from 'react';
import { COMPONENT_LABEL } from '../lib/lesson';
import {
  byPart,
  byReason,
  bySpelling,
  byStudent,
  filterMisses,
  missesCsv,
  practiceLists,
  practiceText,
  sessionCount,
  summaryText,
  type CountRow,
} from '../lib/report';
import { activeSkills } from '../lib/gating';
import { targetSettings, type DrillTarget } from '../lib/drill';
import { movePointer, pointerAdvice, READY_ACCURACY, READY_DRILLS, skillChecks } from '../lib/mastery';
import { localDate } from '../lib/store';
import { DEFAULT_MINUTES, logMissed, MISSED_REASONS, serviceCsv, serviceTotals } from '../lib/service';
import type { AppData } from '../lib/types';
import { progressSnapshot } from '../lib/progress';
import ProgressSnapshot from './ProgressSnapshot';
import { TakeHomeCard } from './TakeHome';
import RedWordCard from './RedWordCard';
import FluencyCard from './FluencyCard';
import { paScoresCsv } from '../lib/paGoals';
import { LESSON_COMPONENTS, type LessonComponent } from '../lib/types';
import type { PageProps } from '../settings/SettingsPage';

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDate(d);
}

export default function ReportPage({ data, update }: Pick<PageProps, 'data'> & { update?: PageProps['update'] }) {
  const first = data.groups[0] ? `g:${data.groups[0].id}` : data.students[0] ? `s:${data.students[0].id}` : '';
  const [who, setWho] = useState(first);
  const [from, setFrom] = useState(daysAgo(13));
  const [to, setTo] = useState(localDate());
  const [part, setPart] = useState<LessonComponent | 'all'>('all');
  const [message, setMessage] = useState('');
  const [snapshotOf, setSnapshotOf] = useState<string | null>(null);

  const studentIds = who.startsWith('g:')
    ? (data.groups.find((g) => g.id === who.slice(2))?.studentIds ?? [])
    : who.startsWith('s:')
      ? [who.slice(2)]
      : [];
  const filter = { studentIds, from, to, components: part === 'all' ? ('all' as const) : [part] };
  const misses = filterMisses(data, filter);
  const sessions = sessionCount(data, filter);
  const target: DrillTarget | null = who.startsWith('g:')
    ? { kind: 'group', groupId: who.slice(2) }
    : who.startsWith('s:')
      ? { kind: 'student', studentId: who.slice(2) }
      : null;
  const settings = target ? targetSettings(data, target) : null;
  const inPlay = new Set(settings ? activeSkills(data.skills, settings).map((s) => s.id) : []);
  const practice = practiceLists(data, misses, inPlay);
  const readingAdvice = target ? pointerAdvice(data, target, from, to, 'reading') : null;
  const spellingAdvice = target ? pointerAdvice(data, target, from, to, 'spelling') : null;
  const reading = target ? skillChecks(data, target, from, to, 'reading').reverse() : [];
  const spelling = target ? skillChecks(data, target, from, to, 'spelling') : [];
  // A student who follows their group's pointer is moved on with the group, not here.
  const ownPointer =
    target?.kind === 'group' ||
    (target?.kind === 'student' &&
      (() => {
        const st = data.students.find((x) => x.id === target.studentId);
        return !!st && (st.useOwnSettings || !data.groups.some((g) => g.studentIds.includes(st.id)));
      })());
  const pct = (x: number | null) => (x === null ? '–' : `${Math.round(x * 100)}%`);
  const paScores = data.paScores
    .filter((p) => studentIds.includes(p.studentId) && p.date >= from && p.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date));

  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(ok);
    } catch {
      setMessage('This browser would not let me copy.');
    }
  };

  return (
    <section>
      <h2 className="page-title">Report</h2>
      {snapshotOf && (() => {
        const snap = progressSnapshot(data, snapshotOf, from, to);
        return snap ? <ProgressSnapshot s={snap} onClose={() => setSnapshotOf(null)} /> : null;
      })()}
      <div className="filters">
        <label>
          Who
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            {data.groups.length > 0 && (
              <optgroup label="Groups (everyone in it)">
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
        <label>
          From
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label>
          Part
          <select value={part} onChange={(e) => setPart(e.target.value as LessonComponent | 'all')}>
            <option value="all">All parts</option>
            {LESSON_COMPONENTS.map((c) => (
              <option key={c} value={c}>
                {COMPONENT_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="chip-row">
        <button className="chip" onClick={() => setFrom(daysAgo(6))}>Last 7 days</button>
        <button className="chip" onClick={() => setFrom(daysAgo(13))}>Last 2 weeks</button>
        <button className="chip" onClick={() => setFrom(daysAgo(29))}>Last 30 days</button>
      </div>

      {studentIds.length > 0 && (
        <div className="chip-row snapshot-row">
          <span className="hint">Progress snapshot for an IEP report:</span>
          {studentIds.map((id) => (
            <button key={id} className="chip" onClick={() => setSnapshotOf(id)}>
              {data.students.find((s) => s.id === id)?.name ?? 'Removed student'}
            </button>
          ))}
        </div>
      )}

      <div className="stat-row">
        <div className="stat">
          <span className="stat-num">{sessions}</span> drills or lesson parts
        </div>
        <div className="stat">
          <span className="stat-num">{misses.length}</span> misses logged
        </div>
      </div>

      {misses.length === 0 ? (
        <p className="empty">No misses logged for these dates yet. Misses show up here as you log them in drills and lessons.</p>
      ) : (
        <div className="report-grid">
          <Bars title="Most missed spellings" rows={bySpelling(data, misses).slice(0, 15)} />
          <Bars title="Why" rows={byReason(data, misses)} />
          <Bars title="In which part" rows={byPart(misses)} />
          {studentIds.length > 1 && <Bars title="By student" rows={byStudent(data, misses)} />}
        </div>
      )}

      {(reading.some((c) => c.drills > 0) || spelling.some((c) => c.drills > 0)) && (
        <div className="form-card">
          <h3>Mastery check</h3>
          {[readingAdvice, spellingAdvice].map((advice) =>
            !advice || advice.check.drills === 0 ? null : advice.ready && advice.next ? (
              <div key={advice.track} className="notice ready-box">
                <p>
                  <strong>
                    Ready for {advice.track} skill {advice.next.position}: {advice.next.name}?
                  </strong>{' '}
                  They got {pct(advice.check.accuracy)} of {advice.current.name} right over {advice.check.drills}{' '}
                  {advice.track === 'reading' ? 'visual' : 'auditory'} drills.
                </p>
                {ownPointer && update ? (
                  <button
                    className="primary"
                    onClick={() => target && update((d) => movePointer(d, target, advice.next!.id, advice.track))}
                  >
                    Move the {advice.track} pointer to {advice.next.name}
                  </button>
                ) : (
                  <p className="hint">This student follows their group's pointers. Move them from the group.</p>
                )}
              </div>
            ) : (
              <p key={advice.track} className="hint">
                {advice.track === 'reading' ? 'Reading' : 'Spelling'} pointer, {advice.current.name}: {advice.check.drills}{' '}
                {advice.track === 'reading' ? 'visual' : 'auditory'} drill{advice.check.drills === 1 ? '' : 's'},{' '}
                {pct(advice.check.accuracy)} right. Ready after {READY_DRILLS} drills at {Math.round(READY_ACCURACY * 100)}% or better.
              </p>
            ),
          )}
          <table className="word-table">
            <thead>
              <tr>
                <th>Skill</th>
                <th>Reading</th>
                <th>Spelling</th>
              </tr>
            </thead>
            <tbody>
              {reading.slice(0, 8).map((c) => {
                const sp = spelling.find((x) => x.skill.id === c.skill.id);
                const low = (x: number | null | undefined) => x !== null && x !== undefined && x < 0.8;
                return (
                  <tr key={c.skill.id}>
                    <td>
                      {c.skill.position}. {c.skill.name}
                    </td>
                    <td className={low(c.accuracy) ? 'low' : ''}>{pct(c.accuracy)}</td>
                    <td className={low(sp?.accuracy) ? 'low' : ''}>{pct(sp?.accuracy ?? null)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="hint">
            Share right in these dates: reading from visual drills, spelling from auditory drills. The newest 8 reading skills
            in play; under 80% is marked.
          </p>
        </div>
      )}

      {practice.length > 0 && (
        <div className="form-card">
          <h3>Practice words for the most-missed skills</h3>
          <p className="hint">Words from your bank that use the missed skill and only skills in play here.</p>
          {practice.map((l) => (
            <div key={l.skillId} className="practice-row">
              <strong>
                {l.label} · {l.misses} miss{l.misses === 1 ? '' : 'es'}
              </strong>
              <p>{l.words.length ? l.words.map((w) => w.text).join(', ') : 'No words in your bank for this skill yet.'}</p>
            </div>
          ))}
          <button onClick={() => copy(practiceText(practice), 'Practice word lists copied.')}>Copy practice word lists</button>
        </div>
      )}

      {target && <RedWordCard data={data} update={update} target={target} studentIds={studentIds} ownPointer={ownPointer} />}

      <FluencyCard data={data} studentIds={studentIds} copy={copy} />

      <ServiceCard data={data} update={update} studentIds={studentIds} from={from} to={to} copy={copy} />

      {update && <TakeHomeCard data={data} update={update} studentIds={studentIds} />}

      {paScores.length > 0 && (
        <div className="form-card">
          <h3>Phonological awareness scores</h3>
          <table className="word-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Goal</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {paScores.map((p) => (
                <tr key={p.id}>
                  <td>{p.date}</td>
                  <td>{data.students.find((s) => s.id === p.studentId)?.name ?? 'Removed student'}</td>
                  <td>{p.goalLabel}</td>
                  <td>
                    {p.value}
                    {p.total !== undefined ? `% (${p.correct}/${p.total})` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button onClick={() => copy(paScoresCsv(data, paScores), 'PA scores copied, ready to enter in the student app.')}>
            Copy PA scores
          </button>
        </div>
      )}

      <div className="form-actions">
        <button onClick={() => copy(summaryText(data, filter), 'Summary copied. Paste it into your notes.')}>
          Copy a short summary
        </button>
        <button onClick={() => copy(missesCsv(data, misses), 'Every miss copied as CSV. Paste it into a spreadsheet.')}>
          Copy every miss for a spreadsheet
        </button>
      </div>
      {message && <p className="notice">{message}</p>}
    </section>
  );
}

function ServiceCard({
  data,
  update,
  studentIds,
  from,
  to,
  copy,
}: {
  data: AppData;
  update?: PageProps['update'];
  studentIds: string[];
  from: string;
  to: string;
  copy: (text: string, ok: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(localDate());
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [reason, setReason] = useState(MISSED_REASONS[0]);
  const [note, setNote] = useState('');
  const [who, setWho] = useState<string[]>(studentIds);
  const entries = data.serviceLog.filter((e) => studentIds.includes(e.studentId) && e.date >= from && e.date <= to);
  const totals = serviceTotals(entries, studentIds);
  const name = (id: string) => data.students.find((s) => s.id === id)?.name ?? 'Removed student';
  const missed = entries.filter((e) => e.status === 'missed').sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="form-card">
      <h3>Service minutes</h3>
      {entries.length === 0 ? (
        <p className="hint">Nothing logged for these dates yet. Lessons ask for minutes and who was there when you finish them.</p>
      ) : (
        <>
          <table className="word-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Minutes given</th>
                <th>Missed</th>
              </tr>
            </thead>
            <tbody>
              {totals.map((t) => (
                <tr key={t.studentId}>
                  <td>{name(t.studentId)}</td>
                  <td>
                    {t.delivered} ({t.sessions} session{t.sessions === 1 ? '' : 's'})
                  </td>
                  <td className={t.missedSessions ? 'low' : ''}>
                    {t.missed} ({t.missedSessions})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {missed.length > 0 && (
            <ul className="plan-list">
              {missed.slice(0, 8).map((e) => (
                <li key={e.id}>
                  {e.date} · {name(e.studentId)} · {e.minutes} min · {e.reason}
                  {e.note ? ` (${e.note})` : ''}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div className="form-actions">
        {entries.length > 0 && (
          <button onClick={() => copy(serviceCsv(data, entries), 'Service log copied for a spreadsheet.')}>Copy service log</button>
        )}
        {update && !adding && (
          <button
            onClick={() => {
              setWho(studentIds);
              setAdding(true);
            }}
          >
            Log a missed session
          </button>
        )}
      </div>
      {adding && update && (
        <div className="form-card">
          <div className="filters">
            <label>
              Date
              <input type="date" value={date} onChange={(e) => setDate(e.target.value || localDate())} />
            </label>
            <label>
              Minutes missed
              <input
                type="number"
                min={1}
                max={240}
                inputMode="numeric"
                value={minutes}
                onChange={(e) => setMinutes(Math.max(1, Math.min(240, parseInt(e.target.value, 10) || 1)))}
              />
            </label>
            <label>
              Why
              <select value={reason} onChange={(e) => setReason(e.target.value)}>
                {MISSED_REASONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="field-label">Who missed it?</p>
          <div className="chip-row">
            {studentIds.map((id) => (
              <button
                key={id}
                className={who.includes(id) ? 'chip on' : 'chip'}
                aria-pressed={who.includes(id)}
                onClick={() => setWho(who.includes(id) ? who.filter((x) => x !== id) : [...who, id])}
              >
                {name(id)}
              </button>
            ))}
          </div>
          <label>
            Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="form-actions">
            <button
              className="primary"
              disabled={who.length === 0}
              onClick={() => {
                update((d) => logMissed(d, date, who, minutes, reason, note));
                setAdding(false);
                setNote('');
              }}
            >
              Save missed session
            </button>
            <button onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: CountRow[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="form-card">
      <h3>{title}</h3>
      {rows.map((r) => (
        <div key={r.key} className="bar-row">
          <span className="bar-label">{r.label}</span>
          <span className="bar-track">
            <span className="bar" style={{ width: `${(r.count / max) * 100}%` }} />
          </span>
          <span className="bar-count">{r.count}</span>
        </div>
      ))}
    </div>
  );
}
