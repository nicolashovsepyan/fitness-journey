# TESTS — Fitness Journey 2.0

QA test plans and results. Newest section at the top.

---

## 2026-12-07 · commit bf5215e "Day 1 is full body with a tri-set, both mobility days end with core"

Tester: QA agent. Environment: dev server `http://localhost:8817`, Chromium browser pane,
desktop (1024x768 / 800x600) and phone (375x812). Service worker off (`?nosw=1`).
User under test: `partner` (Partner). Coach console client: `ozzy`.

**Verdict: PASS on everything the commit set out to do. No blockers. 2 major and 12 minor
bugs found, all of them outside the four changed behaviours (see the bug list).**

### Environment note, read this first

The browser's HTTP cache served a **pre-commit copy of `js/runner/workmode.js`** on the
first pass, and the finish screen reported `45 min plan` because of it. There is no service
worker and no Cache Storage entry involved (`navigator.serviceWorker.getRegistrations()` → 0,
`caches.keys()` → []); it was the plain disk cache against an unversioned URL. After a
`fetch(url, {cache:'reload'})` sweep of every app file the correct build loaded and the number
was right. Worth knowing: a returning browser can run a stale module even with the SW disabled.

### Test plan

| # | Area | What was checked |
|---|---|---|
| 1 | Partner's week | 4 slots, ids, names, kinds, order, both schedules |
| 2 | Day 1 tri-set (block C) | 3 rounds live, item order, no-rest copy, round rest, log screen, saved record |
| 3 | Day 1 pairs A, B, D | superset renderer still correct for 2-item blocks |
| 4 | Day 1 finisher | single-item circuit, 3 rounds, 20 s round rest |
| 5 | Day 2 circuit | week-1 trim and week-5 full rounds, core finisher |
| 6 | Mobility days | Core block present, 2 rounds, 30 s holds, 30 s round rest, Do it / Skip |
| 7 | Home counters | Lifts x/2, Mobility x/2, week streak on lifts only |
| 8 | Finish screen minutes | fixed plans 40 / 35 / 10 / 15 |
| 9 | Finish screen regression | non-fixed plan still shows its own duration; Quick Timer unchanged |
| 10 | Coach console | `?client=ozzy`, unknown client, picker optgroups, history line, template day counts |
| 11 | Phone viewport | home, day, runner, coach picker at 375x812 |
| 12 | Data safety | reload mid-workout, saved session record, history screen |
| 13 | Console / network | errors on every page |

### Results

**1. The week — PASS.** `BEGINNER_PROGRAM.week` is Mon `b_upper_1` "Day 1 · Full Body" (strength),
Tue `b_mob_hips` "Mobility - Hips, Back + Core", Sat `b_full_3` "Day 2 · Circuit" (strength),
Sun `b_mob_upper` "Mobility - Shoulders + Core". Home screen lists all four, in order, with the
right tags. Settings offers both schedules, `Mon · Tue · Sat · Sun` and `Mon · Tue · Thu · Sat`,
4 days each.

**2. Day 1 block C, the tri-set — PASS.** Walked all 3 rounds live and independently of the
builder's own walkthrough. Round 1: C1 Assisted Dip → "NO REST. GO STRAIGHT INTO DB ROMANIAN
DEADLIFT" → C2 DB Romanian Deadlift → "NO REST. GO STRAIGHT INTO LATERAL RAISE" → C3 Lateral
Raise → "THEN REST 75 SEC" → button becomes "Round done ✓" → rest card reads "ROUND 1 OF 3
DONE · REST" and lists all three with their reps → "Round 2 ▸" returns to C1. Same for rounds 2
and 3. `−20s` / `+20s` on the rest timer both work. The end-of-block log screen shows 3
movements × 3 rounds (9 inputs), a weight typed on C1 round 3 (60 lb) landed on the right row.
Saved record: block `b4` carries 3 entries, each with 3 sets, `{"value":8,"weight":60}` on the
right set. The index-based renderer handles 3 items with no special casing.

**3. Blocks A, B, D — PASS.** Pairs render A1/A2, B1/B2, D1/D2 with one "NO REST ↓" between
them, 3 rounds each, 75 s rest, 2-row log screen. No regression from the tri-set.

**4. Finisher · Kettlebell Swings — PASS.** Single item, 3 rounds, "Round done ✓" / "Skip",
20 s round rest that auto-advances, 3-round log screen, then the finish flow.

