// Sample starting data. Everything here is meant to be edited in Settings.
// Student names are made up. Never put real student names in this file.

import { DEFAULT_QUEUE_ORDER, type AppData, type Card, type MissReason, type Sentence, type Skill, type SkillCategory, type Word } from './types';
import { suggestSkillIds } from './words';
import { addRedWordsToBank, defaultRedWords } from './hfw';

type SeedSkill = [id: string, name: string, category: SkillCategory, graphemes: string[], vowel?: boolean];

// Garrett's scope and sequence: Colleen Zink's version of the 95% Phonics
// sequence (digraphs before blends), revised Fall 2025, file dated 4-22-26.
// Numbered to match his skill folders in Drive (Dec 2026 choice): the first
// 26 letters come in his five bundles, the PDF's repeat qu (#39) and
// "x in final position" (#40) are left out, and Wild Old Words is two skills.
// Dec 26, 2026: he added wh /w/ as skill 10, after th, so there are 98 skills.
// Names otherwise follow the PDF. A grapheme gets its card the first time it is taught;
// later skills that add a sound to the same spelling (ea, ow, y, -ed, ch...)
// have no card of their own, so the drill shows each spelling once.
// Concept skills (syllable types, division, blends, spelling rules, schwa)
// have no cards; they still count for the mastery pointer and word lists.
const SAMPLE_SEQUENCE: SeedSkill[] = [
  ['tpnam', 't, p, n, a, m', 'letter sounds', ['t', 'p', 'n', 'a', 'm']],
  ['dgsih', 'd, g, s, i, h', 'letter sounds', ['d', 'g', 's', 'i', 'h']],
  ['blroc', 'b, l, r, o, c', 'letter sounds', ['b', 'l', 'r', 'o', 'c']],
  ['fjwzke', 'f, j, w, z, k, e', 'letter sounds', ['f', 'j', 'w', 'z', 'k', 'e']],
  ['yvqux', 'y, v, q, u, x', 'letter sounds', ['y', 'v', 'qu', 'u', 'x']],
  ['closed-syllable', 'Closed Syllable', 'syllable type', []],
  ['ch', 'ch /ch/', 'digraph', ['ch']],
  ['sh', 'sh /sh/', 'digraph', ['sh']],
  ['th', 'th /th/ unvoiced & /th/ voiced', 'digraph', ['th']],
  ['wh', 'wh /w/', 'digraph', ['wh']],
  ['initial-s-blends', 'initial s-blends', 'blend', []],
  ['final-s-blends', 'final s-blends', 'blend', []],
  ['initial-l-blends', 'initial l-blends', 'blend', []],
  ['final-l-blends', 'Final Blends', 'blend', []],
  ['initial-r-blends', 'initial r-blends', 'blend', []],
  ['initial-3-blends', 'initial 3-letter blends', 'blend', []],
  ['ck', 'ck /k/ (LSRASV generalization)', 'digraph', ['ck']],
  ['floss', 'FLOSS rule', 'spelling rule', ['ff', 'll', 'ss', 'zz']],
  ['vc-cv', 'VC/CV Syllable Division (rabbit)', 'syllable type', []],
  ['vcccv', 'VCCCV Syllable Division (ostrich)', 'syllable type', []],
  ['a_e', 'a-e', 'long vowel', ['a_e'], true],
  ['i_e', 'i-e', 'long vowel', ['i_e'], true],
  ['e_e', 'e-e', 'long vowel', ['e_e'], true],
  ['o_e', 'o-e', 'long vowel', ['o_e'], true],
  ['u_e', 'u-e (/ū/ & /ōō/)', 'long vowel', ['u_e'], true],
  ['vce-syllable', 'Vowel-Consonant-e Syllable', 'syllable type', []],
  ['ng', 'ing, ang, ong, (ung)', 'welded sound', ['ing', 'ang', 'ong', 'ung']],
  ['nk', 'ink, ank, onk, (unk)', 'welded sound', ['ink', 'ank', 'onk', 'unk']],
  ['wild-old-1', 'Wild Old Words: ild, ind, old', 'welded sound', ['ild', 'ind', 'old']],
  ['wild-old-2', 'Wild Old Words: olt, ost, oll', 'welded sound', ['olt', 'ost', 'oll']],
  ['all', '-all (a sounds like /ŏ/ before l)', 'welded sound', ['all']],
  ['open-syllable', 'Open Syllable', 'syllable type', []],
  ['y-long-i', 'y /ī/', 'long vowel', [], true],
  ['v-cv', 'V/CV and VC/V Syllable Division', 'syllable type', []],
  ['y-long-e', 'y /ē/', 'long vowel', [], true],
  ['ee', 'ee', 'vowel team', ['ee'], true],
  ['vowel-team-syllable', 'Vowel Team Syllable', 'syllable type', []],
  ['igh', 'igh', 'vowel team', ['igh'], true],
  ['oa', 'oa', 'vowel team', ['oa'], true],
  ['oe', 'oe', 'vowel team', ['oe'], true],
  ['ai', 'ai', 'vowel team', ['ai'], true],
  ['oi', 'oi', 'vowel team', ['oi'], true],
  ['au', 'au', 'vowel team', ['au'], true],
  ['ay', 'ay', 'vowel team', ['ay'], true],
  ['oy', 'oy', 'vowel team', ['oy'], true],
  ['aw', 'aw', 'vowel team', ['aw'], true],
  ['ea-long-e', 'ea /ē/', 'vowel team', ['ea'], true],
  ['ow-long-o', 'ow /ō/', 'vowel team', ['ow'], true],
  ['ar', 'ar', 'r-controlled', ['ar'], true],
  ['or', 'or', 'r-controlled', ['or'], true],
  ['vowel-r-syllable', 'Vowel-R Syllable', 'syllable type', []],
  ['ea-short-e', 'ea /ĕ/', 'vowel team', [], true],
  ['ow-ou', 'ow /ou/', 'vowel team', [], true],
  ['er', 'er', 'r-controlled', ['er'], true],
  ['ir', 'ir', 'r-controlled', ['ir'], true],
  ['ur', 'ur', 'r-controlled', ['ur'], true],
  ['ed-ed', '-ed /əd/', 'suffix', ['ed']],
  ['ed-d', '-ed /d/', 'suffix', []],
  ['ed-t', '-ed /t/', 'suffix', []],
  ['ie-long-i', 'ie /ī/', 'vowel team', ['ie'], true],
  ['oo-long', 'oo /ōō/', 'vowel team', ['oo'], true],
  ['ou', 'ou /ou/', 'vowel team', ['ou'], true],
  ['ie-long-e', 'ie /ē/', 'vowel team', [], true],
  ['oo-short', 'oo /ŏŏ/', 'vowel team', [], true],
  ['ew', 'ew /ū/', 'vowel team', ['ew'], true],
  ['wicked-w', "Wicked 'W': war, wor", 'r-controlled', ['war', 'wor'], true],
  ['air', '-air', 'r-controlled', ['air'], true],
  ['are', '-are', 'r-controlled', ['are'], true],
  ['oar', '-oar', 'r-controlled', ['oar'], true],
  ['ore', '-ore', 'r-controlled', ['ore'], true],
  ['ear', '-ear', 'r-controlled', ['ear'], true],
  ['ere', '-ere', 'r-controlled', ['ere'], true],
  ['gn', 'Silent Letters: gn', 'other', ['gn']],
  ['kn', 'Silent Letters: kn', 'other', ['kn']],
  ['mb', 'Silent Letters: mb', 'other', ['mb']],
  ['wr', 'Silent Letters: wr', 'other', ['wr']],
  ['tch', 'ch/tch', 'digraph', ['tch']],
  ['soft-c', 'Soft c (ce, ci, cy = /s/)', 'consonant', ['ce', 'ci', 'cy']],
  ['soft-g', 'Soft g (ge, gi, gy = /j/)', 'consonant', ['ge', 'gi', 'gy']],
  ['dge', 'ge/dge', 'consonant', ['dge']],
  ['c-le', 'Consonant + le Syllable & Division', 'syllable type', []],
  ['tion', 'Final Stable Syllable (tion)', 'syllable type', ['tion']],
  ['sion', 'Final Stable Syllable (sion)', 'syllable type', ['sion']],
  ['schwa-initial', 'Schwa a: initial position', 'other', []],
  ['ey', 'ey /ē/', 'vowel team', ['ey'], true],
  ['schwa-final', 'Schwa a: final position', 'other', []],
  ['schwa-medial', 'Schwa a: medial position', 'other', []],
  ['gsr-1', 'Great Spelling Rule #1: Doubling', 'spelling rule', []],
  ['gsr-2', 'Great Spelling Rule #2: Silent e', 'spelling rule', []],
  ['ue-long-u', 'ue /ū/', 'vowel team', ['ue'], true],
  ['ea-long-a', 'ea /ā/', 'vowel team', [], true],
  ['ei', 'ei /ē/', 'vowel team', ['ei'], true],
  ['ue-oo', 'ue /ōō/', 'vowel team', [], true],
  ['gsr-3', 'Great Spelling Rule #3: Y Rule', 'spelling rule', []],
  ['v-v', 'V/V Syllable Division', 'syllable type', []],
  ['ui', 'ui /ōō/', 'vowel team', ['ui'], true],
  ['ph', 'ph /f/', 'digraph', ['ph']],
  ['ch-k', 'ch /k/', 'digraph', []],
];

