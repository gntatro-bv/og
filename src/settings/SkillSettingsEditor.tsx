import { activeSkills, cardsForSkills, skillsThroughPointer, sortedSkills } from '../lib/gating';
import type { RedWord, Skill, SkillSettings } from '../lib/types';
import { START_COUNT } from '../lib/redWords';
import { DEFAULT_AUDITORY_COUNT } from '../lib/auditory';

const SAME = '__same';

/** Mastery pointers (reading, and spelling if it differs) + "all through pointer" or "only ticked skills". Used for groups and students. */
export default function SkillSettingsEditor({
  skills,
  redWords = [],
  value,
  onChange,
}: {
  skills: Skill[];
  /** The red word order, for the red word pointer. */
  redWords?: RedWord[];
  value: SkillSettings;
  onChange: (next: SkillSettings) => void;
}) {
  const ordered = sortedSkills(skills);
  const upTo = skillsThroughPointer(skills, value.pointerSkillId);
  const active = activeSkills(skills, value);
  const cardCount = cardsForSkills(active).length;
  const ticked = new Set(value.tickedSkillIds);

  const vowelCards = active.flatMap((s) => s.cards).filter((c) => c.isVowel);
  const priorityVowels = new Set(value.priorityVowelCardIds ?? []);
  const toggleVowel = (id: string) => {
    const next = new Set(priorityVowels);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({ ...value, priorityVowelCardIds: [...next] });
  };

  const toggle = (id: string) => {
    const next = new Set(ticked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({ ...value, tickedSkillIds: [...next] });
  };

  return (
    <div className="skill-settings">
      <label>
        Reading pointer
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
      <label>
        Spelling pointer
        <select
          value={value.spellingPointerSkillId === undefined ? SAME : (value.spellingPointerSkillId ?? '')}
          onChange={(e) => {
            const v = e.target.value;
            if (v === SAME) {
              const { spellingPointerSkillId: _drop, ...rest } = value;
              void _drop;
              onChange(rest);
            } else onChange({ ...value, spellingPointerSkillId: v || null });
          }}
        >
          <option value={SAME}>Same as reading</option>
          <option value="">(nothing taught yet)</option>
          {ordered.map((s) => (
            <option key={s.id} value={s.id}>
              {s.position}. {s.name}
            </option>
          ))}
        </select>
      </label>
      <p className="hint">
        Reading drives the visual drill and the reading parts. Spelling drives the auditory drill, spelling and dictation.
      </p>
      {redWords.length > 0 && (
        <label>
          Red word pointer
          <select
            value={value.redPointerId && redWords.some((r) => r.id === value.redPointerId) ? value.redPointerId : ''}
            onChange={(e) => {
              const v = e.target.value;
              if (v) onChange({ ...value, redPointerId: v });
              else {
                const { redPointerId: _drop, ...rest } = value;
                void _drop;
                onChange(rest);
              }
            }}
          >
            <option value="">The first {Math.min(START_COUNT, redWords.length)} words</option>
            {redWords.map((r, i) => (
              <option key={r.id} value={r.id}>
                {i + 1}. {r.text}
                {r.list ? ` (${r.list})` : ''}
              </option>
            ))}
          </select>
        </label>
      )}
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
      <AuditoryCountField value={value.auditoryCount} onChange={(auditoryCount) => onChange({ ...value, auditoryCount })} />
      <div className="mode">
        <p className="label">Handwriting</p>
        <label className="check">
          <input
            type="radio"
            checked={(value.handwritingMode ?? 'letter-of-day') === 'letter-of-day'}
            onChange={() => onChange({ ...value, handwritingMode: 'letter-of-day' })}
          />
          Letter of the day
        </label>
        <label className="check">
          <input
            type="radio"
            checked={value.handwritingMode === 'alphabet'}
            onChange={() => onChange({ ...value, handwritingMode: 'alphabet' })}
          />
          Whole alphabet in order (letters mastered)
        </label>
      </div>
      {vowelCards.length > 0 && (
        <>
          <p className="label">Vowels to put first in the auditory drill</p>
          <div className="tick-grid">
            {vowelCards.map((c) => (
              <label key={c.id} className={priorityVowels.has(c.id) ? 'tick on' : 'tick'}>
                <input type="checkbox" checked={priorityVowels.has(c.id)} onChange={() => toggleVowel(c.id)} />
                {c.grapheme}
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Cards per auditory drill. Blank means the default. */
export function AuditoryCountField({ value, onChange }: { value?: number; onChange: (n: number | undefined) => void }) {
  return (
    <label className="inline-number">
      Auditory drill: cards each day
      <input
        type="number"
        min={1}
        max={60}
        inputMode="numeric"
        value={value ?? ''}
        placeholder={String(DEFAULT_AUDITORY_COUNT)}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          onChange(Number.isFinite(n) && n > 0 ? Math.min(n, 60) : undefined);
        }}
      />
    </label>
  );
}
