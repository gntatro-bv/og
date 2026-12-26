import { useState } from 'react';
import { joinLink, useScreens, type JoinInfo } from '../lib/useScreens';
import QrCode from '../ui/QrCode';
import { SCREEN_NAMES } from './StudentScreen';

/** The join info for the screens this device runs. */
export function useJoinInfo(): JoinInfo | null {
  const screens = useScreens();
  if (!screens) return null;
  const { setup, cloud } = screens;
  return setup.mode === 'supabase' && cloud ? { code: setup.code, url: cloud.url, anonKey: cloud.anonKey } : { code: setup.code };
}

/** True when this page can't be opened from another device (a file, this computer only, or a preview frame). */
export function linkIsLocal(href: string): boolean {
  try {
    const u = new URL(href);
    return u.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(u.hostname);
  } catch {
    return true;
  }
}

/**
 * QR codes to scan with a student iPad's camera: it opens the app straight to
 * that screen, with no sign-in. Drawn on this device; nothing goes to an outside service.
 */
export default function JoinQr({ onClose }: { onClose: () => void }) {
  const info = useJoinInfo();
  const [name, setName] = useState<string>('Screen 1');
  if (!info) return null;
  const base = window.location.href;
  const link = (n?: string) => joinLink(base, { ...info, ...(n ? { name: n } : {}) });
  const print = () => {
    document.documentElement.classList.add('print-qr');
    const done = () => {
      document.documentElement.classList.remove('print-qr');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    try {
      window.print();
    } catch {
      /* printing not available */
    }
    // Some browsers don't send afterprint; tidy up shortly after either way.
    setTimeout(done, 1000);
  };

  return (
    <div className="overlay" role="dialog" aria-label="Scan to join">
      <div className="panel qr-panel">
        <h3>Scan to join</h3>
        <p className="hint">
          Open the camera on a student iPad and point it at the code. It opens this app as that screen, with no sign-in.
        </p>
        <div className="chip-row" role="radiogroup" aria-label="Which screen">
          {SCREEN_NAMES.map((n) => (
            <button key={n} role="radio" aria-checked={name === n} className={name === n ? 'chip on' : 'chip'} onClick={() => setName(n)}>
              {n.replace('Screen ', '')}
            </button>
          ))}
          <button role="radio" aria-checked={name === ''} className={name === '' ? 'chip on' : 'chip'} onClick={() => setName('')}>
            Any
          </button>
        </div>
        <div className="qr-big">
          <QrCode text={link(name || undefined)} label={name ? `QR code for ${name}` : 'QR code for any screen'} size={280} />
          <p className="qr-caption">{name || 'The iPad picks its number'}</p>
        </div>
        {!info.url && (
          <p className="notice">
            These codes only reach other tabs on this device. For a student iPad or phone, choose Student iPads, through
            Supabase, in Settings → Student screens.
          </p>
        )}
        {linkIsLocal(base) && (
          <p className="notice">
            This page's address only works on this device, so other iPads can't open these codes yet. They work once the app
            is at its web address.
          </p>
        )}
        {info.url && (
          <p className="hint">The codes hold the screen code and your Supabase address and public key, but not your vault code.</p>
        )}
        <div className="form-actions">
          <button className="primary big" onClick={onClose}>
            Done
          </button>
          <button onClick={print}>Print codes for all 8 screens</button>
        </div>
        <p className="hint">A printed code keeps working until you make a new screen code.</p>
      </div>
      <div className="qr-print" aria-hidden="true">
        {SCREEN_NAMES.map((n) => (
          <div key={n} className="qr-card">
            <QrCode text={link(n)} label={n} size={220} />
            <p>{n}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