export function sampleSkills(): Skill[] {
  return SAMPLE_SEQUENCE.map(([id, name, category, graphemes, vowel], index) => ({
    id: `sk-${id}`,
    position: index + 1,
    name,
    category,
    cards: graphemes.map<Card>((g) => ({
      id: `card-${id}-${g}`,
      grapheme: g,
      // Letter bundles mix consonants and vowels, so mark single vowel letters by themselves.
      isVowel: Boolean(vowel) || (category === 'letter sounds' && /^[aeiou]$/.test(g)),
    })),
  }));
}

const SAMPLE_WORDS: [text: string, tags: string[]][] = [
  ['mat', ['CVC', 'closed syllable']],
  ['sat', ['CVC', 'closed syllable']],
  ['tap', ['CVC', 'closed syllable']],
  ['map', ['CVC', 'closed syllable']],
  ['pit', ['CVC', 'closed syllable']],
  ['fin', ['CVC', 'closed syllable']],
  ['cot', ['CVC', 'closed syllable']],
  ['hop', ['CVC', 'closed syllable']],
  ['bed', ['CVC', 'closed syllable']],
  ['rug', ['CVC', 'closed syllable']],
  ['ship', ['digraph', 'closed syllable']],
  ['fish', ['digraph', 'closed syllable']],
  ['mash', ['digraph', 'closed syllable']],
  ['shop', ['digraph', 'closed syllable']],
  ['chin', ['digraph', 'closed syllable']],
  ['chop', ['digraph', 'closed syllable']],
  ['thin', ['digraph', 'closed syllable']],
  ['bath', ['digraph', 'closed syllable']],
  ['with', ['digraph', 'closed syllable']],
  ['duck', ['digraph', 'closed syllable']],
  ['back', ['digraph', 'closed syllable']],
  ['bell', ['floss', 'closed syllable']],
  ['miss', ['floss', 'closed syllable']],
  ['cake', ['VCe', 'silent e']],
  ['bike', ['VCe', 'silent e']],
  ['home', ['VCe', 'silent e']],
  ['cute', ['VCe', 'silent e']],
  ['shine', ['VCe', 'digraph', 'silent e']],
  ['the', ['red word']],
  ['said', ['red word']],
  ['was', ['red word']],
  ['of', ['red word']],
  ['to', ['red word']],
];

