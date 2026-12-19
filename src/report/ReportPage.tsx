import { useMemo, useState } from 'react';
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
import { localDate } from '../lib/store';
import { paScoresCsv } from '../lib/paGoals';
import { LESSON_COMPONENTS, type LessonComponent } from '../lib/types';
import type { PageProps } from '../settings/SettingsPage';

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDate(d);
}

export default function ReportPage({ data }: Pick<PageProps, 'data'>) {
  const first = data.groups[0] ? `g:${data.groups[0].id}` : data.students[0] ? `s:${data.students[0].id}` : '';
  const [who, setWho] = useState(first);
  const [from, setFrom] = useState(daysAgo(13));
  const [to, setTo] = useState(localDate());
  const [part, setPart] = useState<LessonComponent | 'all'>('all');
  const [message, setMessage] = useState('');

  const studentIds = who.startsWith('g:')
    ? (data.groups.find((g) => g.id === who.slice(2))?.studentIds ?? [])
    : who.startsWith('s:')
      ? [who.slice(2)]
      : [];
  const filter = { studentIds, from, to, components: part === 'all' ? ('all' as const) : [part] };
  const misses = useMemo(() => filterMisses(data, filter), [data, who, from, to, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const sessions = sessionCount(data, filter);
  const target: DrillTarget | null = who.startsWith('g:')
    ? { kind: 'group', groupId: who.slice(2) }
    : who.startsWith('s:')
      ? { kind: 'student', studentId: who.slice(2) }
      : null;
  const settings = target ? targetSettings(data, target) : null;
  const inPlay = new Set(settings ? activeSkills(data.skills, settings).map((s) => s.id) : []);
  const practice = practiceLists(data, misses, inPlay);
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
