import { useState } from 'react';
import { useAppData } from './lib/useAppData';
import VisualDrill from './drill/VisualDrill';
import SettingsPage from './settings/SettingsPage';

type Page = 'drill' | 'settings';

export default function App() {
  const { data, update, replace } = useAppData();
  const [page, setPage] = useState<Page>('drill');

  return (
    <div className="app">
      <header className="topbar">
        <h1>OG Lessons</h1>
        <nav>
          <button className={page === 'drill' ? 'tab active' : 'tab'} onClick={() => setPage('drill')}>
            Visual drill
          </button>
          <button className={page === 'settings' ? 'tab active' : 'tab'} onClick={() => setPage('settings')}>
            Settings
          </button>
        </nav>
      </header>
      <main>
        {page === 'drill' && <VisualDrill data={data} update={update} />}
        {page === 'settings' && <SettingsPage data={data} update={update} replace={replace} />}
      </main>
    </div>
  );
}
