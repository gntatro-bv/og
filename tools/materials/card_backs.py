"""Write src/materials/sound-card-backs.json: what goes on the back of every sound card.
Notes come from Garrett's own OG Deck (Vowels PDF and Consonants Slides). Key words come from
95 Percent Group's public Sound-Spelling Card Lists (Grade 1 and 2), and from the app where
those lists have no card. Keys are "card|sound", so cards like ea or ow get one back per sound."""
import glob, json, os

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'materials')

C = lambda manner, feature, cognate=None, notes=None, sounds=None: dict(concept='Consonant', manner=manner, feature=feature, cognate=cognate, notes=notes or [], sounds=sounds)
DECK = {  # by card, from his decks (lightly cleaned)
 'b': C('Stop', 'Voiced', '/p/'), 'c': C('Stop', 'Unvoiced', '/g/', ['/s/ when used before e, i, y.'], '/k/ or /s/'),
 'd': C('Stop', 'Voiced', '/t/'), 'f': C('Fricative', 'Continuant, Unvoiced', '/v/'),
 'g': C('Stop', 'Voiced', '/k/', ['/j/ when used before e, i, y.'], '/g/ or /j/'), 'h': C('Fricative', 'Continuant, Unvoiced'),
 'j': C('Affricate', 'Voiced, Stop', '/ch/'), 'k': C('Stop', 'Unvoiced', '/g/', ['Use c before a, o, u.']),
 'l': C('Liquid Lateral', 'Continuant, Voiced'), 'm': C('Nasal', 'Continuant, Voiced'), 'n': C('Nasal', 'Continuant, Voiced'),
 'p': C('Stop', 'Unvoiced', '/b/'), 'qu': C('Stop-Glide', 'Unvoiced'), 'r': C('Retroflex Liquid', 'Continuant, Voiced'),
 's': C('Fricative', 'Continuant, Unvoiced', '/z/', ['/z/ after a voiced consonant (pins).'], '/s/ or /z/'),
 't': C('Stop', 'Unvoiced', '/d/'), 'v': C('Fricative', 'Continuant, Voiced', '/f/'), 'w': C('Glide', 'Continuant, Voiced'),
 'x': dict(concept='Consonant', feature='Unvoiced', notes=['/ks/ at the end of a syllable (box).', '/gz/ in exact.', '/z/ at the start (xylophone).']),
 'y|/y/': C('Glide', 'Voiced'), 'z': C('Fricative', 'Voiced, Continuant', '/s/'),
 'ch|/ch/': dict(concept='Digraph', manner='Affricate', feature='Unvoiced', cognate='/j/'),
 'ch|/k/': dict(concept='Digraph', notes=['/k/ is the 4th choice for /k/.', 'Ex. Christmas, school']),
 'sh': dict(concept='Digraph', manner='Fricative', feature='Unvoiced, Continuant', cognate='/zh/'),
 'th|/th/ unvoiced': dict(concept='Digraph', manner='Fricative', feature='Continuant, Unvoiced', notes=['bath, with, thumb'], sounds='/th/'),
 'th|/th/ voiced': dict(concept='Digraph', manner='Fricative', feature='Continuant, Voiced', notes=['that, them, this'], sounds='/th/'),
 'ck': dict(concept='Digraph', notes=['One syllable word, after a short vowel, at the end of a word.', 'Long spelling right after a short vowel.']),
 'ph': dict(concept='Digraph'),
 'wh': dict(concept='Digraph', notes=['Comes at the start of a word. Some people say /hw/.']),
 'a': dict(concept='Vowel', sounds='/ă/ or /ā/', action='Hold up hand and pretend to bite an apple.'),
 'i': dict(concept='Vowel', sounds='/ĭ/ or /ī/', action='Scratch wrist or arm.'),
 'e': dict(concept='Vowel', sounds='/ĕ/ or /ē/', action='Place hand by mouth like shouting.'),
 'o': dict(concept='Vowel', sounds='/ŏ/, /ō/, or /ōō/', action='Wiggle hand like an octopus or jellyfish.'),
 'u': dict(concept='Vowel', sounds='/ŭ/, /ū/, or /ōō/', action='Point up.', notes=['/ōō/ at the end of an accented syllable.']),
 'a_e': dict(concept='Spelling Rule'), 'i_e': dict(concept='Spelling Rule'), 'e_e': dict(concept='Spelling Rule'),
 'o_e': dict(concept='Spelling Rule'), 'u_e': dict(concept='Spelling Rule'),
 'ai': dict(concept='Vowel Team', notes=['Tends to be before d, l, or n.']),
 'ay': dict(concept='Vowel Team', notes=['Tends to be at the end of a syllable.']),
 'ee': dict(concept='Vowel Team'), 'ea|/ē/': dict(concept='Vowel Team', notes=['Also says /ĕ/ or /ā/.']),
 'ea|/ĕ/': dict(concept='Vowel Team', notes=['Also says /ē/ or /ā/.']), 'ea|/ā/': dict(concept='Vowel Team', notes=['Also says /ē/ or /ĕ/.']),
 'oa': dict(concept='Vowel Team', notes=['Tends to be at the beginning or middle of words.']),
 'oe': dict(concept='Vowel Team', notes=['Tends to be at the end of a syllable.']),
 'ow': dict(concept='Diphthong', notes=['/ou/ is used before l, n, d, t.', '/ō/ at the end of a word or before n.']),
 'igh': dict(concept='Spelling Rule', notes=['Used at the end of a word or before a t.']),
 'ie': dict(concept='Vowel Team', sounds=None),
 'oi': dict(concept='Diphthong', notes=['Used at the beginning or middle of a word, often followed by l or n.']),
 'oy': dict(concept='Diphthong', notes=['Used at the end of a syllable.']),
 'au': dict(concept='Diphthong', notes=['Used at the beginning or middle of words.']),
 'aw': dict(concept='Diphthong', notes=['Tends to be used at the end of syllables.']),
 'ou': dict(concept='Diphthong', notes=['Also says /ōō/ (soup), /ŭ/ (double), /ō/ (shoulder).']),
 'oo|/ōō/': dict(concept='Diphthong', notes=['tool, school']), 'oo|/ŏŏ/': dict(concept='Diphthong', notes=['look, book']),
 'ew|/ū/': dict(concept='Diphthong', notes=['few, pew, curfew']), 'ew|/ōō/': dict(concept='Diphthong', notes=['chew, new']),
 'ue|/ū/': dict(concept='Diphthong', notes=['argue, value']), 'ue|/ōō/': dict(concept='Diphthong', notes=['glue, Tuesday']),
 'ui': dict(concept='Diphthong', notes=['juice, fruit']),
 'ei': dict(concept='Vowel Team', notes=['Also /ā/: vein, rein.', 'either, ceiling']),
 'ey': dict(concept='Vowel Team', notes=['Tends to be at the end of a word: turkey, donkey.', 'Also /ā/: they, hey, prey.']),
 'y|/ī/': dict(concept='Vowel', notes=['/ī/ in an open syllable (cry).']),
 'y|/ē/': dict(concept='Vowel', notes=['/ē/ at the end of a word with 2 or more syllables.']),
 'ar': dict(concept='R-Controlled', notes=['Second sound: /er/ at the end of a word (dollar, cellar).']),
 'or': dict(concept='R-Controlled', notes=['Beginning or middle of a word.', 'Second sound: /er/ at the end of a word.']),
 'er': dict(concept='R-Controlled'), 'ir': dict(concept='R-Controlled'), 'ur': dict(concept='R-Controlled'),
 'war': dict(concept='R-Controlled', notes=['warn, warble, warm']), 'wor': dict(concept='R-Controlled', notes=['world, work, worm']),
 'air': dict(concept='R-Controlled', notes=['air, hair, chair, airplane']), 'are': dict(concept='R-Controlled'),
 'ore': dict(concept='R-Controlled', notes=['Second choice for /or/ at the end of a word, after or.', 'Order more!']),
 'oar': dict(concept='R-Controlled', notes=['Third choice for /or/ at the end of a word, after or and ore.']),
 'ear': dict(concept='R-Controlled', notes=['Also says /er/ (earn), /air/ (bear).']),
 'ere': dict(concept='R-Controlled'),
 'ff': dict(concept='Spelling Rule (FLOSS)'), 'll': dict(concept='Spelling Rule (FLOSS)'),
 'ss': dict(concept='Spelling Rule (FLOSS)'), 'zz': dict(concept='Spelling Rule (FLOSS)'),
 'ing': dict(concept='Consonant (/ng/)', manner='Nasal', feature='Voiced', notes=['ing, ang, ong, ung']),
 'ang': dict(concept='Consonant (/ng/)', manner='Nasal', feature='Voiced', notes=['ing, ang, ong, ung']),
 'ong': dict(concept='Consonant (/ng/)', manner='Nasal', feature='Voiced', notes=['ing, ang, ong, ung']),
 'ung': dict(concept='Consonant (/ng/)', manner='Nasal', feature='Voiced', notes=['ing, ang, ong, ung']),
 'ink': dict(concept='Consonant (/nk/)', manner='Nasal', feature='Voiced', notes=['ink, ank, onk, unk']),
 'ank': dict(concept='Consonant (/nk/)', manner='Nasal', feature='Voiced', notes=['ink, ank, onk, unk']),
 'onk': dict(concept='Consonant (/nk/)', manner='Nasal', feature='Voiced', notes=['ink, ank, onk, unk']),
 'unk': dict(concept='Consonant (/nk/)', manner='Nasal', feature='Voiced', notes=['ink, ank, onk, unk']),
 'all': dict(concept='Irregular Vowel Pattern', notes=['The a sounds like /ŏ/ before l: call, ball, tall.']),
 'tch': dict(concept='Multiple Spelling', notes=['One syllable word after a short vowel: use -tch.', 'Long spelling right after a short vowel.']),
 'dge': dict(concept='Multiple Spelling', notes=['One syllable word after a short vowel: use -dge.', 'Long spelling right after a short vowel.']),
 'ce': dict(concept='Alternate Sound', notes=['c says /s/ when used before e, i, y.']),
 'ci': dict(concept='Alternate Sound', notes=['c says /s/ when used before e, i, y.']),
 'cy': dict(concept='Alternate Sound', notes=['c says /s/ when used before e, i, y.']),
 'ge|/j/': dict(concept='Alternate Sound', notes=['g says /j/ when used before e, i, y.']),
 'gi': dict(concept='Alternate Sound', notes=['g says /j/ when used before e, i, y.']),
 'gy': dict(concept='Alternate Sound', notes=['g says /j/ when used before e, i, y.']),
 'ge|/j/ after a long vowel': dict(concept='Multiple Spelling', notes=['After a long vowel or a consonant, use -ge (cage, hinge).'], sounds='/j/'),
 'gn': dict(concept='Silent Letter', notes=['gnat, gnash, gnu']), 'kn': dict(concept='Silent Letter', notes=['knot, knit, knew']),
 'mb': dict(concept='Silent Letter', notes=['comb, thumb, lamb']), 'wr': dict(concept='Silent Letter', notes=['write, wrong, wrist']),
 'tion': dict(concept='Suffix', sounds='/shən/'), 'sion|/shən/': dict(concept='Suffix', notes=['mansion, tension']),
 'sion|/zhən/': dict(concept='Suffix', notes=['vision, fusion']),
 '-ed|/əd/ after t or d': dict(concept='Suffix', sounds='/əd/', notes=['Creates past tense.', '/əd/ when the base word ends in d or t.']),
 '-ed|/d/': dict(concept='Suffix', notes=['Creates past tense.', '/d/ when the base word ends in a voiced sound.']),
 '-ed|/t/': dict(concept='Suffix', notes=['Creates past tense.', '/t/ when the base word ends in an unvoiced sound.']),
 '1-1-1': dict(concept='Spelling Rule', notes=['One syllable word, ends in one consonant, after one vowel: double it.', 'rot + ed = rotted']),
 'y to i': dict(concept='Spelling Rule', notes=['If a word ends in y after a consonant, change the y to i when adding a suffix, but not before -ing.']),
 '-e': dict(concept='Spelling Rule', notes=['Drop the silent e before an ending that starts with a vowel.', 'make + ing = making']),
}
# 95 Percent Group key words (Sound-Spelling Card Lists, Grade 1 and 2), by "card|sound" or card.
K95 = {'n': 'nest', 'f': 'fish', 'p': 'pig', 't': 'toe', 'a|/ă/': 'apple', 's': 'sun', 'd': 'dog', 'h': 'hand', 'l': 'leaf',
 'i|/ĭ/': 'itch', 'c': 'cat', 'g': 'goat', 'b': 'ball', 'w': 'wig', 'o|/ŏ/': 'octopus', 'm': 'mouse', 'k': 'kite', 'j': 'jet',
 'z': 'zipper', 'e|/ĕ/': 'echo', 'qu': 'queen', 'r': 'rug', 'v': 'van', 'y|/y/': 'yo-yo', 'u|/ŭ/': 'up', 'x': 'box',
 'ch|/ch/': 'chair', 'sh': 'shoe', 'th|/th/ unvoiced': 'thumb', 'ck': 'sock', 'wh': 'whale', 'a_e': 'ape', 'i_e': 'ice', 'ang': 'hang', 'ing': 'ring', 'ong': 'song', 'ank': 'bank',
 'ink': 'wink', 'onk': 'honk', 'ild': 'child', 'ind': 'rind', 'old': 'gold', 'olt': 'bolt', 'ost': 'post', 'all': 'ball',
 'oll': 'troll', 'ai': 'mail', 'air': 'hair', 'ar': 'car', 'are': 'square', 'au': 'sauce', 'aw': 'straw', 'ay': 'hay',
 'ci': 'circus', 'dge': 'bridge', 'ea|/ē/': 'eagle', 'ea|/ĕ/': 'bread', 'ear': 'ear',
 'ee': 'eel', 'er': 'fern', 'ere': 'here', 'ew|/ū/': 'mew', 'ew|/ōō/': 'screw', 'gi': 'giraffe',
 'ge|/j/ after a long vowel': 'cage', 'gn': 'gnome', 'ie|/ē/': 'chief', 'ie|/ī/': 'tie', 'igh': 'night',
 'ir': 'bird', 'kn': 'knight', 'mb': 'comb', 'oa': 'oat', 'oar': 'oar', 'oe': 'toe', 'oi': 'oil', 'oo|/ōō/': 'moon',
 'oo|/ŏŏ/': 'book', 'or': 'corn', 'ore': 'score', 'ou': 'house', 'ow|/ō/': 'snow', 'ow|/ou/': 'owl', 'oy': 'boy',
 'tch': 'stitch', 'ur': 'surf', 'war': 'warn', 'wor': 'worm', 'wr': 'wrist'}
