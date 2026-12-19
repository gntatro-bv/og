# OG Lessons

An Orton-Gillingham (structured literacy) lesson-planning app for individual
students and small groups. This is the **first slice**: settings and the visual
drill. More lesson parts get added on top of it.

## What's in this first slice

**Settings**

- **Scope & sequence**: your ordered list of skills. Each skill has one or more
  cards (what shows in the visual drill), like `sh` or `ff, ll, ss`. Write split
  patterns like `a_e`. Reorder with the arrows, edit, add, remove. It starts
  with Garrett's 95% Scope and Sequence (Colleen Zink's version, digraphs before
  blends, updated 4-22-26), numbered to match the 97 skill folders in Drive: the
  first letters come in five bundles (1. t, p, n, a, m), the PDF's repeat `qu`
  and "x in final position" are left out, and Wild Old Words is two skills. A spelling gets
  its card the first time it's taught (ea at ea /ē/), so later sounds for the
  same spelling (ea /ĕ/, ea /ā/) have no second card. Concept skills like
  syllable types, blends and spelling rules have no cards but still count for
  the pointer. **Load the 95% sequence** at the bottom of the page swaps it in
  for data saved earlier.
- **Groups & students**: each group has a **mastery pointer**. Everything from
  skill 1 through the pointer is "in play". You can switch to **Only the skills
  I tick** to narrow that set. Students follow their group's pointer unless you
  give a student their own.
- **Word bank**: type a word and the app guesses which skills it uses from the
  spelling (tap to fix it). Add characteristics like `closed syllable, CVC`.
  Filter by skill, by characteristic, and by **Only words ready for** a group or
  student (every skill the word needs is in play for them). Example: pick
  `sh` + a student to get the SH words that student can read.
- **Add words from a spreadsheet** (on the Word bank page): copy rows from
  Google Sheets or Excel and paste them in, or pick a .csv file. Columns:
  `word` (needed), `skill` (number 1–97 or name), `tags` (separated by commas),
  plus any other column you like. An `x` under `red word` adds the tag
  "red word", a number under `syllables` adds "syllables: 2", and other text is
  added as it is. You see every row first (new, already in the bank, skipped),
  then choose whether words already in the bank get the new tags.
  **Copy a blank template** gives you the header row.
- **Miss checkboxes**: the preset reasons you can tick when a card is missed
  (b/d/p/q confusion, added schwa, and so on). Edit, turn off, or add your own.
- **Backup**: download everything as a file, load a backup, or start over.

**Visual drill**

1. Pick a group or one student. The app shows which cards are in play.
2. Start. Cards come up one at a time, big. Mix-up order is on by default.
3. When a card is missed, tap **Missed**, tap who missed it, tick why
   (optional), **Save miss**. Or tap **Show all cards**, tap the missed card,
   then the students.
4. Only misses are recorded. **Undo last miss** takes back the last save.
5. **Finish** shows each student's misses for that drill.

Every miss is saved with the date, student, card, skill, and reasons, so the
auditory drill can later pull "yesterday's misses" first.

**Auditory drill**

You say a sound, and students write or say the spelling. The screen shows you
the spelling (and the skill's sound mark) for each card. Cards come from a
queue, filled in this order until it reaches the card count:

1. Yesterday's misses: cards missed in the last day of visual or auditory
   drill (so Monday picks up Friday).
2. Chosen vowels: the vowels ticked for the group or student.
3. Visual drill misses from earlier days, most recent first.
4. Even rotation: everything else in play, the cards given longest ago first,
   so nothing gets skipped for long.

Change the order under **Settings → Drill order**. Set the card count for a
group or a student under **Groups & students** (10 if left blank). Mix-up order
is on by default; turn it off to show cards in queue order. Misses are logged
the same way as the visual drill, with the miss checkboxes marked for the
auditory drill.

## Where the data lives right now

For now, everything is saved **in the browser on the device you use**. Nothing
is sent anywhere. That means:

- A different device or browser starts empty. Use **Settings → Backup** to move
  data or keep a copy.
- Sample students are made up. Use first names or initials only.

The plan is to move this into the **same Supabase project as the student data
app**. The tables are written and waiting in
`supabase/migrations/0001_og_first_slice.sql`. They all start with `og_`, so
they can't touch the existing app's tables, and each row can only be seen by the
teacher who owns it. That file has **not** been run against the live project. It
gets run only after Garrett says yes.

## Running it on your computer

You need [Node.js](https://nodejs.org) (version 20 or newer).

```
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173). To use it from
an iPad on the same Wi-Fi, run `npm run dev -- --host` and open the "Network"
address it prints on the iPad.

Other commands:

- `npm test` runs the automatic checks.
- `npm run build` makes the finished files in `dist/` for hosting.

## How the code is laid out

- `src/lib/types.ts`: the shapes of the data (skills, cards, groups, students,
  words, miss reasons, sessions, misses) and the full list of lesson parts.
- `src/lib/gating.ts`: the mastery-pointer rules every lesson part uses.
  Phonological awareness is marked as not limited by the pointer.
- `src/lib/drill.ts`: which cards a drill shows and how misses are saved.
- `src/lib/words.ts`: the word bank's spelling-to-skill guess.
- `src/lib/store.ts`: saving and loading. The Supabase version plugs in here.
- `src/settings/`: the settings screens.
- `src/drill/`: the visual drill screen.

## Coming later (planned, not built yet)

Auditory drill (same pointer and checkboxes, per-student card count, queue
filled by priority: yesterday's misses, then chosen vowels, then visual misses,
then even rotation), handwriting (letter of the day or alphabet, formation
checkboxes, reporting only), phonological awareness linked to a goal in the
data app, the other lesson parts, full lesson plans, and student iPads
controlled from the teacher's device.

## Privacy

No real student names in this repository, in sample data, or in tests.
