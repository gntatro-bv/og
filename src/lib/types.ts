// Core data shapes for the Structured Literacy app.
//
// The model is built around the scope and sequence: an ordered list of
// skills. Each skill introduces one or more cards (graphemes like "sh").
// A mastery pointer marks how far a group or student has gone; everything
// at or before the pointer is "in play" for drills and word lists.

/** Lesson components, in the order they run in a lesson. */
export const LESSON_COMPONENTS = [
  'handwriting',
  'visual-drill',
  'auditory-drill',
  'blending-drill',
  'phonological-awareness',
  'review-words',
  'review-spelling',
  'red-words',
  'new-concept',
  'new-words',
  'new-spelling',
  'dictation',
  'game',
  'reading',
] as const;

export type LessonComponent = (typeof LESSON_COMPONENTS)[number];

/** Components that are NOT limited by the mastery pointer. */
export const UNGATED_COMPONENTS: readonly LessonComponent[] = ['phonological-awareness'];

export type SkillCategory =
  | 'letter sounds'
  | 'consonant'
  | 'short vowel'
  | 'digraph'
  | 'blend'
  | 'long vowel'
  | 'vowel team'
  | 'r-controlled'
  | 'suffix'
  | 'syllable type'
  | 'welded sound'
  | 'spelling rule'
  | 'other';

export interface Card {
  id: string;
  /** What shows on the card, e.g. "sh" or "a". */
  grapheme: string;
  /** Optional key word / sound note for the teacher, e.g. "ship /sh/". */
  note?: string;
  isVowel: boolean;
}

export interface Skill {
  id: string;
  /** Position in the scope and sequence (1, 2, 3...). Lower comes first. */
  position: number;
  name: string;
  category: SkillCategory;
  cards: Card[];
}

/**
 * How a group's or student's skill set is chosen:
 * - "through-pointer": every skill from the first one up to the pointer.
 * - "ticked": only the ticked skills (still never past the pointer).
 */
export type SkillMode = 'through-pointer' | 'ticked';

export interface SkillSettings {
  /** Skill id of the mastery pointer (reading). null means nothing taught yet. */
  pointerSkillId: string | null;
  /** The last red word in play, in the red word order (unset: the first few). */
  redPointerId?: string;
  /**
   * Spelling mastery pointer, when spelling is behind (or ahead of) reading.
   * Missing means spelling follows the reading pointer.
   */
  spellingPointerSkillId?: string | null;
  mode: SkillMode;
  tickedSkillIds: string[];
  /** How many cards the auditory drill gives. Missing means the default (10). */
  auditoryCount?: number;
  /** Vowel cards to put near the front of the auditory drill. */
  priorityVowelCardIds?: string[];
  /** Handwriting: one letter a day, or the whole alphabet once the letters are mastered. */
  handwritingMode?: 'letter-of-day' | 'alphabet';
}

export interface HandwritingPrefs {
  /** Letters in the order they are taught for letter of the day. */
  sequence: string[];
  /** The school day the sequence starts on (its first letter). */
  startDate: string;
  /** Days with no school (YYYY-MM-DD); weekends are always skipped. */
  daysOff: string[];
}

/** Where auditory drill cards come from, in the order they are filled. */
export type QueueSource = 'yesterday' | 'vowels' | 'visual' | 'rotation';
export const DEFAULT_QUEUE_ORDER: QueueSource[] = ['yesterday', 'vowels', 'visual', 'rotation'];

/** The student's phonological awareness IEP goal, as it is named in the student data app. */
export interface PaGoal {
  label: string;
  /** percent: score from a +/- tally; numeric: a number typed in (0 to max). */
  kind: 'percent' | 'numeric';
  max?: number;
}

/** One phonological awareness score from a lesson. PA is not gated by the pointer. */
export interface PaScore {
  id: string;
  studentId: string;
  date: string;
  lessonId: string;
  goalLabel: string;
  value: number;
  correct?: number;
  total?: number;
}

export interface Student {
  id: string;
  name: string;
  /** Linked once and kept: a goal, null for "no PA goal", missing for "not set yet". */
  paGoal?: PaGoal | null;
  /**
   * When true, this student uses their own pointer and ticks.
   * When false, they follow their group's settings.
   */
  useOwnSettings: boolean;
  settings: SkillSettings;
}

export interface Group {
  id: string;
  name: string;
  studentIds: string[];
  settings: SkillSettings;
}

/** A red (heart) word in the teacher's own order. */
export interface RedWord {
  id: string;
  text: string;
  /** The list or set it belongs to in the teacher's order, if any. */
  list?: string;
  /**
   * The phonics skill that makes it decodable: it's a red word only until that
   * skill is in play. null (or unset): always a red word.
   */
  skillId?: string | null;
  /**
   * When it's taught as a red word, as a skill in the sequence. Phrases,
   * sentences and passages at a skill use only red words taught by then.
   * null (or unset): not lined up with a skill.
   */
  introSkillId?: string | null;
}

export interface Word {
  id: string;
  text: string;
  /** Skills the word needs. It is only usable once all of these are in play. */
  skillIds: string[];
  /** Free-form characteristics to sort and filter by, e.g. "closed syllable", "CVC", "2 syllables". */
  tags: string[];
}

/**
 * A sentence for the reading part. Words are checked against the word bank
 * (or guessed from the sequence), so only sentences students can decode come up.
 */
