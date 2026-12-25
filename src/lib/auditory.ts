// Auditory drill queue.
//
// The teacher says a sound; students write or say the spelling. The cards are
// picked by priority, in an order Garrett can change in settings:
//   yesterday - cards missed in the last day's visual or auditory drill
//   vowels    - the vowel cards ticked for this group or student
//   visual    - cards missed in any earlier visual drill, most recent first
//   rotation  - everything else in play, the cards gone longest without an
//               auditory drill first, so the rest rotates evenly across days
// The queue stops when it reaches the card count.

import { drillCards, targetStudentIds, targetSettings, type DrillCard, type DrillTarget } from './drill';
import { localDate } from './store';
import { DEFAULT_QUEUE_ORDER, type AppData, type QueueSource } from './types';

export const DEFAULT_AUDITORY_COUNT = 10;

export interface QueuedCard extends DrillCard {
  source: QueueSource;
}

export const SOURCE_LABEL: Record<QueueSource, string> = {
  yesterday: "Yesterday's misses",
  vowels: 'Chosen vowels',
  visual: 'Visual drill misses',
  rotation: 'Even rotation',
};

export function auditoryCount(data: AppData, target: DrillTarget): number {
  if (target.kind === 'student') {
    const own = data.students.find((s) => s.id === target.studentId)?.settings.auditoryCount;
    if (own) return own;
  }
  return targetSettings(data, target)?.auditoryCount || DEFAULT_AUDITORY_COUNT;
}

export function buildAuditoryQueue(data: AppData, target: DrillTarget, today: string = localDate()): QueuedCard[] {
  const inPlay = drillCards(data, target, 'spelling');
  const byId = new Map(inPlay.map((c) => [c.card.id, c]));
  const students = new Set(targetStudentIds(data, target));
  const count = auditoryCount(data, target);
  const order = data.prefs.auditoryQueueOrder?.length ? data.prefs.auditoryQueueOrder : DEFAULT_QUEUE_ORDER;

  const theirMisses = data.misses.filter((m) => students.has(m.studentId) && m.date < today && byId.has(m.cardId));

  // The most recent earlier day with a drill miss for these students (so Monday picks up Friday).
  const lastDay = theirMisses
    .filter((m) => m.component === 'visual-drill' || m.component === 'auditory-drill')
    .reduce<string | null>((latest, m) => (!latest || m.date > latest ? m.date : latest), null);

  const byCount = (ids: string[]) => {
    const counts = new Map<string, number>();
    ids.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  };

  const sources: Record<QueueSource, () => string[]> = {
    yesterday: () =>
      lastDay
        ? byCount(
            theirMisses
              .filter((m) => m.date === lastDay && (m.component === 'visual-drill' || m.component === 'auditory-drill'))
              .map((m) => m.cardId),
          )
        : [],
    vowels: () => (targetSettings(data, target)?.priorityVowelCardIds ?? []).filter((id) => byId.has(id)),
    visual: () =>
      [...theirMisses]
        .filter((m) => m.component === 'visual-drill')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((m) => m.cardId),
    rotation: () => {
      // When each card was last given in an auditory drill to this group/student.
      const lastSeen = new Map<string, string>();
      for (const s of data.sessions) {
        if (s.component !== 'auditory-drill') continue;
        if (!s.studentIds.some((id) => students.has(id))) continue;
        for (const id of s.cardIds) if (!lastSeen.has(id) || lastSeen.get(id)! < s.startedAt) lastSeen.set(id, s.startedAt);
      }
      return inPlay
        .map((c, i) => ({ id: c.card.id, seen: lastSeen.get(c.card.id) ?? '', i }))
        .sort((a, b) => a.seen.localeCompare(b.seen) || a.i - b.i)
        .map((x) => x.id);
    },
  };

  const queue: QueuedCard[] = [];
  const taken = new Set<string>();
  for (const source of order) {
    for (const id of sources[source]()) {
      if (queue.length >= count) return queue;
      if (taken.has(id) || !byId.has(id)) continue;
      taken.add(id);
      queue.push({ ...byId.get(id)!, source });
    }
  }
  return queue;
}
