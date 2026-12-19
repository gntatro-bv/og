// Sample starting data. Everything here is meant to be edited in Settings.
// Student names are made up. Never put real student names in this file.

import type { AppData, Card, MissReason, Skill, SkillCategory, Word } from './types';
import { suggestSkillIds } from './words';

type SeedSkill = [id: string, name: string, category: SkillCategory, graphemes: string[], vowel?: boolean];

const SAMPLE_SEQUENCE: SeedSkill[] = [
  ['m', 'm', 'consonant', ['m']],
  ['a', 'short a', 'short vowel', ['a'], true],
  ['t', 't', 'consonant', ['t']],
  ['s', 's', 'consonant', ['s']],
  ['p', 'p', 'consonant', ['p']],
  ['f', 'f', 'consonant', ['f']],
  ['i', 'short i', 'short vowel', ['i'], true],
  ['n', 'n', 'consonant', ['n']],
  ['c', 'c (hard)', 'consonant', ['c']],
  ['o', 'short o', 'short vowel', ['o'], true],
  ['d', 'd', 'consonant', ['d']],
  ['h', 'h', 'consonant', ['h']],
  ['b', 'b', 'consonant', ['b']],
  ['r', 'r', 'consonant', ['r']],
  ['g', 'g (hard)', 'consonant', ['g']],
  ['e', 'short e', 'short vowel', ['e'], true],
  ['l', 'l', 'consonant', ['l']],
  ['u', 'short u', 'short vowel', ['u'], true],
  ['k', 'k', 'consonant', ['k']],
  ['j', 'j', 'consonant', ['j']],
  ['w', 'w', 'consonant', ['w']],
  ['v', 'v', 'consonant', ['v']],
  ['x', 'x', 'consonant', ['x']],
  ['y', 'y (consonant)', 'consonant', ['y']],
  ['z', 'z', 'consonant', ['z']],
  ['qu', 'qu', 'consonant', ['qu']],
  ['sh', 'sh', 'digraph', ['sh']],
  ['ch', 'ch', 'digraph', ['ch']],
  ['th', 'th', 'digraph', ['th']],
  ['wh', 'wh', 'digraph', ['wh']],
  ['ck', 'ck', 'digraph', ['ck']],
  ['ff-ll-ss', 'floss rule (ff, ll, ss)', 'other', ['ff', 'll', 'ss']],
  ['a_e', 'a_e', 'long vowel', ['a_e'], true],
  ['i_e', 'i_e', 'long vowel', ['i_e'], true],
  ['o_e', 'o_e', 'long vowel', ['o_e'], true],
  ['u_e', 'u_e', 'long vowel', ['u_e'], true],
];

export function sampleSkills(): Skill[] {
  return SAMPLE_SEQUENCE.map(([id, name, category, graphemes, vowel], index) => ({
    id: `sk-${id}`,
    position: index + 1,
    name,
    category,
    cards: graphemes.map<Card>((g) => ({ id: `card-${id}-${g}`, grapheme: g, isVowel: Boolean(vowel) })),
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
  ['when', ['digraph', 'closed syllable']],
  ['duck', ['digraph', 'closed syllable']],
  ['back', ['digraph', 'closed syllable']],
  ['bell', ['floss', 'closed syllable']],
  ['miss', ['floss', 'closed syllable']],
  ['cake', ['VCe', 'silent e']],
  ['bike', ['VCe', 'silent e']],
  ['home', ['VCe', 'silent e']],
  ['cute', ['VCe', 'silent e']],
  ['shine', ['VCe', 'digraph', 'silent e']],
];

export function sampleWords(skills: Skill[]): Word[] {
  return SAMPLE_WORDS.map(([text, tags], i) => ({
    id: `w-${i + 1}`,
    text,
    tags,
    skillIds: suggestSkillIds(text, skills),
  }));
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
  ];
}

export function sampleData(): AppData {
  const skills = sampleSkills();
  const pointer = skills.find((s) => s.id === 'sk-sh')!.id;
  const ownPointer = skills.find((s) => s.id === 'sk-o')!.id;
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
    words: sampleWords(skills),
    missReasons: defaultMissReasons(),
    sessions: [],
    misses: [],
    prefs: { shuffleVisualDrill: true },
  };
}

export function blankSettings() {
  return { pointerSkillId: null, mode: 'through-pointer' as const, tickedSkillIds: [] };
}
