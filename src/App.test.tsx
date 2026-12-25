// @vitest-environment jsdom
// Clicks through the real screens in a simulated browser.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { ConfirmProvider } from './lib/confirm';
import { BrowserStore } from './lib/store';
import { sampleData } from './lib/seed';
import { openScreenLink, type ScreenMessage } from './lib/screens';
import { act, configure, waitFor } from '@testing-library/react';

// Locking messages for student screens takes longer when the computer is busy running every test at once.
configure({ asyncUtilTimeout: 4000 });

const STORAGE_KEY = 'structured-literacy:v1';

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  // A test that opens a screen link sets the address; clear it so a slow run can't leak into the next test.
  window.history.replaceState(null, '', window.location.pathname);
});

const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);

describe('visual drill', () => {
  it('logs misses for chosen students with reasons, and shows them in the summary', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByLabelText(/Mix up the card order/)); // turn shuffle off
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));

    expect(document.querySelector('.big-card')!.textContent).toBe('t');

    fireEvent.click(screen.getByRole('button', { name: 'Missed' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Avery (sample)' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Jordan (sample)' }));
    fireEvent.click(within(dialog).getByLabelText(/Added schwa/));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));

    expect(saved().misses).toHaveLength(2);
    expect(saved().misses[0]).toMatchObject({ grapheme: 't', reasonIds: ['mr-schwa'], component: 'visual-drill' });

    // Grid: tap a card, then the student.
    fireEvent.click(screen.getByRole('button', { name: 'Show all cards' }));
    const sh = [...document.querySelectorAll('.grid-card')].find((b) => b.textContent?.startsWith('sh'))!;
    fireEvent.click(sh);
    const dialog2 = screen.getByRole('dialog');
    fireEvent.click(within(dialog2).getByRole('button', { name: 'Sam (sample)' }));
    fireEvent.click(within(dialog2).getByRole('button', { name: 'Save miss' }));
    expect(saved().misses).toHaveLength(3);

    // Undo removes the last save only.
    fireEvent.click(screen.getByRole('button', { name: 'Undo last miss' }));
    expect(saved().misses).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(screen.getByText('Drill finished')).toBeTruthy();
    expect(screen.getAllByText('No misses.')).toHaveLength(1); // Sam, after the undo
    expect(saved().sessions).toHaveLength(1);
  });

  it('a one-student drill saves a miss without asking who', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Riley (sample)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Missed' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save miss' }));
    expect(saved().misses[0].studentId).toBe('st-4');
  });
});

describe('settings', () => {
  it('moving the group pointer changes the cards in play', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Groups & students' }));
    const groupCard = document.querySelector('.form-card') as HTMLElement;
    fireEvent.change(within(groupCard).getByLabelText('Reading pointer'), { target: { value: 'sk-dgsih' } });
    expect(within(groupCard).getByText(/In play: 2 skills, 10 cards/)).toBeTruthy();

    fireEvent.click(within(groupCard).getByLabelText('Only the skills I tick'));
    fireEvent.click(within(groupCard).getByLabelText('t, p, n, a, m'));
    expect(within(groupCard).getByText(/In play: 1 skill, 5 cards/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    const hint = screen.getByText(/cards in play/);
    expect(hint.textContent).toContain('5 cards');
    expect(hint.textContent).not.toMatch(/\bt\b/);
  });

  it('adds a word with suggested skills and filters by skill', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Word bank' }));
    fireEvent.change(screen.getByLabelText('Word'), { target: { value: 'chip' } });
    const on = [...document.querySelectorAll('.chip.on')].map((b) => b.textContent);
    expect(on.sort()).toEqual(['ch /ch/', 'd, g, s, i, h', 't, p, n, a, m'].sort());
    fireEvent.click(screen.getByRole('button', { name: '+ Add word' }));
    fireEvent.change(screen.getByLabelText('Uses skill'), { target: { value: 'sk-ch' } });
    const words = [...document.querySelectorAll('.word-table td.word')].map((td) => td.textContent);
    expect(words).toEqual(expect.arrayContaining(['chin', 'chip', 'chop']));
    expect(words.every((w) => w!.includes('ch'))).toBe(true);
  });

  it('adds a skill to the end of the scope and sequence', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Scope & sequence' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add skill at the end' }));
    fireEvent.change(screen.getByLabelText('Skill name'), { target: { value: 'ai, ay' } });
    fireEvent.change(screen.getByLabelText(/Cards/), { target: { value: 'ai, ay' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const last = saved().skills.at(-1);
    expect(last.cards.map((c: { grapheme: string }) => c.grapheme)).toEqual(['ai', 'ay']);
    expect(last.position).toBe(saved().skills.length);
  });
});