export function sampleWords(skills: Skill[]): Word[] {
  return SAMPLE_WORDS.map(([text, tags], i) => ({
    id: `w-${i + 1}`,
    text,
    tags,
    skillIds: suggestSkillIds(text, skills),
  }));
}

const SAMPLE_SENTENCES: [string, string[]][] = [
  ['The cat sat on the mat.', ['short a']],
  ['Sam had a red hat.', ['short a', 'short e']],
  ['Can Pam sit in the van?', ['short a', 'short i']],
  ['The dog got wet in the fog.', ['short o', 'short e']],
  ['Ted fed the pup.', ['short e', 'short u']],
  ['The fish is in the dish.', ['digraph']],
  ['Did the ship tip?', ['digraph']],
  ['Shan had a nap on the rug.', ['digraph']],
  ['Chad can chop the log.', ['digraph']],
  ['Beth said to get the bell.', ['digraph', 'floss']],
  ['The duck was in the mud.', ['digraph']],
  ['Kate rode the bike home.', ['silent e']],
];

export function sampleSentences(): Sentence[] {
  return SAMPLE_SENTENCES.map(([text, tags], i) => ({ id: `sen-${i + 1}`, text, tags }));
}

export function defaultMissReasons(): MissReason[] {
  const both: MissReason['components'] = ['visual-drill', 'auditory-drill'];
  return [
    { id: 'mr-similar', label: 'Visually similar letter (b/d/p/q)', components: ['visual-drill'], active: true },
    { id: 'mr-schwa', label: 'Added schwa (e.g. "buh" for /b/)', components: both, active: true },
    { id: 'mr-name', label: 'Said letter name, not sound', components: ['visual-drill'], active: true },
    { id: 'mr-vowel', label: 'Wrong vowel sound', components: both, active: true },
    { id: 'mr-other-sound', label: 'Said a different sound', components: both, active: true },
    { id: 'mr-none', label: 'No response', components: both, active: true },
    { id: 'mr-selfcorrect', label: 'Self-corrected', components: both, active: true },
    { id: 'mr-no-blend', label: "Said the sounds but didn't blend", components: ['blending-drill', 'review-words', 'new-words'], active: true },
    { id: 'mr-guess', label: 'Guessed from the first letter', components: ['review-words', 'new-words'], active: true },
    { id: 'mr-skip-sound', label: 'Left out a sound', components: ['blending-drill', 'review-words', 'new-words', 'review-spelling', 'new-spelling', 'dictation'], active: true },
    { id: 'mr-add-sound', label: 'Added a sound', components: ['blending-drill', 'review-words', 'new-words', 'review-spelling', 'new-spelling', 'dictation'], active: true },
    { id: 'mr-wrong-vowel-word', label: 'Wrong vowel sound', components: ['blending-drill', 'review-words', 'new-words'], active: true },
    { id: 'mr-spelling-choice', label: 'Used the wrong spelling for the sound', components: ['review-spelling', 'new-spelling', 'dictation'], active: true },
    { id: 'mr-reversal', label: 'Reversed a letter (b/d)', components: ['review-spelling', 'new-spelling', 'dictation'], active: true },
    { id: 'mr-red-word', label: 'Read or spelled it as it sounds', components: ['red-words'], active: true },
    { id: 'mr-read-skip', label: 'Skipped a word', components: ['reading'], active: true },
    { id: 'mr-read-other', label: 'Read a different word', components: ['reading', 'game'], active: true },
    { id: 'mr-read-guess', label: 'Guessed from the first letter', components: ['reading', 'game'], active: true },
    { id: 'mr-read-no-blend', label: "Said the sounds but didn't blend", components: ['reading', 'game'], active: true },
    { id: 'mr-read-sound', label: 'Left out or added a sound', components: ['reading', 'game'], active: true },
    { id: 'mr-read-red', label: 'Read a red word as it sounds', components: ['reading'], active: true },
    { id: 'mr-hw-reversal', label: 'Reversed the letter', components: ['handwriting'], active: true },
    { id: 'mr-hw-start', label: 'Started in the wrong place', components: ['handwriting'], active: true },
    { id: 'mr-hw-direction', label: 'Went the wrong direction', components: ['handwriting'], active: true },
    { id: 'mr-hw-size', label: 'Wrong size or off the line', components: ['handwriting'], active: true },
    { id: 'mr-hw-spacing', label: 'Spacing', components: ['handwriting'], active: true },
    { id: 'mr-hw-parts', label: 'Made it in pieces (lifted the pencil)', components: ['handwriting'], active: true },
  ];
}

