# TESTS — Fitness Journey 2.0

QA test plans and results. Newest section at the top.

---

## 2026-12-08 · commit bc17ba7 "An apostrophe in a name is not a reason for a button to throw"

Fix round on the defects found on 79d9b9f. Tester: QA agent. Environment: dev server
`http://localhost:8802` (launch.json entry `fj`), built-in browser pane, Chromium,
desktop 1280x900 and phone preset, every load with a fresh `?nosw=` cache-buster.
Service worker registrations: 0. Build on screen: **2026-12-08.2**.
Client under test: `0f3eaf22-…79c8` ("History Test"), program **Five and Soccer**.

**Verdict: FAIL. 1 blocker, 2 major. Does not ship.**

Seven of the ten claimed fixes hold exactly as written. Item 5 (the rest belongs to the
run) is half-done and is worse than not done in one path: the same bug the commit set out
to kill is reproducible in two ordinary drags. And the escaping fix stopped one line short
of the panel that most needs it — the release panel executes script out of a program
document, which is the exact threat model the commit's own comment invokes.

### Test plan

| # | Area | What was checked |
|---|---|---|
| 1 | `nbQ` escaping | all 7 call sites in the real UI + exhaustive sweep of 338 movements |
| 2 | Ribbon chip escaping | crafted `cfg`, crafted unknown `type` |
| 3 | `+ Add a movement` in the fold view | visible, clickable, add lands, title updates |
| 4 | `nbBlockKey` | Enter and Space on chevron / gear / delete / banner (6 cases) |
| 5 | Run rest across edits | delete, sheet reorder, cross-block drag, same-block drag, add |
| 6 | Empty-block ribbon | all 9 block types |
| 7 | Unknown block type | the 3 real `Tempo` / `Rest-pause` blocks + joined variants |
| 8 | Rounds chip spread | disagreeing, agreeing, none, singular, 3 groups |
| 9 | `cloudPing` unset caching | `backend.js` branch + live card |
| 10 | Send card tones + push label | 4 states, both labels through a failed ping |
| R1 | Program regression | all 5 days, every block, chips, minutes, week total |
| R2 | Flows | open program, save, save as new, give it to client, release switches |
| R3 | Inputs | French accents, `«»`, HTML, 335-char name, persistence across reload |
| R4 | Phone + desktop | banner height, chip wrap, overflow |
| R5 | Console / network | errors on every load |
| R6 | Unit suites | all 15 files in `test/` |

### Results

| # | Claim | Result |
|---|---|---|
| 1 | `nbQ` at 4 `nbPlay` + 3 `nbZoom` sites | **PASS** (1 of the 3 zoom sites is dead code) |
| 2 | Ribbon chip text and class escaped | **PASS** |
| 3 | `.nbblock.locked:not(.fold) .nbaddit` | **PASS** |
| 4 | `nbBlockKey` only on the banner | **PASS** (6/6) |
| 5 | Run keeps its rest across every edit | **FAIL** — see B1 and M1 |
| 6 | `nbRibbon` returns `[]` for an empty block | **PASS** (but see m3) |
| 7 | Unknown type keeps its own word | **PASS** |
| 8 | Rounds chip is a flat spread | **PASS** |
| 9 | `cloudPing` unset branch caches | **PASS** (but see m4) |
| 10 | Three tones, push keeps its label | **PASS** |

