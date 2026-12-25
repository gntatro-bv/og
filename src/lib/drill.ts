// Drills: which cards to show, and how misses are recorded.
// Only misses are recorded, never right answers.

import { activeSkills, cardsForSkills, effectiveStudentSettings, shuffle, trackSettings, type Track } from './gating';
import { localDate, newId } from './store';
import type { AppData, Card, DrillSession, LessonComponent, MissRecord, Skill, SkillSettings } from './types';

export type DrillTarget = { kind: 'group'; groupId: string } | { kind: 'student'; studentId: string };

export interface DrillCard {
  card: Card;
  skill: Skill;
}

/** The settings that drive a drill: the group's, or the student's effective ones. */
export function targetSettings(data: AppData, target: DrillTarget, track: Track = 'reading'): SkillSettings | null {
  const raw =
    target.kind === 'group'
      ? (data.groups.find((g) => g.id === target.groupId)?.settings ?? null)
      : (() => {
          const student = data.students.find((s) => s.id === target.studentId);
          return student ? effectiveStudentSettings(data, student) : null;
        })();
  return raw ? trackSettings(raw, track) : null;
}

/**
 * Cards in play for a group (group settings) or a single student (their effective settings).
 * The visual drill reads (reading pointer); the auditory drill spells (spelling pointer).
 */
export function drillCards(data: AppData, target: DrillTarget, track: Track = 'reading'): DrillCard[] {
  const settings = targetSettings(data, target, track);
  return settings ? cardsForSkills(activeSkills(data.skills, settings)) : [];
}

export function targetStudentIds(data: AppData, target: DrillTarget): string[] {
  if (target.kind === 'student') return [target.studentId];
  return data.groups.find((g) => g.id === target.groupId)?.studentIds ?? [];
}

export function startSession(
  data: AppData,
  target: DrillTarget,
  options: {
    shuffle: boolean;
    now?: Date;
    random?: () => number;
    component?: LessonComponent;
    /** Use these cards instead of every card in play (the auditory queue). */
    cards?: DrillCard[];
  } = { shuffle: true },
): { session: DrillSession; cards: DrillCard[] } {
  const now = options.now ?? new Date();
  const base = options.cards ?? drillCards(data, target);
  const cards = options.shuffle ? shuffle(base, options.random) : base;
  const session: DrillSession = {
    id: newId('ses'),
    component: options.component ?? 'visual-drill',
    startedAt: now.toISOString(),
    date: localDate(now),
    groupId: target.kind === 'group' ? target.groupId : null,
    studentIds: targetStudentIds(data, target),
    cardIds: cards.map((c) => c.card.id),
  };
  return { session, cards };
}

/** One miss record per student who missed the card. */
export function buildMisses(
  session: DrillSession,
  drillCard: DrillCard,
  studentIds: string[],
  reasonIds: string[],
  now: Date = new Date(),
): MissRecord[] {
  return studentIds.map((studentId) => ({
    id: newId('miss'),
    sessionId: session.id,
    component: session.component,
    date: session.date,
    studentId,
    cardId: drillCard.card.id,
    skillId: drillCard.skill.id,
    grapheme: drillCard.card.grapheme,
    reasonIds: [...reasonIds],
    createdAt: now.toISOString(),
  }));
}

/** Misses grouped by student, then by grapheme, for the end-of-drill summary. */
export function summarizeMisses(misses: MissRecord[]): Map<string, Map<string, MissRecord[]>> {
  const out = new Map<string, Map<string, MissRecord[]>>();
  for (const m of misses) {
    const byCard = out.get(m.studentId) ?? new Map<string, MissRecord[]>();
    const list = byCard.get(m.grapheme) ?? [];
    list.push(m);
    byCard.set(m.grapheme, list);
    out.set(m.studentId, byCard);
  }
  return out;
}
