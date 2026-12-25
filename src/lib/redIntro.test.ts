import { describe, expect, it } from 'vitest';
import { RED_INTRO, redIntroSkill } from './redIntro';
import { defaultRedWords } from './hfw';
import { sampleData } from './seed';
import { taughtRedWords } from './redWords';
import { blockedWords } from './sentences';

describe('when red words are taught', () => {
  const data = sampleData();

  it('every word names a real skill, once', () => {
    const ids = new Set(data.skills.map((s) => s.id));
    for (const [w, s] of RED_INTRO) expect(ids.has(s), `${w} → ${s}`).toBe(true);
    const words = RED_INTRO.map(([w]) => w.toLowerCase());
    expect(new Set(words).size).toBe(words.length);
  });

  it('lines up with the HFW list', () => {
    expect(redIntroSkill('the')).toBe('sk-tpnam');
    expect(redIntroSkill('said')).toBe('sk-dgsih');
    expect(redIntroSkill('of')).toBe('sk-closed-syllable');
    expect(redIntroSkill('cat')).toBeUndefined();
    const red = defaultRedWords();
    expect(red.find((r) => r.text === 'where')?.introSkillId).toBe('sk-tpnam');
    // Every HFW word but the decodable K ones (am, at, can, not, ride, white, came) is lined up.
    const missing = red.filter((r) => !r.introSkillId).map((r) => r.text);
    expect(missing.sort()).toEqual(['am', 'at', 'came', 'can', 'not', 'ride', 'white']);
  });

  it('a sentence can use a red word only once it is taught', () => {
    const atSkill1 = taughtRedWords(data, new Set(['sk-tpnam']));
    expect(atSkill1('the')).toBe(true);
    expect(atSkill1('said')).toBe(false);
    const inPlay = new Set(['sk-tpnam', 'sk-dgsih']);
    expect(blockedWords('Pam said the map is tan.', data, new Set(['sk-tpnam', 'sk-dgsih']), atSkill1)).toEqual(['said']);
    expect(blockedWords('Pam said the map is tan.', data, inPlay, taughtRedWords(data, inPlay))).toEqual([]);
  });
});