**1 — PASS.** `nbQ` round-trips all 6 probes including `\`, `"`, `'`, `\'` and
`<img src=x onerror=…>`. All four live `nbPlay` sites clicked for real:
fold list (`.nbfoldvid`, `onclick="…nbPlay('7XheaZERvBQ','World\'s Greatest Stretch')"`),
sheet row (`.nbaltvid`), picker alternatives, ladder rung. Each fired with the exact name,
no `SyntaxError`, and no fall-through (the block sheet stayed shut; the alternatives click
did not swap the movement — `items[2].ex` still `worlds_greatest_stretch`). Two live
`nbZoom` sites (sheet row `.nbrowpic`, alternatives `.nbaltpic`) likewise. The real
handlers were then exercised un-stubbed: `nbPlay` opens
`youtube-nocookie.com/embed/7XheaZERvBQ` with the title and a correct
`youtube.com/watch?v=` link; `nbZoom` loads the 460px PNG.
Exhaustive sweep: all **338** movements, **310** play buttons, **106** zoom buttons,
**0** failures. No art path in the catalog contains a quote or backslash, so `nbQ` on the
art argument is defensive only. The third `nbZoom` site is in `nbCard` (`coach.html:7584`),
reachable only from `nbMiddle:8516` — after the unconditional `return;` at `coach.html:8357`.
Dead.

**2 — PASS.** `cfg.mins = '<img src=x onerror="window.__xss=1">'` and
`cfg.interval = '60" onmouseover="…'` both render as text
(`innerHTML` = `&lt;img src=x onerror…&gt; min`), 0 injected `<img>`, no execution.
`type: '<b>Tempo</b>'` renders `&lt;b&gt;Tempo&lt;/b&gt; circuit`.

**3 — PASS.** All 5 blocks on day 1 show `.nbaddit` with `display:block`, 136x27.
Real click on block 2's button: `nbAdding = true`, picker opens headed "Adding to",
search "front squat" → `nbSheetAddTo('cossack_squat')` → the row lands with `pres: "4 × 8"`
inherited, the block retitles to "A · Back Squat + Cossack Squat", toast "Cossack Squat added".

**4 — PASS, 6/6.** Enter on chevron → `peek` true→false, sheet did **not** open.
Space on chevron → false→true, no page scroll (`scrollY` unchanged).
Enter on gear → `nbOpenBlockSheet(0)` once, no peek toggle.
Enter and Space on delete (scratch block) → `nbDelBlock(5)` only; with `confirm` forced true
the block was removed and the other 5 survived.
Enter and Space on the banner itself → `nbOpenBlockSheet(5)`, sheet renders.
*Note:* after any of these the redraw drops focus to `<body>` (`document.activeElement`
is the body element), so a keyboard-only coach tabs from the top again. Pre-existing in
`drawProgram`, but it halves the value of this fix.

**5 — FAIL.** Delete, sheet reorder and add are correct; the two drag paths are not.
See B1 (blocker) and M1, M2 below. Passing cases, for the record:

| Case | Before | After | Verdict |
|---|---|---|---|
| Delete last row of a 3-run carrying the rest | 45s on row 2 | 45s on row 1, chip "45s rest" | PASS |
| Delete a middle row | — | rest stays on the last | PASS |
| Delete the first row of a 2-run | — | 45s kept | PASS |
| Sheet reorder: rest carrier to the top | 468s, "45s rest" | 468s, "45s rest" | PASS |
| Run at the start of a block, solo after, delete | 534s | 420s, "45s rest" | PASS |
| `nbSheetAddTo` into a run | 45s on row 2 | 45s on the new row 3 | PASS |
| `nbSheetAddTo` after a solo row with a rest | 60s | 60s left alone | PASS |
| Drag a **no-rest** row out (control) | dest "rest not set" | dest "rest not set" | PASS |

**6 — PASS.** `nbRibbon` returns `[]` for an empty block of every type:
EMOM, AMRAP, Tabata, Ladder, DeathBy, VO2, Goal, Sets, Tempo.

**7 — PASS, on the real files.** Loaded through `nbNormalise` (which maps the 60-odd
`"Straight"` blocks to `Sets`, so only three survive as unknown):
`back_to_basics_2.json` d1/1 and d2/1 → `Tempo · 4 sets · 90s rest`;
`back_to_basics_3.json` d1/4 "Hollow" → `Rest-pause · 3 sets · 20s rest`, confirmed on
screen after opening Back to Basics 3 in the console. Constructed joins:
`Rest-pause superset` (2 rows) and `Rest-pause circuit` (3 rows).