export function sampleData(): AppData {
  const skills = sampleSkills();
  const pointer = skills.find((s) => s.id === 'sk-sh')!.id;
  const ownPointer = skills.find((s) => s.id === 'sk-blroc')!.id;
  return {
    version: 1,
    skills,
    students: [
      { id: 'st-1', name: 'Avery (sample)', useOwnSettings: false, settings: blankSettings() },
      { id: 'st-2', name: 'Jordan (sample)', useOwnSettings: false, settings: blankSettings() },
      { id: 'st-3', name: 'Sam (sample)', useOwnSettings: false, settings: blankSettings() },
      {
        id: 'st-4',
        name: 'Riley (sample)',
        useOwnSettings: true,
        settings: { pointerSkillId: ownPointer, mode: 'through-pointer', tickedSkillIds: [] },
      },
    ],
    groups: [
      {
        id: 'gr-1',
        name: 'Sample group',
        studentIds: ['st-1', 'st-2', 'st-3'],
        settings: { pointerSkillId: pointer, mode: 'through-pointer', tickedSkillIds: [] },
      },
    ],
    words: addRedWordsToBank(sampleWords(skills), defaultRedWords(), (r) => `word-${r.id}`, skills),
    sentences: sampleSentences(),
    missReasons: defaultMissReasons(),
    sessions: [],
    misses: [],
    lessons: [],
    paScores: [],
    serviceLog: [],
    pictures: [],
    redWords: defaultRedWords(),
    prefs: {
      shuffleVisualDrill: true,
      shuffleAuditoryDrill: true,
      auditoryQueueOrder: [...DEFAULT_QUEUE_ORDER],
      handwriting: defaultHandwriting(),
    },
  };
}

