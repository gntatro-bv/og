import { useState } from 'react';
import { cleanScreenCode } from '../lib/screens';
import { joinLink, useScreens, type JoinInfo } from '../lib/useScreens';
import { cleanUrl } from '../lib/cloud';
import { useConfirm } from '../lib/confirm';
import JoinQr from '../screens/JoinQr';

export default function ScreensSettings({ onJoin }: { onJoin: (j: JoinInfo) => void }) {
  const screens = useScreens();
  const confirm = useConfirm();
  const [message, setMessage] = useState('');
  const [code, setCode] = useState('');
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [qr, setQr] = useState(false);
  if (!screens) return null;
  const { setup, change, cloud, status } = screens;

  const info: JoinInfo =
    setup.mode === 'supabase' && cloud ? { code: setup.code, url: cloud.url, anonKey: cloud.anonKey } : { code: setup.code };
  const link = joinLink(window.location.href, info);

  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(ok);
    } catch {
      setMessage('This browser would not let me copy.');
    }
  };

  const typedCode = cleanScreenCode(code);

  return (
    <section>
      <h2>Student screens</h2>
      <p className="hint">
        Student iPads show the card, word or sentence you're on, big, with nothing else on the screen. Only that text is
        sent, never a student's name, and it's locked with the screen code.
      </p>

      <div className="form-card">
        <h3>This device runs the lesson</h3>
        <label className="tick">
          <input type="radio" checked={setup.mode === 'device'} onChange={() => change({ mode: 'device' })} />
          Other tabs or windows on this device (to try it out, or for a second screen)
        </label>
        <label className="tick">
          <input type="radio" checked={setup.mode === 'supabase'} onChange={() => change({ mode: 'supabase' })} />
          Student iPads, through Supabase
        </label>
        {setup.mode === 'supabase' && !cloud && (
          <p className="notice">Connect Supabase first (Settings → Supabase). Screens use the same project address and key.</p>
        )}
        <p className="field-label">What students see</p>
        <div className="chip-row" role="group" aria-label="What students see">
          {([0, 2, 3, 4] as const).map((n) => (
            <button
              key={n}
              className={(setup.choices ?? 0) === n ? 'chip on' : 'chip'}
              aria-pressed={(setup.choices ?? 0) === n}
              onClick={() => change({ choices: n })}
            >
              {n === 0 ? 'The card or word' : `Pick from ${n}`}
            </button>
          ))}
        </div>
        <p className="hint">
          Pick from 2, 3 or 4: you say the sound or word, and students point to or tap it, which works well for AAC users.
          Their picks show up in the bar at the top. In this mode the auditory drill goes to the screens too.
        </p>
        <p className="label">Screen code</p>
        <p className="vault-code">{setup.code}</p>
        <div className="form-actions">
          <button className={setup.on ? '' : 'primary'} onClick={() => change({ on: !setup.on })}>
            {setup.on ? 'Turn screens off' : 'Turn screens on'}
          </button>
          <button
            onClick={async () => {
              if (await confirm('Make a new screen code? Screens using the old code stop getting anything.', 'Make a new code')) screens.newCode();
            }}
          >
            New screen code
          </button>
        </div>
        {setup.on && (
          <p className="hint">
            {status === 'open'
              ? `On. ${screens.screens.length} screen${screens.screens.length === 1 ? '' : 's'} joined${screens.screens.length ? `: ${screens.screens.join(', ')}` : ''}.`
              : status === 'off'
                ? 'Waiting for Supabase to be connected.'
                : status === 'connecting'
                  ? 'Connecting…'
                  : "Can't reach the screens right now. Trying again."}
          </p>
        )}
        <p className="label">Join student screens</p>
        <p className="hint">
          Scan a QR code with each student iPad's camera, or open this link on it{setup.mode === 'device' ? ' (or another tab on this device)' : ''}. It holds the screen code
          {setup.mode === 'supabase' ? " and your Supabase address and public key, but not your vault code, so a student screen can't open your data" : ''}.
        </p>
        <div className="form-actions">
          <button className="primary" onClick={() => setQr(true)}>
            Show QR codes to scan
          </button>
          <button onClick={() => copy(link, 'Join link copied.')}>Copy join link</button>
        </div>
        {qr && <JoinQr onClose={() => setQr(false)} />}
      </div>

      <div className="form-card">
        <h3>Use this device as a student screen</h3>
        <p className="hint">Or open the join link on it. Enter the screen code from the teacher's device.</p>
        <label>
          Screen code
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABCD-EFGH-JKMN-PQRS" />
        </label>
        <label>
          Supabase project address (leave empty for this device only)
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" />
        </label>
        <label>
          Supabase anon (public) key
          <input value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
        <div className="form-actions">
          <button
            className="primary"
            disabled={!typedCode || (!!url.trim() !== !!key.trim())}
            onClick={() => typedCode && onJoin(url.trim() && key.trim() ? { code: typedCode, url: cleanUrl(url), anonKey: key.trim() } : { code: typedCode })}
          >
            Start student screen
          </button>
        </div>
      </div>
      {message && <p className="notice">{message}</p>}
    </section>
  );
}
