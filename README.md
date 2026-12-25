# Structured Literacy

The app was called OG Lessons until Dec 2026. Anything saved in a browser
under the old name moves over the first time the new version opens.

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

**Lesson** (the app opens here)

Plan a lesson for a group or one student and teach from it, part by part, in
the usual order (handwriting, visual drill, auditory drill, blending drill,
phonological awareness, review words, review spelling, red words, new
concept, new words, new spelling, dictation, game, reading).

- **Planning:** pick who it's for, the date and the new concept (it starts on
  their pointer skill), untick parts you're skipping, and set how many words
  each part gets. Words are picked when the lesson is made, so the plan stays
  put while you teach:
  - New words and new spelling use words with the new concept skill.
  - Review words, review spelling and dictation use words that only need
    skills in play. Words with a skill the students missed in the last two
    weeks come first.
  - Red words are words tagged "red word" (or "heart word").
  - The blending drill gets made-up syllables from the cards in play.
- **Teaching:** the visual and auditory drills run right inside the lesson.
  In word parts, tap a word, tap the part of it that was missed (like the `sh`,
  or "whole word"), tap who, tick why, and save. Each miss is saved with the
  word, the spelling, the skill and the student, so the next lessons' review
  words and the auditory drill pick it up.
- **Handwriting:** shows the letter of the day (or the whole alphabet for a
  group or student set to "whole alphabet"). Tap the letter, pick who, and tick
  formation errors (reversed, wrong start, wrong direction, size or line,
  spacing, made in pieces). Handwriting misses are for reporting only: they
  don't change what the drills or word lists pick. Set the letter order, the
  first day and days off under **Settings → Handwriting**. Weekends are
  skipped on their own.
