import { useState } from 'react';
import { localDate } from '../lib/store';
import { DEFAULT_FAMILY_NOTE, isEmptySheet, takeHomeSheet, weekDates, type TakeHomeSheet } from '../lib/takeHome';
import type { PageProps } from '../settings/SettingsPage';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function prettyDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
}

function shiftWeek(iso: string, weeks: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + weeks * 7));
}

/** The card on the report page: who and which week, then open the sheets. */
export function TakeHomeCard({ data, update, studentIds }: PageProps & { studentIds: string[] }) {
  const [open, setOpen] = useState(false);
  const thisWeek = weekDates(localDate()).from;
  const withWords = studentIds.filter((id) => !isEmptySheet(takeHomeSheet(data, id, thisWeek))).length;
  return (
    <div className="form-card take-home-card">
      <div>
        <h3>Take-home sheets</h3>
        <p className="hint">
          A page for each family with the words and sentences from this week's lessons, and a row of days to color in as they
          practice.
          {studentIds.length > 0 && ` This week, ${withWords} of ${studentIds.length} ${studentIds.length === 1 ? 'student has' : 'students have'} words to send home.`}
        </p>
      </div>
      <button className="primary" disabled={studentIds.length === 0} onClick={() => setOpen(true)}>
        Make take-home sheets
      </button>
      {open && <TakeHomePage data={data} update={update} studentIds={studentIds} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Full-screen sheets, one page per student, ready to print. */
function TakeHomePage({
  data,
  update,
  studentIds,
  onClose,
}: PageProps & { studentIds: string[]; onClose: () => void }) {
  const [week, setWeek] = useState(() => weekDates(localDate()).from);
  const [showName, setShowName] = useState(true);
  const [message, setMessage] = useState('');
  const note = data.prefs.familyNote ?? DEFAULT_FAMILY_NOTE;
  const sheets = studentIds.map((id) => takeHomeSheet(data, id, week));
  const ready = sheets.filter((s) => !isEmptySheet(s));
  const empty = sheets.filter(isEmptySheet);

  const print = () => {
    try {
      window.print();
    } catch {
      setMessage("This page can't print here. Open the app in Safari or Chrome to print.");
    }
  };

  return (
    <div className="plan-page take-home-page" role="dialog" aria-label="Take-home sheets">
      <div className="take-home-tools no-print">
        <div className="week-step" role="group" aria-label="Week">
          <button aria-label="Week before" onClick={() => setWeek(shiftWeek(week, -1))}>
            ←
          </button>
          <span className="week-label">Week of {prettyDate(week)}</span>
          <button aria-label="Week after" onClick={() => setWeek(shiftWeek(week, 1))}>
            →
          </button>
        </div>
        <label className="check">
          <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />
          Print names
        </label>
        <button className="primary" disabled={ready.length === 0} onClick={print}>
          Print {ready.length === 1 ? '1 sheet' : `${ready.length} sheets`}
        </button>
        <button onClick={onClose}>Done</button>
      </div>
      {message && <p className="notice no-print">{message}</p>}
      <details className="more no-print family-note-edit">
        <summary>Change the note to families</summary>
        <label>
          Note at the top of each sheet
          <textarea
            rows={3}
            value={note}
            onChange={(e) => update((d) => ({ ...d, prefs: { ...d.prefs, familyNote: e.target.value } }))}
          />
        </label>
        {data.prefs.familyNote !== undefined && data.prefs.familyNote !== DEFAULT_FAMILY_NOTE && (
          <button className="quiet" onClick={() => update((d) => ({ ...d, prefs: { ...d.prefs, familyNote: undefined } }))}>
            Back to the starting note
          </button>
        )}
      </details>
      {empty.length > 0 && (
        <p className="hint no-print">
          No lessons this week for {empty.map((s) => s.studentName || 'one student').join(', ')}, so no sheet for{' '}
          {empty.length === 1 ? 'them' : 'those students'}.
        </p>
      )}
      {ready.length === 0 ? (
        <p className="empty no-print">No lessons were taught this week yet. Try the week before with ←.</p>
      ) : (
        <div className="print-plan take-home-sheets">
          {ready.map((s, i) => (
            <Sheet key={i} sheet={s} note={note} showName={showName} />
          ))}
        </div>
      )}
    </div>
  );
}

function Section({ title, icon, words, big = true }: { title: string; icon?: string; words: string[]; big?: boolean }) {
  if (words.length === 0) return null;
  return (
    <section className="th-section">
      <div className="th-section-head">
        <h3>
          {icon && <span className="th-icon" aria-hidden="true">{icon}</span>}
          {title}
        </h3>
        <div className="th-days" aria-label="Color a day each time you practice">
          {DAYS.map((d) => (
            <span key={d} className="th-day">
              {d}
            </span>
          ))}
        </div>
      </div>
      <ul className={big ? 'th-words' : 'th-sentences'}>
        {words.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </section>
  );
}

function Sheet({ sheet, note, showName }: { sheet: TakeHomeSheet; note: string; showName: boolean }) {
  return (
    <article className="th-sheet">
      <header className="th-head">
        <div>
          <h2>Words to practice</h2>
          <p className="th-week">Week of {prettyDate(sheet.weekOf)}</p>
        </div>
        <p className="th-name">
          Name: <span>{showName ? sheet.studentName : ''}</span>
        </p>
      </header>
      {note.trim() && <p className="th-note">{note}</p>}
      {sheet.newConcepts.length > 0 && (
        <p className="th-new">
          New this week: <strong>{sheet.newConcepts.join(', ')}</strong>
        </p>
      )}
      <Section title="Read these words" words={sheet.read} />
      <Section title="Heart words" icon="♥" words={sheet.heart} />
      <Section title="Spell these words" icon="✎" words={sheet.spell} />
      <Section title="Read these sentences" words={sheet.sentences} big={false} />
    </article>
  );
}