**5. Day 2 · Circuit — PASS.** Week 1 trims the main circuit to 2 rounds (`introTrimmed`),
week 5 runs the full 4. Core finisher is 5 holds × 3 rounds, 45 s round rest.

**6. Mobility days — PASS.** Both end with a "Core" block: hips day = dead bug + side plank
L/R, shoulders day = plank + bird dog + leg raises. 2 rounds, 30 s holds, 30 s round rest,
`optional` so the day screen offers Do it / Skip, default on.

**7. Home counters — PASS.** `Lifts 0 / 2` and `Mobility 0 / 2` on an empty week; after four
sessions `2 / 2` and `2 / 2`. `weekCounts()` on lifts only: with 2 lifts and 0 mobility logged
the week streak still reads 1.

**8. Finish screen, fixed plans — PASS.** Ran each to the finish screen on the correct build:

| Session | Expected | Actual |
|---|---|---|
| Day 1 · Full Body | 40 | `Day 1 · Full Body · 0:12 · 40 min plan` |
| Day 2 · Circuit (wk 5) | 35 | `Day 2 · Circuit · 1:40 · 35 min plan` |
| Mobility - Hips, Back + Core | 10 | `… · 0:41 · 10 min plan` |
| Mobility - Shoulders + Core | 15 | `… · 0:39 · 15 min plan` |

**9. Non-fixed regression — PASS.** Ran a resolved pro session (`quads_knees`, `fixed:false`,
`duration:60`, blocks summing to 46 → would round to 45 if the fixed branch leaked). Finish
screen reads `Quads & Knees · 0:58 · 60 min plan`. Quick Timer (`index.html?quick`) finish
screen reads `Stopwatch · 0:10` with no plan line, exactly as before.

**10. Coach console — PASS.** `?client=ozzy` opens Ozzy's console; `?client=zzz-does-not-exist`
shows "No client yet / Nobody to build for yet". With 5 seeded `fj.v1.savedPrograms` records
the picker groups correctly:

- optgroup **"Ozzy"** — `● Ozzy Block 3 · 4 days · 01-Dec-26, edited 05-Dec-26`, then Block 2,
  then `Ozzy Block 1 (legacy)` which has **no `forId`** and matched on `bornFor` alone. Name
  fallback works.
- optgroup **"Other clients"** — Partner Comeback (`· built for Partner`), Orphan Program.
- optgroup **"Templates"** — 10 entries, `Come Back Strong · 4 days · written for Partner`.

History line: `Ozzy's programs · 3` / `now Ozzy Block 3 · 4 days · 01-Dec-26, edited 05-Dec-26`
/ `  was Ozzy Block 2 …` / `  was Ozzy Block 1 (legacy) …`. Loading Come Back Strong into the
builder gives 4 days with the new week (Mon Day 1 Full Body, Tue + Sun mobility, Sat Day 2) and
the tri-set and glute bridge in place.

Not covered: the `confirm()` on "Give it to Ozzy" ("Release Come Back Strong to Ozzy?") — the
browser pane suppresses native dialogs and answered Cancel, so the release itself was not
exercised. Needs a manual pass.

**11. Phone viewport (375x812) — PASS for the app, see bug 13 for the coach console.** Home
screen, day screen (tri-set rows and the "NO REST ↓" joins read cleanly, last-time hints
`↩ 60 lb × 8` fit), and the runner (round pips, big number, weight field, block rail scrolls)
are all fine at phone width.

**12. Data safety — PASS.** Reloaded mid-workout at block C round 2: the runner came back on the
same block, same round, elapsed clock carried, and round 1's three captured entries intact. No
duplicate or lost sets anywhere. History "By exercise" lists all tri-set movements with the
right last values.

---

### Bugs

**Blockers: none.**

#### MAJOR

**M1 · Beginner Settings shows "undefined" for every user.**
Steps: beginner home → ⚙ → "Who's training". Both buttons read `undefined`.
Expected: the person's name. Actual: `undefined`.
Cause: `js/screens/b-home.js:186` reads `u.name`, but `USERS` (js/users.js:158) hands back raw
records whose field is `displayName` — only `activeUser()` maps it to `name`.
Not from this commit. Switching user reloads the whole app, so an unlabelled button is a real
mis-tap risk.

