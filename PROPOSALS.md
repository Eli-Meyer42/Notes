# Bigger things, written up rather than built

Each of these is too big, too risky, or too much a matter of taste to build while Eli is
asleep. They are written so that one of them can be picked up in a single sitting.

## 1. Add to an existing note by content matching

**What he asked for.** Dictate something and have it land inside the note it belongs to,
rather than as a new note: another drum goal joins the drum goals, another thought about the
Rifts joins the Rifts note.

**The hard part** is not the matching, it is being wrong. A wrong merge buries a thought
inside a note he will not look at again, and that is the one failure his whole originals
system exists to prevent.

**How I would build it.** When a note is saved, score it against every live note: words
shared with the title line, words shared with the body, and whether the new note is short
(a line or two) while the candidate is a list. Over a high bar, do not merge — *offer*: the
toast says "Add this to **Drum goals** instead?" with one tap to accept and nothing happening
if he ignores it. Accepting appends the line and records it the same way a rewrite is
recorded, so the note shows what arrived and when, and can be pulled back out again. The
App notes note already works this way; this is the same idea with a judgement about where.

**Why not tonight.** The scoring needs his real notes to tune, and the failure mode is the
expensive one. It also wants the merging screen below, because once things merge he will want
to split them again.

## 2. Combining and moving notes inside the app

Right now combining happens in chat: I propose, he says yes. In the app there is no way to
pick two notes and join them, or to pull a paragraph out into its own note.

I would do it as a selection mode: press and hold to start selecting, tap to add more, then
**Combine** (choose which note's title survives, the rest follow in the order picked) or
**Split** (open one note with a line between every paragraph and tap where to cut). Both keep
the originals check honest: the lines must all still exist afterwards.

This is the natural home for the draft idea he raised — a finished draft merging into an
existing note, with a line saying where it came from.

## 3. Rules that suggest themselves

Every time he files a note by hand, the app sees a pattern it did not have a rule for. After
three or four notes of the same shape (same words at the front, same type chosen), it could
offer: "You have filed four notes starting with *reflections on* as Journal. Make that a
rule?" One tap to accept, and the rule arrives already written.

This is the part of "an app that learns me" that does not need AI and does not drift: the app
never files by a pattern it noticed, it only ever asks.

## 4. Pictures, recordings and where they live

Parked at his request, and the biggest piece here. A screenshot in a note means storing bytes,
which Firebase's free tier and a JSON blob are both wrong for. The shape I would propose:
pictures stay on the phone in IndexedDB, with a thumbnail in the note and the full image
synced only if he turns that on; recordings keep the audio on the phone and put the
transcription in the note. Worth its own conversation before any code.

## 5. A weekly note

Once a week, a note written by the app: what came in, what is still Unsorted, which rules
caught the most, what is sitting in To decide. Cheap to build, but it is the kind of thing
that is charming once and noise by the fourth week, so it needs him to want it.

## 6. Reading the history back

The activity log already records everything, and the App notes note already rides along with
it. The next step would be a screen that reads his own log back to him — when he writes, how
long his notes are, which types grow — but it is a reporting feature, and he has not asked
for one.
