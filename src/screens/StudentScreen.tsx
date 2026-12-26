import { useEffect, useRef, useState } from 'react';
import { cleanStyle, isForScreen, openScreenLink, type LinkStatus, type ScreenLink, type ScreenStyle } from '../lib/screens';
import ScreenText from '../ui/ScreenText';
import type { JoinInfo } from '../lib/useScreens';
import { isPictureUrl } from '../lib/pictures';
import { cleanTiles } from '../lib/tiles';
import TilesBoard from './TilesBoard';
import { cleanSchedule, cleanTokens, type DividerContent, type TokenBoard } from '../lib/screens';

/** The page between lesson parts: the part's name, big, and a reminder picture. */
export function DividerPage({ title, step, picture, schedule }: DividerContent) {
  const now = schedule?.findIndex((s) => s.state === 'now') ?? -1;
  const then = now >= 0 ? schedule?.slice(now + 1).find((s) => s.state === 'next') : undefined;
  return (
    <div className="divider-page">
      {step && <p className="divider-step">{step}</p>}
      <h2 className="divider-title">{title}</h2>
      {picture && <img className="divider-picture" src={picture} alt="" />}
      {then && <p className="divider-then">Then: {then.title}</p>}
      {schedule && (
        <ol className="schedule-strip" aria-label="Lesson schedule">
          {schedule.map((s, i) => (
            <li key={i} className={`schedule-item ${s.state}`}>
              <span className="schedule-mark" aria-hidden="true">
                {s.state === 'done' ? '✓' : i + 1}
              </span>
              <span>{s.title}</span>
              {s.state === 'done' && <span className="visually-hidden"> (done)</span>}
              {s.state === 'now' && <span className="visually-hidden"> (now)</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** A row of tokens, and the picture being worked for. */
export function TokenStrip({ board }: { board: TokenBoard }) {
  return (
    <div className="token-strip" aria-label={`${board.filled} of ${board.total} tokens`}>
      {board.reward && (
        <span className="token-reward">
          <img src={board.reward} alt="" />
          <span className="visually-hidden">Working for {board.rewardName ?? 'a reward'}</span>
        </span>
      )}
      <span className="tokens">
        {Array.from({ length: board.total }, (_, i) => (
          <span key={i} className={i < board.filled ? 'token on' : 'token'} aria-hidden="true">
            {i < board.filled ? '★' : ''}
          </span>
        ))}
      </span>
    </div>
  );
}

/** The page once every token is filled: the picture they earned. */
export function RewardPage({ board }: { board: TokenBoard }) {
  return (
    <div className="reward-page">
      <TokenStrip board={{ ...board, reward: undefined }} />
      <h2 className="divider-title">You did it!</h2>
      {board.reward && <img className="divider-picture" src={board.reward} alt="" />}
      {board.rewardName && <p className="divider-then">{board.rewardName}</p>}
    </div>
  );
}

const NAME_KEY = 'structured-literacy:screen-name';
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
  // A screen's own QR code or link names it; otherwise ask which screen this is.
  const [name, setName] = useState(() => {
    if (join.name) {
      try {
        localStorage.setItem(NAME_KEY, join.name);
      } catch {
        /* storage blocked */
      }
      return join.name;
    }
    return loadName();
  });
  const [status, setStatus] = useState<LinkStatus>('connecting');
  const [shown, setShown] = useState<{ text: string; style: ScreenStyle; choices?: string[] } | null>(null);
  const [divider, setDivider] = useState<DividerContent | null>(null);
  const [tokens, setTokens] = useState<TokenBoard | null>(null);
  const [tilesTask, setTilesTask] = useState<{ word: string; boxes: number; tiles: string[]; n: number } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const link = useRef<ScreenLink | null>(null);

  useEffect(() => {
    if (!name) return;
    let cancelled = false;
    let opened: ScreenLink | null = null;
    openScreenLink(
      { code: join.code, cloud: join.url && join.anonKey ? { url: join.url, anonKey: join.anonKey } : null },
      (m) => {
        if (m.type === 'tiles' && isForScreen(m.to, name)) {
          const task = cleanTiles(m);
          if (task) {
            setTilesTask((old) => ({ ...task, n: (old?.n ?? 0) + 1 }));
            setShown(null);
            setDivider(null);
          }
        } else if (m.type === 'show' && isForScreen(m.to, name)) {
          setShown({ text: String(m.text).slice(0, 2000), style: cleanStyle(m.style), choices: m.choices });
          setTilesTask(null);
          setDivider(null);
          setPicked(null);
        } else if (m.type === 'divider' && isForScreen(m.to, name)) {
          setDivider({
            title: String(m.title),
            step: typeof m.step === 'string' ? m.step : undefined,
            picture: typeof m.picture === 'string' && isPictureUrl(m.picture) ? m.picture : undefined,
            schedule: cleanSchedule(m.schedule),
          });
          setShown(null);
          setTilesTask(null);
        } else if (m.type === 'tokens' && isForScreen(m.to, name)) {
          const board = cleanTokens(m);
          setTokens(board && board.reward && !isPictureUrl(board.reward) ? { ...board, reward: undefined } : board);
        } else if (m.type === 'clear' && isForScreen(m.to, name)) {
          setShown(null);
          setDivider(null);
          setTilesTask(null);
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

  const earned = tokens && tokens.filled >= tokens.total ? tokens : null;
  return (
    <div
      className={`student-screen ${earned ? 'divider reward' : divider ? 'divider' : tilesTask ? 'tiles' : shown?.choices ? 'choosing' : (shown?.style ?? '')}${tokens && !earned ? ' with-tokens' : ''}`}
      aria-label="Student screen"
    >
      {tokens && !earned && <TokenStrip board={tokens} />}
      {earned ? (
        <RewardPage board={earned} />
      ) : divider ? (
        <DividerPage {...divider} />
      ) : tilesTask ? (
        <TilesBoard
          key={tilesTask.n}
          boxes={tilesTask.boxes}
          tiles={tilesTask.tiles}
          onCheck={(spelled) => void link.current?.send({ type: 'answer', screen: name, target: tilesTask.word, picked: spelled })}
        />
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
        <ScreenText text={shown.text} style={shown.style} />
      ) : (
        <span className="screen-wait">Ready</span>
      )}
      <div className="screen-corner">
        <span>
          {name} ·{' '}
          {status === 'open' ? (join.url && join.anonKey ? 'connected' : 'this device only') : status === 'connecting' ? 'connecting…' : status === 'error' ? 'trying again…' : 'closed'}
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