LONG_VOWEL_SOUND = {'a': '/ă/', 'e': '/ĕ/', 'i': '/ĭ/', 'o': '/ŏ/', 'u': '/ŭ/'}
PATTERN = {  # syllable and rule cards: the card itself is the big text
 'VC|CV': 'Syllable Division', 'closed': 'Syllable Type', 'VC|CCV': 'Syllable Division', 'VCC|CV': 'Syllable Division',
 'VCe': 'Syllable Type', 'cup|cake': 'Syllable Division', 'open': 'Syllable Type', 'V|CV': 'Syllable Division',
 'V/CV': 'Syllable Division', 'VC/V': 'Syllable Division', 'VT': 'Syllable Type', 'fif|teen': 'Syllable Division',
 'V-r': 'Syllable Type', 'gar|den': 'Syllable Division', 'C+le': 'Syllable Type', 'ap|ple': 'Syllable Division',
 'V/V': 'Syllable Division', '1-1-1': None, '-e': None, 'y to i': None}

def pick(d, card, sound):
    return d.get(f'{card}|{sound}', d.get(card))

out, missing_k95 = {}, []
for f in sorted(glob.glob(os.path.join(HERE, 'skill-*.json'))):
    cfg = json.load(open(f))
    for c in cfg.get('sound_cards', []):
        card, sound, key = c['card'], c['sound'], c['key']
        k = f'{card}|{sound}'
        if k in out:
            continue
        if card in PATTERN and PATTERN[card]:
            info = dict(concept=PATTERN[card], notes=[sound[0].upper() + sound[1:] + '.'], sounds=card, key=key)
        else:
            base = dict(pick(DECK, card, sound) or {})
            base = {a: b for a, b in base.items() if b}
            if card == 'a' and sound.startswith('/ə/'):
                base = dict(concept='Schwa', notes=[f"/ə/ {sound.split('/ə/')[1].strip()}."])
                sound_disp = '/ə/'
            else:
                sound_disp = base.pop('sounds', None) or sound
            info = dict(base, sounds=sound_disp)
            k95 = pick(K95, card, sound) or (K95.get(f'{card}|{LONG_VOWEL_SOUND.get(card)}') if card in LONG_VOWEL_SOUND and sound in LONG_VOWEL_SOUND.values() else None)
            info['key'] = k95 or key
            if not k95:
                missing_k95.append(f'{card} {sound} -> {key}')
            if 'concept' not in info:
                info['concept'] = 'Consonant Blend' if card.strip('-').isalpha() and all(ch not in 'aeioy' for ch in card.strip('-')) else 'Pattern'
            if card in ('ild', 'ind', 'old', 'olt', 'ost', 'oll'):
                info.update(concept='Spelling Pattern', notes=['The vowel sound is long even though it is a closed syllable.'])
            if card in ('ff', 'll', 'ss', 'zz'):
                info['notes'] = ['One syllable word ending in /f/, /l/, /s/, or /z/ after one short vowel usually ends in a double letter.']
            if card.startswith('-') and card not in ('-ed', '-e') and len(card) == 3:
                info['notes'] = ['Final blend: comes at the end of a word.']
        if card in ('1-1-1', '-e', 'y to i'):
            info['sounds'] = card
        if not info.get('notes'):
            info.pop('notes', None)
        out[k] = info
backs = {'_about': "Backs of the printable sound cards, by card|sound. Notes from Garrett Tatro's own OG Deck (Vowels and Consonants). Key words from 95 Percent Group's Sound-Spelling Card Lists (public Grade 1 and 2 sample packets), or the app's own where those lists have no card."}
backs.update(out)
json.dump(backs, open(os.path.join(HERE, 'sound-card-backs.json'), 'w'), indent=1, ensure_ascii=False)
print(len(out), 'backs;', len(missing_k95), 'kept the app key word:')
print('; '.join(missing_k95))
