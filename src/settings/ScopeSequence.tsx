import { useState } from 'react';
import { sortedSkills } from '../lib/gating';
import { newId } from '../lib/store';
import { sampleSkills, withSequence } from '../lib/seed';
import { useConfirm } from '../lib/confirm';
import type { Card, Skill, SkillCategory } from '../lib/types';
import type { PageProps } from './SettingsPage';

const CATEGORIES: SkillCategory[] = [
  'letter sounds',
  'consonant',
  'short vowel',
  'digraph',
  'blend',
  'long vowel',
  'vowel team',
  'r-controlled',
  'suffix',
  'syllable type',
  'welded sound',
  'spelling rule',
  'other',
];

const VOWEL_CATEGORIES: SkillCategory[] = ['short vowel', 'long vowel', 'vowel team', 'r-controlled'];

/** "sh, ch" -> cards. Split patterns are written like a_e. */
function parseCards(input: string, isVowel: boolean, existing: Card[] = []): Card[] {
  const graphemes = [...new Set(input.split(',').map((g) => g.trim()).filter(Boolean))];
  return graphemes.map((g) => existing.find((c) => c.grapheme === g) ?? { id: newId('card'), grapheme: g, isVowel });
}

/** Renumber positions 1..n in the current order. */
function renumber(skills: Skill[]): Skill[] {
  return skills.map((s, i) => ({ ...s, position: i + 1 }));
}

export default function ScopeSequence({ data, update }: PageProps) {
  const skills = sortedSkills(data.skills);
  const [editing, setEditing] = useState<string | null>(null);
  const confirm = useConfirm();

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= skills.length) return;
    const next = [...skills];
    [next[index], next[target]] = [next[target], next[index]];
    update((d) => ({ ...d, skills: renumber(next) }));
  };

  const remove = async (skill: Skill) => {
    const usedBy = data.words.filter((w) => w.skillIds.includes(skill.id)).length;
    const pointerUsers =
      data.groups.filter((g) => g.settings.pointerSkillId === skill.id).length +
      data.students.filter((s) => s.settings.pointerSkillId === skill.id).length;
    const warn = [
      `Remove "${skill.name}" from the scope and sequence?`,
      usedBy ? `${usedBy} word(s) in the word bank use it.` : '',
      pointerUsers ? `${pointerUsers} group(s)/student(s) have their pointer on it and will need a new one.` : '',
      'Past miss data is kept.',
    ]
      .filter(Boolean)
      .join('\n');
    if (!(await confirm(warn, 'Remove'))) return;
    update((d) => {
      const clearPointer = <T extends { settings: { pointerSkillId: string | null; tickedSkillIds: string[] } }>(x: T): T => ({
        ...x,
        settings: {
          ...x.settings,
          pointerSkillId: x.settings.pointerSkillId === skill.id ? null : x.settings.pointerSkillId,
          tickedSkillIds: x.settings.tickedSkillIds.filter((id) => id !== skill.id),
        },
      });
      return {
        ...d,
        skills: renumber(sortedSkills(d.skills).filter((s) => s.id !== skill.id)),
        words: d.words.map((w) => ({ ...w, skillIds: w.skillIds.filter((id) => id !== skill.id) })),
        groups: d.groups.map(clearPointer),
        students: d.students.map(clearPointer),
      };
    });
  };

  const save = (skill: Skill) => {
    update((d) => {
      const exists = d.skills.some((s) => s.id === skill.id);
      const list = exists ? d.skills.map((s) => (s.id === skill.id ? skill : s)) : [...d.skills, skill];
      return { ...d, skills: renumber(sortedSkills(list)) };
    });
    setEditing(null);
  };

  return (
    <section>
      <h2>Scope &amp; sequence</h2>
      <p className="hint">
        Skills run top to bottom. Each skill has one or more cards (what shows in the visual drill). Write split
        patterns like <code>a_e</code>. Set each group's or student's mastery pointer under Groups &amp; students.
      </p>
      <ol className="skill-list">
        {skills.map((skill, i) =>
          editing === skill.id ? (
            <li key={skill.id}>
              <SkillForm skill={skill} onSave={save} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={skill.id} className="skill-row">
              <span className="pos">{skill.position}</span>
              <span className="skill-name">{skill.name}</span>
              <span className="tag">{skill.category}</span>
              <span className="cards">
                {skill.cards.map((c) => (
                  <span key={c.id} className={c.isVowel ? 'mini-card vowel' : 'mini-card'}>
                    {c.grapheme}
                  </span>
                ))}
              </span>
              <span className="row-actions">
                <button aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                  ↑
                </button>
                <button aria-label="Move down" onClick={() => move(i, 1)} disabled={i === skills.length - 1}>
                  ↓
                </button>
                <button onClick={() => setEditing(skill.id)}>Edit</button>
                <button className="danger" onClick={() => remove(skill)}>
                  Remove
                </button>
              </span>
            </li>
          ),
        )}
      </ol>
      {editing === 'new' ? (
        <SkillForm
          skill={{ id: newId('sk'), position: skills.length + 1, name: '', category: 'consonant', cards: [] }}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <button className="primary" onClick={() => setEditing('new')}>
          + Add skill at the end
        </button>
      )}
      <div className="form-card">
        <h3>Start over with your 95% sequence</h3>
        <p className="hint">
          Replaces the list above with the 98 skills from your 95% Scope and Sequence PDF (Colleen Zink's version,
          updated 4-22-26), numbered like your Drive folders. Words keep their characteristics but get their skills guessed again. Any pointer on a
          skill that isn't in the new list is cleared.
        </p>
        <button
          onClick={async () => {
            if (await confirm('Replace the whole scope and sequence with the 95% sequence?', 'Replace'))
              update((d) => withSequence(d, sampleSkills()));
          }}
        >
          Load the 95% sequence
        </button>
      </div>
    </section>
  );
}

function SkillForm({ skill, onSave, onCancel }: { skill: Skill; onSave: (s: Skill) => void; onCancel: () => void }) {
  const [name, setName] = useState(skill.name);
  const [category, setCategory] = useState<SkillCategory>(skill.category);
  const [cards, setCards] = useState(skill.cards.map((c) => c.grapheme).join(', '));
  const [isVowel, setIsVowel] = useState(skill.cards.some((c) => c.isVowel) || VOWEL_CATEGORIES.includes(skill.category));

  const submit = () => {
    if (!name.trim()) return;
    const parsed = parseCards(cards || name, isVowel, skill.cards).map((c) => ({ ...c, isVowel }));
    onSave({ ...skill, name: name.trim(), category, cards: parsed });
  };

  return (
    <div className="form-card">
      <label>
        Skill name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. sh" autoFocus />
      </label>
      <label>
        Type
        <select
          value={category}
          onChange={(e) => {
            const c = e.target.value as SkillCategory;
            setCategory(c);
            setIsVowel(VOWEL_CATEGORIES.includes(c));
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Cards (separate with commas)
        <input value={cards} onChange={(e) => setCards(e.target.value)} placeholder="e.g. ff, ll, ss" />
      </label>
      <label className="check">
        <input type="checkbox" checked={isVowel} onChange={(e) => setIsVowel(e.target.checked)} /> These are vowel
        cards
      </label>
      <div className="form-actions">
        <button className="primary" onClick={submit}>
          Save
        </button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
