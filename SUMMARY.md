# What happened while you were away

Branch `overnight`, Builds 44 to 61. Nothing touched `main`, the live site, your
real notes or the shared data. 1,070 checks pass.

To see it: **[open the pull request](https://github.com/Eli-Meyer42/Notes/compare/main...overnight)**.
When you merge it, check Settings says **Build 61 · 4 Dec 2026**.

---

## The short version

The AI is in, and it waits for your yes.

Drop a note in. If a rule catches it, nothing has changed — that is still free
and instant. If no rule catches it, it waits about twenty seconds, long enough
for you to keep talking, and then goes to the AI along with anything else that
is unsorted, as **one request**. It comes back with a decision for each note:
where it goes, which labels, whether the wording wants tidying, whether it is
really two notes, whether it belongs inside a note you already have, whether
there is a to-do buried in it — or a plain "I can't tell" with the reason.

Those arrive as suggestions in the same review sheet Claude's suggestions
already land in. One place to say yes. One place to undo.

**You never have to decide where rules end and the AI starts.** When the AI
files three notes of the same shape the same way and you don't overrule it, the
app writes that rule itself and stops paying for that shape. A rule you correct
twice turns itself off. That bookkeeping is the app's business, not yours.

---

## What you'll see

**Settings → AI** now has:

- **Sort the unsorted with AI** — do it all now, by hand.
- **Read new notes on its own** — on by default. Twelve runs an hour at most,
  nothing while offline, nothing without a key, and a bad key switches it off
  rather than retrying.
- **Three settings for how much it decides on its own:**
  1. *Ask me about everything* — where it starts, as you asked.
  2. *Ask me only when it is unsure* — filing and tidying happen by themselves;
     splitting, combining and the trash still ask.
  3. *Just do it, show me after* — everything happens on its own. The line at the
     top of your list then says what it did, with **Put it all back** beside it:
     one tap returns every note that run touched to exactly how it was.
- **What the AI will know about me** — your types, each with a line in your own
  words and up to three of your own notes as examples. Editable. A button shows
  you the exact text that would be sent, and what one batch costs.
- **What the AI has done** — the history, filtered to its work.
- A line saying what is unsorted, how many notes and requests this month, and
  roughly what it has cost.

**The To-do tab is now a list you work through**, not a wall of cards: a box at
the top to add one, a circle to tick, longest-waiting first, pinned at the top,
finished ones folded away with one button to archive them. A to-do made of tick
lines shows those lines under it. A to-do the AI pulled out of another note says
which note it came from. The tab count is what is *left* to do.

**Hold a note → Combine with…** — notes that share words come first, marked
*looks related*. The older note keeps its place, the newer words go on the end,
the other goes to the trash, and Undo puts them back as two. A finished draft
goes in under a line saying it was continued from a draft — the thing you asked
me to remember for when merging came up.

**Open a note the AI filed** and it tells you why, in its words, at the time.

---

## How it learns you

Not by training. By three things you can see and edit:

1. **Your definitions** — what each type means, in your words.
2. **Your own notes as examples** — only ones *you* filed by hand, never its own.
3. **Your corrections** — move a note it filed, or answer one of its questions by
   tapping a type, and that note becomes the example for that type. Newest
   correction first, three kept.

So the brief stays about a page forever. It never grows, and what you corrected
last is exactly what it reads next.

---

## What it costs

About **1,400 tokens** for the page it reads about you, plus the notes. Twenty
notes go in one request, not twenty. The page is marked for caching, so a run of
several batches pays for it once. On Haiku that is **well under a cent per
batch** — your whole 117 notes would be single-digit cents.

Settings shows the running total, and it resets each month. It cannot run away:
twelve automatic runs an hour, and the counter is right there.

---

## What I was careful about

- **Your words are never lost.** Anything it rewrites keeps what you actually
  said on the note, and Undo puts it back.
- **A strange answer cannot damage a note.** 28 checks throw the worst at it:
  empty answers, truncated JSON, 50,000 characters of junk, decisions about
  notes that were never sent, a rewrite that would eat most of a note, a merge
  with a note that does not exist, forty to-dos out of one line, a label
  containing a script tag, a note deleted mid-request. Your words came through
  all of it untouched.
- **A note is never an instruction.** If a note of yours happens to contain
  something that reads like an order, the AI is told plainly that notes are
  things you wrote to yourself.
- **One bad batch doesn't cost the good ones.** Each batch is kept as it comes
  back, and being told to slow down means waiting and asking again, not giving up.
- **It never suggests what is already true.** Your notes are already filed, so if
  it agrees with where one is, you get no card at all.
- **Two jobs in one breath become two to-dos.** "Call the plumber and book the
  car" does not stay as one line with both in it.
- **Everything new survives.** A ticked to-do, the kept original, both reasons,
  your definitions, your examples, a learned rule — all tested across two phones
  and a backup, and none of it readable in the cloud copy.
- **Your key never moves.** Not in the code, not in the synced data, not in the
  log, not in anything sent to GitHub.

---

## Still waiting on you

1. **The ten-sample review page** — which rewrites you actually want.
2. **The Changed panel** — does it work the way you want it to?
3. **Merging `overnight` into `main`** when you're happy with it.

## Parked, by your call

Screenshots and recordings, and how storage for them would work.
