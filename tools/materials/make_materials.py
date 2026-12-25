"""Make one skill's printable materials in Tatro Print, laid out like the
95% Phonics folder (word cards, lists, sort, Popcorn, Bingo, Bump, fluency,
sentences, passage, dictation). The words and layouts are our own.

Run:  python3 tools/materials/make_materials.py src/materials/skill-01.json OUTDIR
"""

import json
import os
import random
import sys

from reportlab.lib.pagesizes import letter, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
pdfmetrics.registerFont(TTFont('Tatro', os.path.join(REPO, 'src', 'assets', 'TatroPrint.ttf')))
pdfmetrics.registerFont(TTFont('TatroB', os.path.join(HERE, 'TatroPrint-Bold.ttf')))

IN = 72
M = 0.75 * IN  # margins


def text_w(s, font, size):
    return pdfmetrics.stringWidth(s, font, size)


def fit(s, font, size, width):
    """Largest size up to `size` that fits `width`."""
    while size > 12 and text_w(s, font, size) > width:
        size -= 1
    return size


class Doc:
    def __init__(self, path, title, land=False):
        self.size = landscape(letter) if land else letter
        self.c = canvas.Canvas(path, pagesize=self.size)
        self.c.setTitle(title)
        self.c.setAuthor('Mr. Tatro')
        self.W, self.H = self.size

    def text(self, x, y, s, size, bold=False, align='left'):
        c = self.c
        c.setFont('TatroB' if bold else 'Tatro', size)
        if align == 'center':
            c.drawCentredString(x, y, s)
        elif align == 'right':
            c.drawRightString(x, y, s)
        else:
            c.drawString(x, y, s)

    def name_date(self, title, size=26):
        """Name and Date line, then the title, on student pages. Returns the y below them."""
        W, H = self.W, self.H
        y = H - M - 18
        self.text(M, y, 'Name: ____________________', 18)
        self.text(W - M, y, 'Date: ____________', 18, align='right')
        y -= 0.75 * IN
        self.text(W / 2, y, title, size, bold=True, align='center')
        return y - 0.45 * IN

    def footer_label(self, label):
        self.text(self.W - M, M - 0.35 * IN, label, 12, align='right')

    def page(self):
        self.c.showPage()

    def save(self):
        self.c.save()


def box(c, x, y, w, h, lw=1.25):
    c.setLineWidth(lw)
    c.rect(x, y, w, h)


def cell_word(d, x, y, w, h, word, label, size=54, bold=True):
    """A cut-apart card: word centered, small skill label in the corner (like the folder's cards)."""
    box(d.c, x, y, w, h, 1)
    s = fit(word, 'TatroB' if bold else 'Tatro', size, w - 20)
    d.text(x + w / 2, y + h / 2 - s * 0.3, word, s, bold=bold, align='center')
    if label:
        d.text(x + 6, y + 5, label, 12)


def grid_cards(d, words, cols, rows, label, size=54, top=None, bottom=None):
    """Fill pages with a grid of cards, edge to edge inside the margins."""
    top = top if top is not None else d.H - M
    bottom = bottom if bottom is not None else M
    w = (d.W - 2 * M) / cols
    h = (top - bottom) / rows
    per = cols * rows
    for start in range(0, len(words), per):
        for i, word in enumerate(words[start:start + per]):
            r, col = divmod(i, cols)
            cell_word(d, M + col * w, top - (r + 1) * h, w, h, word, label, size)
        d.page()


# ---------- the materials ----------

def word_cards(cfg, out):
    d = Doc(os.path.join(out, f"{cfg['slug']} Word Cards.pdf"), f"{cfg['label']} Word Cards", land=True)
    grid_cards(d, cfg['words'], 4, 3, cfg['label'], 60)
    grid_cards(d, cfg['red_words'], 4, 3, 'Red word', 60)
    d.save()


