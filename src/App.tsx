import { useState } from 'react';
import JoinQr from './screens/JoinQr';
import { loadJoin, parseJoinHash, saveJoin, ScreensProvider, useScreens, type JoinInfo } from './lib/useScreens';
import StudentScreen, { SCREEN_NAMES } from './screens/StudentScreen';
import { useAppData } from './lib/useAppData';
import { useCloudSync } from './lib/useCloudSync';
import { statusText } from './settings/CloudSettings';
import Drill from './drill/Drill';
import LessonPage from './lesson/LessonPage';
import ReportPage from './report/ReportPage';
import SettingsPage from './settings/SettingsPage';
import ResourcesPage from './resources/ResourcesPage';

type Page = 'lesson' | 'drill' | 'auditory' | 'report' | 'resources' | 'settings';

const PAGES: { id: Page; label: string }[] = [
  { id: 'lesson', label: 'Lesson' },
  { id: 'drill', label: 'Visual drill' },
  { id: 'auditory', label: 'Auditory drill' },
  { id: 'report', label: 'Report' },
  { id: 'resources', label: 'Resources' },
  { id: 'settings', label: 'Settings' },
];

export default function App() {
  // A join link ("#screen=...") or a saved join makes this device a student screen.
  const [join, setJoin] = useState<JoinInfo | null>(() => {
    const fromLink = typeof window !== 'undefined' ? parseJoinHash(window.location.hash) : null;
    if (fromLink) saveJoin(fromLink);
    return fromLink ?? loadJoin();
  });
  if (join) {
    return (
      <StudentScreen
        join={join}
        onLeave={() => {
          saveJoin(null);
          if (window.location.hash.includes('screen=')) history.replaceState(null, '', window.location.pathname + window.location.search);
          setJoin(null);
        }}
      />
    );
  }
  return (
    <ScreensProvider>
      <TeacherApp
        onJoin={(j) => {
          saveJoin(j);
          setJoin(j);
        }}
      />
    </ScreensProvider>
  );
}

function ScreensBar() {
  const screens = useScreens();
  const [qr, setQr] = useState(false);
  if (!screens || !screens.setup.on) return null;
  const { status, target, setTarget } = screens;
  return (
    <div className="screens-bar">
      <span>
        Student screens:{' '}
        {status === 'open'
          ? `${screens.screens.length} joined`
          : status === 'off'
            ? 'waiting for Supabase'
            : status === 'connecting'
              ? 'connecting…'
              : 'not reachable, trying again'}
      </span>
      <label>
        Send to
        <select value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="all">All screens</option>
          {[...new Set([...screens.screens, ...SCREEN_NAMES])].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        Show
        <select
          value={screens.setup.choices ?? 0}
          onChange={(e) => screens.change({ choices: Number(e.target.value) as 0 | 2 | 3 | 4 })}
        >
          <option value={0}>The card or word</option>
          <option value={2}>Pick from 2</option>
          <option value={3}>Pick from 3</option>
          <option value={4}>Pick from 4</option>
        </select>
      </label>
      {screens.answers.length > 0 && (
        <span className="answers" aria-live="polite">
          {screens.answers.map((a) => (
            <span key={a.screen} className={a.picked === a.target ? 'answer right' : 'answer wrong'}>
              {a.screen.replace('Screen ', '#')}: {a.picked} {a.picked === a.target ? '✓' : '✗'}
            </span>
          ))}
        </span>
      )}
      <button onClick={() => setQr(true)}>QR codes</button>
      {qr && <JoinQr onClose={() => setQr(false)} />}
      <button onClick={screens.clear}>Clear screens</button>
      <button onClick={() => screens.change({ on: false })}>Turn off</button>
    </div>
  );
}

function TeacherApp({ onJoin }: { onJoin: (j: JoinInfo) => void }) {
  const { data, update, replace, canSave } = useAppData();
  const cloudSync = useCloudSync(data, replace);
  const [page, setPage] = useState<Page>('lesson');

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <h1>Structured Literacy</h1>
          {cloudSync.status.kind !== 'off' && (
            <span className={cloudSync.status.kind === 'error' ? 'cloud-chip error' : 'cloud-chip'}>{statusText(cloudSync.status)}</span>
          )}
          <nav className="main-nav" aria-label="Main">
            {PAGES.map((p) => (
              <button
                key={p.id}
                className={page === p.id ? 'tab active' : 'tab'}
                aria-current={page === p.id ? 'page' : undefined}
                onClick={() => setPage(p.id)}
              >
                {p.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <ScreensBar />
      {!canSave && (
        <p className="notice">
          This browser isn't letting the app save, so changes last only until you close this page. Use Settings → Backup
          to copy your work out.
        </p>
      )}
      {!!data.prefs.whAddedNotice?.length && (
        <div className="notice" role="status">
          <p>
            wh /w/ is now skill 10, and every later skill moved up one. These were already past skill 9, so the app now
            counts wh as covered for them, though it hasn't been taught: {data.prefs.whAddedNotice.join(', ')}.
          </p>
          <button onClick={() => update((d) => ({ ...d, prefs: { ...d.prefs, whAddedNotice: undefined } }))}>Got it</button>
        </div>
      )}
      <main>
        {page === 'lesson' && <LessonPage data={data} update={update} />}
        {page === 'drill' && <Drill key="visual" kind="visual-drill" data={data} update={update} />}
        {page === 'auditory' && <Drill key="auditory" kind="auditory-drill" data={data} update={update} />}
        {page === 'report' && <ReportPage data={data} update={update} />}
        {page === 'resources' && <ResourcesPage />}
        {page === 'settings' && <SettingsPage data={data} update={update} replace={replace} cloud={cloudSync} onJoin={onJoin} />}
      </main>
    </div>
  );
}
