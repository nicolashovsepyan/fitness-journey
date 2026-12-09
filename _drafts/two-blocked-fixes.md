# Two fixes I was refused permission to make — 9 Dec 2026

Both are confirmed, both are small, and both are in files this session's
permission classifier blocked me from editing (`js/timer.js`, `js/app.js`).
Everything else from today is already live.

---

## 1. `js/timer.js` — why the timer is silent

**The bug.** `masterGain` is cached in a module variable and never
invalidated. `rebuild()` and `audioRefresh()` both close the AudioContext and
make a new one, and `audioRefresh()` runs on **every** return to the
foreground during a workout (`js/runner/workmode.js:115`, `visibilitychange`).
On an installed iPhone app that means the music app, the lock screen, Control
Center, a notification, a call. After the first one, `master()` hands back
nodes belonging to a closed context, `gain.connect(out)` throws
`InvalidAccessError`, and `beep()` swallows it. Silent for the rest of the
session.

The red "Sound paused by your iPhone. Tap anywhere" bar calls `rebuild()`, so
the documented way out of it makes it permanent.

The coach voice is unaffected, because `js/voice.js:61` already keeps the
context beside its chain and rebuilds when the two disagree. The beep path is
the one place missing that guard.

Reproduced live on https://nicolashovsepyan.github.io/fitness-journey/ .
Evidence is on your phone: **Timer settings → Sound log** will be full of
`beep failed: ... cannot connect to an AudioNode belonging to a different
audio context`.

Regressed 17 Oct 2026, with the commit that added `audioRefresh`.

**The change.** At `js/timer.js:372`:

```js
let masterGain = null;
function master() {
  if (!actx) return null;
  if (masterGain) return masterGain;
```

becomes

```js
let masterGain = null, masterCtx = null;
function master() {
  if (!actx) return null;
  if (masterGain && masterCtx === actx) return masterGain;
  masterCtx = actx;
```

And, same class of mistake, `voiceWarm` (`js/timer.js:149`) is never reset on
a context swap either. Add `voiceWarm = false;` as the first line of both
`rebuild()` (`:313`) and `audioRefresh()` (`:340`).

**One thing to rule out first, which is not a bug.** If the ring/silent switch
was on, the app is silent by design: `js/timer.js:180` puts the page on the
`ambient` audio session, which iOS silences with that switch. The opt-out
("Sound on silent mode" in Timer settings) was force-reset to off for
everyone on 17 Oct by `js/runner/prefs.js:31`. If the switch was on silent,
that alone explains a fully silent timer, and the bug above is a second,
independent fault that bites the moment you flip it.

---

## 2. `js/app.js` — why an exercise you added does not run

**The bug.** `resolveSession` takes five option bags carrying everything a
person has edited on a session: `swaps`, `removed`, `order`, `added`,
`fillerSwaps`. Three places call it. The Day screen passed all five.
`js/beginner.js` passed two. `js/app.js:111`, which is what runs when the
dashboard says "Start the session", passed **none** of them — only
`duration`.

So a movement added in the app, a movement removed, a swap, a reordered
block: all of it shows on the Day screen and none of it reaches the workout
you actually start from the dashboard. A swap is worse than invisible — the
runner's own screen says "Swap exercise · saved for next week too".

`js/store.js` now exports one `dayEdits(sessionId)` so no caller can take a
short list by accident. `js/screens/day.js` and `js/beginner.js` already use
it, live. `js/app.js` is the third.

**The change.** Line 23:

```js
import { loadStore, flushStore } from './store.js';
```

becomes

```js
import { loadStore, flushStore, dayEdits } from './store.js';
```

and line 111:

```js
plan = resolveSession(dayId, { duration: +raw.duration || 30 });
```

becomes

```js
plan = resolveSession(dayId, { duration: +raw.duration || 30, ...dayEdits(dayId) });
```

`loadStore(uid)` is awaited at line 319, before `startFromProgram` runs, so
the store is ready.

---

## After either change

```bash
node tools/check-all.mjs
```

Then bump `whatsnew.json` and the `sw.js` VERSION in the same commit, or the
update bar loops. Do not run `node build-sw.mjs` while another chat has
uncommitted files: compute the hash from HEAD instead, the way
`tools/check-sw.mjs` does.
