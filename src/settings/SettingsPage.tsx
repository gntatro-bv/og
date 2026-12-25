import { useState } from 'react';
import type { AppData } from '../lib/types';
import ScopeSequence from './ScopeSequence';
import GroupsStudents from './GroupsStudents';
import WordBank from './WordBank';
import Sentences from './Sentences';
import MissReasons from './MissReasons';
import Backup from './Backup';
import DrillSettings from './DrillSettings';
import HandwritingSettings from './HandwritingSettings';
import CloudSettings, { type CloudProps } from './CloudSettings';
import ScreensSettings from './ScreensSettings';
import DividerSettings from './DividerSettings';
import ScriptSettings from './ScriptSettings';
import RedWordSettings from './RedWordSettings';
import type { JoinInfo } from '../lib/useScreens';

export interface PageProps {
  data: AppData;
  update: (change: (d: AppData) => AppData) => void;
}

type Section = 'sequence' | 'people' | 'words' | 'red' | 'sentences' | 'reasons' | 'drills' | 'handwriting' | 'scripts' | 'screens' | 'dividers' | 'cloud' | 'backup';

const SECTIONS: { id: Section; label: string; group: string }[] = [
  { id: 'people', label: 'Groups & students', group: 'Students' },
  { id: 'sequence', label: 'Scope & sequence', group: 'Teaching' },
  { id: 'words', label: 'Word bank', group: 'Teaching' },
  { id: 'red', label: 'Red words', group: 'Teaching' },
  { id: 'sentences', label: 'Sentences', group: 'Teaching' },
  { id: 'reasons', label: 'Miss checkboxes', group: 'Teaching' },
  { id: 'drills', label: 'Drill order', group: 'Teaching' },
  { id: 'handwriting', label: 'Handwriting', group: 'Teaching' },
  { id: 'scripts', label: 'Para scripts', group: 'Teaching' },
  { id: 'screens', label: 'Student screens', group: 'Devices & data' },
  { id: 'dividers', label: 'Divider pages', group: 'Devices & data' },
  { id: 'cloud', label: 'Supabase', group: 'Devices & data' },
  { id: 'backup', label: 'Backup', group: 'Devices & data' },
];

export default function SettingsPage({
  cloud,
  onJoin = () => {},
  ...props
}: PageProps & { replace: (d: AppData) => void; cloud: CloudProps; onJoin?: (j: JoinInfo) => void }) {
  const [section, setSection] = useState<Section>('people');
  const groups = [...new Set(SECTIONS.map((x) => x.group))];
  return (
    <div className="settings">
      <nav className="settings-nav" aria-label="Settings sections">
        {groups.map((g) => (
          <div key={g} className="settings-nav-group">
            <p className="settings-nav-label">{g}</p>
            {SECTIONS.filter((x) => x.group === g).map((x) => (
              <button
                key={x.id}
                className={section === x.id ? 'settings-link active' : 'settings-link'}
                aria-current={section === x.id ? 'page' : undefined}
                onClick={() => setSection(x.id)}
              >
                {x.label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="settings-body">
      {section === 'sequence' && <ScopeSequence {...props} />}
      {section === 'people' && <GroupsStudents {...props} />}
      {section === 'words' && <WordBank {...props} />}
      {section === 'red' && <RedWordSettings {...props} />}
      {section === 'sentences' && <Sentences {...props} />}
      {section === 'reasons' && <MissReasons {...props} />}
      {section === 'drills' && <DrillSettings {...props} />}
      {section === 'handwriting' && <HandwritingSettings {...props} />}
      {section === 'scripts' && <ScriptSettings {...props} />}
      {section === 'screens' && <ScreensSettings onJoin={onJoin} />}
      {section === 'dividers' && <DividerSettings {...props} />}
      {section === 'cloud' && <CloudSettings {...cloud} />}
      {section === 'backup' && <Backup data={props.data} replace={props.replace} />}
      </div>
    </div>
  );
}
