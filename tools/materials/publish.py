"""Make every skill's printables and put them in the app's Resources tab.

Writes public/materials/skill-NN/<kind>.pdf, one combined PDF per skill
(public/materials/skill-NN/all.pdf) and one per kind across skills
(public/materials/kinds/<kind>.pdf), plus src/materials/resources.json,
which the Resources tab reads.

Run:  python3 tools/materials/publish.py
"""

import glob
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

from pypdf import PdfWriter

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
PUBLIC = os.path.join(REPO, 'public', 'materials')

# [id, file name the maker writes (after "Skill N "), name shown, one line on what it is]
KINDS = [
    ['sound-cards', 'Sound Cards', 'Sound cards', 'The skill\'s sounds for the quick drill, 2 by 2, with a key page.'],
    ['word-cards', 'Word Cards', 'Word cards', '3 by 3, no lines, for a paper cutter.'],
    ['word-lists', 'Word Lists', 'Word lists', 'Eight random lists of 10.'],
    ['teacher-list', 'Word List - Teacher', 'Teacher word list', 'Every real, made-up and red word for the skill.'],
    ['word-sort', 'Word Sort', 'Word sort', 'Landscape page to glue onto, and cards to cut.'],
    ['popcorn', 'Popcorn', 'Popcorn', 'Word cards and POP! cards, 3 by 3.'],
    ['bingo', 'Bingo', 'Bingo', 'Six 3 by 3 boards.'],
    ['bump', 'Bump', 'Bump', 'Two boards.'],
    ['four-in-a-row', 'Four in a Row', 'Four in a Row', 'Two boards.'],
    ['roll-and-read', 'Roll and Read', 'Roll and Read', 'Two boards, one die.'],
    ['fluency', 'Fluency Drill', 'Fluency drill', 'One-minute grids: real words, then mixed with made-up words.'],
    ['sentences', 'Sentences', 'Sentences', 'A page of sentences to read.'],
    ['sentence-strips', 'Sentence Strips', 'Sentence strips', 'Four to a page, no lines.'],
    ['reading-record', 'Reading Record', 'Reading record', 'Read each sentence, then write it.'],
    ['passages', 'Passages', 'Passages', 'Three decodable passages.'],
    ['dictation', 'Dictation', 'Dictation', 'Your list to read, and numbered writing lines.'],
    ['field-of-4', 'Field of 4', 'Field of 4', 'Receptive reading: point to the word you hear.'],
    ['review-mix', 'Review Mix', 'Review mix', 'Words and sentences mixed with earlier skills.'],
]


GRADES = [['K', 'Kindergarten', 'K'], ['1', '1st grade', '1st'], ['2', '2nd grade', '2nd'], ['3', '3rd grade', '3rd']]


def red_words_by_grade():
    """Garrett's HFW order (src/lib/hfw.ts), grouped by grade, in his order."""
    src = open(os.path.join(REPO, 'src', 'lib', 'hfw.ts')).read()
    found = re.findall(r"""^  \[(['"])(.+?)\1, '(K|1|2|3)'""", src, re.M)
    return {g: [w for _, w, gr in found if gr == g] for g, _, _ in GRADES}


def red_words(tmp):
    """Red word cards, their own section: one PDF per grade and one with every grade."""
    sys.path.insert(0, HERE)
    import make_materials
    folder = os.path.join(PUBLIC, 'red-words')
    os.makedirs(folder)
    words = red_words_by_grade()
    grades, paths = [], []
    for g, name, short in GRADES:
        if not words[g]:
            continue
        dest = os.path.join(folder, f'grade-{g}.pdf')
        made = os.path.join(tmp, f'red-{g}.pdf')
        make_materials.red_word_cards(words[g], f'Red word · {short}', f'Red Words - {name}', made)
        shutil.copy(made, dest)
        paths.append(dest)
        grades.append({'grade': g, 'name': name, 'count': len(words[g]), 'file': f'materials/red-words/grade-{g}.pdf'})
    combine(paths, os.path.join(folder, 'all.pdf'))
    return {'about': '3 by 3, no lines, for a paper cutter. Your HFW list in order, by grade.', 'grades': grades, 'all': 'materials/red-words/all.pdf'}


def combine(paths, out):
    w = PdfWriter()
    for p in paths:
        w.append(p)
    w.add_metadata({'/Author': 'Mr. Tatro'})
    with open(out, 'wb') as f:
        w.write(f)


def main():
    configs = sorted(glob.glob(os.path.join(REPO, 'src', 'materials', 'skill-*.json')))
    if os.path.isdir(PUBLIC):
        shutil.rmtree(PUBLIC)
    os.makedirs(os.path.join(PUBLIC, 'kinds'))
    skills = []
    by_kind = {k[0]: [] for k in KINDS}
    with tempfile.TemporaryDirectory() as tmp:
        red = red_words(tmp)
        for path in configs:
            cfg = json.load(open(path))
            made = os.path.join(tmp, str(cfg['num']))
            subprocess.run([sys.executable, os.path.join(HERE, 'make_materials.py'), path, made], check=True)
            folder = f"skill-{cfg['num']:02d}"
            os.makedirs(os.path.join(PUBLIC, folder))
            files = {}
            for kid, stem, _, _ in KINDS:
                src = os.path.join(made, f"{cfg['slug']} {stem}.pdf")
                if not os.path.exists(src):
                    continue
                dest = os.path.join(PUBLIC, folder, f'{kid}.pdf')
                shutil.copy(src, dest)
                files[kid] = f'materials/{folder}/{kid}.pdf'
                by_kind[kid].append(dest)
            combine([os.path.join(REPO, 'public', f) for f in files.values()], os.path.join(PUBLIC, folder, 'all.pdf'))
            skills.append({'num': cfg['num'], 'skillId': cfg['skillId'], 'label': cfg['label'], 'files': files, 'all': f'materials/{folder}/all.pdf'})
    kinds = []
    for kid, _, name, about in KINDS:
        if not by_kind[kid]:
            continue
        combine(by_kind[kid], os.path.join(PUBLIC, 'kinds', f'{kid}.pdf'))
        kinds.append({'id': kid, 'name': name, 'about': about, 'all': f'materials/kinds/{kid}.pdf'})
    manifest = {'kinds': kinds, 'skills': skills, 'redWords': red}
    with open(os.path.join(REPO, 'src', 'materials', 'resources.json'), 'w') as f:
        json.dump(manifest, f, indent=2)
        f.write('\n')
    print(f'{len(skills)} skill(s), {len(kinds)} kinds')


if __name__ == '__main__':
    main()