**8 — PASS.** 3×8 joined to 5×6 → `3-5 rounds`. Agreeing groups → `3 rounds`.
Two groups 3-5 and 4-4 → `3-5 rounds · 45-60s rest`. No stated count → no chip.
1×8 → `1 round`, singular.

**9 — PASS.** `js/core/backend.js:94` now assigns `_ping` on the unset branch.
On this build the backend *is* configured and dead, so the live path is the NXDOMAIN one:
the card reaches `nbsend off` / "The database is unreachable" before the first paint and
stays there (sampled at 0 ms, 300 ms, 3.3 s, 9.3 s — identical).

**10 — PASS.** Four states driven through `fjCloudPingCached`:

| Cached ping | `.nbsend` class | Headline | Push button |
|---|---|---|---|
| `null` (still asking) | `nbsend ` | "Checking the database…" | "Save and send to History Test" |
| `{unset:true}` | `nbsend off` | "The database is unreachable" | not rendered |
| `{ok:true}` | `nbsend on` | "Their app is linked" | "Save and send to History Test" |
| `{ok:false, gone:true}` | `nbsend off` | "The database is unreachable" | not rendered |

Push label through a failed fresh ping: "Save and send to History Test" → unchanged;
"Send again" → unchanged. Toast capitalised: "The database could not be reached - copy
the link instead".

**R1 — PASS.** All 5 days render; block minutes sum to 42+10+17+40+38 = 147, matching
"147 MIN A WEEK". Every block carries chips and an add button; play-button count equals
row count on every block that has clips.

**R2 — PASS.** Program picker lists 10 entries; opening Back to Basics 3 loads 3 days /
93 min. "Save as new" (driven directly, `prompt` unavailable in the pane) writes
`fj.v1.savedPrograms` with `forId` set and the name escaped in the history line.
"Give it to History Test" (driven directly, `confirm` unavailable) flips `released` to
`{shape,d1,d2,d3}`, flips all four switches, saves, and — correctly — does **not** call
`fjPublishProgram` while the database is down; it says
"Saved here. The database could not be reached (…), so nothing can reach a phone by itself".
Nothing was sent anywhere. Individual release switches toggle and persist.

**R3 — PASS.** Day name set to `Jambes · Élévation « spéciale » <b>&amp;</b> 100% #1` and a
335-character block name: both round-trip through `nbSave`, survive a reload, and cause no
horizontal overflow (`scrollWidth` 1024 = `innerWidth` 1024).

**R4 — PASS on the commit's own claim.** Phone preset: banner 84px, all ribbon chips on one
line (1 distinct `top` value), add button `display:block`, no overflow at the width the pane
gave the page. The sub-420px overflow and the 14-22px touch targets are the known
pre-existing items.

**R5 — PASS.** The only errors on a current load are the two Supabase `ERR_NAME_NOT_RESOLVED`
(known). No uncaught exceptions from the page.

**R6.** 14 of 15 suites in `test/` pass; `supabase-live.test.mjs` fails on the unresolvable
host (known). See m6 on what `coach-blocks.test.mjs` does not assert.

---

### Bugs

#### BLOCKER

**B1 · Opening a handoff link runs the sender's JavaScript in the console.**
`coach.html:3052` — `drawRelease` interpolates the program's day name and tag into
`innerHTML` with no escaping:

```js
<div class="tx"><b>${t}</b><small>${s}</small></div>
```

`t` is `` `Day ${i+1} · ${d.name}` `` and `s` is `d.tag`, both built in `syncRelease`
(`coach.html:2758`) straight out of `PROG.days`. `importIntake` (`coach.html:9057`) takes
`p.program` verbatim from the base64url payload of a `#fj=` link and writes it to
`fj.v1.<uid>.coach`, which is loaded into `PROG` on the redirect.