export function blankSettings() {
  return { pointerSkillId: null, mode: 'through-pointer' as const, tickedSkillIds: [] };
}

/**
 * Swap in a whole new scope and sequence (e.g. to load Garrett's sequence into
 * data saved before it was built in). Words get their skills guessed again,
 * and a pointer or tick on a skill that no longer exists is cleared.
 */
export function withSequence(data: AppData, skills: Skill[]): AppData {
  const ids = new Set(skills.map((s) => s.id));
  const fix = <T extends { settings: AppData['groups'][number]['settings'] }>(x: T): T => ({
    ...x,
    settings: {
      ...x.settings,
      pointerSkillId: x.settings.pointerSkillId && ids.has(x.settings.pointerSkillId) ? x.settings.pointerSkillId : null,
      tickedSkillIds: x.settings.tickedSkillIds.filter((id) => ids.has(id)),
    },
  });
  return {
    ...data,
    skills,
    words: data.words.map((w) => ({ ...w, skillIds: suggestSkillIds(w.text, skills) })),
    groups: data.groups.map(fix),
    students: data.students.map(fix),
  };
}

/** Letter of the day starts with lowercase a to z; change the order in Settings > Handwriting. */
export function defaultHandwriting() {
  return { sequence: 'abcdefghijklmnopqrstuvwxyz'.split(''), startDate: '2027-01-04', daysOff: [] as string[] };
}
