import { useMemo, useState } from 'react';
import { activeSkills, effectiveStudentSettings, sortedSkills } from '../lib/gating';
import { blockedWords, checkWord, parseSentenceLines, sentenceWords } from '../lib/sentences';
import type { Sentence, SkillSettings } from '../lib/types';
import { parseTags } from '../lib/words';
import { useConfirm } from '../lib/confirm';
import { makeSentences } from '../lib/makeSentences';
import type { PageProps } from './SettingsPage';

/**
 * Sentences for the reading part of a lesson. A sentence only comes up for a
 * group or student once every word in it is readable for them.
 */
export default function Sentences({ data, update }: PageProps) {
  const confirm = useConfirm();
  const skills = sortedSkills(data.skills);
  const [paste, setPaste] = useState('');
  const [note, setNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editTags, setEditTags] = useState('');
  const [filterFor, setFilterFor] = useState(''); // "g:<id>" or "s:<id>"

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

  const [made, setMade] = useState<string[] | null>(null);
  const [keep, setKeep] = useState<string[]>([]);
  const makeFor = () => {
    if (!inPlayFor) return;
    const list = makeSentences(data, inPlayFor, 10);
    setMade(list);
    setKeep(list);
  };

  const add = () => {
    const { added, duplicates } = parseSentenceLines(paste, data.sentences);
    if (added.length) update((d) => ({ ...d, sentences: [...d.sentences, ...added] }));
    setPaste('');
    setNote(
      `Added ${added.length} sentence${added.length === 1 ? '' : 's'}.` +
        (duplicates.length ? ` Skipped ${duplicates.length} already in the list.` : ''),
    );
  };

  const saveEdit = () => {
    const text = editText.trim().replace(/\s+/g, ' ');
    if (!text || !editingId) return;
    update((d) => ({
      ...d,
      sentences: d.sentences.map((s) => (s.id === editingId ? { ...s, text, tags: parseTags(editTags) } : s)),
    }));
    setEditingId(null);
  };

  const remove = async (s: Sentence) => {
    if (!(await confirm(`Remove "${s.text}"?`, 'Remove'))) return;
    update((d) => ({ ...d, sentences: d.sentences.filter((x) => x.id !== s.id) }));
  };

  // Highest skill a sentence needs, so the list runs in sequence order.
  const level = (text: string) =>
    Math.max(
      0,
      ...sentenceWords(text).flatMap((w) => {
        const c = checkWord(w, data.words, data.skills);
        return c.red ? [] : c.skillIds.map((id) => skills.find((s) => s.id === id)?.position ?? 0);
      }),
    );

  const shown = [...data.sentences].sort((a, b) => level(a.text) - level(b.text) || a.text.localeCompare(b.text));

  return (
    <section>
      <h2>Sentences</h2>
      <p className="hint">
        Sentences for the reading part of a lesson. A sentence comes up for a group or student once every word in it uses
        skills in play. Words tagged as red words always count as readable.
      </p>
      <div className="form-card">
        <h3>Add sentences</h3>
        <label>
          One sentence per line. To add characteristics, put them after a | at the end of the line.
          <textarea
            rows={5}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={'The fish is in the dish. | digraph\nSam had a red hat.'}
          />
        </label>
        <div className="form-actions">
          <button className="primary" disabled={!paste.trim()} onClick={add}>
            Add sentences
          </button>
          {note && <span className="hint">{note}</span>}
        </div>
      </div>
      <label>
        Who are these sentences for?
        <select value={filterFor} onChange={(e) => setFilterFor(e.target.value)}>
          <option value="">Everyone (don't check)</option>
          {data.groups.map((g) => (
            <option key={g.id} value={`g:${g.id}`}>
              {g.name}
            </option>
          ))}
          {data.students.map((s) => (
            <option key={s.id} value={`s:${s.id}`}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <div className="form-card">
        <h3>Make sentences</h3>
        <p className="hint">
          I'll make short sentences from patterns like "The big cat sat.", using only words
          they can read. Words in your bank tagged noun, adjective, verb, past verb, animal, place or name join in too.
        </p>
        <button className="primary" disabled={!inPlayFor} onClick={makeFor}>
          {inPlayFor ? 'Make 10 sentences' : 'Pick who above first'}
        </button>
        {made && (
          <>
            {made.length === 0 ? (
              <p className="empty">Not enough readable words yet to make sentences for them.</p>
            ) : (
              <div className="tick-grid">
                {made.map((t) => (
                  <label key={t} className={keep.includes(t) ? 'tick on' : 'tick'}>
                    <input
                      type="checkbox"
                      checked={keep.includes(t)}
                      onChange={() => setKeep(keep.includes(t) ? keep.filter((x) => x !== t) : [...keep, t])}
                    />
                    {t}
                  </label>
                ))}
              </div>
            )}
            <div className="form-actions">
              <button
                className="primary"
                disabled={keep.length === 0}
                onClick={() => {
                  const { added } = parseSentenceLines(keep.map((t) => `${t} | made`).join('\n'), data.sentences);
                  update((d) => ({ ...d, sentences: [...d.sentences, ...added] }));
                  setNote(`Added ${added.length} made sentence${added.length === 1 ? '' : 's'}.`);
                  setMade(null);
                }}
              >
                Add {keep.length} to the list
              </button>
              <button onClick={makeFor}>Make different ones</button>
              <button onClick={() => setMade(null)}>Cancel</button>
            </div>
          </>
        )}
      </div>
      <p className="hint">{data.sentences.length} sentences, easiest first.</p>
      <ul className="sentence-bank">
        {shown.map((s) => {
          const blocked = inPlayFor ? blockedWords(s.text, data, inPlayFor) : [];
          if (editingId === s.id) {
            return (
              <li key={s.id} className="form-card">
                <label>
                  Sentence
                  <input value={editText} onChange={(e) => setEditText(e.target.value)} />
                </label>
                <label>
                  Characteristics
                  <input value={editTags} onChange={(e) => setEditTags(e.target.value)} />
                </label>
                <div className="form-actions">
                  <button className="primary" onClick={saveEdit}>
                    Save
                  </button>
                  <button onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              </li>
            );
          }
          return (
            <li key={s.id} className="sentence-row">
              <span>
                {s.text}
                {s.tags.length > 0 && <span className="hint"> · {s.tags.join(', ')}</span>}
                {inPlayFor && (
                  <span className={blocked.length ? 'hint not-ready' : 'hint ready'}>
                    {blocked.length ? ` · not yet: ${blocked.join(', ')}` : ' · ready'}
                  </span>
                )}
              </span>
              <span className="row-actions">
                <button
                  onClick={() => {
                    setEditingId(s.id);
                    setEditText(s.text);
                    setEditTags(s.tags.join(', '));
                  }}
                >
                  Edit
                </button>
                <button onClick={() => remove(s)}>Remove</button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
