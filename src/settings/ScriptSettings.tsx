import { COMPONENT_LABEL } from '../lib/lesson';
import { DEFAULT_SCRIPTS } from '../lib/scripts';
import { LESSON_COMPONENTS, type LessonComponent } from '../lib/types';
import type { PageProps } from './SettingsPage';

export default function ScriptSettings({ data, update }: PageProps) {
  const save = (c: LessonComponent, text: string | undefined) =>
    update((d) => {
      const scripts = { ...(d.prefs.scripts ?? {}) };
      if (text === undefined) delete scripts[c];
      else scripts[c] = text;
      return { ...d, prefs: { ...d.prefs, scripts } };
    });

  return (
    <section>
      <h2>Para scripts</h2>
      <p className="hint">
        The <strong>Para view</strong> button in a lesson hides the planning buttons and the list of parts, and shows what to
        say and do at the top of each part. It stays on for that device, so a para's iPad opens in para view. Change any
        script here to match how you teach it.
      </p>
      {LESSON_COMPONENTS.map((c) => {
        const own = data.prefs.scripts?.[c];
        return (
          <div key={c} className="form-card">
            <label>
              {COMPONENT_LABEL[c]}
              <textarea
                rows={3}
                value={own ?? DEFAULT_SCRIPTS[c]}
                onChange={(e) => save(c, e.target.value)}
                aria-label={`Script for ${COMPONENT_LABEL[c]}`}
              />
            </label>
            {own !== undefined && own !== DEFAULT_SCRIPTS[c] && (
              <button className="quiet" onClick={() => save(c, undefined)}>
                Back to the starting script
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
