"""Make one skill's printable materials in Tatro Print, laid out like the
95% Phonics folder (word cards, lists, sort, Popcorn, Bingo, Bump, fluency,
sentences, passage, dictation). The words and layouts are our own.

Run:  python3 tools/materials/make_materials.py src/materials/skill-01.json OUTDIR
"""

import json
import re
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


def uniform(words, font, size, width):
    """One size for every word on a page, set by the longest (Garrett, Dec 2026)."""
    return min([fit(w, font, size, width) for w in words] or [size])


def fit(s, font, size, width):
    """Largest size up to `size` that fits `width`."""
    while size > 12 and text_w(s, font, size) > width:
        size -= 1
    return size


class Doc:
    def __init__(self, path, title, land=False, size=None):
        self.size = size or (landscape(letter) if land else letter)
        self.path = path
        self.c = canvas.Canvas(path, pagesize=self.size, invariant=1)  # same bytes every run
        self.c.setTitle(title)
        self.c.setAuthor('Mr. Tatro')
        self.W, self.H = self.size

    def text(self, x, y, s, size, bold=False, align='left'):
        c = self.c
        c.setFont('TatroB' if bold else 'Tatro', size)
        if os.environ.get('OVERFLOW_LOG'):
            w = text_w(s, 'TatroB' if bold else 'Tatro', size)
            left = x - (w / 2 if align == 'center' else w if align == 'right' else 0)
            if left < 0.3 * IN or left + w > self.W - 0.3 * IN or y < 0.25 * IN or y > self.H - 0.25 * IN:
                with open(os.environ['OVERFLOW_LOG'], 'a') as fh:
                    fh.write(f"{os.path.basename(self.path)}\t{size}\t{s}\n")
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

    def folder_header(self, title, page_note='', fields=(('Name', 0.55), ('Date', 0.45))):
        """Title on the left, page count on the right, then lines to write on. Returns the y below."""
        W, H = self.W, self.H
        y = H - M - 16
        room = W - 2 * M - (text_w(page_note, 'Tatro', 14) + 20 if page_note else 0)
        self.text(M, y, title, fit(title, 'TatroB', 22, room), bold=True)
        if page_note:
            self.text(W - M, y, page_note, 14, align='right')
        y -= 0.5 * IN
        x = M
        span = W - 2 * M
        self.c.setLineWidth(0.75)
        for i, (name, share) in enumerate(fields):
            w = span * share
            self.text(x, y, name, 16)
            lx = x + text_w(name, 'Tatro', 16) + 6
            self.c.line(lx, y - 2, x + w - 14, y - 2)
            x += w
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


def cell_room(w, lines):
    # Cards with no lines run to the paper's edge, so keep the word clear of the cut and the printer's edge.
    return w - (20 if lines else 0.8 * IN)


def cell_word(d, x, y, w, h, word, label, size=54, bold=True, lines=True, exact=None):
    """A cut-apart card: word centered, small skill label in the corner (like the folder's cards)."""
    if lines:
        box(d.c, x, y, w, h, 1)
    s = exact or fit(word, 'TatroB' if bold else 'Tatro', size, cell_room(w, lines))
    d.text(x + w / 2, y + h / 2 - s * 0.3, word, s, bold=bold, align='center')
    if label:
        inset = 6 if lines else 0.35 * IN
        d.text(x + inset, y + inset, label, 12)


def grid_cards(d, words, cols, rows, label, size=54, top=None, bottom=None, lines=True):
    """Fill pages with a grid of cards, edge to edge inside the margins."""
    # Cards with no lines fill the whole page in equal parts, so a paper cutter
    # cuts them evenly at thirds; the label stays inside the printable area.
    edge = 0 if not lines else M
    top = top if top is not None else d.H - edge
    bottom = bottom if bottom is not None else edge
    w = (d.W - 2 * edge) / cols
    h = (top - bottom) / rows
    per = cols * rows
    for start in range(0, len(words), per):
        page = words[start:start + per]
        exact = uniform(page, 'TatroB', size, cell_room(w, lines))
        for i, word in enumerate(page):
            r, col = divmod(i, cols)
            cell_word(d, edge + col * w, top - (r + 1) * h, w, h, word, label, size, lines=lines, exact=exact)
        d.page()


# ---------- the materials ----------

def word_cards(cfg, out):
    """3 by 3 on a landscape page, no lines, so the office can cut them on a paper cutter."""
    d = Doc(os.path.join(out, f"{cfg['slug']} Word Cards.pdf"), f"{cfg['label']} Word Cards", land=True)
    grid_cards(d, cfg['words'], 3, 3, cfg['label'], 80, lines=False)
    d.save()


