// The mastery-pointer rules. Everything that is "gated" (visual drill,
// word lists, and later the other components) asks these functions which
// skills are in play.

import type { AppData, Card, Group, Skill, SkillSettings, Student, Word } from './types';

export function sortedSkills(skills: Skill[]): Skill[] {
  return [...skills].sort((a, b) => a.position - b.position);
}

/** Skills from the first one up to and including the pointer. */
export function skillsThroughPointer(skills: Skill[], pointerSkillId: string | null): Skill[] {
  if (!pointerSkillId) return [];
  const ordered = sortedSkills(skills);
  const pointer = ordered.find((s) => s.id === pointerSkillId);
  if (!pointer) return [];
  return ordered.filter((s) => s.position <= pointer.position);
}

/**
 * The skills in play for one set of settings.
 * "ticked" narrows the through-pointer set; ticks past the pointer are ignored.
 */
export function activeSkills(skills: Skill[], settings: SkillSettings): Skill[] {
  const upTo = skillsThroughPointer(skills, settings.pointerSkillId);
  if (settings.mode === 'through-pointer') return upTo;
  const ticked = new Set(settings.tickedSkillIds);
  return upTo.filter((s) => ticked.has(s.id));
}

/** Reading drives the visual drill and reading parts; spelling drives the auditory drill and spelling parts. */
export type Track = 'reading' | 'spelling';

/** Settings for one track: spelling swaps in its own pointer when it has one. */
export function trackSettings(settings: SkillSettings, track: Track): SkillSettings {
  if (track === 'spelling' && settings.spellingPointerSkillId !== undefined) {
    return { ...settings, pointerSkillId: settings.spellingPointerSkillId };
  }
  return settings;
}

/** The group a student belongs to (first match), if any. */
export function groupForStudent(groups: Group[], studentId: string): Group | undefined {
  return groups.find((g) => g.studentIds.includes(studentId));
}

/** The settings that actually apply to a student: their own, or their group's. */
export function effectiveStudentSettings(data: Pick<AppData, 'groups'>, student: Student): SkillSettings {
  if (student.useOwnSettings) return student.settings;
  const group = groupForStudent(data.groups, student.id);
  return group ? group.settings : student.settings;
}

export function cardsForSkills(skills: Skill[]): { card: Card; skill: Skill }[] {
  return sortedSkills(skills).flatMap((skill) => skill.cards.map((card) => ({ card, skill })));
}

/** A word is usable when every skill it needs is in play. */
export function isWordInPlay(word: Word, inPlaySkillIds: Set<string>): boolean {
  return word.skillIds.length > 0 && word.skillIds.every((id) => inPlaySkillIds.has(id));
}

/**
 * Word list for a target skill (e.g. SH words after a student misses SH):
 * words that use the target skill and only use skills already in play.
 */
export function wordsForSkill(words: Word[], targetSkillId: string, inPlaySkillIds: Set<string>): Word[] {
  return words.filter((w) => w.skillIds.includes(targetSkillId) && isWordInPlay(w, inPlaySkillIds));
}

/** Simple shuffle (Fisher–Yates). `random` is injectable for tests. */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
