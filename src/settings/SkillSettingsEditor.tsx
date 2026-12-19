import { activeSkills, cardsForSkills, skillsThroughPointer, sortedSkills } from '../lib/gating';
import type { Skill, SkillSettings } from '../lib/types';

/** Mastery pointer + "all through pointer" or "only ticked skills". Used for groups and students. */
export default function SkillSettingsEditor({
  skills,
  value,
  onChange,
}: {
  skills: Skill[];
  value: SkillSettings;
  onChange: (next: SkillSettings) => void;
}) {
  const ordered = sortedSkills(skills);
  const upTo = skillsThroughPointer(skills, value.pointerSkillId);
  const active = activeSkills(skills, value);
  const cardCount = cardsForSkills(active).length;
  const ticked = new Set(value.tickedSkillIds);

  const toggle = (id: string) => {
    const next = new Set(ticked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({ ...value, tickedSkillIds: [...next] });
  };

  return (
    <div className="skill-settings">
      <label>
        Mastery pointer
        <select
          value={value.pointerSkillId ?? ''}
          onChange={(e) => onChange({ ...value, pointerSkillId: e.target.value || null })}
        >
          <option value="">(nothing taught yet)</option>
          {ordered.map((s) => (
            <option key={s.id} value={s.id}>
              {s.position}. {s.name}
            </option>
          ))}
        </select>
      </label>
      <div className="mode">
        <label className="check">
          <input
            type="radio"
            checked={value.mode === 'through-pointer'}
            onChange={() => onChange({ ...value, mode: 'through-pointer' })}
          />
          Everything from skill 1 through the pointer
        </label>
        <label className="check">
          <input
            type="radio"
            checked={value.mode === 'ticked'}
            onChange={() =>
              onChange({
                ...value,
                mode: 'ticked',
                // First time switching: start with everything ticked so he only has to untick.
                tickedSkillIds: value.tickedSkillIds.length ? value.tickedSkillIds : upTo.map((s) => s.id),
              })
            }
          />
          Only the skills I tick
        </label>
      </div>
      {value.mode === 'ticked' && (
        <div className="tick-grid">
          {upTo.length === 0 && <p className="hint">Set a pointer first.</p>}
          {upTo.map((s) => (
            <label key={s.id} className={ticked.has(s.id) ? 'tick on' : 'tick'}>
              <input type="checkbox" checked={ticked.has(s.id)} onChange={() => toggle(s.id)} />
              {s.name}
            </label>
          ))}
          {upTo.length > 0 && (
            <div className="form-actions">
              <button onClick={() => onChange({ ...value, tickedSkillIds: upTo.map((s) => s.id) })}>Tick all</button>
              <button onClick={() => onChange({ ...value, tickedSkillIds: [] })}>Untick all</button>
            </div>
          )}
        </div>
      )}
      <p className="hint">
        In play: {active.length} skill{active.length === 1 ? '' : 's'}, {cardCount} card{cardCount === 1 ? '' : 's'}.
      </p>
    </div>
  );
}
