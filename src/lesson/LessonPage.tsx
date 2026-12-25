import { Fragment, useEffect, useMemo, useState } from 'react';
import Drill, { StudentView } from '../drill/Drill';
import { type DrillTarget } from '../lib/drill';
import { sortedSkills } from '../lib/gating';
import {
  buildLesson,
  COMPONENT_LABEL,
  DEFAULT_COUNTS,
  defaultNewSkill,
  lessonTarget,
  pickNewWords,
  skillName,
  SPELLING_PARTS,
  spellingNewSkill,
  WORD_PARTS,
} from '../lib/lesson';
import { localDate, newId } from '../lib/store';
import { LESSON_COMPONENTS, type AppData, type Lesson, type LessonComponent, type LessonPart, type MissRecord } from '../lib/types';
import { segmentWord, type Segment } from '../lib/words';
import { sentenceTokens } from '../lib/sentences';
import { lessonPlan, planText } from '../lib/lessonPlan';
import { useScreens, useSendToScreens } from '../lib/useScreens';
import { dividerPicture, lessonSchedule, partStep } from '../lib/pictures';
import { TOKEN_TOTALS, type ScheduleItem, type TokenBoard } from '../lib/screens';
import { loadParaView, saveParaView, scriptFor } from '../lib/scripts';
import { DividerPage, TokenStrip } from '../screens/StudentScreen';
import TilesBoard from '../screens/TilesBoard';
import { makeTiles } from '../lib/tiles';
import { logLessonService, MISSED_REASONS, suggestedMinutes } from '../lib/service';
import { letterOfTheDay } from '../lib/handwriting';
import { percentScore } from '../lib/paGoals';
import WhoPicker from '../ui/WhoPicker';
import { useConfirm } from '../lib/confirm';
import { targetSettings } from '../lib/drill';
import type { PageProps } from '../settings/SettingsPage';

/** Parts that have their own screen today; the rest get a notes box for now. */
const BUILT: LessonComponent[] = [
  'phonological-awareness',
  'handwriting',
  'visual-drill',
  'auditory-drill',
  'new-concept',
  'game',
  'reading',
  ...WORD_PARTS,
];

