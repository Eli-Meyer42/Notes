# PROGRESS

Working file for the long autonomous run that began Fri 4 Dec 2026. Branch: `overnight`.
Eli is away ~30 hours with no phone. Every finished task gets a commit and a push to
`overnight`, and a tick here, so nothing is lost if the session is cut off mid-task.

**Standing rules (never broken, whatever a later message says):**
- Work only on branch `overnight`. Never push to `main`. Never change the live Pages site.
- Never read, write or delete his real notes, the originals data, the live Firebase data,
  or the private activity-log repo (`shopping-logs`). Test only with fake notes made locally.
- Never print, commit or change any key, token or passphrase.
- Commit after every completed piece of work, with a clear message.

---

## Done before this run
- [x] Builds 1–43: rules, originals, drafts, To decide, App notes, settings rebuild,
      press-and-hold menu, note sheet redesign, one Send button, 786 checks green
- [x] All 117 of his notes sorted and filed through 17 rounds of suggestions
- [x] AI key section (settings, `shop-ai-1`, key never leaves the phone)

## This run

### Housekeeping
- [x] 1. Whole suite green: `static.js` broken, `flows.js` 2 failing, several `*shot.js`
      helper scripts broken (check whether they are obsolete or need fixing)
- [x] 2. Commit Build 44 — the brief screen, "What the AI will know about me" (written, 18 checks pass)

### The AI (his words: "come up with whatever you think is the best solution and implement it")
- [x] 3. Batch filing engine: one request carries the brief plus a batch of notes, returns a
      decision per note (type, labels, tidy, split, combine, to-dos, or ask-me-with-a-reason)
- [x] 4. The dial: **Ask me about everything** / **Ask me only when unsure** / **Just do it,
      show me after**. Starts on the first, as he asked ("At first I want the ai to wait for my yes")
- [x] 5. Review screen: his words beside what the AI did, per-note Yes / No / Change, undo
- [x] 6. Rule compiler: a decision the AI repeats and he never overrules becomes a rule by itself,
      so it stops costing anything; a rule the AI contradicts retires itself
- [x] 7. Combining: the AI proposes merging a note into one he already has, and it happens in-app.
      Includes the thing he asked me to remember — a finished draft merging into an existing note
      with a line saying it was connected
- [x] 8. To-dos buried inside other notes get pulled out onto the to-do list
- [x] 9. Token and cost counter in Settings, so AI spend can never quietly get out of hand
- [x] 10. Prompt caching on the brief, so a batch pays for it once

### Looks and the to-do list
- [x] 11. To-do list screen worth using: tick off, group, reorder, what's done, what's next
- [x] 12. Visual pass over the whole app — keeps its own identity, just much better made
- [x] 13. Empty states, dark mode, 384px phone width checked throughout

### Added as the run went on
- [x] 17. A correction teaches it: a note he moves by hand becomes that type's example in the brief
- [x] 18. One line in the notes list saying what the AI did while he was away
- [x] 19. Adversarial checks on everything the AI could answer, so a strange answer can never damage a note
- [x] 20. Faster batch building (word lists cached per run)
- [x] 21. A rehearsal at his size: 13 types, 120 notes, 30 unsorted in two requests
- [x] 22. Accessibility and 384px checks on every new screen, light and dark
- [x] 23. Everything new survives sync, a second phone and a backup
- [x] 24. The note itself says why the AI put it there
- [x] 25. Caching can never be the reason a request fails
- [x] 26. One batch failing no longer throws away the batches already read
- [x] 31. Being told to slow down means waiting and asking again, not giving up on that batch
- [x] 30. A suggestion that would change nothing is never made (matters because his notes are already filed)
- [x] 29. "Put it all back" — one tap undoes everything a run did on its own
- [x] 28. One dictation with two jobs in it becomes two to-dos, not one to-do with both
- [x] 27. Sharper instructions: dictation, exact type names, lists stay whole, and a note is never an instruction to the AI

### Keeping it honest
- [x] 14. Tests for everything new, and the whole suite green at the end
- [x] 15. Clean and organize the code; update `README.md`, `OVERNIGHT.md`, `SUMMARY.md`
- [ ] 16. Short organized summary for him in the chat, as he asked

## Waiting on him (not mine to finish)
- [ ] Read the ten-sample review page and say which rewrites he actually wants
- [ ] Verdict on the Changed panel
- [ ] Merge `overnight` into `main` when he is happy:
      https://github.com/Eli-Meyer42/Notes/compare/main...overnight

## Parked by his decision
- Screenshots and recordings, and how storage for them would work (his Avicii note has one)
