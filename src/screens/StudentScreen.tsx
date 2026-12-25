import { useEffect, useRef, useState } from 'react';
import { isForScreen, openScreenLink, type LinkStatus, type ScreenLink, type ScreenStyle } from '../lib/screens';
import type { JoinInfo } from '../lib/useScreens';
import { isPictureUrl } from '../lib/pictures';

/** The page between lesson parts: the part's name, big, and a reminder picture. */
export function DividerPage({ title, step, picture }: { title: string; step?: string; picture?: string }) {
  return (
    <div className="divider-page">
      {step && <p className="divider-step">{step}</p>}
      <h2 className="divider-title">{title}</h2>
      {picture && <img className="divider-picture" src={picture} alt="" />}
    </div>
  );
}

const NAME_KEY = 'og-lesson-app:screen-name';
export const SCREEN_NAMES = ['Screen 1', 'Screen 2', 'Screen 3', 'Screen 4', 'Screen 5', 'Screen 6', 'Screen 7', 'Screen 8'];

function loadName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

/** A student's iPad: shows whatever the teacher's device sends, big. */
export default function StudentScreen({ join, onLeave }: { join: JoinInfo; onLeave: () => void }) {
  const [name, setName] = useState(loadName);
  const [status, setStatus] = useState<LinkStatus>('connecting');
  const [shown, setShown] = useState<{ text: string; style: ScreenStyle; choices?: string[] } | null>(null);
  const [divider, setDivider] = useState<{ title: string; step?: string; picture?: string } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const link = useRef<ScreenLink | null>(null);

  useEffect(() => {
    if (!name) return;
    let cancelled = false;
    let opened: ScreenLink | null = null;
    openScreenLink(
      { code: join.code, cloud: join.url && join.anonKey ? { url: join.url, anonKey: join.anonKey } : null },
      (m) => {
        if (m.type === 'show' && isForScreen(m.to, name)) {
          setShown({ text: m.text, style: m.style, choices: m.choices });
          setDivider(null);
          setPicked(null);
        } else if (m.type === 'divider' && isForScreen(m.to, name)) {
          setDivider({ title: m.title, step: m.step, picture: m.picture && isPictureUrl(m.picture) ? m.picture : undefined });
          setShown(null);
        } else if (m.type === 'clear' && isForScreen(m.to, name)) {
          setShown(null);
          setDivider(null);
        }
      },
      (s) => {
        if (cancelled) return;
        setStatus(s);
        if (s === 'open') void opened?.send({ type: 'hello', screen: name });
      },
    )
      .then((l) => {
        if (cancelled) return l.close();
        opened = l;
        link.current = l;
        void l.send({ type: 'hello', screen: name });
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
      opened?.close();
    };
  }, [join.code, join.url, join.anonKey, name]);

  if (!name) {
    return (
      <div className="student-screen setup">
        <h2>Which screen is this?</h2>
        <p className="hint">Pick a number for this iPad. Your teacher can send to all screens or just this one.</p>
        <div className="chip-row">
          {SCREEN_NAMES.map((n) => (
            <button
              key={n}
              className="chip big"
              onClick={() => {
                try {
                  localStorage.setItem(NAME_KEY, n);
                } catch {
                  /* storage blocked */
                }
                setName(n);
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <button onClick={onLeave}>Leave student screen</button>
      </div>
    );
  }

  return (
    <div className={`student-screen ${divider ? 'divider' : shown?.choices ? 'choosing' : (shown?.style ?? '')}`} aria-label="Student screen">
      {divider ? (
        <DividerPage {...divider} />
      ) : shown?.choices ? (
        <div className={`choice-field n${shown.choices.length}`}>
          {shown.choices.map((c) => (
            <button
              key={c}
              className={picked === c ? 'choice picked' : 'choice'}
              onClick={() => {
                setPicked(c);
                void link.current?.send({ type: 'answer', screen: name, target: shown.text, picked: c });
              }}
            >
              {c}
            </button>
          ))}
        </div>
      ) : shown ? (
        <span className="student-text">{shown.text}</span>
      ) : (
        <span className="screen-wait">Ready</span>
      )}
      <div className="screen-corner">
        <span>
          {name} ·{' '}
          {status === 'open' ? 'connected' : status === 'connecting' ? 'connecting…' : status === 'error' ? 'trying again…' : 'closed'}
        </span>
        <button
          onClick={() => {
            try {
              localStorage.removeItem(NAME_KEY);
            } catch {
              /* storage blocked */
            }
            setName('');
          }}
        >
          Change screen
        </button>
        <button onClick={onLeave}>Leave</button>
      </div>
    </div>
  );
}
