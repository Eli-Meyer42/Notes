# While you were away

Everything is on the branch **overnight**. The live app has not changed: it is still
Build 27 until you say otherwise. Nothing of yours was touched — no real notes, no originals,
no Firebase data, no log repo. Every test ran against made-up notes on this machine.

The branch ends at **Build 43**, after two nights.

## 1. What was fixed

- **Archiving a note needed a refresh.** You found this one. The list only redrew when the
  note screen closed, and the press-and-hold menu never closed it. Archive, delete and their
  undos now repaint the list on the spot. *(That fix is already live, in Build 27.)*
- **The page behind an open sheet could scroll.** A flick meant to scroll a sheet moved the
  list underneath instead. The page is locked while a sheet is open.
- **Sheets jittered while scrolling.** The app rewrote two layout values on every tiny
  viewport change — including the browser's own bar sliding away — which resized an open
  sheet under your finger. It now ignores changes under four pixels.
- **Two controls were too small to tap.** The order button and the "Re-run rules" link were
  27 and 20 pixels tall. Both are over 32 now.
- **Tick boxes showed as raw characters** on a note that was not a list — which is exactly
  what the new "make the lines tick boxes" change produces on a short note. Any note with
  tick boxes now draws them properly, and they can be ticked straight from the card.
- **A finished draft skipped the rules' rewriting**, so the same words saved straight away
  and saved through a draft came out differently. They go through the same path now.
- **Markup showed through in suggestions.** A tick box in a suggested change read `- [ ]`.
  It shows as ☐ and ☑ now. A type that does not exist yet said "new"; it says "a new type".

One more thing I hardened rather than fixed: if you edit a changed note by hand, it now
stops offering to undo the rule's work on top of your own words, and the exact opening words
a rule cut are remembered on the note, so undo and redo still work if you later change or
delete that rule.

I hunted for more and did not find any. Things I specifically checked and found already
sound: notes written with no connection, reloading with no connection, Hebrew and emoji,
an 8,000-character note, a note of nothing but spaces, tick boxes surviving a reload, links,
names that clash only by capitals, a type deleted while notes are using it, 120 notes at
once, two devices editing the same note, a delete racing an edit, a suggestion for a note
that has since changed, and restoring the same backup twice. Also: it is as quick at 1,000 notes as at 100; every
control on every screen has a name for a screen reader; the keyboard can get everywhere;
nothing spills off the side at 22px text; and the list rule still gets your real notes right,
including the two it once got wrong.

## 2. What was cleaned up

Honestly: nothing needed removing. I scanned for functions, values and page elements that
are never used again and the list came back empty. The duplication that is left is the kind
where merging it would make the code harder to follow, not easier, so I left it alone.

What I did add is a safety net: **29 test files, 786 checks**, now living with the app
in `checks/`. They stand in for Firebase, the fonts, the microphone and GitHub, so a test can
never reach anything real. All of them pass.

## 3. What was added

- **Rules can change a note, not only file it.** Three options per rule, each separate:
  drop the opening words it matched, make the lines tick boxes, tidy the spacing and the
  first letter. **Every one of them is off** until you tick it.
- **You see both versions.** When a rule changes a note, the note keeps exactly what you
  wrote. The card says *changed*, and opening it gives you a **Changed** line: what you
  wrote, each change listed on its own with a Kept/Undone button, and **Keep it** or
  **Back to what I wrote** at the bottom. That is the "keep some of it" you asked for.
- **A Changed tab**, beside To decide, holding every note still waiting on you — the group
  you wanted to look over in one go, made of your own notes instead of my samples. At the top
  of it, **Keep them all** and **Put them all back**, each with one Undo.
- **The app counts what you actually do** with each kind of change, on the phone only, and
  tells you in the rule editor: "you usually undo this". That is the whole learning loop.
  It reports; you decide; nothing moves on its own.
- **Dark mode**, following your phone. No switch to set.
- **Copy** and **Share** when you press and hold a note.
- **Back to the top**, bottom left, once you are well down the list.

Added on the second night:

- **File as…** in the press-and-hold menu. The types open inside the menu, one tap files the
  note, with an Undo. You can clear a pile without opening a single note.
- **Rules the app offers you.** The rules screen watches how you file by hand and offers the
  pattern back: "3 notes starting with *reflections* you filed as Thought — make that a
  rule?" One tap writes it; "Not that one" is remembered and never asked again. It never
  files anything itself and never writes a rule on its own.
- **Each rule says how many notes it has caught**, or "nothing yet", so a rule that never
  fires is obvious.
- **Export notes as text** — every note written out to read, grouped by type, with dates and
  labels. The backup file is still the one the app restores from; this one is for reading,
  printing or sending on.
- **Show the history** — the activity log, readable inside the app, newest first, with a
  search box and Copy.
- **Dictation can keep listening** until you tap the microphone, instead of stopping after
  four seconds of quiet. Off by default; Settings → Dictation.
- **A note waiting on a decision can say why**, on the card and at the top of the note.
- **Re-running the rules now does the same thing as saving.** Before, turning on a rewrite
  only affected new notes; "Run rules on Unsorted notes" and "Re-run rules" now make the same
  changes, all undoable, and offer to show you them.

## 4. Decisions I made for you

- **Every rewrite is off by default**, on the rules you already have and on new ones. You
  asked to see samples before the app starts changing your words, so nothing changes until
  you tick a box.
- **A change that would do nothing to a note is not recorded**, so the review list never
  offers to undo something that had no effect.
- **No dark-mode switch.** Following the phone is what people expect, and a switch is one
  more thing to keep working. Easy to add if you want one.
- **I kept the tests in the repo.** They are public, like the rest of it, and they contain no
  keys, no tokens and none of your notes.
- **I did not touch the colours, the fonts or the shape of anything you already use.**
- **The rule offers ask and nothing more.** No note is ever filed, and no rule ever written,
  from a pattern you have not said yes to. The offers are worked out fresh from your notes
  each time rather than kept as a growing picture of you — that is the "learns me without
  having to keep learning me" you described.

## 5. Bigger things I did not build

Written up in `PROPOSALS.md`: adding to an existing note by content matching, combining and
splitting notes inside the app, pictures and recordings and where they would live, and a
weekly note. (Two things that were on that list — rules that suggest themselves, and reading
your history back — turned out small enough to build, so they are in section 3 instead.) Each one says why it is not a job for an unattended night.

## 6. What needs you

1. **The ten samples** on the review page from yesterday. Which rewrites you want at all.
2. **Say whether you like the Changed panel.** It is the piece most shaped by taste.
3. **One thing I could not settle.** In one long test run, the automated browser refused to
   tap "Delete rule" — it reported the button as unstable, then invisible, while the app
   showed it in the right place at the right size, and tapping it through the page worked.
   It has not happened since, in any run. If you ever tap Delete rule and nothing happens,
   tell me and I will have a thread to pull.

## 7. Putting it live, if you are happy

On your phone, in the browser:

1. Open **[the branch comparison](https://github.com/Eli-Meyer42/Notes/compare/main...overnight)**.
2. Tap **Create pull request**, then **Create pull request** again on the next screen.
3. Tap **Merge pull request**, then **Confirm merge**.
4. Wait about a minute, then open the **[app](https://eli-meyer42.github.io/Notes/)** and
   check the bottom of settings says **Build 43 · 1 Dec 2026**.

If you would rather have it piece by piece, say so and I will split it into separate changes
you can take one at a time.
