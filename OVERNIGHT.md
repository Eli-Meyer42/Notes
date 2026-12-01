# Overnight work on Notes

Branch: `overnight`. Nothing is pushed to `main`; the live site keeps running Build 27.
Eli is away for 12 hours and asked for autonomous work: understand, test, debug, clean,
then build the features already on the list plus small ideas of my own.

## Ground rules I am working under
- Branch `overnight` only. No push to `main`, no change to the live Pages site.
- No touching his real notes, the originals, the live Firebase data, or the private log repo.
  Every test runs against fake notes in a local sandbox.
- No key, token or passphrase is printed, committed or changed.
- A commit after every finished piece of work.

## Next step
Everything through Build 43 is committed, pushed and documented; 786 checks pass across 29
files. Nothing is outstanding. If this picks up again: loop — test, fix, polish.

## Plan
1. **Understand** — read it all, write the map below.
2. **Test** — drive every feature with fake data at phone size; add automated tests; log bugs.
3. **Debug** — fix worst first, one commit per fix, re-test.
4. **Clean** — dead code, duplication, leftover debug, tangles. Behaviour identical.
5. **Features** — the list he gave, then my own small ones; bigger ones written up, not built.

## Second night, 1 Dec
He sent the same brief again for another 12 hours. Nothing from the first night is redone:
the branch stands at Build 34 with every check passing, `main` is untouched at Build 27, and
he has not merged. This night continues the loop — more features that are small and safe,
more tests where there are none, more polish.

## Checklist
- [x] Branch and progress file
- [x] Phase 1 — code map
- [x] Phase 2 — test sweep, bug list (sweep.js, 34 checks)
- [x] Phase 3 — fixes (3 done, nothing else found yet)
- [x] Phase 4 — clean-up (scan found no dead code; see note)
- [x] Phase 5 — features (his list, plus dark mode, copy, share, back to top, Changed tab)
- [x] SUMMARY.md and PROPOSALS.md

## How the app works (the map)

One file, `index.html`, about 2,800 lines: markup, CSS and script together. No build step,
no framework. `sw.js` is a network-first service worker; `manifest.webmanifest` makes it
installable. Everything below is inside that one file.

**Data.** `data = {notes, types, rules, labels, originals, decided, gone, rev}`.
A note is `{id, text, type, typeBy('rule'|'hand'|''), rule, labels[], pinned, archived,
trashed, ask, askWhy, created, updated, src}`. Types, rules and labels are soft-deleted
(`del:true`) and carry `u` (updated) so two devices can merge. `gone` is a tombstone map
for notes deleted forever. `normalize()` runs over every copy that comes in or goes out.

**Filing.** `classify(text)` walks live rules top to bottom, first match wins
(`starts` / `contains` / `link` / `checklist`), and `fileByRule()` writes the type, the
label and the pin. No match leaves the note Unsorted. A note filed by hand (`typeBy:'hand'`)
is never overridden. `isChecklist()` is the two-tier list test: at least two item lines, and
either 90% of lines are items with a median length under 220, or 60% under 80.

**Screens.** One page, sheets on top: new note, note, menu (press and hold), rules, rule,
type, label, settings, suggestions, originals, original. `show()/closeSheets()` drive them
and push history entries so the phone's back button closes a sheet.

**Storage and sync.** `STORE` is localStorage → IndexedDB → memory. Local is the truth;
Firebase holds one encrypted blob at `notes/main`. A passphrase (PBKDF2 310k → AES-GCM)
must be set before anything syncs. `mergeStates()` merges per item by `updated`/`u` with a
deterministic tie-break; `sig()` stops push/pull ping-pong.

**Originals.** The Keep import freezes every imported note into `originals`. `checkLost()`
is the nothing-lost check: every line of every original must still live in some note, word
for word or at 85% of its words for long lines. `skip` lines and `ok` originals are excused.

**Working with Claude.** `shareDoc()` writes a readable copy of the notes to the private
GitHub repo; `propsCheck()` reads proposals back; `applyProp()` applies one after a Yes.
Kinds: file, edit, combine, split, trash, rule, type, label.

**Activity log.** `log(kind,detail)` into `actlog`, packed and kept in its own storage slot,
shipped to the private repo on leaving the app or from the one Send to Claude button. The
whole App notes note rides along with it.

## Decisions log
(newest last)

### 30 Nov — Phase 2 and the first fixes
- Added `checks/sweep.js`: 34 checks over counts, sorting, search, trash, rules, types,
  labels, offline, the installable bits and the layout at 320/384/430 px.
- **Fix 1.** The page behind an open sheet could still scroll. `body.sheet-open` now locks it,
  so a flick inside a sheet moves the sheet, not the list underneath.
- **Fix 2.** `fitViewport()` wrote `--vvh` and `--kb` on every tiny viewport change, so a sheet
  resized while the browser's own bar slid away. It now ignores changes under 4px.