describe('works inside an embedded page', () => {
  it('asks with an in-page box before removing a word', async () => {
    render(
      <ConfirmProvider>
        <App />
      </ConfirmProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Word bank' }));
    const before = saved().words.length;
    const row = screen.getByText('mat').closest('tr')!;
    fireEvent.click(within(row).getByRole('button', { name: 'Remove' }));
    const box = await screen.findByRole('alertdialog');
    fireEvent.click(within(box).getByRole('button', { name: 'Cancel' }));
    expect(saved().words.length).toBe(before);
    fireEvent.click(within(row).getByRole('button', { name: 'Remove' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remove' }));
    await vi.waitFor(() => expect(saved().words.length).toBe(before - 1));
  });

  it('keeps working when the browser blocks storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    const store = new BrowserStore(blocked);
    const data = store.load();
    expect(data.skills.length).toBe(97);
    expect(() => store.save(data)).not.toThrow();
  });
});

describe('word import', () => {
  it('pastes rows from a spreadsheet, previews, and adds them', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Word bank' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add words from a spreadsheet' }));
    const before = saved().words.length;
    fireEvent.change(screen.getByLabelText('Paste rows here'), {
      target: { value: 'word\tskill\ttags\nchomp\t7\tblend\nship\t8\tdigraph' },
    });
    expect(screen.getByText(/1 new · 1 already in the bank/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add to word bank' }));
    expect(saved().words.length).toBe(before + 1);
    expect(screen.getByText('Added 1 new word and updated 1 already in the bank.')).toBeTruthy();
    expect(saved().words.find((w: { text: string }) => w.text === 'ship').tags).toContain('digraph');
  });
});

describe('auditory drill', () => {
  it('shows the priority queue and logs misses as auditory', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Auditory drill' }));
    expect(screen.getByText(/10 of 10 cards, filled by priority/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Missed' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Everyone' }));
    expect(within(dialog).queryByLabelText(/Visually similar/)).toBeNull(); // visual-only reason hidden
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));
    expect(saved().misses).toHaveLength(3);
    expect(saved().misses[0].component).toBe('auditory-drill');
    expect(saved().sessions[0].component).toBe('auditory-drill');
  });
});

describe('lesson', () => {
  it('makes a lesson, logs a miss inside a word, and runs a drill inside the lesson', () => {
    render(<App />);
    expect((screen.getByRole('combobox', { name: 'New concept' }) as HTMLSelectElement).value).toBe('sk-sh');
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    expect(saved().lessons).toHaveLength(1);

    // Jump to New words and log a miss on the sh in one of them.
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /New words/ }));
    const tile = document.querySelector('.word-tile') as HTMLElement;
    const word = tile.textContent!;
    fireEvent.click(tile);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'sh' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Jordan (sample)' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));
    const miss = saved().misses[0];
    expect(miss).toMatchObject({ component: 'new-words', grapheme: 'sh', word, studentId: 'st-2', skillId: 'sk-sh' });
    expect(saved().sessions[0].lessonId).toBe(saved().lessons[0].id);

    // Visual drill inside the lesson: no "who" picker, then back to the lesson.
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /Visual drill/ }));
    expect(screen.queryByLabelText('Who is this drill for?')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back to the lesson' }));
    const parts = saved().lessons[0].parts;
    expect(parts.find((p: { component: string }) => p.component === 'visual-drill')).toMatchObject({ done: true });
  });
});

describe('report', () => {
  it('shows misses logged in a drill', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Missed' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Everyone' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    expect(screen.getByText('Most missed spellings')).toBeTruthy();
    expect(screen.getByText(/3/, { selector: '.stat-num' })).toBeTruthy();
    expect(screen.getByText('By student')).toBeTruthy();
    expect(screen.getByText('Practice words for the most-missed skills')).toBeTruthy();
  });
});

describe('handwriting', () => {
  it('logs a formation error on the letter of the day, for reporting only', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    // Handwriting is the first part.
    const tile = document.querySelector('.hw-letter') as HTMLElement;
    const letter = tile.textContent!;
    fireEvent.click(tile);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Formation error on')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Avery (sample)' }));
    fireEvent.click(within(dialog).getByLabelText('Started in the wrong place'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));
    expect(saved().misses[0]).toMatchObject({ component: 'handwriting', grapheme: letter, skillId: '', reasonIds: ['mr-hw-start'] });
  });
});

describe('student view', () => {
  it('shows just the card, and moves on with a tap or arrow key', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByLabelText(/Mix up the card order/));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Student view' }));
    const view = screen.getByRole('dialog', { name: 'Student view' });
    expect(view.querySelector('.student-text')!.textContent).toBe('t');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(view.querySelector('.student-text')!.textContent).toBe('p');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Student view' })).toBeNull();
    expect(document.querySelector('.big-card')!.textContent).toBe('p');
  });
});

