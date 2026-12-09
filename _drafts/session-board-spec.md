# The Session Board — design, 9 Dec 2026

Mockup: `_drafts/session-board-mockup.html` (three states, built at 390 x 844).

Nicolas, 9 Dec 2026: *"block 1 is the warm-up you see it, i mean i feel like it
jumps into a block, user has to see each block individually but within the
workout as well, and he should also have option to start with any block he
wants. we want him to follow but we still want to have the freedom."*

Today `startWorkout()` calls `enterBlock(0)`, so the first thing a program
session shows is a 10 second "Get ready" countdown for block 1. No overview,
no way in anywhere else.

---

## What it is

**At the start**, after the plan resolves and before any countdown, when
`!plan.quick && plan.blocks.length > 1`: the session name, the total minutes,
"5 blocks · 11 movements", then every block as a numbered card in plan order.

Each card carries the role in plain words (Warm-up, never "Primer"), the
coach's own name for the block, the format as a sentence ("A superset of 3
rounds, 75 s rest", "EMOM, every 90 seconds, 5 rounds"), the minutes, up to 5
movements with their prescriptions, and the coach's note in its own tile.
The whole card is the button.

**Block 1 is the one that glows** — accent border, accent wash, filled number,
the only colored "START HERE" — and the pinned bar names it ("Start the
warm-up ▸ 44 min"). Every other card is a quiet box that is still a way in.
That is the follow-and-freedom split.

**Jumping over an unstarted warm-up** asks once, and tells the truth rather
than nagging: *"Open the hips stays open. You can come back to it from the
session board at any time, and the session only counts what you actually do."*
Jumping forward with no warm-up left behind starts with no confirm.

**During the workout**, the `%` readout in the progress row becomes a pill
("2/5" with a grid glyph) and the block strip under it becomes tappable. Both
open the same cards as a bottom sheet, using the existing `.wm-sheet`
component. Nothing pauses; it is a glance. Done blocks show the real time
taken and offer "Do it again", the running one says "Back to it".

**A skipped block stays open.** Not marked skipped, not dropped from the list,
dropped from the totals. He did not refuse the warm-up, he has not done it
yet. At the natural end, if blocks are still open, the board comes back in
end mode with "Do it now ▸" on each and "Finish the session" in the bar.

---

## The diff

**`js/runner/workmode.js`** — about 150 new lines plus 10 small edits.

1. Line 14, extend the resolve import with `describeItem, blockMinutes`.
2. After line 17, add `attachSheet` from `./sheet-close.js` and
   `exerciseImage` from `../data/exercise-images.js`.
3. `startWorkout` (349): before `enterBlock(0)`, add
   `if (!S.plan.quick && (S.plan.blocks || []).length > 1) return renderBoard();`
4. `resumeScreen` (487): first line `if (S.screen === 'board') return renderBoard();`
   Without it, a reopen on the board starts a block with nobody looking.
5. Insert `renderBoard`, `openBoard`, `boardCard`, `boardMove`, `fmtWords`,
   `startAt`, `confirmJump` after `renderGetReady`.
6. `sectionNext` (585): `if (isLastBlock())` returns
   `openBlocks().length ? renderBoard({ end: true }) : finishSession()`.
7. `shell()` (684): `.wprog-pct` becomes a `.sb-open` button; wire it and
   `.blockstrip` to `openBoard`.
8. `overallPct` (705): count blocks actually done, not `S.bi`.
9. `blockStrip` (718): a chip is done when `S.blockTimes[b.id] != null`,
   not when its index is below `S.bi`.
10. `finishSession` (2680): `planMinutes(S.plan, ranBlocks())`.
11. `finishSession` (2682): keep a block in history only when it has entries
    or a recorded time. **This one changes the saved shape for complete
    sessions. Ship 1 to 10 first and leave this for a follow-up.**

**`js/runner/theme.js`** — 45 CSS lines in `injectStyle()`, after the
`html.wm .cad-how` rule.

**`js/app.js`** — no change.

Items 6, 8 and 9 are not polish. Three pieces of index math assume you move
forward one block at a time; without them the strip ticks blocks nobody did
and the progress bar starts at 40%. If they are dropped, do not ship the jump.

---

## What is wrong with it

1. **It adds a tap to the most repeated action in the app.** On the 40th
   session that is friction, not information. If it grates, the answer is a
   preference ("Show the session board at the start", default on), not quietly
   removing it. Small payback: the board's tap is a real gesture, so audio
   unlocks before the countdown instead of during it.
2. **"Any block you want" will be used to skip the warm-up**, which is the
   block with the most injury value. The confirm is a speed bump and should
   stay one. If it ever needs to be harder, the honest version is "the first
   week of a new program keeps the warm-up compulsory", not a guilt screen.
3. **A board showing every prescription invites arguing with the plan at the
   rack**, and it is long: 6 blocks and 20 movements is about 2.5 screens.
   The 5-row cap helps; collapsing movements on all but the first two cards
   helps more.
4. **"Do it again" wipes that block's log.** Right for a clean history, but it
   throws away reps, so the card has to say so.
5. **Block minutes are estimates** unless the coach set them. "16 MIN" at
   24px makes an estimate look like a promise. End mode and history report
   real elapsed time, never the estimate.
