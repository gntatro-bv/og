// When each red word is taught, as a skill in Garrett's 98-skill sequence.
// Lined up with his grade K to 3 scope and sequences (Dec 2026): a word taught
// with a set of letters or a pattern belongs to the first of his skills that
// covers all of it. Phrases, sentences, passages and dictation at a skill use
// only red words taught by then. A word stays red only until its own phonics
// skill (the skillId on the red word) is in play.

/** [word, skill id when it is taught as a red word] */
export const RED_INTRO: [word: string, skillId: string][] = [
  // Kindergarten
  ...(['I', 'a', 'the', 'to', 'play', 'see', 'for', 'like', 'have', 'you', 'who', 'what', 'where'].map((w) => [w, 'sk-tpnam']) as [string, string][]),
  ...(['go', 'so', 'look', 'want', 'come', 'said', 'saw'].map((w) => [w, 'sk-dgsih']) as [string, string][]),
  ...(['be', 'he', 'she', 'me', 'we', 'black', 'blue', 'brown', 'yellow', 'are', 'little', 'with'].map((w) => [w, 'sk-blroc']) as [string, string][]),
  ...(['find', 'no', 'they', 'help', 'jump', 'was', 'will', 'went', 'one', 'two', 'three', 'four', 'that', 'this', 'there'].map((w) => [w, 'sk-fjwzke']) as [string, string][]),
  ...(['do', 'my', 'too', 'down', 'must'].map((w) => [w, 'sk-yvqux']) as [string, string][]),
  ...(['now', 'well', 'new', 'all', 'good', 'say'].map((w) => [w, 'sk-closed-syllable']) as [string, string][]),
  ['our', 'sk-a_e'],
  ['out', 'sk-a_e'],
  ['eat', 'sk-i_e'],
  ['soon', 'sk-i_e'],
  ['please', 'sk-i_e'],
  ['under', 'sk-o_e'],
  ['into', 'sk-o_e'],
  ['pretty', 'sk-u_e'],
  ['funny', 'sk-u_e'],
  ['away', 'sk-u_e'],
  // 1st grade
  ...(['of', 'his', 'her', 'him', 'had', 'some', 'as', 'then', 'could', 'when', 'were', 'them'].map((w) => [w, 'sk-closed-syllable']) as [string, string][]),
  ['put', 'sk-sh'],
  ['take', 'sk-sh'],
  ['ask', 'sk-initial-s-blends'],
  ['an', 'sk-initial-s-blends'],
  ['over', 'sk-initial-l-blends'],
  ['just', 'sk-initial-l-blends'],
  ['from', 'sk-initial-r-blends'],
  ['any', 'sk-initial-r-blends'],
  ['how', 'sk-initial-3-blends'],
  ['know', 'sk-initial-3-blends'],
  ['every', 'sk-ck'],
  ['old', 'sk-ck'],
  ['by', 'sk-floss'],
  ['after', 'sk-floss'],
  ['think', 'sk-a_e'],
  ['let', 'sk-a_e'],
  ['going', 'sk-i_e'],
  ['walk', 'sk-i_e'],
  ['again', 'sk-e_e'],
  ['may', 'sk-e_e'],
  ['stop', 'sk-o_e'],
  ['fly', 'sk-o_e'],
  ['round', 'sk-u_e'],
  ['give', 'sk-u_e'],
  ['once', 'sk-nk'],
  ['open', 'sk-nk'],
  ['has', 'sk-dgsih'], // moved up from skill 30 to its first use (Garrett, Dec 26)
  ['live', 'sk-wild-old-2'],
  ['thank', 'sk-all'],
  // 2nd grade
  ...(['pull', 'sit', 'tell'].map((w) => [w, 'sk-floss']) as [string, string][]),
  ...(['best', 'both', 'fast', 'wash', 'wish'].map((w) => [w, 'sk-initial-3-blends']) as [string, string][]),
  ...(['call', 'cold', 'sing'].map((w) => [w, 'sk-all']) as [string, string][]),
  ...(['five', 'gave', 'made', 'write', 'why'].map((w) => [w, 'sk-open-syllable']) as [string, string][]),
  ...(['would', 'very', 'your'].map((w) => [w, 'sk-ed-ed']) as [string, string][]),
  ['its', 'sk-oa'],
  ['right', 'sk-oa'],
  ...(['around', "don't", 'green', 'sleep'].map((w) => [w, 'sk-oe']) as [string, string][]),
  ['their', 'sk-oy'],
  ['us', 'sk-oy'],
  ...(['or', 'been', 'before', 'always', 'friend'].map((w) => [w, 'sk-aw']) as [string, string][]),
  ...(['buy', 'these', 'those'].map((w) => [w, 'sk-ie-long-e']) as [string, string][]),
  ['does', 'sk-ow-ou'],
  ['goes', 'sk-ow-ou'],
  ['use', 'sk-ea-short-e'],
  ['which', 'sk-ea-short-e'],
  ['many', 'sk-oo-short'],
  ['found', 'sk-ou'],
  ['because', 'sk-ew'],
  ['upon', 'sk-ew'],
  ['read', 'sk-ew'],
  ['work', 'sk-wicked-w'],
  ['first', 'sk-ur'],
  ['off', 'sk-ere'],
  // 3rd grade
  ['if', 'sk-dge'],
  ['pick', 'sk-dge'],
  ['long', 'sk-soft-g'],
  ['got', 'sk-soft-g'],
  ['light', 'sk-ew'],
  ['keep', 'sk-ew'],
  ['start', 'sk-ur'],
  ['show', 'sk-ur'],
  ['hurt', 'sk-wicked-w'],
  ['far', 'sk-wicked-w'],
  ['six', 'sk-vc-cv'],
  ['seven', 'sk-vc-cv'],
  ['eight', 'sk-vcccv'],
  ['much', 'sk-vcccv'],
  ['about', 'sk-schwa-initial'],
  ['done', 'sk-schwa-initial'],
  ...(['together', 'ten', 'bring', 'drink', 'hold', 'full', 'people', 'cut', 'kind'].map((w) => [w, 'sk-vce-syllable']) as [string, string][]),
  ['try', 'sk-open-syllable'],
  ['today', 'sk-open-syllable'],
  ...(['myself', 'only', 'better', 'warm'].map((w) => [w, 'sk-v-cv']) as [string, string][]),
  ...(['own', 'clean', 'draw', 'grow'].map((w) => [w, 'sk-vowel-team-syllable']) as [string, string][]),
  ...(['fall', 'small', 'carry', 'hot', 'never', 'laugh'].map((w) => [w, 'sk-ew']) as [string, string][]),
  ['shall', 'sk-c-le'],
];

const byWord = new Map(RED_INTRO.map(([w, s]) => [w.toLowerCase(), s]));

/** The skill when this red word is taught, if the scope and sequences name it. */
export function redIntroSkill(word: string): string | undefined {
  return word === 'I' ? 'sk-tpnam' : byWord.get(word.toLowerCase());
}