Steps: open
`http://localhost:8802/coach.html#fj=<b64url of {a:{name:…}, program:{days:{d1:{name:"Day<img src=x onerror=window.top.__PWN=1>", …}}}}>`.
Expected: the day name shown as text. Actual: `window.__PWN === 1`, no interaction beyond
opening the link; the console redirected to `?client=cqalinkvictim` and the release panel's
DOM contains `<b>Day 1 · Day<img src="x" onerror="window.top.__PWN=1"></b>`.

Same origin holds `fj.session` — a live Supabase access token and refresh token — plus every
client record and intake (PAR-Q answers, body map) in `localStorage`. This is credential and
client-data theft from a link, not defacement.

Two more sinks in the same two functions, same payload class:
- `coach.html:3054` — `aria-label="Release ${strip(t)} to …"`. `strip` removes tags but not
  quotes, so a day name of `Legs" onfocus="…" autofocus data-z="` produced a real button
  `<button … aria-label="Release Day 1 · Legs" onfocus="window.__x.push(1)" autofocus="" data-z=" to History Test">`.
- `coach.html:3037-3039` — `drawInbox` writes `${m.title}`, `${m.now}`, `${m.next}` raw.
  Both payloads fired.

This commit escaped the ribbon chips for exactly this reason and the comment says so
("a program document arrives by link"). The sweep stopped one panel short.

Fix: `esc()` on `t`, `s`, `m.title`, `m.now`, `m.next`; `esc(strip(t))` in the aria-label.

#### MAJOR

**M1 · Two drags inside one circuit and the block forgets its rest — the bug this commit
says it fixed.**
`nbRunRestOut` (`coach.html:4714-4721`) **copies** the rest to the previous row and never
removes it from the row that is leaving:

```js
if(its[ii].rest == null) return;
its[ii - 1].rest = its[ii].rest;      // no `delete its[ii].rest`
```

The commit message says the rest "steps back onto the row that will end the run instead" —
`instead` is a move; the code is a copy. So any drag of a rest-carrying last row leaves two
rows of the run holding the number, and `nbRunRestIn`'s `if(held.length !== 1) continue;`
guard then refuses to fix the next reorder.

Steps, on a 3-row circuit `pushup / dip / burpee(rest 45)`, all `sg:1`:
1. drag burpee to the top of its own block (`nbDrop`) → rows are `burpee(45) / pushup / dip(45)`,
   chip still "45s rest", 468 s. Latent.
2. drag dip to the top → rows are `dip(45) / burpee(45) / pushup`.

Expected after step 2: "45s rest", 468 s.
Actual: ribbon reads **"rest not set"**, block goes **8 min → 9 min**, `nbTotalSec`
**468 → 558** because the clock falls back to the 90 s default while two rows of the document
still say `rest: 45`.

