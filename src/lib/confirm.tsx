// An "Are you sure?" box drawn inside the page. The browser's own confirm()
// pop-up is blocked when the app runs inside another page (like a test link),
// so the app asks with this instead.

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type Ask = (message: string, okLabel?: string) => Promise<boolean>;

const ConfirmContext = createContext<Ask>(async () => false);

export function useConfirm(): Ask {
  return useContext(ConfirmContext);
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<{ message: string; okLabel: string; resolve: (ok: boolean) => void } | null>(
    null,
  );

  const ask = useCallback<Ask>(
    (message, okLabel = 'Yes') => new Promise<boolean>((resolve) => setPending({ message, okLabel, resolve })),
    [],
  );

  const answer = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {pending && (
        <div className="overlay" role="alertdialog" aria-label="Please confirm">
          <div className="panel">
            {pending.message.split('\n').map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            <div className="form-actions">
              <button className="primary big" onClick={() => answer(true)}>
                {pending.okLabel}
              </button>
              <button className="big" onClick={() => answer(false)} autoFocus>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