- **Fix 3.** Two controls were too small for a thumb: the order button (27px) and the
  "Re-run rules" link (20px). Both are over 32px now.
- Checked and **not** a bug: a note added with no connection still files itself by rule and
  survives a reload offline (the service worker serves the page, the data comes from storage).
- Open question, not reproducible in the app: in one long test run Playwright refused to click
  `#rule-del` ("not stable", then "not visible") while the app itself showed the button
  normally, in the right place, at the right size. Clicking it through the page works. Watched
  for it in every later run and it has not come back.

### 30 Nov — Phase 2 part two, Phase 4, and the big feature
- Added `checks/edges.js` (25 checks): Hebrew, emoji, an 8,000-character note, whitespace-only
  input, tick boxes surviving a reload, links, names that clash only by case, a type deleted
  while in use, 120 notes at once, and the All count with archived and trashed mixed in.
  Everything passed; no bugs there.
- Phase 4: a scan for functions, consts and ids that are never used again came back empty —
  nothing dead to remove. The file is one page of markup, one of CSS and one of script, and
  the duplication I could find was the kind that would cost clarity to merge. Left alone.
- **Feature: rules that change a note, with both versions shown.** A rule can now drop the
  opening words it matched, make the lines tick boxes, and tidy spacing and the first letter.
  The note keeps what was actually written; the open note has a **Changed** line with each
  change listed separately (Kept / Undone), plus **Keep it** and **Back to what I wrote**.
  Every keep or undo is counted on the device so the app can later report which rewrites he
  actually keeps. `checks/rewrite.js`, 32 checks.
- **Decision.** Every rewrite is off by default, on existing rules and new ones. He asked to
  see samples before rules start changing his words, so nothing changes until he ticks a box.

### 30 Nov — dark mode
- The app had one palette. It is a phone app used in bed, so it now follows the phone's own
  light/dark setting: one media block swapping the CSS variables, `--on-ink` for text on dark
  blocks, darker diff and status colours, and the status bar colour following the page.
- Checked both palettes by screenshot and by measuring text-against-background contrast on
  every element of the list, the open note and the settings sheet. Nothing came out low.
- **Decision.** No switch in settings. Following the phone is what people expect, and a switch
  is one more thing to maintain. Easy to add later if he wants one.

### 30 Nov — small additions of my own
- **Copy** and **Share** in the press-and-hold menu. Share is hidden where the phone cannot
  share, falls back to copying if it fails, and stays silent when he backs out of the share
  sheet. (`checks/extras.js`)
- **Back to the top**, bottom left, once the list is well scrolled. With 102 notes the way
  back was a long flick.

### 30 Nov — reviewing changes in a batch
- A **Changed** tab, beside To decide, holding every note a rule changed that he has not yet
  kept or put back. He asked for "a group to look over to get the vibe"; this is that group,
  made out of his own notes rather than samples.
- The rule editor now says, beside each change, what he actually does with it: "you usually
  undo this", "you usually keep this", or the counts while they are close. That is the whole
  of the learning loop — it reports, he decides, nothing moves on its own.
- `checks/stress.js` (12 checks): two devices editing one note, a delete racing an edit, a
  suggestion for a note that has since changed, restoring the same backup twice, and a type
  deleted on one device while the other is using it. All clean.

### 30 Nov — the suggestion screen, read again
- Looked at it with six kinds of suggestion on screen at phone size. It reads as plain
  sentences now, so only two things needed changing:
  tick boxes in a preview showed as `- [ ]` markup and now show as ☐ and ☑, and a type that
  does not exist yet said "new" beside it, which now reads "a new type".

### 30 Nov — looping: privacy, reach, and hardening what I built
- Scanned the whole repo for anything secret. Clean: the only keys in it are the public
  Firebase one (by design) and obviously fake ones in the tests. The activity log still keeps
  at most the first 40–60 characters of a note, as before.
- `checks/a11y.js` (13 checks): every control on every screen has a name, tabbing works and
  shows where it is, all eleven sheets are proper dialogs that Escape closes, nothing spills
  off the side at 22px text, and the page respects "reduce motion". All passed, no changes
  needed.
- Hardened the rewrite work after re-reading it:
  - editing a changed note by hand now settles it — the words are his, and the panel stops
    offering to undo a rule's work on top of his own edit;
  - the exact opening words that were cut are remembered on the note, so undoing and redoing
    that change still works if the rule is later edited or deleted.

### 30 Nov — looping: speed, first run, and the list rule
- `checks/perf.js`: at 1,000 notes drawing takes 84ms, searching 9ms, reordering 181ms and
  saving 6ms on this machine. His list is 102 notes. Nothing to fix.
- `checks/firstrun.js`: what someone sees the first time — empty screens that explain
  themselves, six types and the rules ready, and settings saying plainly that sync is waiting
  on a passphrase.
