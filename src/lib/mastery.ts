// Mastery check: how often each skill's cards were missed when they came up
// in drills, so the teacher can see when a group is ready for the next skill.
//
// Drills log misses only, so "came up" comes from each drill session's list of
// cards shown. One chance = one student seeing one card in one drill.

import { activeSkills, sortedSkills } from './gating';
import { targetSettings, targetStudentIds, type DrillTarget } from './drill';
import type { AppData, Skill } from './types';

export interface SkillCheck {
  skill: Skill;
  /** Drills (visual or auditory) where this skill's cards came up. */
  drills: number;
  chances: number;
  misses: number;
  /** Share of chances that were correct, 0 to 1; null when the skill hasn't come up. */
  accuracy: number | null;
}

const DRILLS = new Set(['visual-drill', 'auditory-drill']);

export function skillChecks(data: AppData, target: DrillTarget, from: string, to: string): SkillCheck[] {
  const settings = targetSettings(data, target);
  if (!settings) return [];
  const who = new Set(targetStudentIds(data, target));
  const sessions = data.sessions.filter(
    (s) => DRILLS.has(s.component) && s.date >= from && s.date <= to && s.studentIds.some((id) => who.has(id)),
  );
  const sessionIds = new Set(sessions.map((s) => s.id));
  return activeSkills(data.skills, settings)
    .filter((skill) => skill.cards.length > 0)
    .map((skill) => {
      const cardIds = new Set(skill.cards.map((c) => c.id));
      let drills = 0;
      let chances = 0;
      for (const s of sessions) {
        const shown = s.cardIds.filter((id) => cardIds.has(id)).length;
        if (!shown) continue;
        drills++;
        chances += shown * s.studentIds.filter((id) => who.has(id)).length;
      }
      const misses = data.misses.filter((m) => sessionIds.has(m.sessionId) && who.has(m.studentId) && cardIds.has(m.cardId)).length;
      return { skill, drills, chances, misses, accuracy: chances ? Math.max(0, chances - misses) / chances : null };
    });
}

export interface PointerAdvice {
  /** The pointer skill (the newest in play). */
  current: Skill;
  next: Skill | null;
  check: SkillCheck;
  ready: boolean;
}

/** Enough drills (3) and enough right (90%) on the pointer skill means ready to move on. */
export const READY_DRILLS = 3;
export const READY_ACCURACY = 0.9;

export function pointerAdvice(data: AppData, target: DrillTarget, from: string, to: string): PointerAdvice | null {
  const settings = targetSettings(data, target);
  if (!settings?.pointerSkillId || settings.mode !== 'through-pointer') return null;
  const ordered = sortedSkills(data.skills);
  const i = ordered.findIndex((s) => s.id === settings.pointerSkillId);
  if (i < 0) return null;
  const check = skillChecks(data, target, from, to).find((c) => c.skill.id === settings.pointerSkillId);
  if (!check) return null;
  const ready = check.drills >= READY_DRILLS && check.accuracy !== null && check.accuracy >= READY_ACCURACY;
  return { current: ordered[i], next: ordered[i + 1] ?? null, check, ready };
}

/** Move the pointer one skill on, for a group or for a student who uses their own settings. */
export function movePointer(data: AppData, target: DrillTarget, skillId: string): AppData {
  if (target.kind === 'group') {
    return {
      ...data,
      groups: data.groups.map((g) => (g.id === target.groupId ? { ...g, settings: { ...g.settings, pointerSkillId: skillId } } : g)),
    };
  }
  return {
    ...data,
    students: data.students.map((s) =>
      s.id === target.studentId ? { ...s, settings: { ...s.settings, pointerSkillId: skillId } } : s,
    ),
  };
}