def red_word_cards(words, label, title, path):
    """Red word cards for one grade, in the same 3 by 3 format as the word cards."""
    d = Doc(path, title, land=True)
    grid_cards(d, words, 3, 3, label, 80, lines=False)
    d.save()


def word_lists(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Word Lists.pdf"), f"{cfg['label']} Word Lists")
    W, H = d.W, d.H
    col_w = (W - 2 * M) / 2
    words = cfg['words']
    size = uniform(words, 'Tatro', 24, col_w - 40)
    # Deal from shuffled decks, so every word lands on at least one of the eight lists.
    deck = []

    def deal():
        pick = []
        while len(pick) < min(10, len(words)):
            if not deck:
                deck.extend(rnd.sample(words, len(words)))
            w = next((x for x in deck if x not in pick), None)
            if w is None:
                break
            deck.remove(w)
            pick.append(w)
        return pick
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
            pick = deal()
            while len(pick) < 10:
                pick.append(rnd.choice([w for w in words if w != pick[-1]]))
            for i, w in enumerate(pick):
                d.text(x + 6, y - 54 - i * 26, w, size)
        d.c.setLineWidth(0.75)
        d.c.line(W / 2, M, W / 2, H - M)
        d.c.line(M, H / 2, W - M, H / 2)
        d.page()
    d.save()


def word_sort(cfg, out, rnd):
    """A landscape page to glue onto, and word cards sized to fit its columns."""
    fams = cfg['sort']['groups']
    d = Doc(os.path.join(out, f"{cfg['slug']} Word Sort.pdf"), f"{cfg['label']} Word Sort", land=True)
    W, H = d.W, d.H
    y = d.name_date(cfg['sort']['title'])
    d.text(M, y, cfg['sort'].get('directions', 'Cut out the words. Read each one. Glue it under the ending it has.'), 18)
    top = y - 0.35 * IN
    col_w = (W - 2 * M) / len(fams)
    head_h = 0.85 * IN
    for i, (head, _) in enumerate(fams):
        x = M + i * col_w
        box(d.c, x, top - head_h, col_w, head_h)
        hs = fit(head, 'TatroB', 40, col_w - 16)
        d.text(x + col_w / 2, top - head_h / 2 - hs * 0.35, head, hs, bold=True, align='center')
        box(d.c, x, M, col_w, top - head_h - M)
    space = top - head_h - M  # room under each heading
    d.footer_label(cfg['label'])
    d.page()

    # The cards: as wide as a column (less a little room), short enough that the
    # biggest group still fits under its heading.
    most = max(len(ws) for _, ws in fams)
    card_w = min(col_w - 0.2 * IN, 3.0 * IN)
    card_h = min(0.95 * IN, (space - 0.15 * IN) / most - 0.08 * IN)
    word_size = min(44, card_h * 0.62)
    assert card_h * most < space, 'cards would not fit the columns'
    cards = [w for _, ws in fams for w in ws]
    rnd.shuffle(cards)
    d2 = d  # same file, portrait page for cutting would change size; keep landscape
    d2.text(W / 2, H - M - 14, 'Cut on the lines.', 18, align='center')
    cols = int((W - 2 * M) // card_w)
    gx = (W - cols * card_w) / 2
    exact = uniform(cards, 'TatroB', word_size, cell_room(card_w, True))
    for i, w in enumerate(cards):
        r, c = divmod(i, cols)
        x = gx + c * card_w
        yy = H - M - 0.45 * IN - (r + 1) * card_h
        cell_word(d2, x, yy, card_w, card_h, w, '', word_size, exact=exact)
    d2.page()
    d.save()


def popcorn(cfg, out, rnd):
    """Word cards and POP! cards, 3 by 3 on landscape pages with no lines, like the word cards."""
    d = Doc(os.path.join(out, f"{cfg['slug']} Popcorn.pdf"), f"{cfg['label']} Popcorn", land=True)
    directions(d, 'Popcorn', [
        'Players: 2 to 4. Cut the cards apart.',
        'Mix the cards and put them face down in a pile.',
        'Take turns. Draw a card and read the word out loud.',
        'Read it right, and you keep the card.',
        'Draw POP!, and all your cards go back in the pile.',
        'When the pile is gone, the player with the most cards wins.',
    ], cfg['label'])
    cards = cfg['words'] * 2
    rnd.shuffle(cards)
    pops = 9 - len(cards) % 9 if len(cards) % 9 else 3  # fill the last page with POP! cards
    pops = max(pops, 3)
    for _ in range(pops):
        cards.insert(rnd.randrange(len(cards) + 1), 'POP!')
    grid_cards(d, cards, 3, 3, cfg['label'], 80, lines=False)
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
    cell_w = 2.1 * IN
    cell_h = 1.15 * IN
    x0 = (W - 3 * cell_w) / 2
    half = (H - 2 * M) / 2
    for n, b in enumerate(boards):
        top = H - M - (n % 2) * half  # top of this board's half of the page
        title_y = top - 30
        d.text(W / 2, title_y, 'BINGO', 30, bold=True, align='center')
        # Board number small, at the right edge on the title line, clear of the title.
        d.text(x0 + 3 * cell_w, title_y, f'Board {n + 1}', 12, align='right')
        cells = b[:4] + ['FREE'] + b[4:]
        size = uniform(b, 'Tatro', 44, cell_w - 16)
        grid_top = title_y - 16
        for i, w in enumerate(cells):
            r, col = divmod(i, 3)
            x = x0 + col * cell_w
            y = grid_top - (r + 1) * cell_h
            box(d.c, x, y, cell_w, cell_h)
            s = fit(w, 'TatroB', 44, cell_w - 16) if w == 'FREE' else size
            d.text(x + cell_w / 2, y + cell_h / 2 - s * 0.3, w, s, bold=(w == 'FREE'), align='center')
        assert grid_top - 3 * cell_h > top - half, 'board would run into the next one'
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
        size = uniform(cells[:15], 'TatroB', 34, 2 * r_in - 12)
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
                d.text(x, y - size * 0.3, w, size, bold=True, align='center')
        d.text(W - M, M - 0.35 * IN, f"Board {n + 1}   {cfg['label']}", 12, align='right')
        d.page()
    d.save()


def fluency(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Fluency Drill.pdf"), f"{cfg['label']} Fluency Drill")
    W, H = d.W, d.H
    for title, pool in (('Read the Words', cfg['words']), ('Read the Words and Nonsense Words', cfg['words'] + cfg['nonsense'])):
        y = d.name_date(title)
        d.text(M, y, 'Read across each row. Read as many as you can in one minute.', 18)
        cols, rows = (5 if max(map(len, pool)) <= 6 else 4), 8  # four across when words are long
        grid_top = y - 0.45 * IN
        grid_bottom = M + 0.75 * IN
        row_h = (grid_top - grid_bottom) / rows
        col_w = (W - 2 * M - 0.6 * IN) / cols
        size = uniform(pool, 'Tatro', 28, col_w - 16)
        last = None
        for r in range(rows):
            yy = grid_top - (r + 1) * row_h + row_h * 0.35
            for col in range(cols):
                w = rnd.choice([p for p in pool if p != last])
                last = w
                d.text(M + col * col_w + 8, yy, w, size)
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
    y -= 0.7 * IN
    gap = (y - M - 0.2 * IN) / len(cfg['sentences'])
    size = uniform(cfg['sentences'], 'Tatro', 30, W - 2 * M - 0.6 * IN)
    for i, s in enumerate(cfg['sentences']):
        d.text(M, y - i * gap, f'{i + 1}.', 28)
        d.text(M + 0.6 * IN, y - i * gap, s, size)
    d.footer_label(cfg['label'])
    d.page()
    d.save()
    # Sentence strips: 4 to a landscape page, no lines, label turned along the right edge.
    d = Doc(os.path.join(out, f"{cfg['slug']} Sentence Strips.pdf"), f"{cfg['label']} Sentence Strips", land=True)
    W, H = d.W, d.H
    per = 4
    h = (H - 2 * M) / per
    for start in range(0, len(cfg['sentences']), per):
        page = cfg['sentences'][start:start + per]
        size = uniform(page, 'Tatro', 54, W - 2 * M - 0.6 * IN)
        for i, s in enumerate(page):
            y = H - M - (i + 1) * h
            d.text(M + 0.1 * IN, y + h / 2 - size * 0.3, s, size)
            d.c.saveState()
            d.c.translate(W - M + 0.05 * IN, y + h / 2)
            d.c.rotate(90)
            d.text(0, 0, cfg['slug'], 12, align='center')  # just "Skill N", so labels never run into each other
            d.c.restoreState()
        d.page()
    d.save()


def passage(cfg, out):
    """Three passages, one to a page."""
    d = Doc(os.path.join(out, f"{cfg['slug']} Passages.pdf"), f"{cfg['label']} Passages")
    W, H = d.W, d.H
    for k, p in enumerate(cfg['passages']):
        y = d.name_date(p['title'], 34)
        y -= 0.2 * IN
        size = uniform(p['lines'], 'Tatro', 34, W - 2 * M)
        for line in p['lines']:
            d.text(M, y, line, size)
            y -= 0.8 * IN
        assert y > M, 'passage runs off the page'
        d.text(W - M, M - 0.35 * IN, f"Passage {k + 1} of {len(cfg['passages'])}   {cfg['label']}", 12, align='right')
        d.page()
    d.save()


def dictation(cfg, out):
    dc = cfg['dictation']
    items = dc['phrases'] + dc['sentences']
    d = Doc(os.path.join(out, f"{cfg['slug']} Dictation.pdf"), f"{cfg['label']} Dictation")
    W, H = d.W, d.H
    # Teacher page (adult-facing), numbered to match the student page.
    y = H - M - 20
    d.text(M, y, f"Dictation, {cfg['label']}", fit(f"Dictation, {cfg['label']}", 'TatroB', 22, d.W - 2 * M), bold=True)
    y -= 0.45 * IN
    d.text(M, y, 'Say each one twice. Students say it back, then write it on the matching line.', 14)
    y -= 0.5 * IN
    d.text(M, y, 'Phrases', 18, bold=True)
    n = 0
    for head, group in (('Phrases', dc['phrases']), ('Sentences', dc['sentences'])):
        if head == 'Sentences':
            y -= 0.5 * IN
            d.text(M, y, head, 18, bold=True)
        for item in group:
            n += 1
            y -= 0.34 * IN
            d.text(M + 0.3 * IN, y, f'{n}.  {item}', 14)
    d.page()
    # Student pages: numbered triline writing lines (solid top, dashed middle,
    # solid base, darker), 5 to a page, with room between the lines and between items.
    # From skill 18 (VC/CV) on, the lines are smaller for older writers, with the
    # same space between each set (Garrett, Dec 2026).
    big = cfg['num'] < 18
    hgt = (1.0 if big else 0.6) * IN  # top line to base line
    room = d.H - M - 16 - 0.5 * IN - 0.45 * IN - M  # height under the header
    gap = room / 5 - 1.0 * IN  # the space between sets on the big-line pages
    per = int(room // (hgt + gap))
    pages = (len(items) + per - 1) // per
    # Item numbers sit on the base line, big enough to find at a glance (Garrett, Dec 2026).
    num_size = 40 if big else 28
    num_w = pdfmetrics.stringWidth(f'{len(items)}.', 'Tatro', num_size)
    for pg in range(pages):
        y = d.folder_header(f"Dictation · {cfg['label']}", f'Page {pg + 1} of {pages}')
        slot = hgt + gap  # the same space between sets at every size
        assert gap > 0.45 * IN and y - per * slot >= M - 1, 'writing lines would crowd each other'
        for i in range(min(per, len(items) - pg * per)):
            top = y - i * slot - (slot - hgt) / 2
            base = top - hgt
            mid = base + hgt / 2
            x1, x2 = M + num_w + 0.15 * IN, W - M
            d.text(M, base + 4, f'{pg * per + i + 1}.', num_size)
            d.c.setLineWidth(1.2)
            d.c.line(x1, top, x2, top)  # top line
            d.c.setDash(8, 5)
            d.c.line(x1, mid, x2, mid)  # dashed middle line, same weight so it shows
            d.c.setDash()
            d.c.setLineWidth(2.5)
            d.c.line(x1, base, x2, base)  # base line, darker
        d.page()
    d.save()


def four_in_a_row(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Four in a Row.pdf"), f"{cfg['label']} Four in a Row")
    W, H = d.W, d.H
    for n in range(2):
        y = H - M - 30
        d.text(W / 2, y, 'Four in a Row', 34, bold=True, align='center')
        y -= 0.5 * IN
        d.text(M, y, 'Read a word. Read it right, and put your marker on it.', 18)
        d.text(M, y - 26, 'Get four in a row to win.', 18)
        top = y - 0.6 * IN
        cols, rows = 4, 6
        cw = (W - 2 * M) / cols
        ch = (top - M - 0.2 * IN) / rows
        pool = cfg['words'][:]
        cells = []
        while len(cells) < cols * rows:
            rnd.shuffle(pool)
            cells += pool
        s = uniform(cells[: cols * rows], 'Tatro', 40, cw - 14)
        for i, w in enumerate(cells[: cols * rows]):
            r, c = divmod(i, cols)
            x, yy = M + c * cw, top - (r + 1) * ch
            box(d.c, x, yy, cw, ch)
            d.text(x + cw / 2, yy + ch / 2 - s * 0.3, w, s, align='center')
        d.text(W - M, M - 0.35 * IN, f"Board {n + 1}   {cfg['label']}", 12, align='right')
        d.page()
    d.save()


def die_face(c, x, y, size, n):
    """A plain die face: a square with n dots."""
    c.setLineWidth(1.25)
    c.rect(x, y, size, size)
    spots = {1: [(.5, .5)], 2: [(.25, .75), (.75, .25)], 3: [(.25, .75), (.5, .5), (.75, .25)],
             4: [(.25, .25), (.25, .75), (.75, .25), (.75, .75)],
             5: [(.25, .25), (.25, .75), (.5, .5), (.75, .25), (.75, .75)],
             6: [(.25, .2), (.25, .5), (.25, .8), (.75, .2), (.75, .5), (.75, .8)]}[n]
    for sx, sy in spots:
        c.circle(x + sx * size, y + sy * size, size * 0.08, fill=1, stroke=0)


def roll_and_read(cfg, out, rnd):
    d = Doc(os.path.join(out, f"{cfg['slug']} Roll and Read.pdf"), f"{cfg['label']} Roll and Read", land=True)
    W, H = d.W, d.H
    for n in range(2):
        y = H - M - 26
        d.text(W / 2, y, 'Roll and Read', 32, bold=True, align='center')
        y -= 0.45 * IN
        d.text(W / 2, y, 'Roll the die. Read a word in that column. Read it right, and cross it off.', 18, align='center')
        top = y - 0.35 * IN
        cols, rows = 6, 5
        cw = (W - 2 * M) / cols
        head = 0.85 * IN
        ch = (top - head - M) / rows
        for c in range(cols):
            x = M + c * cw
            box(d.c, x, top - head, cw, head)
            die_face(d.c, x + cw / 2 - 0.3 * IN, top - head + 0.12 * IN, 0.6 * IN, c + 1)
        pool = cfg['words'][:]
        cells = []
        while len(cells) < cols * rows:
            rnd.shuffle(pool)
            cells += pool
        s = uniform(cells[: cols * rows], 'Tatro', 32, cw - 12)
        for i, w in enumerate(cells[: cols * rows]):
            r, c = divmod(i, cols)
            x, yy = M + c * cw, top - head - (r + 1) * ch
            box(d.c, x, yy, cw, ch)
            d.text(x + cw / 2, yy + ch / 2 - s * 0.3, w, s, align='center')
        d.text(W - M, M - 0.35 * IN, f"Board {n + 1}   {cfg['label']}", 12, align='right')
        d.page()
    d.save()


def reading_record(cfg, out):
    """Each sentence in a box with a line under it: read it, then write it."""
    d = Doc(os.path.join(out, f"{cfg['slug']} Reading Record.pdf"), f"{cfg['label']} Reading Record")
    W, H = d.W, d.H
    items = cfg['sentences']
    per = 8
    pages = (len(items) + per - 1) // per
    for pg in range(pages):
        y = d.folder_header(f"Reading Record · {cfg['label']}", f'Page {pg + 1} of {pages}',
                            (('Name', 0.4), ('Reading date', 0.3), ('Spelling date', 0.3)))
        gap = (y - M) / per
        size = uniform(items[pg * per:(pg + 1) * per], 'Tatro', 24, W - 2 * M - 0.6 * IN)
        for i, s in enumerate(items[pg * per:(pg + 1) * per]):
            top = y - i * gap
            bh = gap - 0.12 * IN
            box(d.c, M, top - bh, W - 2 * M, bh, 1)
            d.text(M + 0.12 * IN, top - 0.4 * IN, f'{pg * per + i + 1}', 12)
            d.text(M + 0.45 * IN, top - 0.42 * IN, s, size)
            # A line to write it on, well below the sentence.
            line_y = top - bh + 0.16 * IN
            assert line_y < top - 0.42 * IN - 0.3 * IN, 'no room to write'
            d.c.setLineWidth(1)
            d.c.line(M + 0.45 * IN, line_y, W - M - 0.2 * IN, line_y)
        d.page()
    d.save()


def teacher_list(cfg, out):
    """Every word for the skill on one page, for the teacher (adult-facing)."""
    d = Doc(os.path.join(out, f"{cfg['slug']} Word List - Teacher.pdf"), f"{cfg['label']} Word List")
    W, H = d.W, d.H
    y = H - M - 20
    d.text(M, y, cfg['label'], fit(cfg['label'], 'TatroB', 22, d.W - 2 * M), bold=True)
    y -= 0.55 * IN
    earlier = earlier_materials(cfg)
    prev = max(earlier, key=lambda m: m['num']) if earlier else None
    # A word whose own phonics skill is already taught isn't a red word any more.
    still_red = lambda words, n: [w for w in words if decodable_from(w, cfg) is None or decodable_from(w, cfg) > n]
    before = set(still_red(prev['red_words'], prev['num'])) if prev else set()
    red_now = still_red(cfg['red_words'], cfg['num'])
    new_red = [w for w in red_now if w not in before]
    groups = [('Real words', cfg['words']), ('Made-up words', cfg['nonsense'])]
    if new_red:
        groups.append(('New red words at this skill', new_red))
    groups.append(('Red words taught by now', red_now))
    for head, words in groups:
        if y < M + 1 * IN:
            d.footer_label(cfg['label'])
            d.page()
            y = H - M - 20
        d.text(M, y, head, 18, bold=True)
        y -= 0.35 * IN
        cols = 5
        cw = (W - 2 * M) / cols
        r = 0
        for i, w in enumerate(words):
            row, c = divmod(i, cols)
            if row != r and c == 0:
                r = row
                y -= 0.3 * IN
            if y < M + 0.2 * IN:
                # The red word list grows each skill, so it carries on to a new page.
                d.footer_label(cfg['label'])
                d.page()
                y = H - M - 20
                d.text(M, y, f'{head} (continued)', 18, bold=True)
                y -= 0.35 * IN
            d.text(M + c * cw, y, w, fit(w, 'Tatro', 14, cw - 8))
        y -= 0.6 * IN
    d.page()
    d.save()


def field_of_4(cfg, out, rnd):
    """Receptive reading: say a word, the student points to it among 4. Key page first."""
    d = Doc(os.path.join(out, f"{cfg['slug']} Field of 4.pdf"), f"{cfg['label']} Field of 4", land=True)
    W, H = d.W, d.H
    words = cfg['words']
    items = []
    for k in range(10):
        target = words[k % len(words)]
        others = rnd.sample([w for w in words if w != target], 3)
        four = [target] + others
        rnd.shuffle(four)
        items.append((target, four))
    y = H - M - 20
    d.text(M, y, f"Field of 4, {cfg['label']}", fit(f"Field of 4, {cfg['label']}", 'TatroB', 22, d.W - 2 * M), bold=True)
    y -= 0.45 * IN
    d.text(M, y, 'Say the word on the list. The student points to it. Each page is one turn.', 14)
    y -= 0.5 * IN
    for k, (target, _) in enumerate(items):
        d.text(M + (k // 5) * 3 * IN, y - (k % 5) * 0.34 * IN, f'Page {k + 1}:  say "{target}"', 14)
    d.page()
    for k, (target, four) in enumerate(items):
        cw, ch = (W - 2 * M) / 2, (H - 2 * M) / 2
        pad = 0.12 * IN  # a box round each word, with a gap, so two long words don't read as a phrase
        s = uniform(four, 'Tatro', 110, cw - 2 * pad - 30)
        for i, w in enumerate(four):
            r, c = divmod(i, 2)
            x, yy = M + c * cw, H - M - (r + 1) * ch
            box(d.c, x + pad, yy + pad, cw - 2 * pad, ch - 2 * pad, 1.25)
            d.text(x + cw / 2, yy + ch / 2 - s * 0.3, w, s, align='center')
        d.text(W - M, M - 0.35 * IN, f"Page {k + 1}   {cfg['label']}", 12, align='right')
        d.page()
    d.save()


def card_backs(cfg):
    """What goes on the back of each sound card: Garrett's own OG Deck notes, by card."""
    path = os.path.join(os.path.dirname(os.path.abspath(cfg['_path'])), 'sound-card-backs.json')
    return json.load(open(path)) if os.path.exists(path) else {}


def back_lines(info):
    """The labeled lines on a card back, in the deck's order."""
    rows = [('Concept', info.get('concept')), ('Manner', info.get('manner')), ('Feature', info.get('feature')),
            ('Cognate', info.get('cognate')), ('Key Word', info.get('key'))]
    return [(k, v) for k, v in rows if v]


def draw_back(d, x, y, w, h, card, info, label):
    """One card back: the letter small in the top corner, the sound(s) big, then the notes.
    The padding is a little wider than the front's so nothing is lost if the two sides shift."""
    from reportlab.lib.utils import simpleSplit
    pad = 0.55 * IN
    left, right, top = x + pad, x + w - pad, y + h - pad
    d.text(right, top - 12, card, 14, align='right')
    sounds = info.get('sounds', '')
    size = fit(sounds, 'Tatro', 54, right - left)
    yy = top - 30 - size
    d.text((left + right) / 2, yy, sounds, size, align='center')
    yy -= 0.55 * IN
    notes = ([info['action']] if info.get('action') else []) + info.get('notes', [])
    floor = y + pad + 16  # keep clear of the skill label
    for fs in (18, 17, 16, 15, 14):  # shrink only when a back holds a lot
        lh, plan, cur = fs * 25 / 18, [], yy
        for k, v in back_lines(info):
            lw = text_w(f'{k}: ', 'TatroB', fs)
            for i, line in enumerate(simpleSplit(v, 'Tatro', fs, right - left - lw)):
                plan.append((left, cur, f'{k}:' if i == 0 else None, lw, line))
                cur -= lh
            cur -= 3
        for note in notes:
            cur -= 8
            for line in simpleSplit(note, 'Tatro', fs, right - left):
                plan.append((left, cur, None, 0, line))
                cur -= lh
        if cur + lh - fs * 0.25 >= floor:
            break
    else:
        if os.environ.get('OVERFLOW_LOG'):
            with open(os.environ['OVERFLOW_LOG'], 'a') as f:
                f.write(f'BACK TOO FULL\t{label}\t{card}\n')
    for lx, ly, head, lw, line in plan:
        if head:
            d.text(lx, ly, head, fs, bold=True)
        d.text(lx + lw, ly, line, fs)
    d.text(left, y + pad - 8, label, 12)


def sound_cards(cfg, out):
    """Sound cards for the quick drill, printed double-sided: 4 portrait cards to a page with no
    lines and only the letter on the front; the next page holds the backs, mirrored so each back
    lands behind its card when the copier flips on the long edge. A key page for the teacher
    follows, then a blank page if needed so a set always fills whole sheets."""
    cards = cfg.get('sound_cards') or []
    if not cards:
        return
    backs = card_backs(cfg)
    seen, order = set(), []
    for c in cards:
        if (c['card'], c['sound']) not in seen:
            seen.add((c['card'], c['sound']))
            order.append(c)
    d = Doc(os.path.join(out, f"{cfg['slug']} Sound Cards.pdf"), f"{cfg['label']} Sound Cards")
    W, H = d.W, d.H
    cw, ch = W / 2, H / 2
    for start in range(0, len(order), 4):
        group = order[start:start + 4]
        for i, c in enumerate(group):
            r, col = divmod(i, 2)
            x, y = col * cw, H - (r + 1) * ch
            s = fit(c['card'], 'TatroB', 200, cw - 0.8 * IN)
            d.text(x + cw / 2, y + ch / 2 - s * 0.3, c['card'], s, bold=True, align='center')
        d.page()
        for i, c in enumerate(group):
            r, col = divmod(i, 2)
            x, y = (1 - col) * cw, H - (r + 1) * ch  # mirrored for a long-edge flip
            info = {'sounds': c['sound'], 'key': c['key'], **(backs.get(f"{c['card']}|{c['sound']}") or backs.get(c['card'], {}))}
            draw_back(d, x, y, cw, ch, c['card'], info, cfg['label'])
        d.page()
    # Key page (adult-facing), kept as before.
    y = H - M - 20
    d.text(M, y, f"Sound cards: {cfg['label']}", fit(f"Sound cards: {cfg['label']}", 'TatroB', 22, W - 2 * M), bold=True)
    y -= 0.45 * IN
    d.text(M, y, 'Show a card. Students say the sound. Say the key word if they need help.', 14)
    y -= 0.35 * IN
    d.text(M, y, 'Print double-sided, flipping on the long edge, so each back lands behind its card.', 14)
    y -= 0.55 * IN
    xs = (M, M + 1.4 * IN, W - M - 1.6 * IN)
    for head, x in zip(('Card', 'Sound', 'Key word'), xs):
        d.text(x, y, head, 18, bold=True)
    y -= 0.15 * IN
    d.c.setLineWidth(0.75)
    d.c.line(M, y, W - M, y)
    y -= 0.4 * IN
    for c in cards:
        info = {'sounds': c['sound'], 'key': c['key'], **(backs.get(f"{c['card']}|{c['sound']}") or backs.get(c['card'], {}))}
        d.text(xs[0], y, c['card'], fit(c['card'], 'Tatro', 18, xs[1] - xs[0] - 10))
        d.text(xs[1], y, info['sounds'], max(12, fit(info['sounds'], 'Tatro', 18, xs[2] - xs[1] - 12)))
        d.text(xs[2], y, info['key'], fit(info['key'], 'Tatro', 18, W - M - xs[2]))
        y -= 0.45 * IN
    d.page()
    d.page()  # blank back of the key page, so the next set starts on a new sheet
    d.save()


_DECODABLE = None


def decodable_from(word, cfg):
    """The skill number where a red word becomes decodable (src/lib/hfw.ts), or None if it never does."""
    global _DECODABLE
    if _DECODABLE is None:
        here = os.path.dirname(os.path.abspath(cfg['_path']))
        num = {}
        for name in os.listdir(here):
            if name.startswith('skill-') and name.endswith('.json'):
                m = json.load(open(os.path.join(here, name)))
                num[m['skillId']] = m['num']
        src = open(os.path.join(here, '..', 'lib', 'hfw.ts')).read()
        found = re.findall(r"""^  \[(['"])(.+?)\1, '(?:K|1|2|3)', (?:null|'([^']+)')\]""", src, re.M)
        _DECODABLE = {w.lower(): num.get(sk) if sk else None for _, w, sk in found}
    return _DECODABLE.get(word.lower())


def earlier_materials(cfg):
    """The material sets for skills before this one, from the same folder."""
    here = os.path.dirname(os.path.abspath(cfg['_path']))
    found = []
    for name in sorted(os.listdir(here)):
        if name.startswith('skill-') and name.endswith('.json'):
            other = json.load(open(os.path.join(here, name)))
            if other.get('num', 0) < cfg['num']:
                found.append(other)
    return found


def review_mix(cfg, out, rnd):
    """Cumulative review: about half the words and most sentences from skills already taught,
    mixed with this skill's. Everything is readable by now, since earlier skills come first."""
    earlier = earlier_materials(cfg)
    if not earlier:
        return
    old_words = sorted({w for m in earlier for w in m['words']} - set(cfg['words']))
    old_sentences = [s for m in earlier for s in m['sentences']]
    d = Doc(os.path.join(out, f"{cfg['slug']} Review Mix.pdf"), f"{cfg['label']} Review Mix")
    W, H = d.W, d.H
    y = d.name_date('Review: Read the Words')
    d.text(M, y, 'Read across each row. Some words are from earlier skills.', 18)
    cols, rows = (5 if max(map(len, cfg['words'] + old_words)) <= 6 else 4), 8
    grid_top = y - 0.45 * IN
    grid_bottom = M + 0.4 * IN
    row_h = (grid_top - grid_bottom) / rows
    col_w = (W - 2 * M) / cols
    last = None
    grid = []
    for r in range(rows):
        for col in range(cols):
            pool = cfg['words'] if (r * cols + col) % 2 == 0 else old_words
            w = rnd.choice([p for p in pool if p != last])
            last = w
            grid.append(w)
    size = uniform(grid, 'Tatro', 28, col_w - 16)
    for r in range(rows):
        yy = grid_top - (r + 1) * row_h + row_h * 0.35
        for col in range(cols):
            d.text(M + col * col_w + 8, yy, grid[r * cols + col], size)
        d.c.setLineWidth(0.5)
        d.c.line(M, grid_top - (r + 1) * row_h, W - M, grid_top - (r + 1) * row_h)
    d.footer_label(cfg['label'])
    d.page()
    mixed = rnd.sample(cfg['sentences'], min(4, len(cfg['sentences']))) + rnd.sample(old_sentences, min(6, len(old_sentences)))
    rnd.shuffle(mixed)
    y = d.name_date('Review: Read the Sentences')
    d.text(M, y, 'Read each sentence. Tap a finger under each word.', 18)
    y -= 0.7 * IN
    gap = (y - M - 0.2 * IN) / len(mixed)
    size = uniform(mixed, 'Tatro', 30, W - 2 * M - 0.6 * IN)
    for i, s in enumerate(mixed):
        d.text(M, y - i * gap, f'{i + 1}.', 28)
        d.text(M + 0.6 * IN, y - i * gap, s, size)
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
    cfg['_path'] = sys.argv[1]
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
    four_in_a_row(cfg, out, rnd)
    roll_and_read(cfg, out, rnd)
    reading_record(cfg, out)
    teacher_list(cfg, out)
    field_of_4(cfg, out, rnd)
    sound_cards(cfg, out)
    review_mix(cfg, out, random.Random(cfg['num'] * 7))


if __name__ == '__main__':
    main()