def word_lists(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Word Lists.pdf"), f"{cfg['label']} Word Lists")
    W, H = d.W, d.H
    col_w = (W - 2 * M) / 2
    words = cfg['words']
    for page in range(2):
        for k in range(4):
            col, row = k % 2, k // 2
            x = M + col * col_w + 10
            y = H - M - 14 - row * (H - 2 * M) / 2
            if row:
                y -= 12
            d.text(x, y, f'List {page * 4 + k + 1}', 18, bold=True)
            d.text(x, y - 18, cfg['label'], 12)
            d.c.setLineWidth(0.75)
            d.c.line(x, y - 26, x + col_w - 30, y - 26)
            pick = rnd.sample(words, min(10, len(words)))
            while len(pick) < 10:
                pick.append(rnd.choice([w for w in words if w != pick[-1]]))
            for i, w in enumerate(pick):
                d.text(x + 6, y - 54 - i * 26, w, 24)
        d.c.setLineWidth(0.75)
        d.c.line(W / 2, M, W / 2, H - M)
        d.c.line(M, H / 2, W - M, H / 2)
        d.page()
    d.save()


def word_sort(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Word Sort.pdf"), f"{cfg['label']} Word Sort")
    W, H = d.W, d.H
    fams = cfg['sort']['groups']
    y = d.name_date(cfg['sort']['title'])
    d.text(M, y, 'Cut out the words.', 18)
    d.text(M, y - 26, 'Read each word.', 18)
    d.text(M, y - 52, 'Glue it under the word that ends the same.', 18)
    top = y - 80
    col_w = (W - 2 * M) / len(fams)
    for i, (head, _) in enumerate(fams):
        x = M + i * col_w
        box(d.c, x, top - 0.9 * IN, col_w, 0.9 * IN)
        d.text(x + col_w / 2, top - 0.62 * IN, head, 40, bold=True, align='center')
        box(d.c, x, M, col_w, top - 0.9 * IN - M)
    d.footer_label(cfg['label'])
    d.page()
    # The words to cut out.
    cards = [w for _, ws in fams for w in ws]
    rnd.shuffle(cards)
    d.text(W / 2, d.H - M - 20, 'Cut on the lines.', 18, align='center')
    grid_cards(d, cards, 3, 5, '', 48, top=d.H - M - 40)
    d.save()


def popcorn(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Popcorn.pdf"), f"{cfg['label']} Popcorn")
    W, H = d.W, d.H
    directions(d, 'Popcorn', [
        'Players: 2 to 4. You need the cards on the next pages, cut apart.',
        'Mix the cards and put them face down in a pile.',
        'Take turns. Draw a card and read the word out loud.',
        'Read it right, and you keep the card.',
        'Draw POP!, and all your cards go back in the pile.',
        'When the pile is gone, the player with the most cards wins.',
    ], cfg['label'])
    cards = cfg['words'] * 2
    rnd.shuffle(cards)
    pops = max(2, len(cards) // 8)
    for k in range(pops):
        cards.insert(rnd.randrange(len(cards)), 'POP!')
    grid_cards(d, cards, 2, 3, cfg['label'], 66)
    d.save()


def bingo(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Bingo.pdf"), f"{cfg['label']} Bingo")
    W, H = d.W, d.H
    words = cfg['words']
    directions(d, 'Bingo', [
        'Each player gets a board and 9 markers. Cover FREE first.',
        'Mix the word cards from the Word Cards set and stack them face down.',
        'The caller draws a card and reads it. Players find the word and read it too.',
        'Cover the word if it is on your board.',
        'Three in a row (across, down or corner to corner) wins.',
        'Students can take turns being the caller.',
    ], cfg['label'])
    boards = []
    while len(boards) < 6:
        b = rnd.sample(words, 8)
        if b not in boards:
            boards.append(b)
    size = 2.1 * IN
    for n, b in enumerate(boards):
        if n % 2 == 0:
            y0 = H - M - 0.6 * IN
        else:
            y0 = H / 2 - 0.35 * IN
        x0 = (W - 3 * size) / 2
        d.text(W / 2, y0 + 0.15 * IN, 'BINGO', 30, bold=True, align='center')
        cells = b[:4] + ['FREE'] + b[4:]
        for i, w in enumerate(cells):
            r, col = divmod(i, 3)
            x = x0 + col * size
            y = y0 - (r + 1) * (size * 0.62)
            box(d.c, x, y, size, size * 0.62)
            s = fit(w, 'TatroB' if w == 'FREE' else 'Tatro', 40, size - 16)
            d.text(x + size / 2, y + size * 0.31 - s * 0.3, w, s, bold=(w == 'FREE'), align='center')
        d.text(W / 2, y0 - 3 * size * 0.62 - 0.3 * IN, f'Board {n + 1}', 14, align='center')
        if n % 2 == 1:
            d.footer_label(cfg['label'])
            d.page()
    d.save()


def bump(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Bump.pdf"), f"{cfg['label']} Bump")
    W, H = d.W, d.H
    directions(d, 'Bump', [
        'Players: 2. Each player needs 10 markers of one color.',
        'Use the word cards from the Word Cards set, face down in a pile.',
        'Take turns. Draw a card and read the word.',
        'Put a marker on that word on the board.',
        'If the other player is on it, bump their marker off.',
        'If you are already on it, stack a second marker. Now no one can bump it.',
        'The first player to use all 10 markers wins.',
    ], cfg['label'])
    for n in range(2):
        cells = cfg['words'][:]
        rnd.shuffle(cells)
        while len(cells) < 15:
            cells.append(rnd.choice(cfg['words']))
        top = d.name_date('Bump!', 40) - 0.1 * IN
        rows = [3, 2, 3, 2, 3, 2]
        r_in = 0.62 * IN
        gap_y = (top - M - 0.3 * IN) / len(rows)
        k = 0
        for r, count in enumerate(rows):
            y = top - r * gap_y - r_in
            xs = [W / 2 - 2.2 * IN, W / 2, W / 2 + 2.2 * IN] if count == 3 else [W / 2 - 1.1 * IN, W / 2 + 1.1 * IN]
            for x in xs:
                d.c.setLineWidth(1.5)
                d.c.circle(x, y, r_in)
                w = cells[k]
                k += 1
                s = fit(w, 'TatroB', 34, 2 * r_in - 12)
                d.text(x, y - s * 0.3, w, s, bold=True, align='center')
        d.text(W - M, M - 0.35 * IN, f"Board {n + 1}   {cfg['label']}", 12, align='right')
        d.page()
    d.save()


def fluency(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Fluency Drill.pdf"), f"{cfg['label']} Fluency Drill")
    W, H = d.W, d.H
    for title, pool in (('Read the Words', cfg['words']), ('Read the Words and Nonsense Words', cfg['words'] + cfg['nonsense'])):
        y = d.name_date(title)
        d.text(M, y, 'Read across each row. Read as many as you can in one minute.', 18)
        cols, rows = 5, 8
        grid_top = y - 0.45 * IN
        grid_bottom = M + 0.75 * IN
        row_h = (grid_top - grid_bottom) / rows
        col_w = (W - 2 * M - 0.6 * IN) / cols
        last = None
        for r in range(rows):
            yy = grid_top - (r + 1) * row_h + row_h * 0.35
            for col in range(cols):
                w = rnd.choice([p for p in pool if p != last])
                last = w
                d.text(M + col * col_w + 8, yy, w, 28)
            d.text(W - M, yy + 4, str((r + 1) * cols), 14, align='right')
            d.c.setLineWidth(0.5)
            d.c.line(M, grid_top - (r + 1) * row_h, W - M, grid_top - (r + 1) * row_h)
        d.text(M, M + 0.15 * IN, 'Words read: ______    Errors: ______    Words correct: ______', 16)
        d.footer_label(cfg['label'])
        d.page()
    d.save()


def sentences(cfg, out):
    d = Doc(os.path.join(out, f"{cfg['slug']} Sentences.pdf"), f"{cfg['label']} Sentences")
    W, H = d.W, d.H
    y = d.name_date('Read the Sentences')
    d.text(M, y, 'Read each sentence. Tap a finger under each word.', 18)
    y -= 0.75 * IN
    gap = (y - M - 0.2 * IN) / len(cfg['sentences'])
    for i, s in enumerate(cfg['sentences']):
        d.text(M, y - i * gap, f'{i + 1}.', 30)
        d.text(M + 0.6 * IN, y - i * gap, s, 32)
    d.footer_label(cfg['label'])
    d.page()
    # Sentence strips to cut apart.
    d.text(W / 2, H - M - 20, 'Sentence strips. Cut on the lines.', 18, align='center')
    top = H - M - 40
    n = len(cfg['sentences'])
    h = (top - M) / n
    for i, s in enumerate(cfg['sentences']):
        box(d.c, M, top - (i + 1) * h, W - 2 * M, h, 1)
        size = fit(s, 'Tatro', 40, W - 2 * M - 30)
        d.text(M + 16, top - (i + 1) * h + h / 2 - size * 0.3, s, size)
    d.page()
    d.save()


def passage(cfg, out):
    p = cfg['passage']
    d = Doc(os.path.join(out, f"{cfg['slug']} Passage.pdf"), f"{cfg['label']} Passage")
    W, H = d.W, d.H
    y = d.name_date(p['title'], 34)
    y -= 0.2 * IN
    for line in p['lines']:
        d.text(M, y, line, 34)
        y -= 0.8 * IN
    y -= 0.3 * IN
    d.c.setLineWidth(0.75)
    d.c.line(M, y + 0.4 * IN, W - M, y + 0.4 * IN)
    for q in p.get('questions', []):
        d.text(M, y, q, 24)
        y -= 0.75 * IN
    d.footer_label(cfg['label'])
    d.page()
    d.save()


def dictation(cfg, out):
    dc = cfg['dictation']
    d = Doc(os.path.join(out, f"{cfg['slug']} Dictation.pdf"), f"{cfg['label']} Dictation")
    W, H = d.W, d.H
    # Teacher page (adult-facing).
    y = H - M - 20
    d.text(M, y, f"Dictation, {cfg['label']}", 22, bold=True)
    y -= 0.5 * IN
    d.text(M, y, 'Say each one twice. Students repeat it, then write it.', 14)
    for head, items in (('Sounds', dc['sounds']), ('Words', dc['words']), ('Phrases', dc['phrases']), ('Sentences', dc['sentences'])):
        y -= 0.45 * IN
        d.text(M, y, head, 18, bold=True)
        for item in items:
            y -= 0.3 * IN
            d.text(M + 0.3 * IN, y, item, 14)
    d.page()
    # Student writing page with handwriting lines.
    y = d.name_date('Dictation')

    def lines(y, label, n, gap=1.05 * IN, h=0.5 * IN):
        d.text(M, y, label, 20, bold=True)
        y -= 0.25 * IN
        for i in range(n):
            base = y - h - i * gap
            d.c.setLineWidth(1.2)
            d.c.line(M, base, W - M, base)  # base line
            d.c.setLineWidth(0.6)
            d.c.setDash(4, 4)
            d.c.line(M, base + h / 2, W - M, base + h / 2)  # middle dotted line
            d.c.setDash()
            d.c.line(M, base + h, W - M, base + h)  # top line
            d.text(M - 0.3 * IN, base + 4, str(i + 1), 12)
        return y - n * gap

    y = lines(y, 'Words', 3)
    y = lines(y - 0.1 * IN, 'Phrase', 1)
    y = lines(y - 0.1 * IN, 'Sentence', 2)
    d.footer_label(cfg['label'])
    d.page()
    d.save()


def directions(d, game, steps, label):
    """A short adult-facing directions page at the front of a game."""
    W, H = d.W, d.H
    y = H - M - 20
    d.text(M, y, f'{game}: how to play', 22, bold=True)
    y -= 0.6 * IN
    for i, s in enumerate(steps):
        d.text(M, y, f'{i + 1}. {s}', 14)
        y -= 0.4 * IN
    d.footer_label(label)
    d.page()


def main():
    cfg = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    rnd = random.Random(cfg['num'])  # the same pages every run
    word_cards(cfg, out)
    word_lists(cfg, out, rnd)
    word_sort(cfg, out, rnd)
    popcorn(cfg, out, rnd)
    bingo(cfg, out, rnd)
    bump(cfg, out, rnd)
    fluency(cfg, out, rnd)
    sentences(cfg, out)
    passage(cfg, out)
    dictation(cfg, out)


if __name__ == '__main__':
    main()