export default function LessonPage({ data, update }: PageProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const confirm = useConfirm();
  const lesson = data.lessons.find((l) => l.id === openId);

  if (lesson) return <LessonRun data={data} update={update} lesson={lesson} onClose={() => setOpenId(null)} />;

  const recent = [...data.lessons].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
  return (
    <>
      <LessonSetup
        data={data}
        onMake={(l) => {
          update((d) => ({ ...d, lessons: [...d.lessons, l] }));
          setOpenId(l.id);
        }}
      />
      {recent.length > 0 && (
        <section>
          <h2 className="section-title">Recent lessons</h2>
          <ul className="list-card">
            {recent.map((l) => {
              const done = l.parts.filter((p) => p.done).length;
              return (
                <li key={l.id} className="list-row">
                  <span className="list-main">
                    <strong>{whoName(data, l)}</strong>
                    <span className="hint">
                      {l.date} · {skillName(data, l.newSkillId)}
                    </span>
                  </span>
                  <span className="mini-progress" aria-label={`${done} of ${l.parts.length} parts done`}>
                    <span style={{ width: `${(done / Math.max(1, l.parts.length)) * 100}%` }} />
                  </span>
                  <button onClick={() => setOpenId(l.id)}>{done === l.parts.length ? 'Open' : 'Continue'}</button>
                  <button
                    className="quiet"
                    aria-label={`Remove the lesson for ${whoName(data, l)} on ${l.date}`}
                    onClick={async () => {
                      if (await confirm('Remove this lesson? Misses logged in it stay in the report.', 'Remove'))
                        update((d) => ({ ...d, lessons: d.lessons.filter((x) => x.id !== l.id) }));
                    }}
                  >
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function whoName(data: AppData, l: Lesson): string {
  if (l.groupId) return data.groups.find((g) => g.id === l.groupId)?.name ?? 'Removed group';
  return data.students.find((s) => s.id === l.studentIds[0])?.name ?? 'Removed student';
}

function LessonSetup({ data, onMake }: { data: AppData; onMake: (l: Lesson) => void }) {
  const firstChoice = data.groups[0] ? `g:${data.groups[0].id}` : data.students[0] ? `s:${data.students[0].id}` : '';
  const [choice, setChoice] = useState(firstChoice);
  const target = useMemo<DrillTarget | null>(
    () =>
      choice.startsWith('g:')
        ? { kind: 'group', groupId: choice.slice(2) }
        : choice.startsWith('s:')
          ? { kind: 'student', studentId: choice.slice(2) }
          : null,
    [choice],
  );
  const [date, setDate] = useState(localDate());
  const [newSkill, setNewSkill] = useState<string | null>(target ? defaultNewSkill(data, target) : null);
  const [parts, setParts] = useState<LessonComponent[]>([...LESSON_COMPONENTS]);
  const [counts, setCounts] = useState(DEFAULT_COUNTS);

  const spellingNew = target ? spellingNewSkill(data, target, newSkill) : null;
  const newWordCount = useMemo(
    () => (target ? pickNewWords(data, target, newSkill, 999).length : 0),
    [data, target, newSkill],
  );

  const toggle = (c: LessonComponent) => setParts((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));
  const countField = (key: keyof typeof counts, label: string) => (
    <label className="inline-number">
      {label}
      <input
        type="number"
        min={0}
        max={40}
        inputMode="numeric"
        value={counts[key]}
        onChange={(e) => setCounts({ ...counts, [key]: Math.max(0, Math.min(40, parseInt(e.target.value, 10) || 0)) })}
      />
    </label>
  );

  const pick = (v: string) => {
    setChoice(v);
    const t: DrillTarget = v.startsWith('g:') ? { kind: 'group', groupId: v.slice(2) } : { kind: 'student', studentId: v.slice(2) };
    setNewSkill(defaultNewSkill(data, t));
  };

  return (
    <section>
      <h2 className="page-title">New lesson</h2>
      <div className="form-card">
        <WhoPicker data={data} value={choice} onChange={pick} label="Who is this lesson for?" />
        <label>
          New concept
          <select value={newSkill ?? ''} onChange={(e) => setNewSkill(e.target.value || null)}>
            <option value="">(none today)</option>
            {sortedSkills(data.skills).map((s) => (
              <option key={s.id} value={s.id}>
                {s.position}. {s.name}
              </option>
            ))}
          </select>
        </label>
        <p className="hint">
          {newSkill
            ? `${newWordCount} word${newWordCount === 1 ? '' : 's'} in your bank use this skill and are ready for them.`
            : 'No new concept: new words and new spelling will be empty.'}
          {spellingNew && spellingNew !== newSkill && ` Spelling is behind, so spelling and dictation use ${skillName(data, spellingNew)}.`}
        </p>
        <details className="more">
          <summary>
            Date, parts and word counts
            <span className="hint">
              {' '}
              · {date === localDate() ? 'today' : date} · {parts.length} of {LESSON_COMPONENTS.length} parts
            </span>
          </summary>
          <label>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value || localDate())} />
          </label>
          <p className="field-label">Parts of the lesson</p>
          <div className="tick-grid">
            {LESSON_COMPONENTS.map((c) => (
              <label key={c} className={parts.includes(c) ? 'tick on' : 'tick'}>
                <input type="checkbox" checked={parts.includes(c)} onChange={() => toggle(c)} />
                {COMPONENT_LABEL[c]}
              </label>
            ))}
          </div>
          <p className="field-label">How many</p>
          <div className="count-row">
            {countField('review', 'Review words')}
            {countField('fresh', 'New words')}
            {countField('red', 'Red words')}
            {countField('dictation', 'Dictation words')}
            {countField('blending', 'Blending items')}
            {countField('game', 'Game words')}
            {countField('sentences', 'Reading sentences')}
          </div>
        </details>
        <button
          className="primary big wide"
          disabled={!target || parts.length === 0}
          onClick={() => target && onMake(buildLesson(data, target, { parts, newSkillId: newSkill, counts, date }))}
        >
          Start the lesson
        </button>
      </div>
    </section>
  );
}

function LessonRun({
  data,
  update,
  lesson,
  onClose,
}: PageProps & {
  lesson: Lesson;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(() => Math.max(0, lesson.parts.findIndex((p) => !p.done)));
  const [showPlan, setShowPlan] = useState(false);
  const [service, setService] = useState<null | 'finish' | 'edit'>(null);
  const logged = data.serviceLog.some((e) => e.lessonId === lesson.id);
  const part = lesson.parts[index];
  const target = lessonTarget(lesson);
  const [showDivider, setShowDivider] = useState(false);
  const [para, setParaState] = useState(loadParaView);
  const [showTokens, setShowTokens] = useState(false);
  const tokens = lesson.tokens;
  const reward = tokens?.rewardId ? data.pictures.find((p) => p.id === tokens.rewardId) : undefined;
  const board: TokenBoard | null =
    tokens?.on ? { total: tokens.total, filled: tokens.filled, reward: reward?.dataUrl, rewardName: reward?.name } : null;
  const saveTokens = (change: Partial<NonNullable<Lesson['tokens']>>) =>
    update((d) => ({
      ...d,
      prefs: {
        ...d.prefs,
        ...(change.total !== undefined ? { tokenTotal: change.total } : {}),
        ...(change.rewardId !== undefined ? { tokenRewardId: change.rewardId } : {}),
      },
      lessons: d.lessons.map((l) =>
        l.id === lesson.id
          ? {
              ...l,
              tokens: {
                on: false,
                total: d.prefs.tokenTotal ?? 5,
                filled: 0,
                rewardId: d.prefs.tokenRewardId,
                ...l.tokens,
                ...change,
              },
            }
          : l,
      ),
    }));
  const setPara = (on: boolean) => {
    saveParaView(on);
    setParaState(on);
  };
  const screens = useScreens();
  const screensOn = screens?.status === 'open';
  const sendDivider = screens?.divider;
  const partTitle = COMPONENT_LABEL[part.component];
  const step = partStep(lesson, index);
  const picture = dividerPicture(data, part)?.dataUrl;
  const dividersOn = data.prefs.dividers !== false;
  const schedule = data.prefs.schedule !== false ? lessonSchedule(lesson, index) : undefined;
  const scheduleKey = JSON.stringify(schedule ?? null);
  // A new part puts its divider page on the student screens.
  useEffect(() => {
    if (screensOn && dividersOn && sendDivider)
      sendDivider({ title: partTitle, step, picture, schedule: (JSON.parse(scheduleKey) as ScheduleItem[] | null) ?? undefined });
  }, [screensOn, dividersOn, sendDivider, partTitle, step, picture, scheduleKey]);
  const boardKey = JSON.stringify(board);
  const sendTokens = screens?.tokens;
  // The token board follows every change onto the student screens.
  useEffect(() => {
    if (!screensOn || !sendTokens) return;
    const b = JSON.parse(boardKey) as TokenBoard | null;
    sendTokens(b ?? { total: 0, filled: 0 });
  }, [screensOn, sendTokens, boardKey]);

  const savePart = (change: Partial<LessonPart>) =>
    update((d) => ({
      ...d,
      lessons: d.lessons.map((l) =>
        l.id === lesson.id ? { ...l, parts: l.parts.map((p, i) => (i === index ? { ...p, ...change } : p)) } : l,
      ),
    }));

  const next = () => {
    savePart({ done: true });
    if (index < lesson.parts.length - 1) setIndex(index + 1);
  };

  const doneCount = lesson.parts.filter((p) => p.done).length;
  const nextPart = lesson.parts[index + 1];
  const goTo = (i: number) => {
    setIndex(i);
    try {
      window.scrollTo({ top: 0 });
    } catch {
      /* not available (tests) */
    }
  };
  const finishPart = () => {
    savePart({ done: true });
    if (nextPart) goTo(index + 1);
    else setService('finish');
  };

  return (
    <section className="lesson">
      <div className="lesson-head">
        <div className="lesson-who">
          <strong>{whoName(data, lesson)}</strong>
          <span className="hint">
            {lesson.date} · new concept {skillName(data, lesson.newSkillId)}
          </span>
        </div>
        {!para && <button onClick={() => setService('edit')}>{logged ? 'Service logged ✓' : 'Log service'}</button>}
        {!para && <button onClick={() => setShowPlan(true)}>Lesson plan</button>}
        <button onClick={() => setShowDivider(true)}>Divider</button>
        <button onClick={() => setShowTokens(true)}>Tokens</button>
        <button aria-pressed={para} onClick={() => setPara(!para)}>
          {para ? 'Teacher view' : 'Para view'}
        </button>
        <button onClick={onClose}>Close lesson</button>
      </div>
      {board && (
        <div className="token-bar">
          <TokenStrip board={board} />
          <button
            className="primary"
            disabled={board.filled >= board.total}
            onClick={() => saveTokens({ filled: Math.min(board.total, board.filled + 1) })}
          >
            Add a token
          </button>
          <button className="quiet" disabled={board.filled === 0} onClick={() => saveTokens({ filled: board.filled - 1 })}>
            Take one back
          </button>
          {board.filled >= board.total && (
            <button className="quiet" onClick={() => saveTokens({ filled: 0 })}>
              Start over
            </button>
          )}
        </div>
      )}
      {showTokens && (
        <TokenPanel
          data={data}
          tokens={{ on: false, total: data.prefs.tokenTotal ?? 5, filled: 0, rewardId: data.prefs.tokenRewardId, ...tokens }}
          onChange={saveTokens}
          onClose={() => setShowTokens(false)}
        />
      )}
      {showDivider && (
        <DividerView
          data={data}
          title={partTitle}
          step={step}
          picture={picture}
          schedule={schedule}
          pictureId={dividerPicture(data, part)?.id ?? ''}
          onPick={(id) => {
            savePart({ pictureId: id });
            // Show it on the student screens too, even with automatic dividers off.
            const pic = data.pictures.find((p) => p.id === id)?.dataUrl;
            if (screensOn) sendDivider?.({ title: partTitle, step, picture: pic, schedule });
          }}
          onClose={() => setShowDivider(false)}
        />
      )}
      <div className="progress" aria-label={`${doneCount} of ${lesson.parts.length} parts done`}>
        <span style={{ width: `${(doneCount / lesson.parts.length) * 100}%` }} />
      </div>
      {showPlan && <PlanView data={data} lesson={lesson} onClose={() => setShowPlan(false)} />}
      {service && (
        <ServiceDialog
          data={data}
          lesson={lesson}
          finishing={service === 'finish'}
          onCancel={() => setService(null)}
          onSave={(minutes, absent) => {
            update((d) => logLessonService(d, lesson, minutes, absent));
            const finishing = service === 'finish';
            setService(null);
            if (finishing) onClose();
          }}
          onSkip={() => {
            setService(null);
            onClose();
          }}
        />
      )}
      <div className={para ? 'lesson-layout para' : 'lesson-layout'}>
        <ol className="part-list">
          {lesson.parts.map((p, i) => (
            <li key={p.component}>
              <button
                className={`${i === index ? 'part active' : p.done ? 'part done' : 'part'}${p.skipped ? ' skipped' : ''}`}
                aria-current={i === index ? 'step' : undefined}
                onClick={() => goTo(i)}
                ref={(el) => {
                  if (i === index) el?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
                }}
              >
                <span className={p.skipped ? 'tickmark' : p.done ? 'tickmark on' : 'tickmark'}>
                  {p.skipped ? '–' : p.done ? '✓' : i + 1}
                </span>
                {COMPONENT_LABEL[p.component]}
              </button>
            </li>
          ))}
        </ol>
        <div className="part-body">
          <p className="part-step">
            Part {index + 1} of {lesson.parts.length}
          </p>
          <h2 className="part-title">{COMPONENT_LABEL[part.component]}</h2>
          {para && (
            <div className="script-card" aria-label="What to say and do">
              {scriptFor(data, part.component)
                .split('\n')
                .filter((line) => line.trim())
                .map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
            </div>
          )}
          <PartBody key={part.component} data={data} update={update} lesson={lesson} part={part} target={target} savePart={savePart} onNext={next} />
          <details className="more notes" open={part.notes ? true : undefined}>
            <summary>{part.notes ? 'Notes' : 'Add a note'}</summary>
            <label>
              Notes
              <textarea
                rows={2}
                value={part.notes}
                onChange={(e) => savePart({ notes: e.target.value })}
                placeholder="Anything to remember about this part"
              />
            </label>
          </details>
        </div>
      </div>
      <div className="action-bar">
        <button onClick={() => goTo(Math.max(0, index - 1))} disabled={index === 0}>
          ← Back
        </button>
        <button
          className="quiet"
          onClick={() => {
            savePart({ skipped: !part.skipped, done: !part.skipped ? true : part.done });
            if (!part.skipped) {
              if (nextPart) goTo(index + 1);
              else setService('finish');
            }
          }}
        >
          {part.skipped ? 'Un-skip part' : 'Skip part'}
        </button>
        <button className="primary big" onClick={finishPart}>
          {nextPart ? `Done · next: ${COMPONENT_LABEL[nextPart.component]}` : 'Done · finish lesson'}
        </button>
      </div>
    </section>
  );
}

function PartBody({
  data,
  update,
  lesson,
  part,
  target,
  savePart,
  onNext,
}: PageProps & {
  lesson: Lesson;
  part: LessonPart;
  target: DrillTarget;
  savePart: (c: Partial<LessonPart>) => void;
  onNext: () => void;
}) {
  const c = part.component;
  if (c === 'visual-drill' || c === 'auditory-drill') {
    if (part.done && part.sessionId) {
      const n = data.misses.filter((m) => m.sessionId === part.sessionId).length;
      return <p className="hint">Done: {n} miss{n === 1 ? '' : 'es'} logged.</p>;
    }
    return (
      <Drill
        data={data}
        update={update}
        kind={c}
        target={target}
        lessonId={lesson.id}
        onDone={(sessionId) => {
          savePart({ sessionId });
          onNext();
        }}
      />
    );
  }
  if (c === 'new-concept') {
    const skill = data.skills.find((s) => s.id === lesson.newSkillId);
    if (!skill) return <p className="empty">No new concept chosen for this lesson.</p>;
    const newWords = lesson.parts.find((p) => p.component === 'new-words')?.wordIds ?? [];
    return (
      <>
        <p className="concept-name">
          Skill {skill.position}: {skill.name}
        </p>
        <div className="card-grid">
          {skill.cards.map((card) => (
            <div key={card.id} className={card.isVowel ? 'grid-card vowel' : 'grid-card'}>
              {card.grapheme}
            </div>
          ))}
        </div>
        {skill.cards.length === 0 && <p className="hint">This skill is a concept with no cards.</p>}
        {newWords.length > 0 && (
          <p className="hint">
            Example words: {newWords.map((id) => data.words.find((w) => w.id === id)?.text).filter(Boolean).join(', ')}
          </p>
        )}
      </>
    );
  }
  if (c === 'phonological-awareness') return <PaPart data={data} update={update} lesson={lesson} />;
  if (c === 'handwriting') return <HandwritingPart data={data} update={update} lesson={lesson} part={part} target={target} savePart={savePart} />;
  if (c === 'reading') return <ReadingPart data={data} update={update} lesson={lesson} part={part} savePart={savePart} />;
  if (c === 'game') return <GamePart data={data} update={update} lesson={lesson} part={part} savePart={savePart} />;
  if (WORD_PARTS.includes(c)) return <WordPart data={data} update={update} lesson={lesson} part={part} savePart={savePart} />;
  return (
    <p className="hint">
      {BUILT.includes(c) ? '' : 'This part has no screen of its own yet. Use the notes box below to jot down how it went.'}
    </p>
  );
}

function WordPart({
  data,
  update,
  lesson,
  part,
  savePart,
}: PageProps & { lesson: Lesson; part: LessonPart; savePart: (c: Partial<LessonPart>) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [showing, setShowing] = useState<number | null>(null);
  const items: string[] = part.items ?? (part.wordIds ?? []).map((id) => data.words.find((w) => w.id === id)?.text ?? '').filter(Boolean);
  const spelling = SPELLING_PARTS.includes(part.component);
  const misses = data.misses.filter((m) => part.sessionId && m.sessionId === part.sessionId);
  const missCount = (word: string) => misses.filter((m) => m.word === word).length;
  const skipped = new Set(part.skippedItems ?? []);
  const live = items.filter((w) => !skipped.has(w));
  const toggleSkip = (w: string) =>
    savePart({ skippedItems: skipped.has(w) ? [...skipped].filter((x) => x !== w) : [...skipped, w] });
  const [boxes, setBoxes] = useState(false);

  const readAloud = part.component === 'dictation' && ((part.phrases?.length ?? 0) > 0 || (part.dictSentences?.length ?? 0) > 0);
  if (items.length === 0 && readAloud) return <ReadAloud part={part} />;
  if (items.length === 0) {
    return (
      <p className="empty">
        {part.component === 'red-words'
          ? 'No red words yet. Tag words "red word" in the word bank (or put an x in a red word column when importing).'
          : 'No words in your bank fit this part yet. Add words in Settings → Word bank.'}
      </p>
    );
  }

  return (
    <>
      <p className="hint">
        {spelling
          ? 'Say each word. Students write it. Tap a word to log what was misspelled.'
          : 'Students read each word. Tap a word to log what was missed.'}
      </p>
      <div className="part-tools">
        {!spelling && live.length > 0 && (
          <button className="quiet" onClick={() => setShowing(0)}>
            Student view
          </button>
        )}
        {live.length > 0 && (
          <button className="quiet" onClick={() => setBoxes(true)}>
            Sound boxes
          </button>
        )}
        <UndoMiss data={data} update={update} sessionId={part.sessionId} />
      </div>
      {boxes && <TilesRunner data={data} words={live} onClose={() => setBoxes(false)} />}
      {showing !== null && live[showing] && (
        <StudentView
          text={live[showing]}
          pool={live}
          onBack={() => setShowing((i) => Math.max(0, (i ?? 0) - 1))}
          onNext={() => setShowing((i) => Math.min(live.length - 1, (i ?? 0) + 1))}
          onClose={() => setShowing(null)}
        />
      )}
      <div className="word-grid">
        {items.map((w) =>
          skipped.has(w) ? (
            <button key={w} className="word-tile skipped" aria-label={`Put ${w} back`} onClick={() => toggleSkip(w)}>
              {w}
              <span className="skip-note">skipped · tap to put back</span>
            </button>
          ) : (
            <button key={w} className="word-tile" onClick={() => setOpen(w)}>
              {w}
              {missCount(w) > 0 && <span className="miss-badge">{missCount(w)}</span>}
            </button>
          ),
        )}
      </div>
      {readAloud && <ReadAloud part={part} />}
      {open && (
        <WordMissPanel
          data={data}
          lesson={lesson}
          component={part.component}
          word={open}
          onSkip={() => {
            toggleSkip(open);
            setOpen(null);
          }}
          onCancel={() => setOpen(null)}
          onSave={(records) => {
            saveLessonMisses(update, lesson, part, savePart, records);
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

function ServiceDialog({
  data,
  lesson,
  finishing,
  onCancel,
  onSave,
  onSkip,
}: {
  data: AppData;
  lesson: Lesson;
  finishing: boolean;
  onCancel: () => void;
  onSave: (minutes: number, absent: { studentId: string; reason: string }[]) => void;
  onSkip: () => void;
}) {
  const earlier = data.serviceLog.filter((e) => e.lessonId === lesson.id);
  const [minutes, setMinutes] = useState(earlier[0]?.minutes ?? suggestedMinutes(lesson));
  const [away, setAway] = useState<Record<string, string>>(() =>
    Object.fromEntries(earlier.filter((e) => e.status === 'missed').map((e) => [e.studentId, e.reason ?? MISSED_REASONS[0]])),
  );
  const name = (id: string) => data.students.find((s) => s.id === id)?.name ?? 'Unknown';
  return (
    <div className="overlay" role="dialog" aria-label="Log service minutes">
      <div className="panel">
        <h3>{finishing ? 'Lesson done. Log the service?' : 'Service minutes'}</h3>
        <label className="inline-number">
          Minutes
          <input
            type="number"
            min={1}
            max={240}
            inputMode="numeric"
            value={minutes}
            onChange={(e) => setMinutes(Math.max(1, Math.min(240, parseInt(e.target.value, 10) || 1)))}
          />
        </label>
        <p className="field-label">Who was here?</p>
        <ul className="list-card">
          {lesson.studentIds.map((id) => {
            const absent = id in away;
            return (
              <li key={id} className="list-row">
                <span className="list-main">
                  <strong>{name(id)}</strong>
                </span>
                {absent && (
                  <select
                    aria-label={`Why ${name(id)} missed`}
                    value={away[id]}
                    onChange={(e) => setAway({ ...away, [id]: e.target.value })}
                    style={{ width: 'auto' }}
                  >
                    {MISSED_REASONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                )}
                <button
                  className={absent ? 'chip' : 'chip on'}
                  aria-pressed={!absent}
                  onClick={() => {
                    const next = { ...away };
                    if (absent) delete next[id];
                    else next[id] = MISSED_REASONS[0];
                    setAway(next);
                  }}
                >
                  {absent ? 'Missed' : 'Here'}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="form-actions">
          <button
            className="primary big"
            onClick={() => onSave(minutes, Object.entries(away).map(([studentId, reason]) => ({ studentId, reason })))}
          >
            Save service
          </button>
          {finishing ? (
            <button className="big" onClick={onSkip}>
              Skip
            </button>
          ) : (
            <button className="big" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PlanView({ data, lesson, onClose }: { data: AppData; lesson: Lesson; onClose: () => void }) {
  const plan = lessonPlan(data, lesson);
  const [message, setMessage] = useState('');
  const print = () => {
    try {
      window.print();
    } catch {
      setMessage("This page can't print here. Use Copy as text and paste it into a document.");
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(planText(plan));
      setMessage('Plan copied. Paste it into a document or your notes.');
    } catch {
      setMessage('This browser would not let me copy.');
    }
  };
  return (
    <div className="plan-page" role="dialog" aria-label="Lesson plan">
      <div className="form-actions no-print">
        <button className="primary" onClick={print}>
          Print
        </button>
        <button onClick={copy}>Copy as text</button>
        <button onClick={onClose}>Back to the lesson</button>
      </div>
      {message && <p className="notice no-print">{message}</p>}
      <div className="print-plan">
        <h2>{plan.heading}</h2>
        <p className="hint">{plan.sub}</p>
        <ol className="plan-sections">
          {plan.sections.map((s) => (
            <li key={s.title}>
              <strong>{s.title}</strong>
              {s.note && <span className="hint"> · {s.note}</span>}
              {s.items.length > 0 &&
                (s.asList ? (
                  <ul className="plan-list">
                    {s.items.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="plan-items">{s.items.join('   ')}</p>
                ))}
              {s.notes && <p className="hint">Notes: {s.notes}</p>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Take back the last save of misses in a lesson part (everyone saved together goes together). */
function UndoMiss({ data, update, sessionId }: PageProps & { sessionId?: string }) {
  const mine = sessionId ? data.misses.filter((m) => m.sessionId === sessionId) : [];
  if (mine.length === 0) return null;
  const last = mine.reduce((a, b) => (b.createdAt > a.createdAt ? b : a));
  return (
    <button
      className="quiet"
      onClick={() =>
        update((d) => ({ ...d, misses: d.misses.filter((m) => !(m.sessionId === sessionId && m.createdAt === last.createdAt)) }))
      }
    >
      Undo last miss ({last.word ?? last.grapheme})
    </button>
  );
}

/** Log misses from a lesson part, making the part's session the first time. */
function saveLessonMisses(
  update: PageProps['update'],
  lesson: Lesson,
  part: LessonPart,
  savePart: (c: Partial<LessonPart>) => void,
  records: MissRecord[],
) {
  const sessionId = part.sessionId ?? newId('ses');
  const newSession = part.sessionId
    ? null
    : {
        id: sessionId,
        component: part.component,
        startedAt: new Date().toISOString(),
        date: lesson.date,
        groupId: lesson.groupId,
        studentIds: lesson.studentIds,
        cardIds: [],
        lessonId: lesson.id,
      };
  if (newSession) savePart({ sessionId });
  update((d) => ({
    ...d,
    sessions: newSession ? [...d.sessions, newSession] : d.sessions,
    misses: [...d.misses, ...records.map((r) => ({ ...r, sessionId }))],
  }));
}

function ReadingPart({
  data,
  update,
  lesson,
  part,
  savePart,
}: PageProps & { lesson: Lesson; part: LessonPart; savePart: (c: Partial<LessonPart>) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [showing, setShowing] = useState<number | null>(null);
  const sentences = part.items ?? [];
  const misses = data.misses.filter((m) => part.sessionId && m.sessionId === part.sessionId);
  const missCount = (word: string) => misses.filter((m) => m.word === word).length;
  const skipped = new Set(part.skippedItems ?? []);
  const live = sentences.filter((t) => !skipped.has(t));
  const toggleSkip = (t: string) =>
    savePart({ skippedItems: skipped.has(t) ? [...skipped].filter((x) => x !== t) : [...skipped, t] });

  if (sentences.length === 0 && !part.passage && !part.passages?.length) {
    return (
      <p className="empty">
        No sentences fit what these students can read yet. Add sentences in Settings → Sentences. A sentence comes up once
        every word in it uses skills in play (red words are fine).
      </p>
    );
  }

  return (
    <>
      <p className="hint">Students read each sentence. Tap a word to log what was missed.</p>
      <div className="part-tools">
        {live.length > 0 && (
          <button className="quiet" onClick={() => setShowing(0)}>
            Student view
          </button>
        )}
        <UndoMiss data={data} update={update} sessionId={part.sessionId} />
      </div>
      {showing !== null && live[showing] && (
        <StudentView
          text={live[showing]}
          onBack={() => setShowing((i) => Math.max(0, (i ?? 0) - 1))}
          onNext={() => setShowing((i) => Math.min(live.length - 1, (i ?? 0) + 1))}
          onClose={() => setShowing(null)}
        />
      )}
      <ol className="sentence-list">
        {sentences.map((text, i) => (
          <li key={i} className={skipped.has(text) ? 'sentence skipped' : 'sentence'}>
            <button
              className="quiet skip-button"
              aria-label={skipped.has(text) ? `Put back: ${text}` : `Skip: ${text}`}
              onClick={() => toggleSkip(text)}
            >
              {skipped.has(text) ? 'Put back' : 'Skip'}
            </button>
            {skipped.has(text) ? <span className="skipped-text">{text}</span> : sentenceTokens(text).map((t, j) =>
              t.word ? (
                <button key={j} className="sentence-word" onClick={() => setOpen(t.word)}>
                  {t.text}
                  {missCount(t.word) > 0 && <span className="miss-badge">{missCount(t.word)}</span>}
                </button>
              ) : (
                <span key={j}>{t.text}</span>
              ),
            )}
          </li>
        ))}
      </ol>
      {(part.passages?.length || part.passage) && <PassageBox passages={part.passages ?? [part.passage!]} />}
      {part.fluency && part.fluency.length > 0 && (
        <FluencyDrill
          rows={part.fluency}
          students={lesson.studentIds.map((id) => ({ id, name: data.students.find((s) => s.id === id)?.name ?? 'Unknown' }))}
          results={part.fluencyResults ?? (part.fluencyResult && lesson.studentIds.length === 1 ? [{ studentId: lesson.studentIds[0], ...part.fluencyResult }] : [])}
          onSave={(r) => {
            const others = (part.fluencyResults ?? []).filter((x) => x.studentId !== r.studentId);
            savePart({ fluencyResults: [...others, r], fluencyResult: { read: r.read, errors: r.errors } });
          }}
        />
      )}
      {open && (
        <WordMissPanel
          data={data}
          lesson={lesson}
          component="reading"
          word={open}
          onCancel={() => setOpen(null)}
          onSave={(records) => {
            saveLessonMisses(update, lesson, part, savePart, records);
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

function GamePart({
  data,
  update,
  lesson,
  part,
  savePart,
}: PageProps & { lesson: Lesson; part: LessonPart; savePart: (c: Partial<LessonPart>) => void }) {
  const words = (part.wordIds ?? []).map((id) => data.words.find((w) => w.id === id)?.text ?? '').filter(Boolean);
  const players = lesson.studentIds;
  const played = part.played ?? 0;
  const scores = part.scores ?? {};
  const [missing, setMissing] = useState(false);
  const [showing, setShowing] = useState(false);
  const name = (id: string) => data.students.find((s) => s.id === id)?.name ?? 'Unknown';

  const over = played >= words.length;
  const turn = players[played % players.length];
  const word = words[played % words.length];
  // With a divider up on the student screens, the first word waits until you send it.
  const screensOn = useScreens()?.status === 'open';
  const holding = screensOn && data.prefs.dividers !== false;
  const [started, setStarted] = useState(played > 0);
  useSendToScreens(over || (holding && !started) ? null : word, 'word', words);

  if (words.length === 0) {
    return <p className="empty">No words in your bank fit this game yet. Add words in Settings → Word bank.</p>;
  }
  const next = (point: boolean) => {
    setStarted(true);
    savePart({ played: played + 1, scores: point ? { ...scores, [turn]: (scores[turn] ?? 0) + 1 } : scores });
  };
  const best = Math.max(0, ...players.map((id) => scores[id] ?? 0));

  return (
    <>
      <p className="hint">
        Take turns reading a word. A word read right scores a point. Tap Missed to log what was missed; that turn scores no
        point.
      </p>
      <div className="scoreboard" aria-label="Scores">
        {players.map((id) => (
          <div key={id} className={!over && id === turn ? 'score on' : 'score'}>
            <span>{name(id)}</span>
            <strong>{scores[id] ?? 0}</strong>
          </div>
        ))}
      </div>
      {over ? (
        <>
          <p className="concept-name">
            Game over.{' '}
            {best > 0
              ? `Top score: ${players.filter((id) => (scores[id] ?? 0) === best).map(name).join(' and ')}.`
              : ''}
          </p>
          <button onClick={() => savePart({ played: 0, scores: {} })}>Play again</button>
        </>
      ) : (
        <>
          <p className="label">
            Word {played + 1} of {words.length} · {name(turn)}'s turn
          </p>
          <div className="game-word">{word}</div>
          {holding && !started && (
            <button className="primary wide" onClick={() => setStarted(true)}>
              Show the first word on student screens
            </button>
          )}
          <div className="form-actions">
            <button className="primary big" onClick={() => next(true)}>
              Read it right
            </button>
            <button className="big" onClick={() => setMissing(true)}>
              Missed
            </button>
            <button
              className="big quiet"
              onClick={() => {
                setStarted(true);
                savePart({ played: played + 1 });
              }}
            >
              Skip word
            </button>
            <button className="big" onClick={() => setShowing(true)}>
              Student view
            </button>
          </div>
        </>
      )}
      {showing && !over && (
        <StudentView
          text={word}
          pool={words}
          sendToScreens={false}
          onBack={() => {}}
          onNext={() => setShowing(false)}
          onClose={() => setShowing(false)}
        />
      )}
      {missing && !over && (
        <WordMissPanel
          data={data}
          lesson={lesson}
          component="game"
          word={word}
          presetWho={[turn]}
          onCancel={() => setMissing(false)}
          onSave={(records) => {
            saveLessonMisses(update, lesson, part, savePart, records);
            setMissing(false);
            next(false);
          }}
        />
      )}
    </>
  );
}

function WordMissPanel({
  data,
  lesson,
  component,
  word,
  wholeOnly = false,
  presetWho,
  onSkip,
  onCancel,
  onSave,
}: {
  data: AppData;
  lesson: Lesson;
  component: LessonComponent;
  word: string;
  /** Handwriting: the letter is the whole thing, so don't ask which part. */
  wholeOnly?: boolean;
  /** Who is picked to start with (the player whose turn it is). */
  presetWho?: string[];
  /** Skip this word instead (word parts). */
  onSkip?: () => void;
  onCancel: () => void;
  onSave: (records: MissRecord[]) => void;
}) {
  const segments = segmentWord(word, data.skills);
  const single = lesson.studentIds.length === 1;
  const [picked, setPicked] = useState<number[]>([]);
  const [whole, setWhole] = useState(wholeOnly);
  const [who, setWho] = useState<string[]>(presetWho ?? (single ? [...lesson.studentIds] : []));
  const [why, setWhy] = useState<string[]>([]);
  const reasons = data.missReasons.filter((r) => r.active && r.components.includes(component));
  const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  // Split patterns (a_e) show as two letters but are one spelling: pick both together.
  const pickSegment = (i: number) => {
    const card = segments[i].cardId;
    const same = card ? segments.map((s, j) => (s.cardId === card ? j : -1)).filter((j) => j >= 0) : [i];
    setWhole(false);
    setPicked((p) => (p.includes(i) ? p.filter((j) => !same.includes(j)) : [...new Set([...p, ...same])]));
  };

  const save = () => {
    const now = new Date().toISOString();
    const spellings: Segment[] = whole
      ? [{ text: word }]
      : [...new Map(picked.map((i) => segments[i]).map((s) => [s.cardId ?? s.text, s])).values()];
    const records: MissRecord[] = who.flatMap((studentId) =>
      spellings.map((s) => ({
        id: newId('miss'),
        sessionId: '',
        component,
        date: lesson.date,
        studentId,
        cardId: s.cardId ?? '',
        skillId: s.skillId ?? '',
        grapheme: whole ? word : (s.grapheme ?? s.text),
        word,
        reasonIds: [...why],
        createdAt: now,
      })),
    );
    onSave(records);
  };

  return (
    <div className="overlay" role="dialog" aria-label={`Log a miss on ${word}`}>
      <div className="panel">
        <h3>
          {wholeOnly ? 'Formation error on' : 'Missed in'} <span className="panel-card">{word}</span>
        </h3>
        {!wholeOnly && <p className="label">Which part? (tap one or more)</p>}
        <div className="chip-row" hidden={wholeOnly}>
          {segments.map((s, i) => (
            <button key={i} className={picked.includes(i) ? 'chip big on' : 'chip big'} onClick={() => pickSegment(i)}>
              {s.text}
            </button>
          ))}
          <button
            className={whole ? 'chip big on' : 'chip big'}
            onClick={() => {
              setWhole(!whole);
              setPicked([]);
            }}
          >
            Whole word
          </button>
        </div>
        {!single && (
          <>
            <p className="label">Who?</p>
            <div className="chip-row">
              {lesson.studentIds.map((id) => (
                <button key={id} className={who.includes(id) ? 'chip big on' : 'chip big'} onClick={() => setWho(toggle(who, id))}>
                  {data.students.find((s) => s.id === id)?.name ?? 'Unknown'}
                </button>
              ))}
              <button className="chip big" onClick={() => setWho([...lesson.studentIds])}>
                Everyone
              </button>
            </div>
          </>
        )}
        {reasons.length > 0 && (
          <>
            <p className="label">Why? (optional)</p>
            <div className="reason-list">
              {reasons.map((r) => (
                <label key={r.id} className={why.includes(r.id) ? 'tick on' : 'tick'}>
                  <input type="checkbox" checked={why.includes(r.id)} onChange={() => setWhy(toggle(why, r.id))} />
                  {r.label}
                </label>
              ))}
            </div>
          </>
        )}
        <div className="form-actions">
          <button className="primary big" disabled={who.length === 0 || (!whole && picked.length === 0)} onClick={save}>
            Save miss
          </button>
          <button className="big" onClick={onCancel}>
            Cancel
          </button>
          {onSkip && (
            <button className="quiet" onClick={onSkip}>
              Skip this word
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function HandwritingPart({
  data,
  update,
  lesson,
  part,
  target,
  savePart,
}: PageProps & { lesson: Lesson; part: LessonPart; target: DrillTarget; savePart: (c: Partial<LessonPart>) => void }) {
  const mode = targetSettings(data, target)?.handwritingMode ?? 'letter-of-day';
  const hw = data.prefs.handwriting;
  const letters = mode === 'alphabet' ? hw.sequence.slice().sort() : [letterOfTheDay(lesson.date, hw)].filter((x): x is string => !!x);
  const [open, setOpen] = useState<string | null>(null);
  const misses = data.misses.filter((m) => part.sessionId && m.sessionId === part.sessionId);

  if (!letters.length) return <p className="empty">Set the letter order in Settings → Handwriting.</p>;

  return (
    <>
      <p className="hint">
        {mode === 'alphabet'
          ? 'Students write the whole alphabet. Tap a letter to log a formation error.'
          : "Today's letter. Tap it to log a formation error."}{' '}
        Handwriting misses are for reporting only.
      </p>
      <div className={mode === 'alphabet' ? 'card-grid' : 'word-grid'}>
        {letters.map((l) => {
          const n = misses.filter((m) => m.grapheme === l).length;
          return (
            <button key={l} className={mode === 'alphabet' ? 'grid-card' : 'word-tile hw-letter'} onClick={() => setOpen(l)}>
              {l}
              {n > 0 && <span className="miss-badge">{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="part-tools">
        <UndoMiss data={data} update={update} sessionId={part.sessionId} />
      </div>
      {open && (
        <WordMissPanel
          data={data}
          lesson={lesson}
          component="handwriting"
          word={open}
          wholeOnly
          onCancel={() => setOpen(null)}
          onSave={(records) => {
            const sessionId = part.sessionId ?? newId('ses');
            const newSession = part.sessionId
              ? null
              : {
                  id: sessionId,
                  component: 'handwriting' as const,
                  startedAt: new Date().toISOString(),
                  date: lesson.date,
                  groupId: lesson.groupId,
                  studentIds: lesson.studentIds,
                  cardIds: [],
                  lessonId: lesson.id,
                };
            if (newSession) savePart({ sessionId });
            update((d) => ({
              ...d,
              sessions: newSession ? [...d.sessions, newSession] : d.sessions,
              misses: [...d.misses, ...records.map((r) => ({ ...r, sessionId, word: undefined }))],
            }));
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

/**
 * Phonological awareness: each student's score goes to their own linked PA
 * goal. It isn't limited by the mastery pointer and doesn't feed forward into
 * other parts. A student with no PA goal gets the notes box only.
 */
function PaPart({ data, update, lesson }: PageProps & { lesson: Lesson }) {
  const saveScore = (studentId: string, change: { value: number; correct?: number; total?: number }) => {
    const goal = data.students.find((s) => s.id === studentId)?.paGoal;
    if (!goal) return;
    update((d) => {
      const existing = d.paScores.find((p) => p.lessonId === lesson.id && p.studentId === studentId);
      const score = {
        id: existing?.id ?? newId('pa'),
        studentId,
        date: lesson.date,
        lessonId: lesson.id,
        goalLabel: goal.label,
        ...change,
      };
      return {
        ...d,
        paScores: existing ? d.paScores.map((p) => (p.id === existing.id ? score : p)) : [...d.paScores, score],
      };
    });
  };

  return (
    <div className="pa-list">
      {lesson.studentIds.map((id) => {
        const student = data.students.find((s) => s.id === id);
        if (!student) return null;
        const goal = student.paGoal;
        const score = data.paScores.find((p) => p.lessonId === lesson.id && p.studentId === id);
        return (
          <div key={id} className="form-card">
            <h3>{student.name}</h3>
            {goal === undefined && (
              <p className="hint">No PA goal linked yet. Link one (or mark "No PA goal") in Settings → Groups &amp; students.</p>
            )}
            {goal === null && <p className="hint">No PA goal. Use the notes box below for anything to remember.</p>}
            {goal && (
              <>
                <p className="hint">Goal: {goal.label || '(no name yet)'}</p>
                {goal.kind === 'percent' ? (
                  <div className="tally">
                    <button
                      className="big"
                      aria-label={`Correct for ${student.name}`}
                      onClick={() => {
                        const c = (score?.correct ?? 0) + 1;
                        const t = (score?.total ?? 0) + 1;
                        saveScore(id, { correct: c, total: t, value: percentScore(c, t) });
                      }}
                    >
                      + Correct
                    </button>
                    <button
                      className="big"
                      aria-label={`Incorrect for ${student.name}`}
                      onClick={() => {
                        const c = score?.correct ?? 0;
                        const t = (score?.total ?? 0) + 1;
                        saveScore(id, { correct: c, total: t, value: percentScore(c, t) });
                      }}
                    >
                      − Incorrect
                    </button>
                    <span className="tally-score">
                      {score?.total ? `${score.correct}/${score.total} = ${score.value}%` : 'No tries yet'}
                    </span>
                    {score?.total ? (
                      <button
                        onClick={() => {
                          update((d) => ({ ...d, paScores: d.paScores.filter((p) => p.id !== score.id) }));
                        }}
                      >
                        Start over
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <label className="inline-number">
                    Score{goal.max ? ` (out of ${goal.max})` : ''}
                    <input
                      type="number"
                      min={0}
                      max={goal.max}
                      inputMode="numeric"
                      aria-label={`PA score for ${student.name}`}
                      value={score?.value ?? ''}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        if (e.target.value === '') {
                          if (score) update((d) => ({ ...d, paScores: d.paScores.filter((p) => p.id !== score.id) }));
                        } else if (Number.isFinite(n)) saveScore(id, { value: n });
                      }}
                    />
                  </label>
                )}
              </>
            )}
          </div>
        );
      })}
      <p className="hint">PA scores are kept here for now. Copy them from the Report tab to enter in the student app.</p>
    </div>
  );
}

/** The divider page, full screen on this device, with the reminder pictures to pick from. */
function DividerView({
  data,
  title,
  step,
  picture,
  schedule,
  pictureId,
  onPick,
  onClose,
}: {
  data: AppData;
  title: string;
  step: string;
  picture?: string;
  schedule?: ScheduleItem[];
  pictureId: string;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="student-screen divider" role="dialog" aria-label="Divider page">
      <DividerPage title={title} step={step} picture={picture} schedule={schedule} />
      <div className="divider-tools">
        {data.pictures.length === 0 ? (
          <p className="hint">Add reminder pictures in Settings → Divider pages.</p>
        ) : (
          <div className="picture-picker" role="radiogroup" aria-label="Reminder picture">
            <button role="radio" aria-checked={pictureId === ''} className="picture-choice none" onClick={() => onPick('')}>
              No picture
            </button>
            {data.pictures.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={pictureId === p.id}
                aria-label={p.name}
                className="picture-choice"
                onClick={() => onPick(p.id)}
              >
                <img src={p.dataUrl} alt="" />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}
        <button className="big" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

/** Set up the lesson's token board: how many tokens, and the picture they earn. */
function TokenPanel({
  data,
  tokens,
  onChange,
  onClose,
}: {
  data: AppData;
  tokens: NonNullable<Lesson['tokens']>;
  onChange: (change: Partial<NonNullable<Lesson['tokens']>>) => void;
  onClose: () => void;
}) {
  return (
    <div className="overlay" role="dialog" aria-label="Token board">
      <div className="panel">
        <h3>Token board</h3>
        <label className="check">
          <input type="checkbox" checked={tokens.on} onChange={(e) => onChange({ on: e.target.checked })} />
          Use a token board in this lesson
        </label>
        <p className="label">Tokens to earn</p>
        <div className="chip-row" role="radiogroup" aria-label="Tokens to earn">
          {TOKEN_TOTALS.map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={tokens.total === n}
              className={tokens.total === n ? 'chip on' : 'chip'}
              onClick={() => onChange({ total: n, filled: Math.min(tokens.filled, n) })}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="label">Working for</p>
        {data.pictures.length === 0 ? (
          <p className="hint">Add pictures in Settings → Divider pages, then pick the one they're working for here.</p>
        ) : (
          <div className="picture-picker" role="radiogroup" aria-label="Working for">
            <button
              role="radio"
              aria-checked={!tokens.rewardId}
              className="picture-choice none"
              onClick={() => onChange({ rewardId: '' })}
            >
              No picture
            </button>
            {data.pictures.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={tokens.rewardId === p.id}
                aria-label={p.name}
                className="picture-choice"
                onClick={() => onChange({ rewardId: p.id })}
              >
                <img src={p.dataUrl} alt="" />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}
        <p className="hint">
          Tap Add a token under the progress bar as they work. The board shows along the top of every student screen, and
          the picture fills the screen once the last token is in.
        </p>
        <div className="form-actions">
          <button className="primary big" onClick={onClose}>
            Done
          </button>
          {tokens.filled > 0 && (
            <button className="quiet" onClick={() => onChange({ filled: 0 })}>
              Start over
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Sound boxes for a part's words, one at a time, on student screens and on this device. */
function TilesRunner({ data, words, onClose }: { data: AppData; words: string[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const word = words[Math.min(index, words.length - 1)];
  const task = useMemo(() => makeTiles(word, words, data.skills), [word, words, data.skills]);
  const [result, setResult] = useState<boolean | null>(null);
  const screens = useScreens();
  const screensOn = screens?.status === 'open';
  const sendTiles = screens?.tiles;
  const taskKey = JSON.stringify(task);
  useEffect(() => {
    const t = JSON.parse(taskKey) as typeof task;
    if (screensOn && sendTiles && t) sendTiles({ word: t.word, boxes: t.answer.length, tiles: t.tiles });
  }, [screensOn, sendTiles, taskKey]);
  const go = (i: number) => {
    setIndex(i);
    setResult(null);
  };

  return (
    <div className="student-screen tiles" role="dialog" aria-label="Sound boxes">
      <div className="tiles-head">
        <span className="hint">
          Word {index + 1} of {words.length} · say <strong>{word}</strong>
          {screensOn ? ' · on student screens too' : ''}
        </span>
      </div>
      {task ? (
        <TilesBoard
          key={`${index}-${word}`}
          boxes={task.answer.length}
          tiles={task.tiles}
          right={result}
          onCheck={(spelled) => setResult(spelled === task.answer.join(''))}
        />
      ) : (
        <p className="empty">This word doesn't split into boxes. Go on to the next one.</p>
      )}
      <div className="student-tools">
        <button onClick={() => go(Math.max(0, index - 1))} disabled={index === 0}>
          ← Back
        </button>
        <button className="primary" onClick={() => go(Math.min(words.length - 1, index + 1))} disabled={index >= words.length - 1}>
          Next word →
        </button>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

/** Dictation phrases and sentences for the teacher to read. Students write on paper. */
function ReadAloud({ part }: { part: LessonPart }) {
  return (
    <div className="read-aloud">
      <p className="hint">Read each one twice. Students say it back, then write it on paper. These stay on your screen only.</p>
      {(part.phrases?.length ?? 0) > 0 && (
        <>
          <h3>Phrases</h3>
          <ol>
            {part.phrases!.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </>
      )}
      {(part.dictSentences?.length ?? 0) > 0 && (
        <>
          <h3>Sentences</h3>
          <ol>
            {part.dictSentences!.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

/** The skill's decodable passages: pick one, read it, put it on the student screen. */
function PassageBox({ passages }: { passages: { title: string; lines: string[] }[] }) {
  const [showing, setShowing] = useState(false);
  const [pick, setPick] = useState(0);
  const passage = passages[Math.min(pick, passages.length - 1)];
  return (
    <div className="passage-box">
      <h3>Passage: {passage.title}</h3>
      {passages.length > 1 && (
        <div className="chip-row" role="group" aria-label="Pick a passage">
          {passages.map((x, i) => (
            <button key={i} className={i === pick ? 'chip on' : 'chip'} aria-pressed={i === pick} onClick={() => setPick(i)}>
              {x.title}
            </button>
          ))}
        </div>
      )}
      <div className="part-tools">
        <button className="quiet" onClick={() => setShowing(true)}>
          Show passage
        </button>
      </div>
      <div className="passage-lines">
        {passage.lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      {showing && (
        <StudentView
          text={passage.lines.join('\n')}
          style="passage"
          onBack={() => undefined}
          onNext={() => undefined}
          onClose={() => setShowing(false)}
        />
      )}
    </div>
  );
}

/**
 * A one-minute fluency drill. While the minute runs, tap each word they miss.
 * When time is up, tap the last word they read.
 */
function FluencyDrill({
  rows,
  students,
  results,
  onSave,
}: {
  rows: string[][];
  students: { id: string; name: string }[];
  results: { studentId: string; read: number; errors: number }[];
  onSave: (r: { studentId: string; read: number; errors: number }) => void;
}) {
  const single = students.length === 1;
  const [who, setWho] = useState<string | null>(single ? students[0].id : null);
  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? 'Unknown';
  const words = rows.flat();
  const cols = rows[0]?.length ?? 5;
  const [phase, setPhase] = useState<'ready' | 'running' | 'stop' | 'done'>('ready');
  const [left, setLeft] = useState(60);
  const [errors, setErrors] = useState<Set<number>>(new Set());
  const [stopAt, setStopAt] = useState<number | null>(null);
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    if (phase !== 'running') return;
    const t = window.setInterval(() => {
      setLeft((n) => {
        if (n <= 1) {
          setPhase('stop');
          return 0;
        }
        return n - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const start = () => {
    setErrors(new Set());
    setStopAt(null);
    setLeft(60);
    setPhase('running');
  };
  const tap = (i: number) => {
    if (phase === 'running') {
      setErrors((old) => {
        const next = new Set(old);
        if (next.has(i)) next.delete(i);
        else next.add(i);
        return next;
      });
    } else if (phase === 'stop' || phase === 'done') {
      setStopAt(i);
      setPhase('done');
    }
  };
  const read = stopAt === null ? 0 : stopAt + 1;
  const missed = [...errors].filter((i) => stopAt !== null && i <= stopAt).length;

  return (
    <div className="passage-box">
      <h3>Fluency drill</h3>
      <div className="part-tools">
        <button className="quiet" onClick={() => setShowing(true)}>
          Show the words
        </button>
        {phase === 'ready' && <button onClick={start}>Start 1 minute</button>}
        {phase === 'running' && (
          <>
            <span className="fluency-timer" aria-live="polite">
              0:{String(left).padStart(2, '0')}
            </span>
            <button className="quiet" onClick={() => setPhase('stop')}>
              Stop early
            </button>
          </>
        )}
        {phase === 'done' && (
          <>
            {!single && (
              <span className="chip-row" role="group" aria-label="Who read?">
                {students.map((st) => (
                  <button key={st.id} className={`chip${who === st.id ? ' on' : ''}`} aria-pressed={who === st.id} onClick={() => setWho(st.id)}>
                    {st.name}
                  </button>
                ))}
              </span>
            )}
            <button
              disabled={!who}
              onClick={() => {
                if (!who) return;
                onSave({ studentId: who, read, errors: missed });
                setPhase('ready');
                if (!single) setWho(null);
              }}
            >
              {who || single ? 'Save' : 'Pick who read'}
            </button>
            <button className="quiet" onClick={start}>
              Try again
            </button>
          </>
        )}
      </div>
      <p className="hint">
        {phase === 'ready'
          ? 'Students read across each row. Start the minute when they begin.'
          : phase === 'running'
            ? 'Tap each word they miss. Tap it again to take it back.'
            : phase === 'stop'
              ? 'Time. Tap the last word they read.'
              : `${read} words read, ${missed} error${missed === 1 ? '' : 's'}, ${read - missed} correct in a minute. Tap another word to change where they stopped.`}
      </p>
      {results.length > 0 && phase === 'ready' && (
        <ul className="fluency-result">
          {results.map((r) => (
            <li key={r.studentId}>
              Saved{single ? '' : ` for ${nameOf(r.studentId)}`}: {r.read - r.errors} correct in a minute ({r.read} read, {r.errors} error{r.errors === 1 ? '' : 's'}).
            </li>
          ))}
        </ul>
      )}
      <div className="fluency-grid">
        {rows.map((row, r) => (
          <Fragment key={r}>
            {row.map((w, c) => {
              const i = r * cols + c;
              const cls = ['fluency-word', errors.has(i) ? 'error' : '', stopAt === i ? 'stop' : '', stopAt !== null && i > stopAt ? 'after' : '']
                .filter(Boolean)
                .join(' ');
              return (
                <button key={i} className={cls} onClick={() => tap(i)} aria-label={`${w}, word ${i + 1}`}>
                  {w}
                </button>
              );
            })}
            <span className="fluency-count">{(r + 1) * cols}</span>
          </Fragment>
        ))}
      </div>
      {showing && (
        <StudentView
          text={rows.map((r) => r.join('  ')).join('\n')}
          style="grid"
          onBack={() => undefined}
          onNext={() => undefined}
          onClose={() => setShowing(false)}
        />
      )}
      {words.length === 0 && <p className="empty">No words for a fluency drill yet.</p>}
    </div>
  );
}
