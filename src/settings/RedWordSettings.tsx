import { useState } from 'react';
import { useConfirm } from '../lib/confirm';
import { KNOWN_AFTER, parseRedWords, setRedOrder, START_COUNT } from '../lib/redWords';
import type { RedWord } from '../lib/types';
import { defaultRedWords, HFW_LIST } from '../lib/hfw';
import type { PageProps } from './SettingsPage';
import { sortedSkills } from '../lib/gating';

/** Group the order into its lists, keeping each word's place in the whole order. */
function byList(words: RedWord[]): { list: string; items: { word: RedWord; n: number }[] }[] {
  const groups: { list: string; items: { word: RedWord; n: number }[] }[] = [];
  words.forEach((word, i) => {
    const list = word.list ?? '';
    const last = groups[groups.length - 1];
    if (last && last.list === list) last.items.push({ word, n: i + 1 });
    else groups.push({ list, items: [{ word, n: i + 1 }] });
  });
  return groups;
}

function LoadOrder({ onUse, replacing }: { onUse: (text: string) => void; replacing: boolean }) {
  const [text, setText] = useState('');
  const preview = parseRedWords(text);
  const lists = [...new Set(preview.map((w) => w.list).filter(Boolean))];
  return (
    <div className="red-load">
      <label>
        Paste your red word order
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'List 1: the, a, is, said\nList 2: was, of, to\n\nor one word a line, or rows copied from a spreadsheet'}
        />
      </label>
      <div className="form-actions">
        <label className="file-button">
          Choose a .csv or .txt file
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setText(await f.text());
              e.target.value = '';
            }}
          />
        </label>
      </div>
      {preview.length > 0 && (
        <div className="red-preview" aria-live="polite">
          <p>
            <strong>
              {preview.length} word{preview.length === 1 ? '' : 's'}
            </strong>
            {lists.length > 0 && ` in ${lists.length} list${lists.length === 1 ? '' : 's'}`}, in this order:
          </p>
          <p className="red-preview-words">
            {preview.slice(0, 30).map((w) => w.text).join(' · ')}
            {preview.length > 30 ? ` … and ${preview.length - 30} more` : ''}
          </p>
          <button className="primary" onClick={() => onUse(text)}>
            {replacing ? 'Replace my red word order' : 'Use this order'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function RedWordSettings({ data, update }: PageProps) {
  const confirm = useConfirm();
  const [adding, setAdding] = useState('');
  const [editing, setEditing] = useState<RedWord | null>(null);
  const skills = sortedSkills(data.skills);
  const skillLabel = (id: string | null | undefined) => {
    const s = id ? skills.find((k) => k.id === id) : undefined;
    return s ? `until ${s.position}. ${s.name}` : 'always red';
  };
  const taughtLabel = (id: string | null | undefined) => {
    const s = id ? skills.find((k) => k.id === id) : undefined;
    return s ? `taught at ${s.position}` : 'not lined up';
  };
  const setSkill = (r: RedWord, skillId: string | null) =>
    update((d) => ({ ...d, redWords: d.redWords.map((x) => (x.id === r.id ? { ...x, skillId } : x)) }));
  const setIntro = (r: RedWord, introSkillId: string | null) =>
    update((d) => ({ ...d, redWords: d.redWords.map((x) => (x.id === r.id ? { ...x, introSkillId } : x)) }));
  const [message, setMessage] = useState('');
  const order = data.redWords;

  const use = async (text: string) => {
    const words = parseRedWords(text);
    if (!words.length) return;
    if (order.length && !(await confirm(`Replace your ${order.length} red words with these ${words.length}? Pointers on words that are kept stay where they are.`, 'Replace')))
      return;
    update((d) => setRedOrder(d, words));
    setMessage(`${words.length} red words loaded. They're in the word bank too, tagged red word.`);
  };
  const add = () => {
    const words = parseRedWords(adding);
    if (!words.length) return;
    const last = order[order.length - 1]?.list;
    update((d) => setRedOrder(d, [...d.redWords, ...words.map((w) => ({ ...w, list: w.list ?? last }))]));
    setAdding('');
  };
  const remove = (r: RedWord) => update((d) => setRedOrder(d, d.redWords.filter((x) => x.id !== r.id)));
  const move = (i: number, by: number) =>
    update((d) => {
      const next = [...d.redWords];
      const j = i + by;
      if (j < 0 || j >= next.length) return d;
      [next[i], next[j]] = [next[j], next[i]];
      return { ...d, redWords: next };
    });

  return (
    <section>
      <h2>Red words</h2>
      <p className="hint">
        Your order for red (heart) words, apart from the phonics skills. Each group or student has a red word pointer
        (Groups &amp; students), and lessons pick red words up to it, words not yet known first. A red word is known once
        it's read right {KNOWN_AFTER} lessons in a row. The report shows where each student is.
      </p>

      {order.length === 0 ? (
        <div className="form-card">
          <h3>Load your red word order</h3>
          <p className="hint">
            Until you do, lessons pick any words tagged red word in the word bank. With no pointer set, the first{' '}
            {START_COUNT} words are in play.
          </p>
          <LoadOrder onUse={use} replacing={false} />
          <button onClick={() => update((d) => setRedOrder(d, defaultRedWords()))}>Use my HFW list ({HFW_LIST.length} words)</button>
        </div>
      ) : (
        <>
          <p className="hint">
            "Taught at 1" is when the word is taught as a red word, lined up with your K to 3 scope and sequences. Sentences,
            phrases and passages use only red words taught by then. "Until 43. ay" means it's red until skill 43 is in play
            for the group, then it comes up in phonics instead. "Always red" words never become decodable. Tap to change.
          </p>
          <div className="form-card">
            <div className="red-order-head">
              <h3>
                Your order · {order.length} word{order.length === 1 ? '' : 's'}
              </h3>
            </div>
            {byList(order).map((g, gi) => (
              <div key={gi} className="red-list">
                {g.list && <p className="red-list-name">{g.list}</p>}
                <ol className="red-order">
                  {g.items.map(({ word, n }) => (
                    <li key={word.id}>
                      <span className="red-n">{n}</span>
                      <span className="red-text">{word.text}</span>
                      <button
                        className="red-skill"
                        aria-label={`When ${word.text} stops being a red word`}
                        onClick={() => setEditing(word)}
                      >
                        {taughtLabel(word.introSkillId)} · {skillLabel(word.skillId)}
                      </button>
                      <span className="red-row-tools">
                        <button className="quiet" aria-label={`Move ${word.text} up`} disabled={n === 1} onClick={() => move(n - 1, -1)}>
                          ↑
                        </button>
                        <button
                          className="quiet"
                          aria-label={`Move ${word.text} down`}
                          disabled={n === order.length}
                          onClick={() => move(n - 1, 1)}
                        >
                          ↓
                        </button>
                        <button className="quiet" aria-label={`Remove ${word.text}`} onClick={() => remove(word)}>
                          ✕
                        </button>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            <div className="red-add">
              <label>
                Add to the end
                <input
                  value={adding}
                  onChange={(e) => setAdding(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && add()}
                  placeholder="one or more words, split by commas"
                />
              </label>
              <button onClick={add} disabled={!adding.trim()}>
                Add
              </button>
            </div>
          </div>
          <details className="more form-card">
            <summary>Replace the whole order</summary>
            <LoadOrder onUse={use} replacing />
            <p className="hint">Or go back to your HFW Scope &amp; Sequence ({HFW_LIST.length} words, K to 3rd grade).</p>
            <button
              onClick={async () => {
                if (!(await confirm(`Go back to your HFW list of ${HFW_LIST.length} words? Changes you made to the order are replaced.`, 'Use the HFW list')))
                  return;
                update((d) => setRedOrder(d, defaultRedWords()));
                setMessage(`Your HFW list is back: ${HFW_LIST.length} words.`);
              }}
            >
              Use my HFW list
            </button>
          </details>
        </>
      )}
      {editing && (
        <div className="overlay" role="dialog" aria-label={`When ${editing.text} stops being a red word`}>
          <div className="panel">
            <h3>
              When is <span className="panel-card">{editing.text}</span> taught?
            </h3>
            <p className="hint">
              Sentences and passages can use it from the skill it's taught at. It stays a red word for a group until the
              skill that makes it decodable is in play. After that it comes up in phonics instead.
            </p>
            <label>
              Taught as a red word at
              <select
                value={editing.introSkillId ?? ''}
                onChange={(e) => {
                  const v = e.target.value || null;
                  setIntro(editing, v);
                  setEditing({ ...editing, introSkillId: v });
                }}
              >
                <option value="">Not lined up with a skill</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.position}. {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Decodable at
              <select
                value={editing.skillId ?? ''}
                onChange={(e) => {
                  const v = e.target.value || null;
                  setSkill(editing, v);
                  setEditing({ ...editing, skillId: v });
                }}
              >
                <option value="">Always a red word</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.position}. {s.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-actions">
              <button className="primary big" onClick={() => setEditing(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {message && <p className="notice">{message}</p>}
    </section>
  );
}