- **Phonological awareness:** not limited by the mastery pointer, and it
  doesn't feed into other parts. Each student's score goes to their own PA
  goal, which you link once under **Settings → Groups & students** (pick it
  from the student app's goal data CSV, or type its name). Percent goals get
  **+ Correct / − Incorrect** buttons. Number goals get a box. A student with
  "No PA goal" just gets notes, so a group can mix both. PA scores show in the
  Report tab, and **Copy PA scores** gives them to you to enter in the student
  app, since the student app keeps its data on your device where the Structured Literacy app
  can't write to it.
- **Reading:** sentences students can read, ones that use the new concept
  first. A sentence comes up only when every word in it uses skills in play
  (red words always count). Tap any word in a sentence to log what was missed.
  Add sentences under **Settings → Sentences**, one per line, with
  characteristics after a `|` if you want them. That screen can also show which
  sentences are ready for a group or student, and which words hold the others
  back.
  **Make sentences** (Settings → Sentences) builds short sentences from
  patterns like "The big cat sat." using only words a group or student can
  read, ones with the newest skill first. Tick the ones you like and add
  them. Words in your bank tagged noun, adjective, verb, past verb, animal,
  place or name join in. When the list runs short for a lesson, reading tops
  itself up with made sentences.
- **Game:** students take turns reading a mix of new and review words. **Read
  it right** scores a point. **Missed** opens the miss box with that student
  already picked, and the turn scores no point. Scores show at the top, and
  **Play again** starts over.
- Every part has a notes box.
- **Lesson plan** (top of an open lesson) shows the whole lesson on one page:
  the handwriting letter, drill cards, auditory queue, each part's words and
  sentences, PA goals and any notes. **Print** prints just the plan, and
  **Copy as text** gives it to you to paste into a document.
- **Skipping:** **Skip part** in the bottom bar skips a whole part (it shows
  struck through, and **Un-skip part** brings it back). In word parts, tap a
  word and choose **Skip this word**; a skipped word drops out of Student view
  and tapping it puts it back. Sentences have their own Skip button, the game
  has **Skip word**, and drills have **Skip card**, which also leaves that card
  out of the mastery check, since it wasn't given.
- **Para view:** the **Para view** button in a lesson hides the planning
  buttons and the list of parts and shows what to say and do at the top of
  each part, so a para can run the lesson the way you set it up. It stays on
  for that device until **Teacher view**. Rewrite any script under
  **Settings → Para scripts**.
- **Recent lessons** shows the last 10, so you can reopen one.

**Student view**

In a drill, and in the word parts of a lesson where students read, **Student
view** fills the screen with just the card or word, for students to look at or
for mirroring to a TV. Tap the right side (or press the right arrow) for the
next one, the left side to go back, and Close or Esc to get back to your
controls.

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

**Report**

Pick a group or student, dates (quick buttons for the last 7 days, 2 weeks or
30 days) and a lesson part, and see how many drills or lesson parts they had,
how many misses were logged, and bar charts of the most missed spellings (with
skill numbers), the reasons ticked, which parts the misses came from and, for
a group, each student. **Copy a short summary** gives a few lines to paste into
notes. **Copy every miss for a spreadsheet** gives every miss as CSV (date,
student, part, spelling, skill number, word, reasons).

**Mastery check** shows, for the newest skills in play, how many visual and
auditory drills each came up in and what share of chances were right (one
chance is one student seeing one card). When the pointer skill has come up in
at least 3 drills at 90% or better, it asks whether they're ready for the next
skill and offers **Move the pointer to …**. A student who follows their
group's pointer is moved with the group.

**Progress snapshot** (the student buttons under the Report's filters) gives
one page per student for the chosen dates: share right each week as a line
chart (reading from visual drills, spelling from auditory drills, with a table
view), where each pointer is, the most missed spellings, PA scores and service
minutes. It also writes a short summary paragraph. **Copy summary** puts it on
the clipboard for a progress report, and **Print** prints the page.

**Practice words for the most-missed skills** lists, for the top five missed
skills, the words in your bank that use that skill and only skills in play for
that group or student (for example, SH words after SH misses).
**Copy practice word lists** copies them.

**Student screens**

Student iPads can show the card, word or sentence you're on, big, with nothing
else on the screen. Set it up under **Settings → Student screens**:

1. Pick how the screens connect. **Other tabs or windows on this device** is
   for trying it out, or a second monitor. **Student iPads, through Supabase**
   uses the Supabase project you connected under Settings → Supabase. It needs
   no new table: messages pass through Supabase Realtime and aren't stored.
2. Press **Turn screens on**, then **Copy join link** and open the link on each
   iPad (or type the screen code under "Use this device as a student screen").
3. Each iPad picks a number (Screen 1 to 8).

While screens are on, a bar under the tabs shows how many screens joined, lets
you send to all screens or one, and has **Clear screens** and **Turn off**. The
visual drill sends each card, **Student view** sends what it shows (words,
blending items, sentences), and the game sends each word. The auditory drill
sends nothing, since students write the spelling.

**Scan to join:** **Show QR codes to scan** (Settings → Student screens) or
**QR codes** in the bar at the top shows a code for each screen (1 to 8, or
"Any"). Point a student iPad's camera at it, and the app opens as that
screen, with no sign-in. **Print codes for all 8 screens** prints a sheet to
tape to the iPads; printed codes keep working until you make a new screen
code. The codes are drawn on your device, so the screen code never goes to
an outside service. They only work from the app's web address, not from a
preview or a page on your own computer.

**Pick from 2, 3 or 4** (Settings → Student screens, the bar at the top, or
the buttons in Student view) turns any screen into a field of big choices
instead of showing the answer: you say the sound or word, and the student
points to or taps it, which works well for AAC users. The other choices come
from the cards or words in play, the same size where possible. A student
screen's pick comes back to the bar on your device with ✓ or ✗. On your own
device's Student view, a tapped choice turns green or red. In this mode the
auditory drill goes to the screens too.

**Divider pages:** when a lesson moves to a new part, student screens show
the part's name ("Part 3 of 14 · Red words") with a reminder picture, and it
stays up until you show the next word or card. In the game, the first word
waits for **Show the first word on student screens**. Add your own pictures
under **Settings → Divider pages** (they're made small and kept on the
device and in backups; symbols or drawings work well, not photos of
students), pick one for every divider, and optionally a different one for
certain parts. The **Divider** button in a lesson shows the page full screen
on your own device and lets you change the picture for that part. Dividers
can be turned off there too.

**Sound boxes:** in any word part, **Sound boxes** goes through the part's
words one at a time. Each word gets one box per spelling ("sh", "i", "p"),
with letter tiles to choose from: the word's own plus up to 3 from the other
words. Students tap a tile to put it in the next box, tap a box to take it
back, and tap **Check**. On student screens the spelling comes back to the bar
on your device with ✓ or ✗; on your own device the boxes turn green or red.
A silent e (as in "make") gets its own box.

**Token board:** the **Tokens** button in a lesson turns on a token board:
pick how many tokens (3 to 10) and the picture they're working for (from
your pictures under Settings → Divider pages). **Add a token** under the
progress bar fills one; **Take one back** undoes it. The board shows along
the top of every student screen, and once the last token is in, the screen
shows "You did it!" with the picture. The size and picture are remembered
for the next lesson.

**Visual schedule:** each divider page also shows the lesson's parts as a
strip, with a check by each part that's done, the part now on highlighted,
and "Then: …" for the part after it. Skipped parts drop off. Turn it off
under **Settings → Divider pages**.

Only the text on the screen is sent, never a student's name, and it's locked
with a key made from the screen code. The join link holds the screen code and
your Supabase address and public key, but not your vault code, so a student
screen can't open your data. **New screen code** stops old screens from getting
anything.

**Service minutes**

When you finish a lesson, the app asks how many minutes it ran (it suggests
the time since you started) and who was there. Anyone who wasn't gets a missed
session with a reason, like "Student absent" or "School event or assembly".
**Log service** at the top of a lesson does the same at any time. The Report's
**Service minutes** card totals minutes given and missed per student for the
chosen dates, lists recent missed sessions, has **Log a missed session** for
days with no lesson, and **Copy service log** for a spreadsheet.

**Reading and spelling pointers**

Each group or student has a **reading pointer** and a **spelling pointer**
(Settings → Groups & students). Spelling starts as "Same as reading". Set it
to an earlier skill when spelling is behind. Reading drives the visual drill,
review and new words, blending, the game and reading. Spelling drives the
auditory drill, review and new spelling, and dictation. The mastery check
looks at each one separately (visual drills for reading, auditory drills for
spelling). Moving the reading pointer on there leaves spelling where it was.

**Red words** have their own order, pointer and mastery check, apart from
the phonics skills. Load your order under **Settings → Red words**: paste it
(one word a line, "List 2: was, of, to", or rows copied from a spreadsheet)
or choose a .csv or .txt file. Words can be moved, removed and added there,
and every red word goes into the word bank tagged red word. Each group or
student gets a **Red word pointer** (Groups & students); with none set, the
first 5 words are in play. Lessons pick red words up to the pointer, words
not yet known first, plus one known word to review. A red word is known once
it's read right 3 lessons in a row. **Report → Red words** shows each
student's words as known, practicing or not given yet, with the last 3
results, and offers **Add the next 5** once everyone knows every word in play.
**Blends and -ed endings:** words with blends wait for the blend skills
(frog for initial r-blends, nest for final s-blends). Final blends your
sequence doesn't name, like mp, nd, nt, ft and pt (jump, sand, tent, soft),
wait for final blends (skill 13), as you asked. Words ending in -ed wait for
-ed /əd/, /d/ or /t/, and hopped-style words for the doubling rule.

**A word is a red word only until its skill is taught.** Each word on the
order has the phonics skill that makes it decodable ("play" needs 43. ay), or
is always red ("said"). For a group whose reading pointer hasn't reached that
skill, it's a red word; once the skill is in play, it drops off their red
words and comes up in the phonics parts instead (the report lists these as
"decodable now"). Tap the "until …" or "always red" label by any word in
Settings → Red words to change it. Of the 205 HFW words, 151 have a skill and
54 are always red; these are a best reading against the 97-skill sequence,
so check any you'd teach differently.

The app starts with your HFW Scope & Sequence (205 words in your order,
grouped Kindergarten, 1st, 2nd and 3rd grade); **Use my HFW list** under
Replace the whole order goes back to it. Words on it that aren't in the word
bank are added as red words; words already in the bank (like "black") stay as
they are, so they still come up in the phonics parts too. With the order
emptied, lessons use any red words in the bank, as before.

**Take-home sheets** (Report → **Make take-home sheets**): one page per
student in the report's group, with the words and sentences from that week's
lessons, sorted into "Read these words", "Heart words", "Spell these words"
and "Read these sentences", and a row of days for families to color in as
they practice. Step between weeks with ← and →, leave names off if you like,
and change the note to families. Skipped words are left out. The sheets use
your Tatro Print font, which is bundled with the app (it's Didact Gothic,
under the SIL Open Font License, with your changes).

## Where the data lives

Everything is always saved in the browser on the device you use. When the app
is connected to Supabase (**Settings → Supabase**), a **locked** copy is also
saved to your Supabase project about a second after each change, so it's
backed up and opens on your other devices. The status at the top says where it
was last saved.

The test link only has made-up students.

### How the Supabase copy is protected

The Structured Literacy app works like your student data app: data is locked (AES-256-GCM
encryption) on the device **before** it is sent, so Supabase only ever holds
scrambled text. The key comes from your **vault code**, 13 groups of 4 letters
and numbers that the app makes for you. The code stays on your devices and is
never sent anywhere. The Supabase row is named by a one-way hash of the code,
so the row can't be found or read without it. Keep the code somewhere safe,
like a password manager. If it's lost, the Supabase copy can't be opened (the
copy on each device is still there).

### Connecting to Supabase (one time)

The Structured Literacy app uses the **same Supabase project as the student data app**, but its
own table, `sl_vault`. Nothing in the student app's tables is changed.

1. **Add the table.** In the Supabase dashboard open **SQL Editor → New
   query**, paste everything in `supabase/migrations/0001_structured_literacy.sql`,
   and press **Run**. It only adds the `sl_vault` table and two functions the
   app uses to read and write one row by its hashed name. Nobody can list or
   read the table directly. It's safe to run twice.
2. In the app, open **Settings → Supabase**. Enter the project address and
   the **anon public** key (Project Settings → API; never the
   `service_role` key). These are the same two values the student app's sync
   uses.
3. **First device:** press **Make a new vault code**, save the code, tick
   "I've saved this code", and press **Start saving to Supabase**.
   **Other devices:** enter the same address, key and vault code under
   "Another device", and press **Open my Structured Literacy data**. That device's own copy is
   set aside in the browser first, just in case.

You can also put the address and key in a `.env.local` file (see
`.env.example`) so they're filled in already. That file is never committed.

## Its web address (GitHub Pages)

Once it's turned on, the app lives at **https://gntatro-bv.github.io/og/**, like
your student app. Every merge into `main` rebuilds it there by itself
(`.github/workflows/pages.yml`), after the checks pass.

Turning it on is one step on GitHub: in the og repo, open **Settings → Pages**
and set **Source** to **GitHub Actions**. GitHub only offers Pages for a
private repo on a paid plan; on a free account the repo has to be public
first (**Settings → General → Change visibility**). The code holds no student
data (only made-up sample names), since your data stays on each device and in
the locked Supabase copy.

## On the iPad home screen

From the web address, the app can sit on an iPad or phone home screen like
any other app: in Safari, tap **Share → Add to Home Screen**. It opens full
screen, and once it has been opened online it also opens with no internet
(your data is on the device either way). Updates show up the next time it's
opened online.

## Running it on your computer

You need [Node.js](https://nodejs.org) (version 22 or newer).

```
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173). To use it from
an iPad on the same Wi-Fi, run `npm run dev -- --host` and open the "Network"
address it prints on the iPad. (Student screens and Supabase locking need a
secure https address, so try those from the web address instead.)

Other commands:

- `npm test` runs the automatic checks.
- `npm run lint` looks over the code for mistakes.
- `npm run check` runs the type check, the code check and the tests together.
- `npm run build` makes the finished files in `dist/` for hosting.

## How the code is laid out

- `src/lib/types.ts`: the shapes of the data (skills, cards, groups, students,
  words, miss reasons, sessions, misses) and the full list of lesson parts.
- `src/lib/gating.ts`: the mastery-pointer rules every lesson part uses.
  Phonological awareness is marked as not limited by the pointer.
- `src/lib/drill.ts`: which cards a drill shows and how misses are saved.
- `src/lib/words.ts`: the word bank's spelling-to-skill guess.
- `src/lib/lesson.ts`: what each lesson part gets when a lesson is made.
- `src/lib/sentences.ts`: which reading sentences students can read.
- `src/lib/lessonPlan.ts`: a lesson written out as a plan to print or copy.
- `src/lib/screens.ts` and `src/lib/useScreens.tsx`: student screens.
- `src/lib/store.ts`: saving in the browser. `src/lib/vault.ts` locks and unlocks data; `src/lib/cloud.ts` and `src/lib/useCloudSync.ts` save the locked copy to Supabase.
- `src/settings/`: the settings screens.
- `src/drill/`: the visual drill screen.

## Not tried yet

Student screens through Supabase are built to Supabase Realtime's published
message format and checked with a stand-in, but haven't run against a real
Supabase project yet.

## Privacy

No real student names in this repository, in sample data, or in tests.

## Skill materials

Each skill can have a materials file in `src/materials/` (skill 1 is done).
It holds that skill's word list, made-up words, sentences, three decodable
passages and dictation words, phrases and sentences. Every word uses only that
skill and the ones before it, plus the red words allowed by then, and a check
makes sure of it.

In a lesson:

- **Reading** starts with the skill's own sentences, then shows its three
  passages to pick from (Show passage puts one on the student screen) and a one-minute fluency drill.
  Start the minute, tap each word they miss, then tap the last word they read.
- **Dictation** lists phrases and sentences for you to read aloud. They stay on
  your screen. Students write on paper.

The same file makes the printable PDFs in Tatro Print, laid out like the
materials in your skill folders: word cards and Popcorn cards (3 by 3, no
lines, for a paper cutter), word lists, a teacher word list, a word sort
(landscape glue page, cards sized to the columns), Bingo, Bump, Four in a Row,
Roll and Read, a fluency drill, sentences, sentence strips, a reading record,
three passages, dictation (your list, and numbered writing lines for
students) and a field of 4 for receptive reading.

**Red words taught by then.** Each red word has the skill it's taught at,
lined up with your K to 3 scope and sequences (Settings → Red words shows
"taught at 1"). Phrases, sentences, passages and dictation at a skill use only
red words taught by then. A word stays red only until its own phonics skill is
in play.

**Your word sheet.** Settings → Word bank → Import reads a sheet laid out
like "Words Utilizing Only Introduced Letters and Spelling Patterns": one
column per skill ("Skill 1", "Skill 2"... across the top, skill names in row
2). Download it from Google Sheets as a .csv (File → Download → Comma
Separated Values) and choose that file, or copy the whole sheet and paste it.
Each word gets its column's skill. Names keep their capital and get the tag
"name". A word whose spelling looks like a later skill gets a "Check" note in
the preview, and keeps its column's skill.

**Resources tab.** Download any printable, everything for one skill, or every
skill's copy of one kind (all dictation, say). A download of more than one
comes as one combined PDF, so it's one file to print. After changing a
materials file, remake the printables:

```
python3 tools/materials/publish.py
```

That writes `public/materials/` and `src/materials/resources.json`. A check
fails if a skill's printables are missing.

Tatro Print Bold is in `tools/materials/` (Regular is in `src/assets/`).
