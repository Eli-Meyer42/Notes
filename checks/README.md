# Checks

Playwright tests for the app. They run against a local copy of `index.html`, never against
the live site, the real Firebase project or anyone's notes.

    cd checks && node flows.js        # one file at a time
    node static.js ../index.html      # parses the script, checks every id and data-act

`harness.js` serves the folder, opens a fake phone (384×832 by default), and stands in for
Firebase, Google Fonts, the speech recogniser and the GitHub API, so nothing leaves the machine.

| file | what it covers |
|---|---|
| static.js | the script parses, CSS braces balance, every `$('id')` exists, every `data-act` is handled, no absolute paths |
| flows.js | the main journeys: writing, filing, tabs, editing, archive, trash, settings |
| sweep.js | counts, sorting, search, trash, rules, types, labels, offline, installability, three phone widths |
| sync.js | two devices, merging, tombstones, the passphrase |
| share.js | the copy sent to Claude and the suggestions that come back |
| orig.js | originals, comparison, the nothing-lost check |
| keep.js | the Google Keep import |
| ghsend.js | shipping the activity log |
| ai.js | the AI key: storage, the one request, the plain-words errors |
| set.js / set384.js | the settings sheet, at 384px too |
| menu.js | press and hold |
| notesheet.js | the open note |
| draft.js | drafts |
| decide.js | the To decide pile |
| labels.js | renaming and deleting labels from a suggestion |
| appnote.js | the running App notes note |
| rewrite.js | rules that change a note, and the panel that shows both versions |
| stress.js | two devices at once, races, a stale suggestion, a double restore |
| edges.js | awkward content: other scripts, emoji, huge notes, clashing names |
| extras.js | copy, share, back to the top |
| a11y.js | names on every control, keyboard, dialogs, big text, reduced motion |
| perf.js | how it holds up at 100, 500 and 1,000 notes |
| firstrun.js | what someone sees the very first time |
| voice.js | dictation: hearing, pausing, keeping the microphone open, and what goes wrong |
| ideas.js | the rules the app offers from how he files by hand |
| secure.js | the passphrase: setting it, the wrong one, losing it, and what the cloud actually holds |
| readout.js | writing the notes out to read, and the history inside the app |
| listrule.js | what counts as a list, against the shapes in his real notes |
| aiwork.js | the AI doing the work: one batched request, the brief and caching, his yes, the dial, learned rules, the meter, plain-word errors |
| aiauto.js | reading new notes on its own, and the brakes: batching, rules first, the off switch, twelve an hour, offline, a bad key |
| brief.js | what the AI will know about him: his words, his own notes as examples, swapping one, seeing exactly what would be sent |
| todo.js | the To-do tab as a list: adding, ticking, undo, the count, clearing done, tick lines, pinned first |
| combine.js | combining by hand and by the AI's suggestion, with undo and the draft line |
| aisync.js | that a ticked to-do, a kept original, a reason, a type's definition and a learned rule all survive sync, a second phone and a backup |
| a11ynew.js | the newer screens at 384px, light and dark: nothing off the side, every tick and chip big enough to tap, everything labelled |
| airehearse.js | a rehearsal at his size: thirteen types, a hundred and twenty notes, thirty unsorted going out in two requests |
| ailearn.js | a correction becoming the example it learns from, and the line that says what it did while he was away |
| aisafe.js | what happens when the answer is empty, truncated, prose, enormous, numbered at notes that were never sent, or trying to eat a note |
