import { useState } from 'react';
import type { CloudConfig } from '../lib/cloud';
import type { CloudStatus } from '../lib/useCloudSync';
import { formatCode, parseCode, randomSecret } from '../lib/vault';

export interface CloudProps {
  status: CloudStatus;
  config: CloudConfig | null;
  connect: (c: CloudConfig) => void;
  disconnect: () => void;
  reload: () => void;
}

export function statusText(status: CloudStatus): string {
  switch (status.kind) {
    case 'off':
      return 'Saved on this device only';
    case 'loading':
      return 'Loading from Supabase…';
    case 'saving':
      return 'Saving…';
    case 'saved':
      return `Saved to Supabase ${new Date(status.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    case 'error':
      return `Not saved to Supabase: ${status.message}`;
  }
}

export default function CloudSettings({ status, config, connect, disconnect, reload }: CloudProps) {
  const env = import.meta.env;
  const [url, setUrl] = useState(config?.url ?? env.VITE_SUPABASE_URL ?? '');
  const [anonKey, setAnonKey] = useState(config?.anonKey ?? env.VITE_SUPABASE_ANON_KEY ?? '');
  const [code, setCode] = useState('');
  const [newCode, setNewCode] = useState<string | null>(null);
  const [savedIt, setSavedIt] = useState(false);
  const [message, setMessage] = useState('');

  if (config) {
    return (
      <section>
        <h2>Supabase</h2>
        <p className={status.kind === 'error' ? 'notice error' : 'notice'}>{statusText(status)}</p>
        <p className="hint">
          Your Structured Literacy data is locked on this device before it goes to Supabase, so Supabase only holds scrambled text. To
          open it on another device, enter the same address, anon key and vault code there.
        </p>
        <div className="form-actions">
          <button onClick={reload}>Load the newest from Supabase</button>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(config.code);
                setMessage('Vault code copied.');
              } catch {
                setMessage('This browser would not let me copy.');
              }
            }}
          >
            Copy vault code
          </button>
          <button className="danger" onClick={disconnect}>
            Stop saving to Supabase on this device
          </button>
        </div>
        {message && <p className="notice">{message}</p>}
      </section>
    );
  }

  const ready = url.trim().startsWith('https://') && anonKey.trim().length > 20;

  return (
    <section>
      <h2>Supabase</h2>
      <p className="hint">
        Saves a locked copy of your Structured Literacy data to the same Supabase project as your student data app, so it's backed up
        and opens on your other devices. Like your student app, everything is locked on this device first. First run
        the SQL file once (see the README), then fill this in. Both values are under Project Settings → API in
        Supabase. Use the <strong>anon public</strong> key, never the service_role key.
      </p>
      <div className="form-card">
        <label>
          Supabase project address
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" />
        </label>
        <label>
          Anon public key
          <input value={anonKey} onChange={(e) => setAnonKey(e.target.value)} autoComplete="off" />
        </label>
      </div>

      <div className="form-card">
        <h3>First device: make a vault code</h3>
        {!newCode ? (
          <button className="primary" disabled={!ready} onClick={() => setNewCode(formatCode(randomSecret()))}>
            Make a new vault code
          </button>
        ) : (
          <>
            <p>Your vault code. Keep it somewhere safe, like a password manager. Without it the data can't be opened.</p>
            <p className="vault-code">{newCode}</p>
            <div className="form-actions">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(newCode);
                    setMessage('Vault code copied.');
                  } catch {
                    setMessage('This browser would not let me copy. Write the code down.');
                  }
                }}
              >
                Copy it
              </button>
            </div>
            <label className="check">
              <input type="checkbox" checked={savedIt} onChange={(e) => setSavedIt(e.target.checked)} /> I've saved this
              code
            </label>
            <button
              className="primary"
              disabled={!savedIt || !ready}
              onClick={() => connect({ url: url.trim(), anonKey: anonKey.trim(), code: newCode })}
            >
              Start saving to Supabase
            </button>
          </>
        )}
      </div>

      <div className="form-card">
        <h3>Another device: enter your vault code</h3>
        <label>
          Vault code
          <input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" spellCheck={false} />
        </label>
        <button
          className="primary"
          disabled={!ready || !parseCode(code)}
          onClick={() => connect({ url: url.trim(), anonKey: anonKey.trim(), code: code.trim() })}
        >
          Open my Structured Literacy data
        </button>
        <p className="hint">
          This replaces what's on this device with the copy in Supabase. This device's copy is set aside in the browser
          first, just in case.
        </p>
      </div>
      {message && <p className="notice">{message}</p>}
    </section>
  );
}
