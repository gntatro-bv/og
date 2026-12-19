import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserStore, type Store } from './store';
import type { AppData } from './types';

/** Loads the app data once and saves every change straight away. */
export function useAppData(store: Store = new BrowserStore()) {
  const storeRef = useRef(store);
  const [data, setData] = useState<AppData>(() => storeRef.current.load());

  useEffect(() => {
    storeRef.current.save(data);
  }, [data]);

  const update = useCallback((change: (draft: AppData) => AppData) => {
    setData((prev) => change(prev));
  }, []);

  const canSave = !(storeRef.current instanceof BrowserStore) || storeRef.current.canSave;
  return { data, update, replace: setData, canSave };
}
