import { useState } from 'react';
import { snapshotText, type Snapshot, type WeekPoint } from '../lib/progress';

const SERIES = [
  { key: 'reading' as const, label: 'Reading (visual drills)', color: '#257de0' },
  { key: 'spelling' as const, label: 'Spelling (auditory drills)', color: '#f47230' },
];

const short = (date: string) => {
  const [, m, d] = date.split('-').map(Number);
  return `${m}/${d}`;
};
const pct = (x: number | null) => (x === null ? '–' : `${Math.round(x * 100)}%`);

/** Weekly share right, 0–100%, one line per track. */
function AccuracyChart({ s }: { s: Snapshot }) {
  const weeks = [...new Set([...s.reading, ...s.spelling].map((p) => p.week))].sort();
  if (weeks.length === 0) return null;
  const W = 640;
  const H = 230;
  const pad = { l: 44, r: 116, t: 14, b: 30 }; // room on the right for the end labels
  const x = (i: number) => (weeks.length === 1 ? (pad.l + W - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (weeks.length - 1));
  const y = (a: number) => pad.t + (1 - a) * (H - pad.t - pad.b);
  const series = SERIES.map((se) => ({
    ...se,
    points: weeks
      .map((w, i) => ({ i, p: s[se.key].find((q) => q.week === w) }))
      .filter((d): d is { i: number; p: WeekPoint & { accuracy: number } } => d.p?.accuracy !== null && d.p?.accuracy !== undefined),
  })).filter((se) => se.points.length > 0);
  // Keep end labels apart when the two lines finish close together.
  const ends = series.map((se) => ({ key: se.key, y: y(se.points[se.points.length - 1].p.accuracy) }));
  if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 16) {
    const mid = (ends[0].y + ends[1].y) / 2;
    const up = ends[0].y <= ends[1].y ? 0 : 1;
    ends[up].y = mid - 9;
    ends[1 - up].y = mid + 9;
  }
  return (
    <figure className="snapshot-chart">
      <div className="chart-legend">
        {series.map((se) => (
          <span key={se.key}>
            <i style={{ background: se.color }} /> {se.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Share right each week, reading and spelling">
        {[0, 0.5, 1].map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="#e2e6ec" strokeWidth={1} />
            <text x={pad.l - 8} y={y(g) + 4} textAnchor="end" className="axis">
              {g * 100}%
            </text>
          </g>
        ))}
        {weeks.map((w, i) => (
          <text key={w} x={x(i)} y={H - 8} textAnchor="middle" className="axis">
            {short(w)}
          </text>
        ))}
        {series.map((se) => (
          <g key={se.key}>
            <polyline
              fill="none"
              stroke={se.color}
              strokeWidth={2}
              strokeLinejoin="round"
              points={se.points.map((d) => `${x(d.i)},${y(d.p.accuracy)}`).join(' ')}
            />
            {se.points.map((d) => (
              <g key={d.i}>
                <circle cx={x(d.i)} cy={y(d.p.accuracy)} r={5} fill={se.color} stroke="#ffffff" strokeWidth={2} />
                {/* A bigger, invisible target for the hover note. */}
                <circle cx={x(d.i)} cy={y(d.p.accuracy)} r={14} fill="transparent">
                  <title>
                    {se.label}, week of {short(d.p.week)}: {pct(d.p.accuracy)} right ({d.p.chances - d.p.misses} of {d.p.chances})
                  </title>
                </circle>
              </g>
            ))}
            <text
              x={x(se.points[se.points.length - 1].i) + 10}
              y={(ends.find((e) => e.key === se.key)?.y ?? 0) + 4}
              className="end-label"
            >
              {se.key === 'reading' ? 'Reading' : 'Spelling'} {pct(se.points[se.points.length - 1].p.accuracy)}
            </text>
          </g>
        ))}
      </svg>
      <details className="more">
        <summary>Show as a table</summary>
        <table className="word-table">
          <thead>
            <tr>
              <th>Week of</th>
              <th>Reading</th>
              <th>Spelling</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w}>
                <td>{short(w)}</td>
                <td>{pct(s.reading.find((p) => p.week === w)?.accuracy ?? null)}</td>
                <td>{pct(s.spelling.find((p) => p.week === w)?.accuracy ?? null)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export default function ProgressSnapshot({ s, onClose }: { s: Snapshot; onClose: () => void }) {
  const [message, setMessage] = useState('');
  const text = snapshotText(s);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Summary copied. Paste it into the progress report.');
    } catch {
      setMessage('This browser would not let me copy. Select the summary and copy it instead.');
    }
  };
  const print = () => {
    try {
      window.print();
    } catch {
      setMessage("This page can't print here. Use Copy summary instead.");
    }
  };
  return (
    <div className="plan-page" role="dialog" aria-label="Progress snapshot">
      <div className="form-actions no-print">
        <button className="primary" onClick={copy}>
          Copy summary
        </button>
        <button onClick={print}>Print</button>
        <button onClick={onClose}>Back to the report</button>
      </div>
      {message && <p className="notice no-print">{message}</p>}
      <div className="print-plan">
        <h2>{s.name}: progress snapshot</h2>
        <p className="hint">
          {s.from} to {s.to}
        </p>
        <div className="stat-row">
          <div className="stat">
            <span className="stat-num">{pct(s.readingOverall)}</span> reading right
          </div>
          <div className="stat">
            <span className="stat-num">{pct(s.spellingOverall)}</span> spelling right
          </div>
          <div className="stat">
            <span className="stat-num">{s.drills}</span> drills
          </div>
          <div className="stat">
            <span className="stat-num">{s.service.delivered}</span> service minutes
          </div>
        </div>
        <AccuracyChart s={s} />
        <h3>Summary for the progress report</h3>
        <p className="snapshot-text">{text}</p>
        <ul className="plan-list">
          <li>
            Reading pointer: {s.readingPointer ? `${s.readingPointer.position}. ${s.readingPointer.name}` : 'not set'}
          </li>
          <li>
            Spelling pointer: {s.spellingPointer ? `${s.spellingPointer.position}. ${s.spellingPointer.name}` : 'not set'}
          </li>
          {s.topMissed.length > 0 && <li>Most missed: {s.topMissed.map((m) => `${m.grapheme} (${m.count})`).join(', ')}</li>}
          {s.pa.length > 0 && (
            <li>
              Phonological awareness{s.paGoal ? ` (${s.paGoal})` : ''}: {s.pa.map((p) => `${p.date} ${p.value}`).join(', ')}
            </li>
          )}
          {(s.service.sessions > 0 || s.service.missedSessions > 0) && (
            <li>
              Service: {s.service.delivered} minutes given, {s.service.missed} missed ({s.service.missedSessions} sessions)
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
