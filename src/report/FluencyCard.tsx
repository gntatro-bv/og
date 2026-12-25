import { fluencyHistory, fluencyText, type FluencyPoint } from '../lib/fluency';
import type { AppData } from '../lib/types';

const short = (date: string) => {
  const [, m, d] = date.split('-').map(Number);
  return `${m}/${d}`;
};

/** Words correct per minute over time, for one student. */
function Chart({ name, points }: { name: string; points: FluencyPoint[] }) {
  const W = 640;
  const H = 200;
  const pad = { l: 40, r: 56, t: 14, b: 30 };
  const top = Math.max(10, Math.ceil(Math.max(...points.map((p) => p.wcpm)) / 10) * 10);
  const x = (i: number) => (points.length === 1 ? (pad.l + W - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (points.length - 1));
  const y = (v: number) => pad.t + (1 - v / top) * (H - pad.t - pad.b);
  const last = points[points.length - 1];
  // Label every date when there are few, otherwise about six.
  const every = Math.max(1, Math.ceil(points.length / 6));
  return (
    <figure className="snapshot-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}: words correct per minute on each drill`}>
        {[0, top / 2, top].map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="#e2e6ec" strokeWidth={1} />
            <text x={pad.l - 8} y={y(g) + 4} textAnchor="end" className="axis">
              {g}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          i % every === 0 || i === points.length - 1 ? (
            <text key={`d${i}`} x={x(i)} y={H - 8} textAnchor="middle" className="axis">
              {short(p.date)}
            </text>
          ) : null,
        )}
        <polyline
          fill="none"
          stroke="#257de0"
          strokeWidth={2}
          strokeLinejoin="round"
          points={points.map((p, i) => `${x(i)},${y(p.wcpm)}`).join(' ')}
        />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.wcpm)} r={5} fill="#257de0" stroke="#ffffff" strokeWidth={2} />
            <circle cx={x(i)} cy={y(p.wcpm)} r={14} fill="transparent">
              <title>
                {short(p.date)}: {p.wcpm} correct ({p.read} read, {p.errors} error{p.errors === 1 ? '' : 's'})
              </title>
            </circle>
          </g>
        ))}
        <text x={x(points.length - 1) + 10} y={y(last.wcpm) + 4} className="axis end-label">
          {last.wcpm}
        </text>
      </svg>
    </figure>
  );
}

export default function FluencyCard({
  data,
  studentIds,
  copy,
}: {
  data: AppData;
  studentIds: string[];
  copy: (text: string, done: string) => void;
}) {
  const rows = studentIds
    .map((id) => ({ id, name: data.students.find((s) => s.id === id)?.name ?? 'Unknown', points: fluencyHistory(data, id) }))
    .filter((r) => r.points.length > 0);
  if (rows.length === 0) return null;
  return (
    <div className="form-card">
      <h3>Fluency: words correct per minute</h3>
      <p className="hint">From the one-minute drills saved in lessons. Hover a dot for the date and errors.</p>
      {rows.map((r) => {
        const first = r.points[0];
        const last = r.points[r.points.length - 1];
        const change = last.wcpm - first.wcpm;
        return (
          <div key={r.id} className="fluency-student">
            <h4>
              {r.name}: {last.wcpm} on {short(last.date)}
              {r.points.length > 1 && ` (${change >= 0 ? 'up' : 'down'} ${Math.abs(change)} since ${short(first.date)})`}
            </h4>
            <Chart name={r.name} points={r.points} />
            <details>
              <summary>Show the numbers</summary>
              <table className="word-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Correct</th>
                    <th>Read</th>
                    <th>Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {r.points.map((p, i) => (
                    <tr key={i}>
                      <td>{p.date}</td>
                      <td>{p.wcpm}</td>
                      <td>{p.read}</td>
                      <td>{p.errors}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
        );
      })}
      <button onClick={() => copy(rows.map((r) => fluencyText(r.name, r.points)).join('\n\n'), 'Fluency numbers copied.')}>Copy the numbers</button>
    </div>
  );
}