That is verbatim the failure the commit describes ("the banner read 'rest not set' over a
block with 45s written on it, while the clock charged its 90s default"), reproduced on the
shipped build with no deletion involved. The minute error propagates into `nbDayMins` and the
week total.

Fix: `delete its[ii].rest;` after the copy. Both callers (`nbDel`, `nbDrop`) want a move.

**M2 · Dragging a movement out of a circuit hands the destination block a rest it never had.**
Same root cause, and the third of the three things the commit's message claims to fix
("dragging it out gave the destination a rest it never had").

Steps: block 0 = `pushup / dip(rest 45)` joined `sg:1`; block 1 = `back_squat` alone, no rest.
Drag `dip` from block 0 onto block 1.

| | before | after | expected |
|---|---|---|---|
| block 0 chip | 45s rest | 45s rest | 45s rest ✓ |
| block 1 chip | **rest not set** | **45s rest** | rest not set |
| block 1 `nbMins` | 4 | 7 | 10 (the default, as the control shows) |

The departing row arrives still carrying `rest: 45`. Control: dragging a row that carries no
rest leaves the destination on "rest not set" / 10 min, so the 45 is definitely the one that
travelled. The destination block's banner now asserts a rest the coach never wrote, and the
duration is wrong in both directions depending on the default.

Same one-line fix as M1.

#### MINOR

**m3 · An empty block still asserts a duration.**
Item 6 removed the chips and left the minute count. A fresh VO2 block with nothing in it
renders `<span class="nbmin"><b>28</b><em>min</em></span>`, an empty Sets or Tempo block
renders 10 min, and that number goes into the day and the week: a day of one 4-minute block
plus an empty VO2 and an empty EMOM reads **33 min** and the week line moves accordingly.
`nbMins` / `nbTotalSec` should return 0 for `!b.items.length`, the same way `nbRibbon` now
returns `[]`. `coach.html:5063`.

**m4 · With no backend configured the Send card gives Supabase instructions for a project
that does not exist.**
Routing `unset` through the cache (item 9) also routes it into `drawRelease2`'s
`up === false` branch, whose copy was written for NXDOMAIN. With
`{ok:false, reason:'no backend configured', unset:true}` the card reads:

> **The database is unreachable**
> No backend configured, and its host name does not resolve. … Before anything else, open
> the project in the Supabase dashboard: a project that is paused, or stuck after resuming,
> can answer this way and is recoverable, and starting a new one would throw it away. Only
> once the dashboard says it is gone does supabase/SETUP.md apply.

There is no host name, no project to open, and `supabase/SETUP.md` is precisely what does
apply. `coach.html:9537`. The card needs a fourth copy for `p.unset`.

**m5 · `nbRunRestOut` silently destroys a rest the coach wrote on the previous row.**
`its[ii-1].rest = its[ii].rest` overwrites unconditionally. On a run of
`pushup(30) / dip(45) / burpee(60)`, deleting burpee leaves `pushup(30) / dip(60)` — dip's own
45 is gone. The commit's own comment says two rests in one run is "a contradiction nobody can
resolve from here, so IN leaves it alone"; OUT does not leave it alone, it overwrites.
Guard with `if(its[ii-1].rest == null)`.

**m6 · The headline behaviour of this commit has no test.**
`test/coach-blocks.test.mjs:87-91` lifts `nbRunOf`, `nbRunRestOut` and `nbRunRestIn` into its
sandbox and its comment at line 85 says "nbDel and nbDrop now keep a run's rest on the row
that ends it" — but the file contains no assertion on `rest` at all
(`grep -n "rest" test/coach-blocks.test.mjs` → lines 78 and 85 only, both comments/spec).
The suite is green with M1 and M2 live in the build. Three assertions on `items[].rest`
around `nbDel` and `nbDrop` would have caught both.

### Still standing from the previous round

Re-confirmed, not re-reported in detail: the dead markup after `coach.html:8357`
(now ~210 lines, and it is what makes the third `nbZoom` site unreachable); the
console/coach minute estimator disagreeing with the coach's own `b.mins`
(Knee armour: coach wrote 6, console shows 15); `supabase-live.test.mjs`;
the sub-420px overflow and small touch targets.

### Cleanup done

`fj.v1.savedPrograms` (created by the Save-as-new test) removed. The imported
`cqalinkvictim` client removed from `fj.users` and `fj.intakes` along with its coach record.
`fj.v1.0f3eaf22-…79c8.coach` restored byte-for-byte from the pre-test backup (9173 chars),
`fj.users` restored, `fj.coach.client` reset. Verified after a reload: Five and Soccer,
5 days, "Legs · Load", 147 min a week, `released: {shape:true}`, and exactly the same 21
localStorage keys as at the start. No file in the checkout was written: `git status` still
reports the same 126 entries, and `git diff` on `coach.html` and `js/core/backend.js` is empty.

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