export interface Sentence {
  id: string;
  text: string;
  tags: string[];
}

/** A preset reason for a miss, shown as a checkbox while teaching. */
export interface MissReason {
  id: string;
  label: string;
  /** Which components show this checkbox. */
  components: LessonComponent[];
  active: boolean;
}

export interface DrillSession {
  id: string;
  component: LessonComponent;
  /** ISO timestamp the session started. */
  startedAt: string;
  /** Local calendar date (YYYY-MM-DD), so "yesterday's misses" is easy later. */
  date: string;
  groupId: string | null;
  studentIds: string[];
  /** Card ids shown in this session. */
  cardIds: string[];
  /** The lesson this was part of, if any. */
  lessonId?: string;
}

export interface MissRecord {
  id: string;
  sessionId: string;
  component: LessonComponent;
  date: string;
  studentId: string;
  cardId: string;
  skillId: string;
  grapheme: string;
  /** For word parts of a lesson: the word the missed spelling was in. */
  word?: string;
  reasonIds: string[];
  createdAt: string;
}

export interface LessonPart {
  component: LessonComponent;
  done: boolean;
  notes: string;
  /** Words chosen for this part when the lesson was made (word parts only). */
  wordIds?: string[];
  /** Made-up practice items, like blending drill syllables. */
  items?: string[];
  /** The drill session this part ran, if any. */
  sessionId?: string;
  /** Game part: points per student id. */
  scores?: Record<string, number>;
  /** Game part: how many words have been played. */
  played?: number;
  /** Skipped by the teacher (the whole part). */
  skipped?: boolean;
  /** Words or sentences the teacher skipped in this part. */
  skippedItems?: string[];
  /** Reminder picture on this part's divider page, if picked in the lesson ('' = none). */
  pictureId?: string;
  /** Reading part: a decodable passage (lessons made before there were three). */
  passage?: { title: string; lines: string[] };
  /** Reading part: the skill's decodable passages; the teacher picks one. */
  passages?: { title: string; lines: string[] }[];
  /** Reading part: a one-minute fluency drill, rows of words. */
  fluency?: string[][];
  /** Reading part: the last fluency try. */
  /** The last one-minute drill saved, from before results named a student. */
  fluencyResult?: { read: number; errors: number };
  /** One-minute drill results, one per student who read. */
  fluencyResults?: FluencyResult[];
  /** Dictation part: phrases and sentences for the teacher to read aloud. */
  phrases?: string[];
  dictSentences?: string[];
}

/** A token board kept with a lesson. */
export interface LessonTokens {
  on: boolean;
  total: number;
  filled: number;
  /** The picture being worked for. */
  rewardId?: string;
}

export interface FluencyResult {
  studentId: string;
  read: number;
  errors: number;
}

export interface Lesson {
  id: string;
  date: string;
  createdAt: string;
  groupId: string | null;
  studentIds: string[];
  /** The skill taught as the new concept. */
  newSkillId: string | null;
  parts: LessonPart[];
  /** A token board for this lesson, if used. */
  tokens?: LessonTokens;
}

/** One student's service for one day: minutes given, or a missed session and why. */
export interface ServiceEntry {
  id: string;
  date: string;
  studentId: string;
  minutes: number;
  status: 'delivered' | 'missed';
  reason?: string;
  note?: string;
  /** The lesson it came from, if any. */
  lessonId?: string;
}

/** A picture the teacher added, like a behavior reminder, shown on divider pages. */
export interface Picture {
  id: string;
  name: string;
  /** A small JPEG or PNG, as a data: address. */
  dataUrl: string;
}

export interface AppData {
  version: 1;
  skills: Skill[];
  students: Student[];
  groups: Group[];
  words: Word[];
  sentences: Sentence[];
  missReasons: MissReason[];
  sessions: DrillSession[];
  misses: MissRecord[];
  lessons: Lesson[];
  paScores: PaScore[];
  serviceLog: ServiceEntry[];
  pictures: Picture[];
  /** The teacher's red word order (empty: lessons use any red words in the bank). */
  redWords: RedWord[];
  prefs: {
    shuffleVisualDrill: boolean;
    /** true: mix up the auditory cards; false: show them in queue order. */
    shuffleAuditoryDrill: boolean;
    auditoryQueueOrder: QueueSource[];
    handwriting: HandwritingPrefs;
    /**
     * Groups and students whose pointer was already past skill 9 (th) when wh /w/
     * was added as skill 10 (Dec 2026). The app counts wh as covered for them,
     * though it wasn't taught. Shown once as a notice until dismissed.
     */
    whAddedNotice?: string[];
    /** The note to families at the top of take-home sheets, if rewritten. */
    familyNote?: string;
    /** Para view scripts the teacher rewrote, by part. */
    scripts?: Partial<Record<LessonComponent, string>>;
    /** Token board size and reward picture, remembered for the next lesson. */
    tokenTotal?: number;
    tokenRewardId?: string;
    /** The visual schedule on divider pages (on unless false). */
    schedule?: boolean;
    /** Divider pages between lesson parts on student screens (on unless false). */
    dividers?: boolean;
    /** Divider pictures: one for every part, and any per-part choices. */
    dividerPicture?: string;
    dividerPictureByPart?: Partial<Record<LessonComponent, string>>;
  };
}