**M2 · "My week" and the coach report still count all four days as "Gym".**
Steps: beginner home → 📊 → the streak card, and Preview → the report body.
Expected: the same Lifts / Mobility split the home screen now shows.
Actual: `Gym 2 / 4`, and in the report `- Gym sessions: **2 / 4**`.
Cause: `js/screens/b-summary.js:31` uses `workoutsDone()` and line 59 renders
`Gym · done / PROGRAM.week.length`. `js/beginner.js` was updated with `strengthDone` /
`mobilityDone` and its own comment says calling all four "gym" mislabels the mobility days —
b-home.js was changed, b-summary.js was not. A perfect lifting week reads as a 50% failure in
the report Partner sends his coach.

#### MINOR

**m3 · "Your three workouts" above four workouts.** `js/screens/b-home.js:122`. The intro
callout on the same screen also still says "Turning up three times is the whole job right now"
(line 57).

**m4 · Day screen intro callout is wrong for the new shape.** `js/screens/b-day.js`:
"Do the warm-up, the two main pairs, and the finisher. The extra pairs are here whenever you
feel good". Day 1 now has three anchored pairs (A, B, C) plus one extra (D), and the two
mobility days have no warm-up and no pairs at all — the line shows on them anyway.

**m5 · Day screen and finish screen disagree by a minute.** Day screen prints the raw
`blockMinutes` sum ("About 11 min", "About 13 min"), the finish screen rounds to the nearest 5
("10 min plan", "15 min plan"). Same session, two numbers.

**m6 · The history screen and the saved record still say 45.** The finish-screen fix did not
reach `js/screens/history.js:121`, which prints `s.duration`, and the session record itself is
written with `duration: 45` for a fixed plan. So a mobility day is filed in history as a
"45 min plan".

**m7 · Coach console calls the tri-set a circuit.** The block chip reads
`circuit · 3 rounds` for `C · Dip + RDL + Lateral Raise` while A, B and D read
`superset · 3 rounds`. `coach.html` ~line 5035: `big === 2 ? 'superset' : 'circuit'`, with a
comment saying three or more is a circuit on purpose. The stored type in
`spine/programs/beginner_return.json` is still `"Superset"`, so nothing is delivered wrong —
but the coach is shown a different word from the one the client's app uses.

**m8 · Coach console week minutes disagree with the app.** Coach shows Day 2 · Circuit 40 min
(app 35), both mobility days 16 min (app 10 and 15), total "112 min a week" where the app's
blocks sum to 100. Two estimators, two answers.

**m9 · Two voice clips 404 on every page load, and the rejection is unhandled.**
`audio/voices/kevin/c-workout-complete-strong-work.mp3` and
`audio/voices/kevin/c-most-efficient-session-yet-great-work.mp3` both return 404, and the
decoder then throws `Uncaught (in promise) EncodingError: Unable to decode audio data` into the
console. Files on disk are named `s-workout-complete.mp3` and `s-most-efficient-session-yet.mp3`.
Both lines belong to the finish screen, so the finish screen says nothing out loud.

**m10 · Runner header doubles the role.** "Finisher · Finisher · Kettlebell Swings" and
"Finisher · Core" — the role is prefixed to a block name that already carries it.

**m11 · A skipped hold still logs its full target and can score a PR.** Tapping Skip through
the Core circuit still produced `NEW PRS · Leg Raises · 30 SEC` and `Plank Hold · 30 SEC`.

**m12 · Block log screen after skipped rounds.** Rows read "Round" with no number, and the two
side planks both read "Side Plank" with no L / R, though the runner screen distinguishes them.

**m13 · Coach console overflows horizontally on a phone.** At 375 px the document is 399 px
wide; "Give it to Ozzy" is clipped (`right: 381`), the "NOT SAVED YET" chip is cut, and the new
history line runs off the edge. The overflow comes from the page shell (`main` / `.panel` at
384 px), not from the new markup, so it is pre-existing — and the coach console is a desktop
tool. Logged because the phone pass was asked for.

**m14 · "~2 min · 1 rounds"** on a single-round block (day screen).

### Cleanup done

`fj.run.partner` removed, `fj.v1.savedPrograms` removed, `fj.quickTimer` and `fj.v1.ozzy.coach`
(both created by this test run) removed, and `fj.v1.partner` restored to its exact pre-test
value, including an empty `sessions` array. Verified: home screen back to
`Lifts 0 / 2 · Mobility 0 / 2`, week streak 0.
