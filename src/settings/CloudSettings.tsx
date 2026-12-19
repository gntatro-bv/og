import { useState } from 'react';
import type { CloudStatus } from '../lib/useCloudSync';

export interface CloudProps {
  status: CloudStatus;
  email: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  sendLink: (email: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

export function statusText(status: CloudStatus): string {
  switch (status.kind) {
    case 'off':
      return 'Saved on this device';
    case 'signed-out':
      return 'Not signed in: saved on this device only';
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

export default function CloudSettings({ status, email, signIn, sendLink, signOut }: CloudProps) {
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (status.kind === 'off') {
    return (
      <section>
        <h2>Supabase</h2>
        <p className="hint">
          This copy of the app isn't connected to Supabase, so everything stays in this browser. To connect it, the
          computer that runs the app needs a <code>.env.local</code> file with the project's address and public key.
          The README says how.
        </p>
      </section>
    );
  }

  if (email) {
    return (
      <section>
        <h2>Supabase</h2>
        <p>Signed in as {email}.</p>
        <p className={status.kind === 'error' ? 'notice error' : 'hint'}>{statusText(status)}</p>
        <button onClick={() => void signOut()}>Sign out</button>
      </section>
    );
  }

  const run = async (fn: () => Promise<string | null>, okMessage: string) => {
    setBusy(true);
    setMessage('');
    const err = await fn();
    setBusy(false);
    setMessage(err ? `That didn't work: ${err}` : okMessage);
  };

  return (
    <section>
      <h2>Supabase</h2>
      <p className="hint">
        Sign in with the same account you use for your student data app. Your OG lesson data is then saved to your
        Supabase project and shows up on any device you sign in on.
      </p>
      <form
        className="form-card"
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => signIn(address, password), 'Signed in.');
        }}
      >
        <label>
          Email
          <input type="email" autoComplete="username" value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <div className="form-actions">
          <button className="primary" type="submit" disabled={busy || !address || !password}>
            Sign in
          </button>
          <button
            type="button"
            disabled={busy || !address}
            onClick={() => void run(() => sendLink(address), 'Check your email for a sign-in link.')}
          >
            Email me a sign-in link instead
          </button>
        </div>
      </form>
      {message && <p className="notice">{message}</p>}
    </section>
  );
}