- `checks/listrule.js`: the list rule against nine shapes taken from his real notes, including
  the two that it once got wrong. The two-tier rule from Build 12 holds: the Passport
  checklist and Under the Bed are lists, the Abba reflection with two numbered points and the
  Time and Bandwidth reflection with bullet summaries are not. Now locked in as a test.

### 30 Nov — the Changed pile in one go
- **Keep them all** and **Put them all back** at the top of the Changed tab, each with a
  single Undo that restores every note it touched. Opening ten notes one at a time to agree
  with all of them is not a review, it is a chore.

### 1 Dec — reading things back
- **Export notes as text.** The backup file is JSON for the app; this writes the notes out to
  read: grouped by type with counts, each note with its date, state and labels, Hebrew and
  tick boxes untouched. For printing, sending on, or just looking at the whole pile.
- **Show the history.** The activity log, readable in the app, newest first, with a search
  box and Copy. Until now the only way to see it was to export a text file or ask me.
  (`checks/readout.js`, 18 checks.)

### 1 Dec — the passphrase, from every angle
- `checks/secure.js` (19 checks): what the app says before one is set, setting one, what
  actually goes online (an encrypted blob with none of his words and no passphrase in it),
  a second device with the wrong passphrase getting nothing and saying so, the same device
  with the right one unlocking, and a device that has lost the key asking again.
- One thing worth knowing, found while writing it: the key is kept in two places on the
  phone, local storage and the browser's own database. Clearing one does not lose it, which
  is why a reload after a browser tidy-up usually still works. Nothing to fix; it is the
  storage shim doing its job.

### 1 Dec — filing without opening anything
- **File as…** in the press-and-hold menu. It opens the list of types inside the menu;
  one tap files the note by hand and closes, with an Undo in the toast. He has spent days
  filing a hundred notes one at a time through the note screen — this is the short way.

### 1 Dec — what each rule is actually doing
- Every rule on the rules screen now says how many notes it has caught, or "nothing yet".
  He is writing rules by hand against a hundred real notes; a rule that never fires should
  be obvious at a glance rather than something to work out.

### 1 Dec — rules the app offers
- The last item from his own list that was still missing: **rules suggested by how he files
  by hand**. The rules screen now reads his own filing and offers the pattern back — three
  or more notes starting with the same word, all filed as the same type, no stop words, no
  rule already covering it. **Make that a rule** writes one plain starts-with rule with no
  rewriting attached and an Undo; **Not that one** is remembered on the device and never
  asked again.
- **Decision.** It offers and nothing else: it never files a note, never edits a rule, never
  acts on a pattern he has not said yes to. That is the line he drew — an app that learns him
  without needing to keep learning him — and it is why the offer is computed fresh from his
  notes each time rather than kept as a growing model of him.
- `checks/ideas.js` (18 checks), including that it waits for three, ignores stop words,
  skips rules he already has, and that saying no sticks.

### 1 Dec — dictation that waits while he thinks
- Dictation stopped after four seconds of quiet. His longest notes are spoken reflections
  with thinking in the middle of them, so Settings → Dictation now has **Keep listening
  until I tap the microphone**. Off by default, because stopping on its own is the right
  behaviour for a quick note; on, it will wait as long as he likes.
- `checks/voice.js` (20 checks): hearing a phrase, the half-heard line showing as it goes,
  two phrases joining, the pause ending it, the new preference keeping it alive through
  thirty seconds of silence, and the plain-words messages when the microphone is blocked or
  there is no connection.

### 1 Dec — saying why something is waiting
- A note on the To decide pile could carry a reason, but nothing ever showed it. The card now
  shows it shortened, and the open note shows it in full above the text. Filing the note
  clears it, as before.

### 1 Dec — re-running the rules does the same thing as saving
- A gap: turning on a rewrite only affected notes saved afterwards. "Run rules on Unsorted
  notes" and "Re-run rules" on a single note now make the same changes a new note would get,
  recorded the same way so every one can be undone. The message says how many were changed
  and offers to show them.

### 1 Dec — the whole suite, again
- 29 test files, **781 checks, nothing failing**, plus the static pass over the page itself.
  SUMMARY.md brought up to date for Build 41.

### 1 Dec — a look at the screens, and one thing it caught
- Screenshotted the list, the Changed panel and settings in both palettes at phone size.
  Everything reads well, and one real fault showed up: a note that is not a list but has a
  tick box in it (exactly what the "make the lines tick boxes" change produces on a short
  note) showed the raw `- [ ]` characters on the card. Any note with tick boxes now draws
  them properly, and they can be ticked from the card like any other.

### 1 Dec — a finished draft is just a note
- Finishing a draft filed it by rule but skipped the rewriting, so the same words saved
  straight away and saved through a draft came out differently. They now go through exactly
  the same path.

### 1 Dec — end of the second night
- 29 files, **786 checks, nothing failing**. Branch `overnight` pushed at Build 43;
  `main` untouched at Build 27, so the live app is exactly as he left it.
