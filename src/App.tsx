import { useState } from 'react';
import { useAppData } from './lib/useAppData';
import { useCloudSync } from './lib/useCloudSync';
import { statusText } from './settings/CloudSettings';
import Drill from './drill/Drill';
import LessonPage from './lesson/LessonPage';
import ReportPage from './report/ReportPage';
import SettingsPage from './settings/SettingsPage';

type Page = 'lesson' | 'drill' | 'auditory' | 'report' | 'settings';

export default function App() {
  const { data, update, replace, canSave } = useAppData();
  const cloudSync = useCloudSync(data, replace);
  const [page, setPage] = useState<Page>('lesson');

  return (
    <div className="app">
      <header className="topbar">
        <h1>OG Lessons</h1>
        {cloudSync.status.kind !== 'off' && (
          <span className={cloudSync.status.kind === 'error' ? 'cloud-chip error' : 'cloud-chip'}>
            {statusText(cloudSync.status)}
          </span>
        )}
        <nav>
          <button className={page === 'lesson' ? 'tab active' : 'tab'} onClick={() => setPage('lesson')}>
            Lesson
          </button>
          <button className={page === 'drill' ? 'tab active' : 'tab'} onClick={() => setPage('drill')}>
            Visual drill
          </button>
          <button className={page === 'auditory' ? 'tab active' : 'tab'} onClick={() => setPage('auditory')}>
            Auditory drill
          </button>
          <button className={page === 'report' ? 'tab active' : 'tab'} onClick={() => setPage('report')}>
            Report
          </button>
          <button className={page === 'settings' ? 'tab active' : 'tab'} onClick={() => setPage('settings')}>
            Settings
          </button>
        </nav>
      </header>
      {!canSave && (
        <p className="notice">
          This browser isn't letting the app save, so changes last only until you close this page. Use Settings → Backup
          to copy your work out.
        </p>
      )}
      <main>
        {page === 'lesson' && <LessonPage data={data} update={update} />}
        {page === 'drill' && <Drill key="visual" kind="visual-drill" data={data} update={update} />}
        {page === 'auditory' && <Drill key="auditory" kind="auditory-drill" data={data} update={update} />}
        {page === 'report' && <ReportPage data={data} />}
        {page === 'settings' && <SettingsPage data={data} update={update} replace={replace} cloud={cloudSync} />}
      </main>
    </div>
  );
}
