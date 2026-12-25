// What to say and do in each lesson part, for the para view. Teachers can
// rewrite any of these under Settings → Para scripts.

import type { AppData, LessonComponent } from './types';

export const DEFAULT_SCRIPTS: Record<LessonComponent, string> = {
  handwriting:
    'Say: "Today\'s letter is ___." Model it big in the air, then on the board, saying the strokes.\nStudents trace, then write it three times. Check the start point and the strokes.',
  'visual-drill':
    'Show each card. Students say the sound together.\nIf someone misses it, tap Missed, model the sound, and have them say it back.',
  'auditory-drill':
    'Say each sound. Students repeat it, name the letter or letters, and write it.\nIf someone writes it wrong, tap Missed and show the right card.',
  'blending-drill':
    'Point under each sound card. Students say each sound, then blend them into a word.\nKeep the sounds smooth and connected.',
  'phonological-awareness':
    'No letters for this part. Say the word or sounds, and students answer out loud.\nGive the score for each student when you finish.',
  'review-words':
    'Students read each word. Tap a word if anyone misses part of it, and pick what was missed.\nHave them tap and sweep under the word to read it again.',
  'review-spelling':
    'Say the word, use it in a sentence, and say it again. Students repeat it, tap out the sounds, then write it.\nTap the word to log what was misspelled.',
  'red-words':
    'Show the red word. Say it, spell it out loud together, and trace it while saying each letter.\nStudents read it back, then write it.',
  'new-concept':
    'Introduce the new card: show it, say the sound, and give the key word.\nStudents say it, trace it, and find it in a few words.',
  'new-words':
    'Students read each word with the new concept. Tap a word if anyone misses part of it.\nPoint out the new concept in each word.',
  'new-spelling':
    'Say the word with the new concept, use it in a sentence, and say it again.\nStudents tap out the sounds, then write it. Tap the word to log what was misspelled.',
  dictation:
    'Say the whole sentence once. Students repeat it together, then write it.\nCheck capitals, spaces and end marks. Tap a word to log what was misspelled.',
  game:
    'Take turns. The student whose turn it is reads the word.\nRead it right gets a point. Missed logs what was missed, with no point.',
  reading:
    'Students read each sentence. Tap a word if anyone misses it.\nAsk one question about what they read.',
};

export function scriptFor(data: AppData, component: LessonComponent): string {
  const own = data.prefs.scripts?.[component];
  return own !== undefined && own.trim() ? own : DEFAULT_SCRIPTS[component];
}

const PARA_KEY = 'structured-literacy:para-view';

/** Para view is kept per device, so a para's iPad stays in it. */
export function loadParaView(): boolean {
  try {
    return localStorage.getItem(PARA_KEY) === 'on';
  } catch {
    return false;
  }
}

export function saveParaView(on: boolean) {
  try {
    if (on) localStorage.setItem(PARA_KEY, 'on');
    else localStorage.removeItem(PARA_KEY);
  } catch {
    /* storage blocked */
  }
}
