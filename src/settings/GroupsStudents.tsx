import { useState } from 'react';
import { groupForStudent } from '../lib/gating';
import { blankSettings } from '../lib/seed';
import { newId } from '../lib/store';
import type { Group, Student } from '../lib/types';
import type { PageProps } from './SettingsPage';
import SkillSettingsEditor, { AuditoryCountField } from './SkillSettingsEditor';
import { useConfirm } from '../lib/confirm';
import PaGoalEditor from './PaGoalEditor';

export default function GroupsStudents({ data, update }: PageProps) {
  const [newGroup, setNewGroup] = useState('');
  const [newStudent, setNewStudent] = useState('');
  const confirm = useConfirm();

  const saveGroup = (group: Group) =>
    update((d) => ({ ...d, groups: d.groups.map((g) => (g.id === group.id ? group : g)) }));
  const saveStudent = (student: Student) =>
    update((d) => ({ ...d, students: d.students.map((s) => (s.id === student.id ? student : s)) }));

  const addGroup = () => {
    if (!newGroup.trim()) return;
    update((d) => ({
      ...d,
      groups: [...d.groups, { id: newId('gr'), name: newGroup.trim(), studentIds: [], settings: blankSettings() }],
    }));
    setNewGroup('');
  };

  const addStudent = () => {
    if (!newStudent.trim()) return;
    update((d) => ({
      ...d,
      students: [
        ...d.students,
        { id: newId('st'), name: newStudent.trim(), useOwnSettings: true, settings: blankSettings() },
      ],
    }));
    setNewStudent('');
  };

  /** A student is in at most one group, so moving them takes them out of any other. */
  const setStudentGroup = (studentId: string, groupId: string) =>
    update((d) => ({
      ...d,
      groups: d.groups.map((g) => {
        const without = g.studentIds.filter((id) => id !== studentId);
        return { ...g, studentIds: g.id === groupId ? [...without, studentId] : without };
      }),
    }));

  const removeGroup = async (group: Group) => {
    if (!(await confirm(`Delete the group "${group.name}"? Students stay; past miss data is kept.`, 'Delete'))) return;
    update((d) => ({ ...d, groups: d.groups.filter((g) => g.id !== group.id) }));
  };

  const removeStudent = async (student: Student) => {
    if (!(await confirm(`Delete ${student.name}? Their past miss data is kept but will show as an unknown student.`, 'Delete')))
      return;
    update((d) => ({
      ...d,
      students: d.students.filter((s) => s.id !== student.id),
      groups: d.groups.map((g) => ({ ...g, studentIds: g.studentIds.filter((id) => id !== student.id) })),
    }));
  };

  return (
    <section>
      <h2>Groups</h2>
      <p className="hint">The group pointer drives group lessons. Students follow it unless you give them their own.</p>
      {data.groups.map((group) => (
        <div key={group.id} className="form-card">
          <div className="card-head">
            <input
              className="title-input"
              value={group.name}
              onChange={(e) => saveGroup({ ...group, name: e.target.value })}
              aria-label="Group name"
            />
            <button className="danger" onClick={() => removeGroup(group)}>
              Delete group
            </button>
          </div>
          <p className="members">
            Students:{' '}
            {group.studentIds.length === 0
              ? 'none yet (add them below)'
              : group.studentIds.map((id) => data.students.find((s) => s.id === id)?.name ?? 'unknown').join(', ')}
          </p>
          <SkillSettingsEditor
            skills={data.skills}
              redWords={data.redWords}
            value={group.settings}
            onChange={(settings) => saveGroup({ ...group, settings })}
          />
        </div>
      ))}
      <div className="inline-add">
        <input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} placeholder="New group name" />
        <button className="primary" onClick={addGroup}>
          + Add group
        </button>
      </div>

      <h2>Students</h2>
      <p className="hint">This data stays on this device for now. Use first names or initials only.</p>
      {data.students.map((student) => {
        const group = groupForStudent(data.groups, student.id);
        return (
          <div key={student.id} className="form-card">
            <div className="card-head">
              <input
                className="title-input"
                value={student.name}
                onChange={(e) => saveStudent({ ...student, name: e.target.value })}
                aria-label="Student name"
              />
              <button className="danger" onClick={() => removeStudent(student)}>
                Delete student
              </button>
            </div>
            <label>
              Group
              <select value={group?.id ?? ''} onChange={(e) => setStudentGroup(student.id, e.target.value)}>
                <option value="">(no group)</option>
                {data.groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            {group && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={student.useOwnSettings}
                  onChange={(e) =>
                    saveStudent({
                      ...student,
                      useOwnSettings: e.target.checked,
                      // Start their own settings as a copy of the group's, so nothing jumps.
                      settings: e.target.checked && !student.settings.pointerSkillId ? { ...group.settings } : student.settings,
                    })
                  }
                />
                Use this student's own pointer instead of the group's
              </label>
            )}
            {!group || student.useOwnSettings ? (
              <SkillSettingsEditor
                skills={data.skills}
              redWords={data.redWords}
                value={student.settings}
                onChange={(settings) => saveStudent({ ...student, settings })}
              />
            ) : (
              <>
                <p className="hint">Following {group.name}'s pointer.</p>
                <AuditoryCountField
                  value={student.settings.auditoryCount}
                  onChange={(auditoryCount) =>
                    saveStudent({ ...student, settings: { ...student.settings, auditoryCount } })
                  }
                />
              </>
            )}
            <PaGoalEditor value={student.paGoal} onChange={(paGoal) => saveStudent({ ...student, paGoal })} />
          </div>
        );
      })}
      <div className="inline-add">
        <input value={newStudent} onChange={(e) => setNewStudent(e.target.value)} placeholder="New student" />
        <button className="primary" onClick={addStudent}>
          + Add student
        </button>
      </div>
    </section>
  );
}
