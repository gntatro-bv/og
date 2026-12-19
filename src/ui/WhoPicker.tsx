import type { AppData } from '../lib/types';

/**
 * Pick a group or one student with big buttons, so it's one tap on an iPad.
 * Values are "g:<group id>" or "s:<student id>".
 */
export default function WhoPicker({
  data,
  value,
  onChange,
  label,
}: {
  data: Pick<AppData, 'groups' | 'students'>;
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  if (data.groups.length === 0 && data.students.length === 0) {
    return <p className="empty">No groups or students yet. Add them under Settings → Groups &amp; students.</p>;
  }
  const option = (v: string, name: string, sub?: string) => (
    <button
      key={v}
      type="button"
      role="radio"
      aria-checked={value === v}
      className={value === v ? 'who on' : 'who'}
      onClick={() => onChange(v)}
    >
      <span className="who-name">{name}</span>
      {sub && <span className="who-sub">{sub}</span>}
    </button>
  );
  return (
    <div className="who-picker" role="radiogroup" aria-label={label}>
      <p className="field-label">{label}</p>
      {data.groups.length > 0 && (
        <div className="who-grid">
          {data.groups.map((g) => option(`g:${g.id}`, g.name, `Group · ${g.studentIds.length} student${g.studentIds.length === 1 ? '' : 's'}`))}
        </div>
      )}
      {data.students.length > 0 && (
        <>
          {data.groups.length > 0 && <p className="who-divider">Or one student</p>}
          <div className="who-grid">{data.students.map((s) => option(`s:${s.id}`, s.name))}</div>
        </>
      )}
    </div>
  );
}
