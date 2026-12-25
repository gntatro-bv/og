// A lesson written out as a plan, part by part, to print or copy.

import { buildAuditoryQueue } from './auditory';
import { drillCards, targetSettings } from './drill';
import { letterOfTheDay } from './handwriting';
import { COMPONENT_LABEL, lessonTarget, skillName } from './lesson';
import type { AppData, Lesson } from './types';

export interface PlanSection {
  title: string;
  /** What to show or say, e.g. the words. */
  items: string[];
  /** A short line about the part, e.g. "6 cards". */
  note?: string;
  notes?: string;
  /** Show the items one per line (sentences, goals) rather than in a row. */
  asList?: boolean;
}

export interface Plan {
  heading: string;
  sub: string;
  sections: PlanSection[];
}

export function lessonPlan(data: AppData, lesson: Lesson): Plan {
  const target = lessonTarget(lesson);
  const who = lesson.groupId
    ? (data.groups.find((g) => g.id === lesson.groupId)?.name ?? 'Removed group')
    : (data.students.find((s) => s.id === lesson.studentIds[0])?.name ?? 'Removed student');
  const studentNames = lesson.studentIds.map((id) => data.students.find((s) => s.id === id)?.name ?? 'Unknown');
  const wordsOf = (ids?: string[]) => (ids ?? []).map((id) => data.words.find((w) => w.id === id)?.text ?? '').filter(Boolean);

  const sections = lesson.parts.map((part): PlanSection => {
    const title = COMPONENT_LABEL[part.component];
    if (part.skipped) return { title, items: [], note: 'Skipped', notes: part.notes.trim() || undefined };
    const notes = part.notes.trim() || undefined;
    switch (part.component) {
      case 'handwriting': {
        const mode = targetSettings(data, target)?.handwritingMode ?? 'letter-of-day';
        if (mode === 'alphabet') return { title, items: [], note: 'Whole alphabet', notes };
        const letter = letterOfTheDay(lesson.date, data.prefs.handwriting);
        return { title, items: letter ? [letter] : [], note: letter ? 'Letter of the day' : 'No school day letter for this date', notes };
      }
      case 'visual-drill': {
        const cards = drillCards(data, target).map((c) => c.card.grapheme);
        return { title, items: cards, note: `${cards.length} cards in play`, notes };
      }
      case 'auditory-drill': {
        const queue = buildAuditoryQueue(data, target, lesson.date).map((c) => c.card.grapheme);
        return { title, items: queue, note: `${queue.length} sounds, in queue order`, notes };
      }
      case 'phonological-awareness': {
        const goals = lesson.studentIds.map((id, i) => {
          const s = data.students.find((x) => x.id === id);
          const goal = s?.paGoal ? s.paGoal.label : s?.paGoal === null ? 'no PA goal' : 'no goal linked yet';
          return `${studentNames[i]}: ${goal}`;
        });
        return { title, items: goals, note: 'Goals', notes, asList: true };
      }
      case 'new-concept': {
        const skill = data.skills.find((s) => s.id === lesson.newSkillId);
        return {
          title,
          items: skill ? skill.cards.map((c) => c.grapheme) : [],
          note: skill ? `Skill ${skill.position}: ${skill.name}` : 'None chosen',
          notes,
        };
      }
      case 'blending-drill':
        return { title, items: part.items ?? [], notes };
      case 'reading':
        return { title, items: part.items ?? [], note: 'Sentences', notes, asList: true };
      default:
        return { title, items: wordsOf(part.wordIds), notes };
    }
  });

  return {
    heading: `${who} · ${lesson.date}`,
    sub: `New concept: ${skillName(data, lesson.newSkillId)}${lesson.groupId ? ` · ${studentNames.join(', ')}` : ''}`,
    sections,
  };
}

/** The plan as plain text, to paste into notes or a document. */
export function planText(plan: Plan): string {
  const lines = [plan.heading, plan.sub, ''];
  plan.sections.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.title}${s.note ? ` (${s.note})` : ''}`);
    if (s.items.length) lines.push(s.asList ? s.items.map((x) => `   - ${x}`).join('\n') : `   ${s.items.join(', ')}`);
    if (s.notes) lines.push(`   Notes: ${s.notes}`);
  });
  return lines.join('\n');
}
