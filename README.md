# Notes

A note-taking app where rules file each note for you. Built from
[app-template](https://github.com/Eli-Meyer42/app-template): one `index.html`,
no build step, hosted on GitHub Pages, data in Firebase Realtime Database.

## How it works

- **Capture.** Type or dictate. The text is saved exactly as written.
- **Rules.** When a note is saved, the rules run from the top and the first one
  that matches sets the note's type. No AI is involved.
- **The AI.** A note no rule catches waits about twenty seconds and then goes
  to the AI with everything else unsorted, as one request. It answers with a
  decision per note: where it goes, labels, a tidy of the wording, a split, a
  merge into a note that already exists, to-dos buried inside it, or a plain
  "I can't tell" with the reason. A dial decides whether those happen on their
  own or wait for a yes.
- **Rules are AI decisions that got cheap.** Three right answers on the same
  shape of note and the app writes the rule itself, so that shape stops costing
  anything. A rule corrected twice turns itself off.
- **Unsorted.** With no key saved, or the AI switched off, a note that matches
  no rule simply stays Unsorted, exactly as before.
- **By hand.** Any note's type can be set by hand, and the rules then leave it alone.
- **Keep-style organising.** Labels, pin, archive, trash and search.

A rule is: *if a note* **starts with** / **contains** some words, **has a
link**, or **is a checklist**, *file it as* a type. A rule can also add a
label or pin the note. Rules, types and labels are all edited inside the app.

## What's here

| File | What it is |
|---|---|
| `index.html` | The whole app. Config at the top, then the rules engine, the interface, and the plumbing. |
| `manifest.webmanifest` | Makes it installable, with **New note** and **Dictate a note** shortcuts. |
| `sw.js` | Service worker. Network-first, so deploys show up immediately. |
| `make-icons.py` | Regenerates the icons. `python3 make-icons.py` |
| `icon-*.png` | App icons. |

## Data

Everything lives in one object, saved locally and mirrored to Firebase at
`notes/main`:

| Key | Holds |
|---|---|
| `notes` | `text`, `type`, `typeBy` (`rule`, `hand` or empty), `rule`, `labels`, `pinned`, `archived`, `trashed`, `created`, `updated`, `src` |
| `types` | `name`, `color`, `pos` |
| `rules` | `cond` (`starts`, `contains`, `link`, `checklist`), `words`, `type`, `label`, `pin`, `on`, `pos` |
| `labels` | `name` |
| `originals` | locked copies of notes: `text`, `labels`, `created`, `at`. Same id as the note, never edited |
| `gone` | ids of notes deleted for good |

The online copy is scrambled. A passphrase, typed once per device, makes a
key (PBKDF2, then AES-GCM) that stays on the device; what goes to Firebase is
`{rev, enc: {salt, iv, ct}}` and cannot be read without it. Nothing syncs
until a passphrase is set. A copy online that the device cannot open is
replaced from the device.

Sync also differs from the template in one way: instead of the newest whole copy
winning, two copies are merged item by item (the newer version of each note,
type, rule and label wins). A note written on one device while another is
offline is therefore never dropped. Deleted types, rules and labels are kept
with `del: true` so the deletion reaches every device.

The draft in the new-note box, the layout choice, the dictation setting and
the activity log stay on the device and are not synced.

## Rules worth keeping

- **Bump the build stamp every push** (`APP.build`). It is the quickest way to
  confirm a deploy landed.
- **Keep every path relative** (`./`) in the manifest and service worker.
  Pages serves the app from `/Notes/`, not `/`.
- **Keep the service worker network-first** for the page, and only let it
  delete caches named `notes-…`. Every app on `eli-meyer42.github.io` shares
  one cache store.
- **Never use `window.storage`.** It only exists inside Claude's preview.
- **Text is verbatim.** Nothing should rewrite a note's text except the person
  editing it or ticking a checklist line.
- The Firebase config is meant to be public. Security comes from the rules.

## Working with Claude

The app and Claude exchange two files in the private repo
`Eli-Meyer42/shopping-logs`, under `notes/share/`:

- `notes.json`: written by the app (**Send notes to Claude**, and again after
  suggestions are handled). A readable copy of every note with its id, text,
  type, labels, flags and `updated` time, plus the rules, types, labels, the
  nothing-lost result (`missingText`) and `decided`.
- `proposals.json`: written by Claude. The app shows each item and applies it
  only on **Yes**. Shape:

```json
{ "id": "r3", "note": "One line shown above the list.",
  "items": [
    { "id": "r3-1", "kind": "combine", "title": "…", "why": "…",
      "sources": ["noteId", "noteId"], "text": "the combined text",
      "type": "To-do", "labels": ["Home"], "seen": { "noteId": 1764000000000 } },
    { "id": "r3-2", "kind": "edit",  "note": "noteId", "text": "new text" },
    { "id": "r3-3", "kind": "file",  "note": "noteId", "type": "Idea", "labels": ["Work"], "pinned": true, "archived": false },
    { "id": "r3-4", "kind": "trash", "note": "noteId" },
    { "id": "r3-5", "kind": "split", "note": "noteId", "parts": ["first", "second"] },
    { "id": "r3-6", "kind": "rule",  "cond": "starts|contains|link|checklist", "words": ["call"], "type": "To-do", "label": "", "pin": false, "first": true },
    { "id": "r3-7", "kind": "type",  "name": "Appointment" },
    { "id": "r3-8", "kind": "label", "name": "Errands" } ] }
```

Any item may carry `"drops": ["a line"]`: lines removed on purpose (a
header, say), which the nothing-lost check then stops counting for those
notes.

Item ids must be unique for ever (prefix them with the round). `seen` is each
note's `updated` from `notes.json`, so the app can warn if a note changed
since. `combine` keeps the first source and moves the others to the trash.
`type` and `labels` are names; missing ones are created. Keep the words of
the notes when combining, so the nothing-lost check stays green.

## The AI

| Piece | Where |
|---|---|
| The key | `shop-ai-1` in this browser's storage, shared with the Shopping app. Never in the code, never synced, never in the log, never sent to GitHub. |
| The brief | `buildBrief()` — his types with a definition in his own words (`type.def`) and up to three of his own hand-filed notes as examples (`type.ex`). Settings → AI → *What the AI will know about me* shows it and lets him edit it. |
| The request | `aiCall(system, blocks, maxTokens)`. The instructions and the brief are marked `cache_control: ephemeral`, so a batch pays for them once. Model: `claude-haiku-5-5`. |
| The batch | `aiRun(notes)` — up to 20 notes a request, each numbered, each carrying up to three candidate notes it might belong with, found on the phone by word overlap (`nearNotes`). |
| The answer | `{"d":[{n, type, labels, tidy, split, combine, todos, ask, why}]}`, parsed by `aiParse`, turned into suggestion items by `aiItems`. |
| The review | The same sheet Claude's suggestions use. An AI item carries `src:'ai'` and is stored on the phone in `notes-v1-aiprops`; his yes or no is recorded in the synced `decided` map. |
| The dial | `notes-v1-aidial`: `ask` (default), `unsure`, `auto`. `aiNeedsHim(item)` decides. Splitting, combining and the trash ask until `auto`. |
| On its own | `notes-v1-aiauto`, on by default. `aiNudge()` on a new unsorted note, `aiAutoRun()` after the wait. Twelve runs an hour at most, nothing offline, and a refused key switches it off. |
| Learning | `aiLearn()` writes a rule when the AI has filed three notes starting with the same word to the same type and he has not overruled any of them. `aiRetire()` turns a rule off after two corrections. |
| The meter | `notes-v1-aimeter`, this month only: requests, notes, tokens in/out/cached, and a cost at $1 / $5 / $0.10 per million. |
| Putting it back | `notes-v1-aiundo` holds the state of every note the last run touched before it touched it, so **Put it all back** returns the whole run. Suggestions he was asked about leave nothing to put back. |
| When it goes wrong | A batch that fails is skipped, not fatal: the ones already read are kept and the result says some of it did not go through. A 429 or a 5xx waits (up to 20s, honouring `retry-after`) and asks once more. A bad key, no credit or a spending cap stop straight away. Cache marks go on only above `AI_CACHE_MIN`, and a 400 with them on retries without them. |
| What it will not suggest | A type the note already has, or labels it already carries, are dropped before anything is suggested, so agreeing with him produces no card. A to-do with more than one job in it becomes one to-do each. |

A note the AI rewrote keeps his own words in `was` and the AI's reason in
`aiwhy`, so it shows up under Changed with one line saying what it did and a
button to put it back.

## To-do list

The To-do tab is not a grid of cards. `drawTodo()` renders a working list: a
box at the top to add one, a circle to tick (`done` is a timestamp, not a
deletion), pinned first and then oldest first, and the finished ones folded
away with one button to move them to the archive. A to-do made of tick lines
shows those lines under it and ticking one rewrites that line of the note. A
to-do the AI pulled out of another note carries `from` and says so.

## Combining notes

Hold a note → **Combine with…**. Candidates that share words come first,
marked *looks related*; there is a box to search the rest. The older note keeps
its place, the newer words go on the end, the note that went in goes to the
trash, and Undo puts them back as two. A draft goes in under a line saying it
was continued from a draft. The AI's own combine suggestion runs through the
same `applyProp` code.

## Settings layout

Same shape as the Shopping app: sync status on top, then **Most used** (up to three buttons pressed at least twice, counted in `notes-v1-setuse` on the device, never the destructive ones), then folded groups that are all closed each time settings opens; the arrow beside **Most used** sends it down, and it returns after about six more taps, then the build stamp. Slow buttons answer on themselves (`.busy`, then the result, then the label again). Anything that removes something offers Undo in the toast. Taps on a group are logged as `section: <name> (opening)`.

A `split` item may carry `"partTypes": ["Journal", "", "Journal"]`, one per part (`""` = Unsorted); without it every part takes the first part's type.

A `label` item adds a label by `name`; with `"remove": true` it deletes that label (and takes it off every note), and with `"rename": "New name"` it renames it, folding it into an existing label of that name if there is one. A `file` or `edit` item may carry `"unlabels": ["Old"]` to take labels off one note.

## Nothing lost

A line of an original counts as still there when a live note holds it word for word, or — for a line of eight words or more — holds at least 85% of its words. Without that, editing one word inside a long one-paragraph note reads as the whole thing being lost.

## Drafts

Leaving the writing box with words in it keeps them as a real note typed **Draft**, so a draft is in the list and syncs like anything else. Tapping that note (or **Continue draft**, in the box and in the press-and-hold menu) reopens the writing box on it. Saving re-files it by the rules — and lets them change it, like any other note — and it stops being a draft; Discard trashes it, with an Undo.

## To decide

A note can carry `ask` (and `askWhy`). Those notes get a **To decide** tab beside Unsorted, and an amber edge on the card. Mark or unmark one from the press-and-hold menu; filing it by hand, from the note screen or from a suggestion, counts as deciding and clears the flag. A `file` suggestion may set `"ask": true` with a `why`, or `"ask": false`. A reason shows on the card, shortened, and in full at the top of the open note. Later this is where AI puts anything it is not sure about.

## App notes

Saying or typing a note that opens with **note** (spoken, also **no**, **know** or **now**, which dictation often hears instead, when at least three words follow) (and optionally closes with **end note**) does not make a new note: the words after the opener are added, with the day in front, to one running note typed **App notes**, which is pinned. Its whole text goes out with every log send as `appNotes`, so it always reaches Claude with the activity log. Picking a type by hand in the writing box turns this off for that note.

## Rules that change a note

A rule can tidy what gets saved as well as file it. Each option is separate, and off unless
the rule turns it on: **drop the opening words it matched** (only for a "starts with" rule),
**make the lines tick boxes**, **tidy the spacing and the first letter**.

When a rule changes a note, the note keeps `was` (exactly what was written) and `chg` (which
changes are kept). The card says *changed*, and the open note gains a **Changed** line: it
shows what was written, lists each change with a Kept/Undone button, and offers **Keep it**
or **Back to what I wrote**. Settling either way clears `was`, so the note stops asking, and so does editing the note by
hand — at that point the words are his, not the rule's. The exact opening words that were cut
are remembered in `chgCut`, so undoing and redoing that change keeps working even if the rule
is later edited or deleted.
Re-running the rules — on one note, or on the whole Unsorted pile — makes the same changes a new note would get, and says so, with a link straight to the Changed tab.
How often each change is kept or undone is counted in `notes-v1-rwuse`, on the device only,
and the rule editor shows it beside each option ("you usually undo this"). A **Changed** tab
appears beside To decide while any note is still waiting to be settled, so a batch can be
reviewed in one go, with **Keep them all** and **Put them all back** at the top of it (both
with one Undo that restores every note).

## Small things

**File as…** in the press-and-hold menu opens the types inside the menu, so a pile can be
filed without opening a single note; picking one files it by hand, with an Undo.
**Copy** and **Share** sit in the same menu. Share only appears where the phone
can share; if sharing fails the note is copied instead, and backing out of the share sheet
says nothing. **Back to the top** appears at the bottom left once the list is 1,200px deep,
clear of the + button, and hides itself again at the top or under an open sheet.

## Dictation

It stops after four seconds of quiet (eight before the first words), which cuts a long
spoken thought short. Settings → Dictation now offers **Keep listening until I tap the
microphone**, which turns that off entirely; while it is on, the save-after-a-pause option
steps aside, because there is no pause to save on.

## Rules the app offers

The rules screen reads how notes have been filed **by hand** and offers the pattern back:
three or more notes starting with the same word, all filed as the same type, with no rule
already covering it and no stop word. Each offer has **Make that a rule** (one plain
starts-with rule, no rewriting attached, undoable) and **Not that one** (remembered on the
device, in `notes-v1-norule`). It never files anything and never writes a rule on its own.

## Reading things back

**Export notes as text** writes every live note to a readable `.md` — grouped by type, each
with its date, its state and its labels, Hebrew and tick boxes intact. It is for reading,
printing or sending on; the backup file is still the one the app restores from.

**Show the history** opens the activity log inside the app, newest first, with a box to
search it and a Copy button. It reads what is already kept on the phone and adds nothing to
what syncs.

## Dark mode

The palette is all CSS variables, so night mode is one `@media (prefers-color-scheme:dark)`
block that swaps them, plus `--on-ink` for text sitting on an `--ink` block and darker
versions of the diff and status colours. The phone's status bar follows through the
`theme-color` meta tag. There is no switch: it follows the phone.
