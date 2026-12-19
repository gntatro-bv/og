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
import type { JoinInfo } from '../lib/useScreens';

export interface PageProps {
  data: AppData;
  update: (change: (d: AppData) => AppData) => void;
}

type Section = 'sequence' | 'people' | 'words' | 'sentences' | 'reasons' | 'drills' | 'handwriting' | 'screens' | 'cloud' | 'backup';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'sequence', label: 'Scope & sequence' },
  { id: 'people', label: 'Groups & students' },
  { id: 'words', label: 'Word bank' },
  { id: 'sentences', label: 'Sentences' },
  { id: 'reasons', label: 'Miss checkboxes' },
  { id: 'drills', label: 'Drill order' },
  { id: 'handwriting', label: 'Handwriting' },
  { id: 'screens', label: 'Student screens' },
  { id: 'cloud', label: 'Supabase' },
  { id: 'backup', label: 'Backup' },
];

export default function SettingsPage({
  cloud,
  onJoin = () => {},
  ...props
}: PageProps & { replace: (d: AppData) => void; cloud: CloudProps; onJoin?: (j: JoinInfo) => void }) {
  const [section, setSection] = useState<Section>('sequence');
  return (
    <div className="settings">
      <nav className="subtabs">
        {SECTIONS.map((s) => (
          <button key={s.id} className={section === s.id ? 'tab active' : 'tab'} onClick={() => setSection(s.id)}>
            {s.label}
          </button>
        ))}
      </nav>
      {section === 'sequence' && <ScopeSequence {...props} />}
      {section === 'people' && <GroupsStudents {...props} />}
      {section === 'words' && <WordBank {...props} />}
      {section === 'sentences' && <Sentences {...props} />}
      {section === 'reasons' && <MissReasons {...props} />}
      {section === 'drills' && <DrillSettings {...props} />}
      {section === 'handwriting' && <HandwritingSettings {...props} />}
      {section === 'screens' && <ScreensSettings onJoin={onJoin} />}
      {section === 'cloud' && <CloudSettings {...cloud} />}
      {section === 'backup' && <Backup data={props.data} replace={props.replace} />}
    </div>
  );
}