describe('supabase settings', () => {
  it('makes a vault code, then saves locked data', async () => {
    const puts: string[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const body = JSON.parse(init.body as string);
      if (url.endsWith('sl_vault_get')) return new Response('[]', { status: 200 });
      puts.push(body.p_payload);
      return new Response(JSON.stringify('2026-12-19T03:00:00Z'), { status: 200 });
    });
    render(<App />);
    expect(document.querySelector('.cloud-chip')).toBeNull(); // nothing to show while Supabase is off
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Supabase' }));
    fireEvent.change(screen.getByLabelText('Supabase project address'), { target: { value: 'https://abc.supabase.co' } });
    fireEvent.change(screen.getByLabelText('Anon public key'), { target: { value: 'anon-key-for-tests-only-xxxxxxxx' } });
    fireEvent.click(screen.getByRole('button', { name: 'Make a new vault code' }));
    expect(document.querySelector('.vault-code')!.textContent).toMatch(/^([0-9A-Z]{4}-){12}[0-9A-Z]{4}$/);
    const start = screen.getByRole('button', { name: 'Start saving to Supabase' }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(/I've saved this/));
    fireEvent.click(start);
    await screen.findByText(/^Saved to Supabase/, { selector: '.cloud-chip' });
    expect(puts[0].startsWith('v1.')).toBe(true);
    expect(puts[0]).not.toContain('Avery');
    vi.unstubAllGlobals();
  });
});

describe('phonological awareness', () => {
  it('links a goal once, scores it in a lesson, and shows it in the report', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Groups & students' }));
    const avery = screen.getByDisplayValue('Avery (sample)').closest('.form-card') as HTMLElement;
    fireEvent.click(within(avery).getByLabelText(/Has a PA goal/));
    fireEvent.change(within(avery).getByLabelText(/Goal \(as it's named/), { target: { value: 'Segments CVC words' } });
    const jordan = screen.getByDisplayValue('Jordan (sample)').closest('.form-card') as HTMLElement;
    fireEvent.click(within(jordan).getByLabelText(/No PA goal/));
    expect(saved().students[0].paGoal).toEqual({ label: 'Segments CVC words', kind: 'percent' });
    expect(saved().students[1].paGoal).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /Phonological awareness/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Correct for Avery (sample)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Correct for Avery (sample)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Incorrect for Avery (sample)' }));
    expect(screen.getByText('2/3 = 67%')).toBeTruthy();
    expect(screen.getByText(/No PA goal\. Use the notes box/)).toBeTruthy();
    expect(screen.getByText(/No PA goal linked yet/)).toBeTruthy(); // Sam
    expect(saved().paScores[0]).toMatchObject({ studentId: 'st-1', goalLabel: 'Segments CVC words', value: 67, correct: 2, total: 3 });

    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    expect(screen.getByText('Phonological awareness scores')).toBeTruthy();
  });
});

describe('resources', () => {
  it('lists printables by skill and by kind, with one-PDF downloads', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Resources' }));
    const all = screen.getByRole('link', { name: /Download all \(\d+ in one PDF\)/ });
    expect(all.getAttribute('href')).toMatch(/materials\/skill-01\/all\.pdf$/);
    expect(screen.getByText('Dictation')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'By kind' }));
    expect(screen.getByRole('link', { name: 'All dictation' }).getAttribute('href')).toMatch(/materials\/kinds\/dictation\.pdf$/);
    fireEvent.click(screen.getByRole('button', { name: 'Red words' }));
    expect(screen.getByText('Kindergarten')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'All grades' }).getAttribute('href')).toMatch(/materials\/red-words\/all\.pdf$/);
  });
});

