import { useMemo, useState } from 'react';
import { activeSkills, effectiveStudentSettings, isWordInPlay, sortedSkills } from '../lib/gating';
import { newId } from '../lib/store';
import type { SkillSettings, Word } from '../lib/types';
import { parseTags, suggestSkillIds } from '../lib/words';
import { useConfirm } from '../lib/confirm';
import ImportWords from './ImportWords';
import type { PageProps } from './SettingsPage';

export default function WordBank({ data, update }: PageProps) {
  const skills = sortedSkills(data.skills);
  const confirm = useConfirm();
  const skillName = (id: string) => skills.find((s) => s.id === id)?.name ?? '?';

  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const [chosenSkills, setChosenSkills] = useState<string[] | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const [filterSkill, setFilterSkill] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [filterFor, setFilterFor] = useState(''); // "g:<id>" or "s:<id>"
  const [sortBy, setSortBy] = useState<'word' | 'tag' | 'skill'>('word');

  const suggested = useMemo(() => suggestSkillIds(text, data.skills), [text, data.skills]);
  const formSkills = chosenSkills ?? suggested;

  const allTags = useMemo(() => [...new Set(data.words.flatMap((w) => w.tags))].sort(), [data.words]);

  const inPlayFor: Set<string> | null = useMemo(() => {
    if (!filterFor) return null;
    let settings: SkillSettings | undefined;
    if (filterFor.startsWith('g:')) settings = data.groups.find((g) => g.id === filterFor.slice(2))?.settings;
    else {
      const st = data.students.find((s) => s.id === filterFor.slice(2));
      if (st) settings = effectiveStudentSettings(data, st);
    }
    return settings ? new Set(activeSkills(data.skills, settings).map((s) => s.id)) : null;
  }, [filterFor, data]);

  const shown = data.words
    .filter((w) => !filterSkill || w.skillIds.includes(filterSkill))
    .filter((w) => !filterTag || w.tags.includes(filterTag))
    .filter((w) => !inPlayFor || isWordInPlay(w, inPlayFor))
    .sort((a, b) => {
      if (sortBy === 'tag') return (a.tags[0] ?? '~').localeCompare(b.tags[0] ?? '~') || a.text.localeCompare(b.text);
      if (sortBy === 'skill') return lastSkillPos(a) - lastSkillPos(b) || a.text.localeCompare(b.text);
      return a.text.localeCompare(b.text);
    });

  function lastSkillPos(w: Word) {
    return Math.max(0, ...w.skillIds.map((id) => skills.find((s) => s.id === id)?.position ?? 0));
  }

  const resetForm = () => {
    setText('');
    setTags('');
    setChosenSkills(null);
    setEditingId(null);
  };

  const saveWord = () => {
    const clean = text.trim().toLowerCase();
    if (!clean) return;
    const word: Word = { id: editingId ?? newId('w'), text: clean, tags: parseTags(tags), skillIds: formSkills };
    update((d) => ({
      ...d,
      words: editingId ? d.words.map((w) => (w.id === editingId ? word : w)) : [...d.words, word],
    }));
    resetForm();
  };

  const startEdit = (w: Word) => {
    setEditingId(w.id);
    setText(w.text);
    setTags(w.tags.join(', '));
    setChosenSkills(w.skillIds);
  };

  const toggleSkill = (id: string) => {
    const set = new Set(formSkills);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    setChosenSkills([...set]);
  };

  const removeWord = async (w: Word) => {
    if (!(await confirm(`Remove "${w.text}" from the word bank?`, 'Remove'))) return;
    update((d) => ({ ...d, words: d.words.filter((x) => x.id !== w.id) }));
  };

  return (
    <section>
      <h2>Word bank</h2>
      {importing ? (
        <ImportWords data={data} update={update} onClose={() => setImporting(false)} />
      ) : (
        <button className="primary" onClick={() => setImporting(true)}>
          Add words from a spreadsheet
        </button>
      )}
      <div className="form-card">
        <h3>{editingId ? 'Edit word' : 'Add a word'}</h3>
        <label>
          Word
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (!editingId) setChosenSkills(null);
            }}
            placeholder="e.g. ship"
          />
        </label>
        <label>
          Characteristics (separate with commas)
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. closed syllable, CVC" />
        </label>
        {allTags.length > 0 && (
          <div className="chip-row">
            {allTags.map((t) => (
              <button
                key={t}
                className="chip"
                onClick={() => setTags(parseTags(`${tags},${t}`).join(', '))}
                title="Add this characteristic"
              >
                + {t}
              </button>
            ))}
          </div>
        )}
        <p className="hint">
          Skills this word needs (I guessed from the spelling; tap to fix). The word only shows up for a student once
          every one of these is in play.
        </p>
        <div className="chip-row">
          {skills.map((s) => (
            <button
              key={s.id}
              className={formSkills.includes(s.id) ? 'chip on' : 'chip'}
              onClick={() => toggleSkill(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="form-actions">
          <button className="primary" onClick={saveWord}>
            {editingId ? 'Save word' : '+ Add word'}
          </button>
          {editingId && <button onClick={resetForm}>Cancel</button>}
        </div>
      </div>

      <div className="filters">
        <label>
          Uses skill
          <select value={filterSkill} onChange={(e) => setFilterSkill(e.target.value)}>
            <option value="">(any)</option>
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Characteristic
          <select value={filterTag} onChange={(e) => setFilterTag(e.target.value)}>
            <option value="">(any)</option>
            {allTags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Only words ready for
          <select value={filterFor} onChange={(e) => setFilterFor(e.target.value)}>
            <option value="">(anyone)</option>
            {data.groups.map((g) => (
              <option key={g.id} value={`g:${g.id}`}>
                {g.name} (group)
              </option>
            ))}
            {data.students.map((s) => (
              <option key={s.id} value={`s:${s.id}`}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
            <option value="word">Word (A–Z)</option>
            <option value="tag">Characteristic</option>
            <option value="skill">Scope &amp; sequence order</option>
          </select>
        </label>
      </div>

      <p className="hint">
        {shown.length} of {data.words.length} words
      </p>
      <table className="word-table">
        <thead>
          <tr>
            <th>Word</th>
            <th>Skills</th>
            <th>Characteristics</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {shown.map((w) => (
            <tr key={w.id}>
              <td className="word">{w.text}</td>
              <td>{w.skillIds.map(skillName).join(', ') || <em>none set</em>}</td>
              <td>{w.tags.join(', ')}</td>
              <td className="row-actions">
                <button onClick={() => startEdit(w)}>Edit</button>
                <button className="danger" onClick={() => removeWord(w)}>
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
