import type { ScreenStyle } from '../lib/screens';

/**
 * What a student sees: one card, word or sentence; a passage, one line per row;
 * or a fluency grid, one row per line with words split by two spaces.
 */
export default function ScreenText({ text, style }: { text: string; style: ScreenStyle }) {
  if (style === 'passage') {
    return (
      <div className="student-passage">
        {text.split('\n').map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
    );
  }
  if (style === 'grid') {
    const rows = text.split('\n').map((r) => r.split(/\s{2,}/));
    return (
      <div className="student-grid" style={{ gridTemplateColumns: `repeat(${Math.max(...rows.map((r) => r.length))}, 1fr)` }}>
        {rows.flatMap((r, i) => r.map((w, j) => <span key={`${i}-${j}`}>{w}</span>))}
      </div>
    );
  }
  return <span className="student-text">{text}</span>;
}
