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
    ['sound-cards', 'Sound Cards', 'Sound cards', 'The skill\'s sounds for the quick drill, 3 by 3, with a key page.'],
    ['word-cards', 'Word Cards', 'Word cards', '3 by 3, no lines, for a paper cutter. Red words too.'],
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
    manifest = {'kinds': kinds, 'skills': skills}
    with open(os.path.join(REPO, 'src', 'materials', 'resources.json'), 'w') as f:
        json.dump(manifest, f, indent=2)
        f.write('\n')
    print(f'{len(skills)} skill(s), {len(kinds)} kinds')


if __name__ == '__main__':
    main()
