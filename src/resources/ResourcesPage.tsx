import { useState } from 'react';
import resources from '../materials/resources.json';

interface Kind {
  id: string;
  name: string;
  about: string;
  all: string;
}
interface SkillSet {
  num: number;
  skillId: string;
  label: string;
  files: Record<string, string>;
  all: string;
}

interface RedWords {
  about: string;
  grades: { grade: string; name: string; count: number; file: string }[];
  all: string;
}

const KINDS = resources.kinds as Kind[];
const RED = resources.redWords as RedWords;
const SKILLS = resources.skills as SkillSet[];
const TOTAL_SKILLS = 98;
/** The test copy keeps only each skill's one-PDF set and the all-of-one-kind PDFs. */
const LITE = import.meta.env.VITE_TEST_COPY === '1';

/** A file in the app's own folder, so it works on Pages and offline once opened. */
const href = (path: string) => `${import.meta.env.BASE_URL}${path}`;

function Download({ path, label, primary, name }: { path: string; label: string; primary?: boolean; name: string }) {
  return (
    <a className={primary ? 'download-link primary' : 'download-link'} href={href(path)} download={name} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

/** Printable materials: one at a time, all for one skill, or all of one kind. */
export default function ResourcesPage() {
  const [view, setView] = useState<'skill' | 'kind' | 'red'>('skill');
  const [num, setNum] = useState(SKILLS[0]?.num ?? 0);
  const skill = SKILLS.find((s) => s.num === num) ?? SKILLS[0];

  if (!skill) return <p className="empty">No printables yet.</p>;

  return (
    <div className="resources">
      <h2>Resources</h2>
      <p className="hint">
        Printables in Tatro Print, ready to print.{' '}
        {SKILLS.length >= TOTAL_SKILLS ? `All ${TOTAL_SKILLS} skills have them.` : `${SKILLS.length} of ${TOTAL_SKILLS} skills have them so far.`} A download
        of more than one comes as one PDF, so it's a single file to print.
      </p>
      <div className="chip-row" role="group" aria-label="Show">
        <button className={view === 'skill' ? 'chip big on' : 'chip big'} aria-pressed={view === 'skill'} onClick={() => setView('skill')}>
          By skill
        </button>
        <button className={view === 'kind' ? 'chip big on' : 'chip big'} aria-pressed={view === 'kind'} onClick={() => setView('kind')}>
          By kind
        </button>
        <button className={view === 'red' ? 'chip big on' : 'chip big'} aria-pressed={view === 'red'} onClick={() => setView('red')}>
          Red words
        </button>
      </div>

      {view === 'skill' ? (
        <>
          {SKILLS.length > 1 && (
            <label>
              Skill
              <select value={num} onChange={(e) => setNum(Number(e.target.value))}>
                {SKILLS.map((s) => (
                  <option key={s.num} value={s.num}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="form-card">
            <div className="resource-head">
              <h3>{skill.label}</h3>
              <Download path={skill.all} label={`Download all (${Object.keys(skill.files).length} in one PDF)`} primary name={`${skill.label} - All.pdf`} />
            </div>
            {LITE && <p className="hint">This test copy has each skill's full set as one PDF. Single printables come with the full site.</p>}
            <ul className="resource-list">
              {KINDS.filter((k) => !LITE && skill.files[k.id]).map((k) => (
                <li key={k.id}>
                  <span className="resource-text">
                    <span className="resource-name">{k.name}</span>
                    <span className="hint">{k.about}</span>
                  </span>
                  <Download path={skill.files[k.id]} label="Download" name={`${skill.label} - ${k.name}.pdf`} />
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : view === 'red' ? (
        <div className="form-card">
          <div className="resource-head">
            <h3>Red word cards</h3>
            <Download path={RED.all} label="All grades" primary name="Red Words - All Grades.pdf" />
          </div>
          <p className="hint">{RED.about}</p>
          <ul className="resource-list">
            {RED.grades.map((g) => (
              <li key={g.grade}>
                <span className="resource-text">
                  <span className="resource-name">{g.name}</span>
                  <span className="hint">{g.count} words.</span>
                </span>
                <Download path={g.file} label="Download" name={`Red Words - ${g.name}.pdf`} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="form-card">
          <ul className="resource-list">
            {KINDS.map((k) => {
              const skills = SKILLS.filter((s) => s.files[k.id]);
              return (
                <li key={k.id}>
                  <span className="resource-text">
                    <span className="resource-name">{k.name}</span>
                    <span className="hint">
                      {k.about} {skills.length} skill{skills.length === 1 ? '' : 's'}.
                    </span>
                  </span>
                  <Download path={k.all} label={`All ${k.name.toLowerCase()}`} name={`All - ${k.name}.pdf`} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