describe('reading and game', () => {
  it('logs a miss on a word in a sentence', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /Reading/ }));
    const word = document.querySelector('.sentence-word') as HTMLElement;
    const text = word.textContent!.toLowerCase().replace(/[^a-z']/g, '');
    fireEvent.click(word);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Whole word' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Sam (sample)' }));
    fireEvent.click(within(dialog).getByLabelText('Skipped a word'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));
    expect(saved().misses[0]).toMatchObject({ component: 'reading', word: text, studentId: 'st-3', reasonIds: ['mr-read-skip'] });
  });

  it('shows the skill passage, runs a fluency drill, and lists dictation phrases to read aloud', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    const parts = document.querySelector('.part-list') as HTMLElement;
    fireEvent.click(within(parts).getByRole('button', { name: /Reading/ }));
    // The sample group gets the newest skill in play that has materials.
    const reading0 = saved().lessons[0].parts.find((p: { component: string }) => p.component === 'reading');
    const [first, second] = reading0.passages as { title: string; lines: string[] }[];
    expect(screen.getByText(`Passage: ${first.title}`)).toBeTruthy();
    expect(screen.getByText(first.lines[0])).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: second.title }));
    expect(screen.getByText(`Passage: ${second.title}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start 1 minute' }));
    expect(screen.getByText('0:60')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /word 2$/ })); // a miss
    fireEvent.click(screen.getByRole('button', { name: 'Stop early' }));
    expect(screen.getByText('Time. Tap the last word they read.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /word 6$/ }));
    expect(screen.getByText(/6 words read, 1 error, 5 correct in a minute/)).toBeTruthy();
    // A group lesson asks whose reading it was before it saves.
    expect((screen.getByRole('button', { name: 'Pick who read' }) as HTMLButtonElement).disabled).toBe(true);
    const whoRead = within(screen.getByRole('group', { name: 'Who read?' })).getAllByRole('button')[0];
    fireEvent.click(whoRead);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const reading = saved().lessons[0].parts.find((p: { component: string }) => p.component === 'reading');
    const studentId = saved().lessons[0].studentIds[0];
    expect(reading.fluencyResults).toEqual([{ studentId, read: 6, errors: 1 }]);
    expect(screen.getByText(/Saved for .*: 5 correct in a minute/)).toBeTruthy();

    fireEvent.click(within(parts).getByRole('button', { name: /Dictation/ }));
    expect(screen.getByRole('heading', { name: 'Phrases' })).toBeTruthy();
    expect(screen.getByText(/These stay on your screen only/)).toBeTruthy();

    // The report graphs it.
    fireEvent.click(screen.getByRole('button', { name: 'Close lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    expect(screen.getByRole('heading', { name: 'Fluency: words correct per minute' })).toBeTruthy();
    expect(screen.getByRole('img', { name: /words correct per minute on each drill/ })).toBeTruthy();
  });

  it('takes turns, scores points, and logs a missed word for the player whose turn it is', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /Game/ }));
    expect(screen.getByText(/Avery \(sample\)'s turn/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Read it right' }));
    expect(screen.getByText(/Jordan \(sample\)'s turn/)).toBeTruthy();
    const word = document.querySelector('.game-word')!.textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Missed' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Whole word' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));
    expect(saved().misses[0]).toMatchObject({ component: 'game', word, studentId: 'st-2' });
    const game = saved().lessons[0].parts.find((p: { component: string }) => p.component === 'game');
    expect(game).toMatchObject({ played: 2, scores: { 'st-1': 1 } });
    expect(screen.getByText(/Sam \(sample\)'s turn/)).toBeTruthy();
  });
});

describe('sentences settings', () => {
  it('adds sentences and shows which are ready for a group', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sentences' }));
    fireEvent.change(screen.getByLabelText(/One sentence per line/), { target: { value: 'A fox ran to the shed. | x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add sentences' }));
    expect(saved().sentences.some((s: { text: string }) => s.text === 'A fox ran to the shed.')).toBe(true);
    fireEvent.change(screen.getByLabelText(/Who are these sentences for/), { target: { value: 'g:gr-1' } });
    expect(screen.getByText(/not yet: kate, rode, bike, home/)).toBeTruthy();
  });
});

describe('lesson plan', () => {
  it('shows the whole lesson as a plan to print or copy', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lesson plan' }));
    const plan = screen.getByRole('dialog', { name: 'Lesson plan' });
    expect(within(plan).getByText('Reading')).toBeTruthy();
    expect(within(plan).getByText('Dictation')).toBeTruthy();
    fireEvent.click(within(plan).getByRole('button', { name: 'Back to the lesson' }));
    expect(screen.queryByRole('dialog', { name: 'Lesson plan' })).toBeNull();
  });
});

describe('student screens', () => {
  it('sends the visual drill card to a student screen once screens are on', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Student screens' }));
    fireEvent.click(screen.getByRole('button', { name: 'Turn screens on' }));
    const code = document.querySelector('.vault-code')!.textContent!;
    const got: ScreenMessage[] = [];
    const student = await openScreenLink({ code }, (m) => got.push(m), () => {});
    await waitFor(() => expect(screen.getByText(/On\. 0 screens joined/)).toBeTruthy());
    await act(() => student.send({ type: 'hello', screen: 'Screen 2' }));
    await waitFor(() => expect(screen.getByText(/1 screen joined: Screen 2/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByLabelText(/Mix up the card order/));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    await waitFor(() => expect(got.some((m) => m.type === 'show' && m.text === 't')).toBe(true));
    student.close();
  });

  it('a join link turns this device into a student screen', async () => {
    window.location.hash = '#screen=ABCD-EFGH-JKMN-PQRS';
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Screen 3' }));
    const teacher = await openScreenLink({ code: 'ABCD-EFGH-JKMN-PQRS' }, () => {}, () => {});
    await act(() => teacher.send({ type: 'show', to: 'Screen 4', text: 'nope', style: 'word' }));
    await act(() => teacher.send({ type: 'show', to: 'Screen 3', text: 'fish', style: 'word' }));
    await waitFor(() => expect(screen.getByText('fish')).toBeTruthy());
    expect(screen.queryByText('nope')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.getByRole('button', { name: 'Start the lesson' })).toBeTruthy();
    teacher.close();
  });
});

describe('quick fixes while teaching', () => {
  it('undoes the last miss in a word part', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /Review words/ }));
    fireEvent.click(document.querySelector('.word-tile') as HTMLElement);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Whole word' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Everyone' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save miss' }));
    expect(saved().misses).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: /Undo last miss/ }));
    expect(saved().misses).toHaveLength(0);
  });

  it('removes a lesson from the recent list after asking', async () => {
    render(
      <ConfirmProvider>
        <App />
      </ConfirmProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close lesson' }));
    fireEvent.click(screen.getByRole('button', { name: /Remove the lesson for Sample group/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(saved().lessons).toHaveLength(0));
  });

  it('runs the visual drill from the keyboard', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByLabelText(/Mix up the card order/));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    expect(document.querySelector('.big-card')!.textContent).toBe('t');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(document.querySelector('.big-card')!.textContent).toBe('p');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(document.querySelector('.big-card')!.textContent).toBe('t');
    fireEvent.keyDown(window, { key: 'm' });
    expect(screen.getByRole('dialog', { name: 'Log a miss on t' })).toBeTruthy();
  });
});

describe('mastery check', () => {
  it('suggests moving the pointer after clean drills, and moves it', () => {
    render(<App />);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
      fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
      fireEvent.click(screen.getByRole('button', { name: 'Show all cards' }));
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
      fireEvent.click(screen.getByRole('button', { name: 'Lesson' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    expect(screen.getByText('Mastery check')).toBeTruthy();
    const move = screen.getByRole('button', { name: /Move the reading pointer to/ });
    fireEvent.click(move);
    expect(saved().groups[0].settings.pointerSkillId).not.toBe('sk-sh');
  });
});

describe('backup', () => {
  it('refuses a pasted file that isn\'t a backup, and loads one that is', async () => {
    render(
      <ConfirmProvider>
        <App />
      </ConfirmProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Backup' }));
    fireEvent.click(screen.getByText('Paste a copied backup instead'));
    fireEvent.change(screen.getByLabelText('Backup text'), { target: { value: '{"hello":1}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Load pasted backup' }));
    expect(await screen.findByText(/isn't a Structured Literacy backup/)).toBeTruthy();

    const copy = { ...saved(), words: [{ id: 'w-x', text: 'zzz', skillIds: [], tags: [] }] };
    fireEvent.change(screen.getByLabelText('Backup text'), { target: { value: JSON.stringify(copy) } });
    fireEvent.click(screen.getByRole('button', { name: 'Load pasted backup' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Replace' }));
    await waitFor(() => expect(saved().words).toHaveLength(1));
  });
});

describe('service minutes', () => {
  it('asks for minutes and who was there when a lesson is finished, and shows it in the report', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    const parts = within(document.querySelector('.part-list') as HTMLElement).getAllByRole('button');
    fireEvent.click(parts[parts.length - 1]);
    fireEvent.click(screen.getByRole('button', { name: /Done · finish lesson/ }));
    const dialog = screen.getByRole('dialog', { name: 'Log service minutes' });
    fireEvent.change(within(dialog).getByLabelText('Minutes'), { target: { value: '25' } });
    const jordan = within(dialog).getByText('Jordan (sample)').closest('li') as HTMLElement;
    fireEvent.click(within(jordan).getByRole('button', { name: 'Here' }));
    fireEvent.change(within(jordan).getByLabelText(/Why Jordan/), { target: { value: 'Testing' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save service' }));
    const log = saved().serviceLog;
    expect(log).toHaveLength(3);
    expect(log.find((e: { studentId: string }) => e.studentId === 'st-2')).toMatchObject({ status: 'missed', reason: 'Testing', minutes: 25 });
    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    expect(screen.getByText('Service minutes')).toBeTruthy();
    expect(screen.getByText(/Jordan \(sample\) · 25 min · Testing/)).toBeTruthy();
  });
});

describe('pick from 2, 3 or 4', () => {
  it('a student screen shows the field, and its pick comes back to the teacher', async () => {
    window.location.hash = '#screen=ABCD-EFGH-JKMN-PQRS';
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Screen 1' }));
    const got: ScreenMessage[] = [];
    const teacher = await openScreenLink({ code: 'ABCD-EFGH-JKMN-PQRS' }, (m) => got.push(m), () => {});
    await act(() => teacher.send({ type: 'show', to: 'all', text: 'sh', style: 'card', choices: ['ch', 'sh', 'th'] }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'th' })).toBeTruthy());
    expect(document.querySelector('.student-text')).toBeNull(); // the answer itself isn't shown
    fireEvent.click(screen.getByRole('button', { name: 'th' }));
    await waitFor(() => expect(got.some((m) => m.type === 'answer' && m.picked === 'th' && m.target === 'sh')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    teacher.close();
  });

  it('the teacher\'s student view can show a field to point at', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByLabelText(/Mix up the card order/));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Student view' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pick from 3' }));
    const field = document.querySelector('.choice-field') as HTMLElement;
    expect(within(field).getAllByRole('button')).toHaveLength(3);
    fireEvent.click(within(field).getByRole('button', { name: 't' }));
    expect(within(field).getByRole('button', { name: 't' }).className).toContain('right');
    expect(JSON.parse(localStorage.getItem('structured-literacy:screens')!).choices).toBe(3);
  });
});

describe('making sentences', () => {
  it('makes sentences for a group and adds the ticked ones', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sentences' }));
    const before = saved().sentences.length;
    fireEvent.change(screen.getByLabelText(/Who are these sentences for/), { target: { value: 'g:gr-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Make 10 sentences' }));
    const first = document.querySelector('.tick-grid input') as HTMLInputElement;
    fireEvent.click(first); // untick one
    fireEvent.click(screen.getByRole('button', { name: /Add \d+ to the list/ }));
    expect(saved().sentences.length).toBe(before + 9);
    expect(saved().sentences.at(-1).tags).toEqual(['made']);
  });
});

describe('progress snapshot', () => {
  it('opens a snapshot for one student from the report', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    fireEvent.click(within(document.querySelector('.snapshot-row') as HTMLElement).getByRole('button', { name: 'Avery (sample)' }));
    const snap = screen.getByRole('dialog', { name: 'Progress snapshot' });
    expect(within(snap).getByText(/read taught sound cards correctly 100% of the time/)).toBeTruthy();
    expect(within(snap).getByRole('img', { name: /Share right each week/ })).toBeTruthy();
    fireEvent.click(within(snap).getByRole('button', { name: 'Back to the report' }));
    expect(screen.queryByRole('dialog', { name: 'Progress snapshot' })).toBeNull();
  });
});

describe('skipping from the teacher side', () => {
  it('skips a word and puts it back, skips a whole part, and skips a drill card', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /Review words/ }));
    const tile = document.querySelector('.word-tile') as HTMLElement;
    const word = tile.textContent!;
    fireEvent.click(tile);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Skip this word' }));
    const part = () => saved().lessons[0].parts.find((p: { component: string }) => p.component === 'review-words');
    expect(part().skippedItems).toEqual([word]);
    fireEvent.click(screen.getByRole('button', { name: `Put ${word} back` }));
    expect(part().skippedItems).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Skip part' }));
    expect(part()).toMatchObject({ skipped: true, done: true });
    expect(screen.getByText('Review spelling', { selector: '.part-title' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close lesson' }));

    fireEvent.click(screen.getByRole('button', { name: 'Visual drill' }));
    fireEvent.click(screen.getByLabelText(/Mix up the card order/));
    fireEvent.click(screen.getByRole('button', { name: 'Start drill' }));
    const before = saved().sessions.at(-1).cardIds.length;
    fireEvent.click(screen.getByRole('button', { name: 'Skip card' }));
    expect(document.querySelector('.big-card')!.textContent).toBe('p');
    expect(saved().sessions.at(-1).cardIds).toHaveLength(before - 1);
    expect(saved().sessions.at(-1).cardIds).not.toContain('card-tpnam-t');
  });
});

describe('divider pages and reminder pictures', () => {
  it('adds a picture, puts dividers on student screens, and changes the picture for one part', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Divider pages' }));
    fireEvent.change(screen.getByLabelText(/Name for the next picture/), { target: { value: 'Quiet hands' } });
    const file = new File([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], 'hands.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Add a picture'), { target: { files: [file] } });
    await waitFor(() => expect(saved().pictures).toHaveLength(1));
    const pic = saved().pictures[0];
    expect(pic.name).toBe('Quiet hands');
    expect(pic.dataUrl).toMatch(/^data:image\/png;base64,/);
    fireEvent.change(screen.getByLabelText('Picture on every divider'), { target: { value: pic.id } });
    expect(saved().prefs.dividerPicture).toBe(pic.id);

    fireEvent.click(screen.getByRole('button', { name: 'Student screens' }));
    fireEvent.click(screen.getByRole('button', { name: 'Turn screens on' }));
    const code = document.querySelector('.vault-code')!.textContent!;
    const got: ScreenMessage[] = [];
    const student = await openScreenLink({ code }, (m) => got.push(m), () => {});
    // Wait for this device's link to open, or the hello is missed.
    await waitFor(() => expect(screen.getByText(/On\. 0 screens joined/)).toBeTruthy());
    await act(() => student.send({ type: 'hello', screen: 'Screen 1' }));
    await waitFor(() => expect(screen.getByText(/1 screen joined/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    const parts = saved().lessons[0].parts.length;
    await waitFor(() =>
      expect(got.some((m) => m.type === 'divider' && m.step === `Part 1 of ${parts}` && m.picture === pic.dataUrl)).toBe(true),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Skip part' }));
    await waitFor(() => expect(got.some((m) => m.type === 'divider' && m.step === `Part 2 of ${parts}`)).toBe(true));
    const second = got.filter((m) => m.type === 'divider').at(-1);
    // The skipped first part drops off the schedule; the part now on is marked.
    expect(second && second.type === 'divider' && second.schedule).toHaveLength(parts - 1);
    expect(second && second.type === 'divider' && second.schedule?.[0].state).toBe('now');

    fireEvent.click(screen.getByRole('button', { name: 'Divider' }));
    const view = screen.getByRole('dialog', { name: 'Divider page' });
    fireEvent.click(within(view).getByRole('radio', { name: 'No picture' }));
    expect(saved().lessons[0].parts[1].pictureId).toBe('');
    await waitFor(() => {
      const last = got.filter((m) => m.type === 'divider').at(-1);
      expect(last && last.type === 'divider' && last.picture).toBeFalsy();
    });
    fireEvent.click(within(view).getByRole('button', { name: 'Close' }));
    student.close();
  });

  it('a student screen shows the divider with its picture', async () => {
    window.location.hash = '#screen=ABCD-EFGH-JKMN-PQRS';
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Screen 2' }));
    const teacher = await openScreenLink({ code: 'ABCD-EFGH-JKMN-PQRS' }, () => {}, () => {});
    const picture = 'data:image/png;base64,iVBORw0KGgo=';
    await act(() =>
      teacher.send({
        type: 'divider',
        to: 'all',
        title: 'Red words',
        step: 'Part 6 of 14',
        picture,
        schedule: [
          { title: 'Visual drill', state: 'done' },
          { title: 'Red words', state: 'now' },
          { title: 'Game', state: 'next' },
        ],
      }),
    );
    await waitFor(() => expect(screen.getByText('Red words', { selector: '.divider-title' })).toBeTruthy());
    expect(screen.getByText('Part 6 of 14')).toBeTruthy();
    expect(document.querySelector('.divider-picture')!.getAttribute('src')).toBe(picture);
    expect(screen.getByText('Then: Game')).toBeTruthy();
    const strip = screen.getByRole('list', { name: 'Lesson schedule' });
    expect(within(strip).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['✓Visual drill (done)', '2Red words (now)', '3Game']);
    await act(() => teacher.send({ type: 'divider', to: 'all', title: 'Sneaky', picture: 'javascript:alert(1)' }));
    await waitFor(() => expect(screen.getByText('Sneaky')).toBeTruthy());
    expect(document.querySelector('.divider-picture')).toBeNull();
    await act(() => teacher.send({ type: 'show', to: 'all', text: 'fish', style: 'word' }));
    await waitFor(() => expect(screen.getByText('fish')).toBeTruthy());
    expect(screen.queryByText('Sneaky')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    teacher.close();
  });
});

describe('para view', () => {
  it('shows the script for each part, stays on for the device, and uses a rewritten script', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Para scripts' }));
    fireEvent.change(screen.getByLabelText('Script for Handwriting'), { target: { value: 'Big strokes in the air first.' } });
    expect(saved().prefs.scripts.handwriting).toBe('Big strokes in the air first.');
    fireEvent.click(screen.getByRole('button', { name: 'Lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    expect(screen.queryByLabelText('What to say and do')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Para view' }));
    expect(screen.getByLabelText('What to say and do').textContent).toContain('Big strokes in the air first.');
    expect(screen.queryByRole('button', { name: 'Lesson plan' })).toBeNull();
    expect(localStorage.getItem('structured-literacy:para-view')).toBe('on');
    fireEvent.click(screen.getByRole('button', { name: /Done · next: Visual drill/ }));
    expect(screen.getByLabelText('What to say and do').textContent).toContain('Show each card');
    fireEvent.click(screen.getByRole('button', { name: 'Teacher view' }));
    expect(screen.getByRole('button', { name: 'Lesson plan' })).toBeTruthy();
    expect(localStorage.getItem('structured-literacy:para-view')).toBeNull();
  });
});

describe('token board', () => {
  it('fills tokens from the lesson, sends the board, and remembers the size and reward', async () => {
    const data = JSON.parse(JSON.stringify(sampleData()));
    data.pictures = [{ id: 'pic-1', name: 'iPad time', dataUrl: 'data:image/png;base64,iVBORw0KGgo=' }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Student screens' }));
    fireEvent.click(screen.getByRole('button', { name: 'Turn screens on' }));
    const code = document.querySelector('.vault-code')!.textContent!;
    const got: ScreenMessage[] = [];
    const student = await openScreenLink({ code }, (m) => got.push(m), () => {});
    // Wait for this device's link to open, or the hello is missed.
    await waitFor(() => expect(screen.getByText(/On\. 0 screens joined/)).toBeTruthy());
    await act(() => student.send({ type: 'hello', screen: 'Screen 1' }));
    await waitFor(() => expect(screen.getByText(/1 screen joined/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tokens' }));
    const panel = screen.getByRole('dialog', { name: 'Token board' });
    fireEvent.click(within(panel).getByLabelText('Use a token board in this lesson'));
    fireEvent.click(within(panel).getByRole('radio', { name: '3' }));
    fireEvent.click(within(panel).getByRole('radio', { name: 'iPad time' }));
    fireEvent.click(within(panel).getByRole('button', { name: 'Done' }));
    expect(saved().prefs).toMatchObject({ tokenTotal: 3, tokenRewardId: 'pic-1' });

    const lastBoard = () => got.filter((m) => m.type === 'tokens').at(-1);
    await waitFor(() => expect(lastBoard()).toMatchObject({ total: 3, filled: 0, rewardName: 'iPad time' }));
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Add a token' }));
    expect(saved().lessons[0].tokens).toMatchObject({ on: true, total: 3, filled: 3 });
    await waitFor(() => expect(lastBoard()).toMatchObject({ filled: 3 }));
    expect((screen.getByRole('button', { name: 'Add a token' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Take one back' }));
    expect(saved().lessons[0].tokens.filled).toBe(2);
    student.close();
  });

  it('a student screen shows the tokens, then the earned picture', async () => {
    window.location.hash = '#screen=ABCD-EFGH-JKMN-PQRS';
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Screen 1' }));
    const teacher = await openScreenLink({ code: 'ABCD-EFGH-JKMN-PQRS' }, () => {}, () => {});
    const reward = 'data:image/png;base64,iVBORw0KGgo=';
    await act(() => teacher.send({ type: 'tokens', to: 'all', total: 4, filled: 1, reward, rewardName: 'Bubbles' }));
    await waitFor(() => expect(screen.getByLabelText('1 of 4 tokens')).toBeTruthy());
    await act(() => teacher.send({ type: 'show', to: 'all', text: 'ship', style: 'word' }));
    await waitFor(() => expect(screen.getByText('ship')).toBeTruthy());
    expect(screen.getByLabelText('1 of 4 tokens')).toBeTruthy();
    await act(() => teacher.send({ type: 'tokens', to: 'all', total: 4, filled: 4, reward, rewardName: 'Bubbles' }));
    await waitFor(() => expect(screen.getByText('You did it!')).toBeTruthy());
    expect(screen.getByText('Bubbles')).toBeTruthy();
    expect(screen.queryByText('ship')).toBeNull();
    await act(() => teacher.send({ type: 'tokens', to: 'all', total: 0, filled: 0 }));
    await waitFor(() => expect(screen.getByText('ship')).toBeTruthy());
    expect(screen.queryByLabelText(/tokens$/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    teacher.close();
  });
});

describe('sound boxes', () => {
  it('a student screen fills the boxes from the tiles and sends the spelling back', async () => {
    window.location.hash = '#screen=ABCD-EFGH-JKMN-PQRS';
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Screen 1' }));
    const got: ScreenMessage[] = [];
    const teacher = await openScreenLink({ code: 'ABCD-EFGH-JKMN-PQRS' }, (m) => got.push(m), () => {});
    await act(() => teacher.send({ type: 'tiles', to: 'all', word: 'ship', boxes: 3, tiles: ['p', 'ch', 'sh', 'i'] }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Box 1, empty' })).toBeTruthy());
    const bank = screen.getByLabelText('Letter tiles');
    fireEvent.click(within(bank).getByRole('button', { name: 'ch' }));
    fireEvent.click(screen.getByRole('button', { name: 'Box 1: ch' })); // take it back
    for (const t of ['sh', 'i', 'p']) fireEvent.click(within(bank).getByRole('button', { name: t }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(got.some((m) => m.type === 'answer' && m.picked === 'ship' && m.target === 'ship')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    teacher.close();
  });

  it('runs sound boxes for a part\'s words on the teacher\'s device', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    fireEvent.click(within(document.querySelector('.part-list') as HTMLElement).getByRole('button', { name: /Review words/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Sound boxes' }));
    const view = screen.getByRole('dialog', { name: 'Sound boxes' });
    expect(within(view).getByText(/Word 1 of/)).toBeTruthy();
    expect(within(view).getAllByRole('button', { name: /^Box \d, empty$/ }).length).toBeGreaterThan(0);
    fireEvent.click(within(view).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Sound boxes' })).toBeNull();
  });
});

describe('scan to join', () => {
  it('shows a QR code for each screen from settings', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Student screens' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show QR codes to scan' }));
    const panel = screen.getByRole('dialog', { name: 'Scan to join' });
    expect(within(panel).getByRole('img', { name: 'QR code for Screen 1' })).toBeTruthy();
    fireEvent.click(within(panel).getByRole('radio', { name: '4' }));
    expect(within(panel).getByRole('img', { name: 'QR code for Screen 4' })).toBeTruthy();
    fireEvent.click(within(panel).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog', { name: 'Scan to join' })).toBeNull();
  });

  it('a scanned code for one screen opens straight to it, with no picking', async () => {
    window.location.hash = '#screen=ABCD-EFGH-JKMN-PQRS&n=5';
    render(<App />);
    const teacher = await openScreenLink({ code: 'ABCD-EFGH-JKMN-PQRS' }, () => {}, () => {});
    await act(() => teacher.send({ type: 'show', to: 'Screen 5', text: 'chop', style: 'word' }));
    await waitFor(() => expect(screen.getByText('chop')).toBeTruthy(), { timeout: 8000 });
    expect(localStorage.getItem('structured-literacy:screen-name')).toBe('Screen 5');
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    teacher.close();
  }, 20000); // the device-key work is slow on a busy machine
});

describe('take-home sheets', () => {
  it('makes a sheet per student from this week\'s lessons, with a note families can read', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    const lesson = saved().lessons[0];
    const review = lesson.parts.find((p: { component: string }) => p.component === 'review-words');
    const firstWord = saved().words.find((w: { id: string }) => w.id === review.wordIds[0]).text;
    fireEvent.click(screen.getByRole('button', { name: 'Close lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    fireEvent.click(screen.getByRole('button', { name: 'Make take-home sheets' }));
    const page = screen.getByRole('dialog', { name: 'Take-home sheets' });
    const sheets = page.querySelectorAll('.th-sheet');
    expect(sheets.length).toBe(lesson.studentIds.length);
    expect(within(sheets[0] as HTMLElement).getByText(firstWord)).toBeTruthy();
    expect(within(sheets[0] as HTMLElement).getByText('Read these words')).toBeTruthy();
    const name = saved().students.find((s: { id: string }) => s.id === lesson.studentIds[0]).name;
    expect(sheets[0].querySelector('.th-name')!.textContent).toContain(name);
    fireEvent.click(within(page).getByLabelText('Print names'));
    expect(page.querySelector('.th-name span')!.textContent).toBe('');

    fireEvent.click(within(page).getByText('Change the note to families'));
    fireEvent.change(within(page).getByLabelText('Note at the top of each sheet'), { target: { value: 'Five minutes a night.' } });
    expect(saved().prefs.familyNote).toBe('Five minutes a night.');
    expect(within(sheets[0] as HTMLElement).getByText('Five minutes a night.')).toBeTruthy();

    fireEvent.click(within(page).getByRole('button', { name: 'Week before' }));
    expect(page.querySelectorAll('.th-sheet')).toHaveLength(0);
    expect(within(page).getByText(/No lessons were taught this week yet/)).toBeTruthy();
    fireEvent.click(within(page).getByRole('button', { name: 'Done' }));
  });
});

describe('red word tracker', () => {
  it('loads an order, puts red words up to the pointer in lessons, and shows each student in the report', async () => {
    render(
      <ConfirmProvider>
        <App />
      </ConfirmProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Red words' }));
    // It starts with the HFW list.
    expect(screen.getByText(/Your order · 205 words/)).toBeTruthy();
    expect(screen.getByText('Kindergarten')).toBeTruthy();
    fireEvent.click(screen.getByText('Replace the whole order'));
    fireEvent.change(screen.getByLabelText('Paste your red word order'), {
      target: { value: 'List 1: the, said, was\nList 2: of, to, from, what' },
    });
    expect(screen.getByText(/7 words/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Replace my red word order' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Replace' }));
    await waitFor(() => expect(saved().redWords).toHaveLength(7));
    expect(saved().redWords.map((r: { text: string }) => r.text)).toEqual(['the', 'said', 'was', 'of', 'to', 'from', 'what']);
    expect(screen.getByText(/Your order · 7 words/)).toBeTruthy();
    expect(screen.getByText('List 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Move said up' }));
    expect(saved().redWords[0].text).toBe('said');
    fireEvent.change(screen.getByLabelText('Add to the end'), { target: { value: 'were' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(saved().redWords).toHaveLength(8);

    fireEvent.click(screen.getByRole('button', { name: 'Groups & students' }));
    const pointer = screen.getAllByLabelText('Red word pointer')[0];
    const was = saved().redWords.find((r: { text: string }) => r.text === 'was');
    fireEvent.change(pointer, { target: { value: was.id } });
    expect(saved().groups[0].settings.redPointerId).toBe(was.id);

    fireEvent.click(screen.getByRole('button', { name: 'Lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start the lesson' }));
    const part = saved().lessons[0].parts.find((p: { component: string }) => p.component === 'red-words');
    const words = part.wordIds.map((id: string) => saved().words.find((w: { id: string }) => w.id === id).text);
    expect(words.length).toBeGreaterThan(0);
    for (const w of words) expect(['said', 'the', 'was']).toContain(w);
    fireEvent.click(screen.getByRole('button', { name: 'Close lesson' }));

    fireEvent.click(screen.getByRole('button', { name: 'Report' }));
    const card = screen.getByText('Red words', { selector: 'h3' }).closest('.form-card') as HTMLElement;
    expect(within(card).getAllByText(/0 of 3 known/).length).toBe(saved().groups[0].studentIds.length);
    expect(within(card).getAllByText('said').length).toBeGreaterThan(0);

    // Each word shows when it stops being a red word, and that can be changed.
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Red words' }));
    fireEvent.click(screen.getByRole('button', { name: 'When the stops being a red word' }));
    const panel = screen.getByRole('dialog', { name: 'When the stops being a red word' });
    expect(screen.getByRole('button', { name: 'When the stops being a red word' }).textContent).toMatch(/taught at 1 /);
    fireEvent.change(within(panel).getByLabelText('Decodable at'), { target: { value: 'sk-th' } });
    expect(saved().redWords.find((r: { text: string }) => r.text === 'the').skillId).toBe('sk-th');
    fireEvent.change(within(panel).getByLabelText('Taught as a red word at'), { target: { value: 'sk-dgsih' } });
    expect(saved().redWords.find((r: { text: string }) => r.text === 'the').introSkillId).toBe('sk-dgsih');
    fireEvent.click(within(panel).getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('button', { name: 'When the stops being a red word' }).textContent).toMatch(/taught at 2 · until 9\./);
  });
});
