/* ============================================================
   WORK MODE — the live workout player.
   Consumes a resolved RunPlan, plays each block by its format, and
   keeps a persistent session clock. All timing is read from
   runstate (timestamp-based) so it survives backgrounding/reload.
   Formats: straight · tempo · isometric · yates · skill · circuit
            · amrap · tabata · emom · rest_pause · benchmark/max_test
   ============================================================ */
import * as R from './runstate.js';
import { videoEmbed } from '../data/exercise-videos.js';
import { store } from '../store.js';
import { EXERCISES } from '../data/exercises.js';
import '../data/exercises-cardio.js';   // the cardio and boxing drills join the library
import { alternatives, planMinutes } from '../core/resolve.js';
import { applyWorkTheme, clearWorkTheme } from './theme.js';
import { installHold } from './hold.js';
import { achieveImg, paintAchievements } from './achieve.js';
import { getDay, dayIdFor, addToDay, keepDay, endDay } from './day.js';
import { unit as meUnit, setMe, convertWeight } from '../me.js';
import { makeSortable, makeSwipeable, orderAfter } from './drag.js';
import { roundCall, cueFor, pick } from './coach-lines.js';
import { t, t2, num, exName, exCues } from '../i18n.js';
import { bodyWeight, moveLoadKg, showWeight, needsBody, readHistory, addHistory, updateHistory, removeHistory, sigOf } from './tally.js';
import { ringHTML, ringBaseCss, RING_R, snapToSegments, setRingProgress, designFor, ringChoice } from './ring.js';
import { loadPrefs, pref, openPrefs } from './prefs.js';
import { say, beep, buzz, fmt, initAudio, stopAudio, keepAwake, releaseAwake, setMuted, audioWatch, audioTap, audioHealthy, nativeAudio, nativeSchedule, nativeCancel, lineEvent, setBackgroundQuiet, audioRefresh, alog } from '../timer.js';

const UNIT = { reps: 'reps', hold: 'sec', cals: 'cals', rounds: 'rounds' };
/* "1 rep", "10 reps" */
const qty = (n, unit = 'reps') => `${n} ${t(Number(n) === 1 && /s$/.test(unit) && unit !== 'sec' ? unit.slice(0, -1) : unit)}`;
/* the weight unit: the person's (js/me.js; asked once, changed in Timer settings → You) */
const wu = () => meUnit();
/* a move's weight in today's unit, whatever it was set in */
const wIn = it => convertWeight(Number(it.weight), it.wUnit || 'lb', wu());
let S = null, host = null, cb = {}, ticker = null, onStepDone = null, curVal = 0, roundBuf = {};
let lastSec = null;                       // last whole-second of the active step (for once-per-second beeps)
let curStepKind = 'rest', saidHalf = false, halfStepKey = null;   // halfway-cue tracking
let saidLastMin = false, said10 = false, saidThird = 0;   // "1 minute left" and the 10-second warning, per step
/* a voice line that must play once per moment, even across a reopen */
function sayOnce(key, text) { if (S.said === key) return; S.said = key; R.save(S); say(text, 1400); }
let countUpStart = null;                  // flexible rest before a reps set: count UP, no forced countdown
const numAt = id => { const e = document.getElementById(id); return e && e.value !== '' ? Number(e.value) : null; };
/* When the step that just ran out ENDED. The next step that starts on its own
   starts there, not "now", so intervals keep a fixed schedule. Only set while
   an ended step's callback runs; a tap always starts from now. */
let chainAt = null;
/* a For Time / stopwatch step shows time GONE, not time left */
let countUpDisplay = false;
/* start a timed step, tagged 'work' or 'rest' (work efforts get a halfway cue).
   `tag` names the screen; with the cursor it makes the step's identity, so a
   re-render of the SAME step (a reopened app) keeps its clock. Returns true
   when the step is new, which is when its voice line should play. */
/* GLANCE MODE: the whole screen takes the colour of the phase you are in,
   so you can read "work / rest / get ready" from across the room. Set per
   step, painted by tick() as <html data-phase>. */
let curPhase = '';
function beginStep(sec, kind = 'rest', tag = 'step') {
  curStepKind = kind;
  const ft = String(tag).startsWith('fortime');   // 'fortime+<cap>': the same clock after +5 min / Keep going
  curPhase = (tag === 'ready' || tag === 'buffer') ? 'ready' : (ft || tag === 'cadence') ? 'work' : kind;
  countUpDisplay = ft;
  const key = `${tag}|${S.bi}|${S.ii}|${S.si}|${S.ci}|${S.round}|${S.iv}|${S.ivPhase}|${S.sub}`;
  const fresh = R.beginStep(S, sec, key, chainAt);
  chainAt = null;
  return fresh;
}
/* WHAT COMES NEXT, FOR THE APP'S SOUND ENGINE (background or locked
   phone). The step running now: its 10-second warning, 3-2-1 and end.
   Interval types (Tabata, EMOM, Interval timer, VO2 max) are a fixed
   sequence, so every step after it too, with each round's call and move,
   and the finish. Taken back the moment the app is in front again. */
function scheduleBackground() {
  const b = block(); if (!b || R.isStepPaused(S)) return;
  const ends = R.stepEndsAt(S); if (!ends) return;
  const ev = [];
  const countdown = (end, dur) => { if (dur >= 4) for (const k of [3, 2, 1]) ev.push({ at: end - k * 1000, kind: 'count' }); ev.push({ at: end, kind: 'end' }); };
  const warn = (end, dur) => { if (dur >= 30) ev.push({ at: end - 10000, kind: 'warn' }); };
  const line = (txt, at) => { const e = txt && lineEvent(txt, at); if (e) ev.push(e); };
  if (curStepKind === 'work') warn(ends, S.stepDur || 0);
  if (S.stepDur < NO_CAP) countdown(ends, S.stepDur || 0);
  if (['tabata', 'emom'].includes(b.format) && S.iv != null) {
    const work = b.work || (b.format === 'emom' ? 60 : 20), rest = b.rest ?? (b.format === 'emom' ? 0 : 10);
    const total = intervalTotal(b), per = b.items.length || 1, all = !!b.allEach && per > 1, step = all ? 1 : per;
    let at = ends, iv = S.iv, phase = S.ivPhase;
    for (let guard = 0; guard < 600; guard++) {
      const last = iv >= total - 1;
      if (phase === 'work' && !last && rest > 0) { phase = 'rest'; countdown(at + rest * 1000, rest); at += rest * 1000; continue; }
      iv += 1; phase = 'work'; if (iv >= total) break;
      const item = all ? null : b.items[iv % per];
      const named = item && item.name && !/^(Work|Time|Reps|Rounds)$/.test(item.name);
      line(`${iv % step === 0 ? roundCall(Math.floor(iv / step) + 1, Math.ceil(total / step)) : ''} ${named ? item.name + '.' : ''}`.trim(), at + 80);
      warn(at + work * 1000, work); countdown(at + work * 1000, work); at += work * 1000;
    }
    line(pick('done') || t('Workout complete. Strong work.'), at + 700);
  }
  nativeSchedule(ev.filter(e => e.at > Date.now() + 150), 'bg');
}
/* which screen is up, persisted so a reopen lands back on it */
function onScreen(name) { if (S.screen !== name) { S.screen = name; R.save(S); } }

/* re-wake audio whenever the app returns to foreground — music/Bluetooth can suspend it */
if (typeof document !== 'undefined') {
  /* and the screen lock: the browser drops a wake lock whenever the page is
     hidden, so without asking again the screen dims during every rest after
     the first trip to the music app */
  /* only while the clock is running: S stays set after the finish screen,
     so this used to restart the audio loop and the wake lock every time the
     person came back to the app after training */
  document.addEventListener('visibilitychange', () => {
    /* the iPhone app going to the background (or the phone locking): the
       page may be put to sleep, so the app's sound engine is handed what
       comes next, to play on time by itself */
    if (document.hidden && S && !S.done && ticker) { alog('to the background'); R.touch(true); }
    if (document.hidden && nativeAudio() && S && !S.done && ticker) { scheduleBackground(); setBackgroundQuiet(true); return; }
    if (!document.hidden) { if (nativeAudio()) { nativeCancel('bg'); setBackgroundQuiet(false); } if (S && !S.done && ticker) { audioRefresh(); keepAwake(); tick(); } }
  });
  /* And the first touch anywhere, whatever it lands on. "I'm ready" is the
     expected first tap but it is not the only way into a session - a resumed
     workout goes straight to the active screen and never shows that button.
     Once, then it removes itself. */
  /* touchend as well: iOS only lets audio start inside certain gestures,
     and pointerdown has not reliably been one of them */
  const unlockOnce = () => { initAudio(); ['pointerdown', 'touchend'].forEach(t => document.removeEventListener(t, unlockOnce)); };
  ['pointerdown', 'touchend'].forEach(t => document.addEventListener(t, unlockOnce));
  /* and EVERY touch while the sound is down (after Siri, a call): that tap
     is what iOS wants before it gives the sound back */
  ['pointerdown', 'touchend'].forEach(t => document.addEventListener(t, () => { if (!audioHealthy()) { initAudio(); audioTap(); } }, true));
  /* the screen says so while it is down, so a silent timer is never a mystery */
  /* a dead sound only a fresh page fixes: save the workout, reload, it resumes */
  document.addEventListener('fj-audio-reload', async () => { if (!S || S.done) return; try { await R.flushRunState(); } catch (e) {} location.reload(); });
  document.addEventListener('fj-audio', e => {
    let el = document.getElementById('wmAudioDown');
    if (e.detail.ok || !S || S.done) { el?.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'wmAudioDown'; el.className = 'wm-audiodown';
      el.textContent = t('Sound paused by your iPhone. Tap anywhere to bring it back.'); el.addEventListener('click', () => { initAudio(); audioTap(); }); document.body.appendChild(el); }
  });
  // tap the timer circle to pause/resume that countdown (not the session clock)
  document.addEventListener('click', e => {
    if (!S || S.done) return;
    if (!e.target.closest('.timer-wrap')) return;
    if (S.stepDur == null || S.stepStartedAt == null) return;
    if (R.isStepPaused(S)) R.resumeStep(S); else { R.pauseStep(S); buzz(20); }
    reflectPause();
  });
  // tap the demo button to watch the movement
  document.addEventListener('click', e => {
    const db = e.target.closest('.demo-btn[data-ex]'); if (!db) return;
    openDemo({ exId: db.dataset.ex, name: db.dataset.exname || EXERCISES[db.dataset.ex]?.name || '', cue: db.dataset.cue });
  });
  // tap the swap button to change the current exercise mid-workout (also saves it for next week)
  document.addEventListener('click', e => {
    if (!e.target.closest('.swap-btn[data-swapex]')) return;
    openWorkoutSwap();
  });
  // note — "what did that feel like, what couldn't I find in the gym"
  document.addEventListener('click', e => {
    const nb = e.target.closest('.note-btn[data-noteex]'); if (!nb || !S) return;
    openNote(nb.dataset.noteex, nb.dataset.name);
  });
  // KNEE FLAG — one tap marks that this movement bothered the knee
  document.addEventListener('click', e => {
    const kb = e.target.closest('.knee-btn[data-kneeex]'); if (!kb || !S) return;
    const on = store.toggleFlag(S.plan.sessionId, kb.dataset.kneeex, kb.dataset.name);
    kb.classList.toggle('on', on);
    kb.textContent = on ? '🦵 knee flagged' : '🦵 knee';
    buzz(on ? 60 : 20);
    if (on) say(t('Flagged. Skip it if it hurts.'));
  });
}

/* free-text note against one exercise, kept per day so the coach report
   can show what he felt on which session */
function openNote(exId, name) {
  const sid = S.plan.sessionId;
  const cur = store.getNote(sid, exId);
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `
    <div class="overlay-card">
      <div class="eyebrow">${t('Note')}</div>
      <h2 style="margin:6px 0 4px;">${name || EXERCISES[exId]?.name || ''}</h2>
      <p class="muted" style="margin:0 0 12px;">${t("How did it feel? Too easy, too hard, couldn't find it in the gym?")}</p>
      <textarea id="noteTxt" class="note-input" rows="4" placeholder="Type anything…">${cur.replace(/</g, '&lt;')}</textarea>
      <button class="btn" id="noteSave" style="margin-top:12px;">${t('Save note')}</button>
      <button class="btn ghost" id="noteCancel" style="margin-top:8px;">${t('Cancel')}</button>
    </div>`;
  host.appendChild(ov);
  const ta = ov.querySelector('#noteTxt'); ta.focus();
  ov.querySelector('#noteSave').addEventListener('click', () => {
    store.setNote(sid, exId, name, ta.value);
    ov.remove(); buzz(30);
    const btn = document.querySelector(`.note-btn[data-noteex="${exId}"]`);
    if (btn) { const has = !!ta.value.trim(); btn.classList.toggle('has', has); btn.textContent = has ? '📝 note saved' : '📝 note'; }
  });
  ov.querySelector('#noteCancel').addEventListener('click', () => ov.remove());
}
/* small "watch the move" button for the active exercise (real clip if wired, else "coming soon") */
function demoBtnHtml(item) {
  if (!item || !item.exId) return '';
  const has = !!(item.demoUrl || EXERCISES[item.exId]?.demoUrl);
  const attr = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<button class="demo-btn ${has ? 'has' : ''}" data-ex="${item.exId}" data-exname="${attr(item.name)}" data-cue="${attr(item.cue || EXERCISES[item.exId]?.cues)}">▶ ${has ? t('watch the move') : t('demo')}</button>`;
}
/* swap the current exercise (button on the exercise screen) */
function swapBtnHtml(item) {
  if (!item || !item.exId) return '';
  return `<button class="swap-btn" data-swapex="${item.exId}">⇄ ${t('swap')}</button>`;
}
/* the plain-language cue, ALWAYS on screen next to the video button —
   never buried in the demo overlay (coaching requirement). */
function cueLine(item) {
  if (!item || !item.exId) return '';
  const cue = item.cue || EXERCISES[item.exId]?.cues || '';
  const extra = item.note ? `<div class="run-note">${item.note}</div>` : '';
  if (!cue && !extra) return '';
  return `${cue ? `<div class="run-cue">${cue}</div>` : ''}${extra}`;
}
/* notes + knee flag — only for a coachMode plan (the beginner program) */
function coachBtnsHtml(item) {
  if (!item || !item.exId || !S?.plan?.coachMode) return '';
  const sid = S.plan.sessionId;
  const hasNote = !!store.getNote(sid, item.exId);
  const flagged = store.isFlagged(sid, item.exId);
  const nm = String(item.name || '').replace(/"/g, '&quot;');
  return `<button class="note-btn ${hasNote ? 'has' : ''}" data-noteex="${item.exId}" data-name="${nm}">📝 ${hasNote ? 'note saved' : 'note'}</button>
    <button class="knee-btn ${flagged ? 'on' : ''}" data-kneeex="${item.exId}" data-name="${nm}">🦵 ${flagged ? 'knee flagged' : 'knee'}</button>`;
}
/* one action row under every exercise name, on every screen.
   Video is MANDATORY here — it renders for warm-ups, holds and
   finishers too, never only for the "real" lifts. */
function exActions(item) {
  return `<div class="ex-actions">${demoBtnHtml(item)}${swapBtnHtml(item)}${coachBtnsHtml(item)}</div>${cueLine(item)}`;
}
/* a compact ▶ for a row inside a multi-exercise LIST (circuit / skill / amrap /
   the superset pair). Routes through the same demo handler as the big button,
   so you can tap ANY move in the list mid-workout to see what it is — not only
   the one that happens to be active. */
function rowVid(it) {
  if (!it || !it.exId) return '';
  const a = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const has = !!(it.demoUrl || EXERCISES[it.exId]?.demoUrl || videoEmbed(it.exId));
  return `<button class="ci-vid demo-btn ${has ? 'has' : ''}" data-ex="${it.exId}" data-exname="${a(it.name)}" data-cue="${a(it.cue || EXERCISES[it.exId]?.cues)}" title="${t('Watch it')}">▶</button>`;
}

/* ONE MOVE ROW, the same in every timer mode: a small ▶ (or an empty slot,
   so names line up), the full name on one line (shrunk to fit, never cut),
   then either − value + or just the value. Slim: a list, not a stack of
   buttons. `step`: the data attribute the − + carry, e.g. 'data-am="2"'. */
function mvRow(it, { val = null, unit = '', step = '', wIdx = null } = {}) {
  const v = val == null || val === '' ? '' : `${val}${unit === 'sec' ? '<small>s</small>' : ''}${perSideTag(it)}`;
  const right = step
    ? `<span class="mvr-st"><button ${step} data-d="-1" aria-label="${t('Less')}">−</button><b>${v || 0}</b><button ${step} data-d="1" aria-label="${t('More')}">+</button></span>`
    : v ? `<b class="mvr-v">${v}</b>` : '';
  const wt = Number(it.weight) > 0 ? ` <small class="mvr-wt">${num(wIn(it), 1)} ${wu()}</small>` : '';
  return `<div class="mvr">${rowVid(it) || '<span class="mvr-sp"></span>'}<span class="mvr-n"${wIdx != null ? ` data-mvw="${wIdx}" role="button"` : ''}>${it.name}${wt}</span>${right}</div>`;
}
const mvUnit = it => UNIT[it.measure] === 'sec' ? 'sec' : '';
/* a one-sided move (side plank, touchdown squat): its number is per side,
   done right then left (Nico, 8 Nov 2026) */
const oneSide = it => !!(it && !it.side && (it.laterality === 'unilateral' || it.perSide || (it.exId && EXERCISES[it.exId]?.laterality === 'unilateral')));
const perSideTag = it => oneSide(it) ? `<small>/${t('side')}</small>` : '';
/* − + on a timed move moves 5 seconds, landing on a multiple of 5 */
const nudge = (it, v, d) => { const k = mvUnit(it || {}) ? 5 : 1; v = Number(v) || 0;
  return Math.max(0, d > 0 ? Math.floor(v / k) * k + k : Math.ceil(v / k) * k - k); };
/* full names on one line: shrink the long ones until they fit */
function fitNames() {
  const groups = new Map();
  host.querySelectorAll('.mvr-n, .circuit-list .ci .nm').forEach(el => {
    el.style.fontSize = ''; let f = parseFloat(getComputedStyle(el).fontSize) || 16;
    while (el.scrollWidth > el.clientWidth + 1 && f > 11) { f -= 0.5; el.style.fontSize = f + 'px'; }
    const g = el.closest('.mvr-list, .am-moves, .circuit-list') || el;
    groups.set(g, Math.min(groups.get(g) ?? 99, f));
  });
  /* one list, one size: every name in it at the size the longest needs */
  groups.forEach((f, g) => g.querySelectorAll?.('.mvr-n, .ci .nm').forEach(el => { el.style.fontSize = f + 'px'; }));
}

/* which exercise is on screen right now, whatever the format */
function curIdx() {
  const b = block(); if (!b) return 0;
  if (b.format === 'circuit' || b.format === 'superset') return S.ci || 0;
  if (b.format === 'tabata' || b.format === 'emom') return (S.iv || 0) % (b.items.length || 1);
  if (b.format === 'amrap') return 0;
  return S.ii || 0;
}
function openWorkoutSwap(at = null, after = null) {
  const b = block(), idx = at ?? curIdx(); const item = b.items[idx]; if (!item) return;
  const from = item.swappedFrom || item.exId;
  const used = b.items.map(i => i.exId).filter(x => x !== item.exId);
  /* the program's OWN prescribed substitutions come first — these are the
     swaps that were designed in, not generic library neighbours */
  const subs = (item.subs || []).filter(id => EXERCISES[id] && id !== item.exId);
  const subRows = subs.length
    ? `<div class="swap-divider first">${t('Swap it for')}</div>` + subs.map(id =>
        `<div class="swap-opt sub" data-id="${id}"><span>${EXERCISES[id].name}</span><span class="muted">${t('recommended')}</span></div>`).join('')
    : '';
  /* A COACHED PROGRAM OFFERS ONLY WHAT THE COACH WROTE. `alternatives`
     filters on equipment and on the forearm constraint, and on nothing
     else — so Partner, whose knee rules out jumping, was being offered Jump
     Squats under "recommended" the moment Day 1 gained a quad movement.
     The day screen has always offered the designed `subs` only; the live
     runner now matches it. Free-mode and the pro program are unchanged. */
  const alts = S.plan.coachMode ? []
    : alternatives(from, { constraint: S.plan.constraint }, used.concat(subs));
  let dividerInserted = false;
  const rows = alts.map(a => {
    let pre = '';
    if (!a.recommended && !dividerInserted) { dividerInserted = true; pre = `<div class="swap-divider">${t('More from your library')}</div>`; }
    return pre + `<div class="swap-opt ${a.id === item.exId ? 'cur' : ''}" data-id="${a.id}"><span>${a.name}</span><span class="muted">${a.id === item.exId ? t('current') : `${a.pattern}${a.diff ? ` · d${a.diff}` : ''}`}</span></div>`;
  }).join('');
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `
    <div class="overlay-card scroll">
      <div class="eyebrow">${S.plan.quick ? t('Swap exercise') : t('Swap exercise · saved for next week too')}</div>
      <h2 style="margin:6px 0 12px;">${item.name}</h2>
      ${subRows}
      ${alts.length ? rows : (subs.length ? '' : `<div class="muted" style="padding:8px 0;">${t('No alternatives.')}</div>`)}
      ${item.exId !== from ? `<div class="swap-opt revert" data-id="__revert"><span>↩ ${t('Back to {x}', { x: EXERCISES[from]?.name || from })}</span></div>` : ''}
      <button class="btn ghost" id="wswapCancel" style="margin-top:12px;">${t('Cancel')}</button>
    </div>`;
  document.body.appendChild(ov);   // above the screen: a new round redrawing it must not close the list
  ov.querySelector('#wswapCancel').addEventListener('click', () => ov.remove());
  ov.querySelectorAll('.swap-opt[data-id]').forEach(el => el.addEventListener('click', () => {
    swapCurrentExercise(el.dataset.id === '__revert' ? from : el.dataset.id, from, idx, after);
    ov.remove();
  }));
}
function swapCurrentExercise(newId, from, at = null, after = null) {
  const b = block(); const i = at ?? curIdx(); const item = b.items[i]; if (!item || !EXERCISES[newId]) return;
  const m = EXERCISES[newId];
  Object.assign(item, { exId: newId, name: m.name, measure: m.measure, load: m.load, laterality: m.laterality, swappedFrom: newId === from ? null : from });
  const cap = S.captured[b.id]?.[i];
  if (cap) { cap.exId = newId; cap.name = m.name; cap.measure = m.measure; cap.unit = UNIT[m.measure]; cap.load = m.load; }
  try { if (S.plan.sessionId) store.setSwap(S.plan.sessionId, from, newId === from ? null : newId); } catch (e) {}
  R.save(S); buzz(30); say(m.name);
  (after || renderActive)();
}

/* ---------------- lifecycle ---------------- */
/* in French, a program's moves show and speak their French names and cues
   (js/data/exercises-fr.js); the plan is translated once, as it starts */
function localize(plan) {
  for (const b of plan.blocks || []) for (const it of b.items || []) {
    if (!it.exId) continue;
    it.name = exName(it.exId, it.name);
    if (it.cue) it.cue = exCues(it.exId, it.cue);
  }
  return plan;
}
export function startWorkout(plan, callbacks = {}) {
  document.getElementById('staleRun')?.remove();   // a new workout replaces an old unfinished one
  S = R.start(localize(plan)); cb = callbacks; host = document.getElementById('app'); ghostSaid = 0;
  applyWorkTheme(); loadPrefs(); initAudio(); keepAwake(); startTicker();
  enterBlock(0);
}
export function resumeWorkout(callbacks = {}) {
  S = R.load(); if (!S || S.done) return false;
  cb = callbacks; host = document.getElementById('app');
  applyWorkTheme(); loadPrefs(); initAudio(); keepAwake(); startTicker();
  enterBlock(S.bi, true);
  if (S.pausedAt) showPaused();
  return true;
}
/* LEAVING MUST LAND ON DISK FIRST. The run is cleared through a queued
   writer; leaving the page straight after could beat it, and a discarded
   workout came back on the next open. Wait for the write, then leave. */
async function quit() {
  delete document.documentElement.dataset.phase; stopCadence(); stopTicker(); releaseAwake(); stopAudio();
  const leavesPage = !!S?.plan?.returnTo;   // going to another page: keep the timer's colours until it loads
  R.clear();
  try { await R.flushRunState(); } catch (e) {}
  if (!leavesPage) clearWorkTheme(); cb.onExit?.();
}

const block = () => S.plan.blocks[S.bi];
const isLastBlock = () => S.bi >= S.plan.blocks.length - 1;

/* ---------------- ticker (drives clocks + step completion) ---------------- */
function startTicker() { stopTicker(); ticker = setInterval(tick, 100); }
function stopTicker() { if (ticker) clearInterval(ticker); ticker = null; }
function paintPhase() {
  const el = document.documentElement;
  const ph = S && !S.done && S.stepDur != null ? curPhase : '';
  if ((el.dataset.phase || '') !== ph) { if (ph) el.dataset.phase = ph; else delete el.dataset.phase; }
  el.classList.toggle('wm-paused', !!(S && S.pausedAt));
}
/* a white flash over the whole screen, for a loud gym (settings: Screen flash) */
function flash(strong = true) {
  if (!pref('flash')) return;
  const el = document.documentElement;
  el.classList.remove('wm-flash', 'wm-flash-soft'); void el.offsetWidth;
  el.classList.add(strong ? 'wm-flash' : 'wm-flash-soft');
  setTimeout(() => el.classList.remove('wm-flash', 'wm-flash-soft'), 500);
}
function tick() {
  paintPhase(); R.touch();
  const sc = document.getElementById('sessClock'); if (sc) sc.textContent = fmt(R.sessionElapsed(S));
  if (countUpStart != null) { const el = document.getElementById('countUp'); if (el) el.textContent = fmt(Math.floor((Date.now() - countUpStart) / 1000)); }
  const rem = R.stepRemaining(S);
  if (rem == null) { lastSec = null; return; }
  if (curPhase === 'ready' && !cadStartBooked && block()?.format === 'cadence' && !R.isStepPaused(S)) {
    const ms = R.stepEndsAt(S) - Date.now();
    if (ms > 0 && ms < 700) { beep('start', ms / 1000); cadStartBooked = true; }
  }
  if (rem <= 0 && onStepDone) return runOut();
  updateTimer(rem, S.stepDur);
  /* a step seen for the first time; if it is already past halfway (a reopen),
     that cue has been and gone */
  if (S.stepStartedAt !== halfStepKey) {
    halfStepKey = S.stepStartedAt;
    saidHalf = rem <= Math.round(S.stepDur / 2); saidLastMin = rem <= 60; said10 = rem <= 10;
    saidThird = rem <= S.stepDur / 3 ? 2 : rem <= S.stepDur * 2 / 3 ? 1 : 0;
  }
  if (rem !== lastSec) {                       // a whole second ticked over
    lastSec = rem;
    ghostTick();
    audioWatch();   // every second: is the sound still alive?
    // halfway cue — only for a WORK effort of 1 minute or more
    /* CUES ON A LONG EFFORT. Halfway from 90 seconds up (a 1-minute EMOM
       saying "halfway" every minute was noise), 1 minute left from 3 minutes
       up, and a double beep 10 seconds out on anything of 30 seconds or more. */
    if (curStepKind === 'work' && rem > 0) {
      if (!saidHalf && S.stepDur >= 90 && rem <= Math.round(S.stepDur / 2)) { saidHalf = true; if (rem > 60 || S.stepDur < 180) say(pick('halfway') || t('Halfway.')); }
      /* a long effort gets a word at a third and two thirds (if recorded, and
         not on top of the halfway or last-minute calls) */
      if (S.stepDur >= 90 && saidThird < 2 && rem <= S.stepDur * (2 - saidThird) / 3) {
        saidThird++; const far = Math.abs(rem - S.stepDur / 2) > 8 && rem > 70; const w = far ? pick('push') : null; if (w) say(w);
      }
      if (!saidLastMin && S.stepDur >= 180 && rem <= 60) { saidLastMin = true; say(pick('minute') || t('1 minute left.')); }
      if (!said10 && S.stepDur >= 30 && rem <= 10 && rem > 3) { said10 = true; beep('warn'); buzz(30); flash(false); const ten = pick('ten'); if (ten) say(ten); }
    }
    if (rem <= 3 && rem > 0) {                  // 3 · 2 · 1 audible countdown
      beep('count'); buzz(20);
      if (curPhase === 'ready' && block()?.format === 'cadence') say(String(rem));
    }
  }
}
/* THE ACTIVE STEP RAN OUT. Usually a moment ago, and it gets its end beep.
   But a locked phone stops this ticker, so on the way back it can be minutes
   late with several steps' worth of workout gone by: 6 Tabata intervals, a
   hold and the rest after it. Each ended step hands its END time to the next
   (chainAt), and this keeps advancing, silently, until it reaches the step
   that is running right now. One beep then says "you are here". */
function runOut() {
  const late = Date.now() - (R.stepEndsAt(S) ?? Date.now()) > 2000;
  /* the push-up test's first rep beep IS the start; an end chime on top of
     it would blur the one sound that has to be clean */
  const intoCadence = curPhase === 'ready' && block()?.format === 'cadence';
  if (late) setMuted(true); else if (!intoCadence) { beep(curPhase === 'ready' ? 'go' : 'end'); buzz(60); flash(); }
  let guard = 0;
  try {
    do {
      const f = onStepDone; onStepDone = null; lastSec = null;
      chainAt = R.isStepPaused(S) ? null : R.stepEndsAt(S);
      R.clearStep(S);
      f();
      chainAt = null;
    } while (++guard < 2000 && onStepDone && R.stepRemaining(S) === 0);
  } finally {
    chainAt = null;
    if (late) { setMuted(false); beep('end'); buzz(60); }
  }
}

/* ---------------- block routing ---------------- */
function enterBlock(i, opts = {}) {
  const resuming = opts === true || opts.resuming;          // back-compat with enterBlock(i, true)
  const skipReady = opts.skipReady;
  S.bi = i;
  /* A reopen keeps the running step (its clock is the point) and the reps
     already typed this round. Only a fresh block wipes them. */
  if (!resuming) {
    S.ii = 0; S.si = 0; S.ci = 0; S.round = 1; S.sub = 'work'; S.amrapRounds = 0; S.amrapReps = null;
    S.iv = null; S.ivPhase = 'work'; S.blockStart = Date.now(); S.roundBuf = {}; S.laps = []; S.amrapSplits = []; S.amrapLog = []; S.amrapCur = null;
    S.ivLog = []; S.ivCur = null; S.ivCurAt = null;
    R.clearStep(S);
  }
  roundBuf = S.roundBuf || (S.roundBuf = {});
  onStepDone = null; R.save(S);
  const b = block();
  if (!S.captured[b.id]) buildEntries(b);
  if (resuming) return resumeScreen();
  if (skipReady) { beep('go'); say(b.name); return renderActive(); }
  renderGetReady();
}
/* back onto whichever screen was up when the app went away */
function resumeScreen() {
  if (S.screen === 'ready') return renderGetReady();
  if (S.screen === 'log') return renderLog();
  if (S.screen === 'summary') return renderSummary();
  if (S.screen === 'trans') return sectionNext();
  if (S.screen === 'feedback') return renderFeedback(finishSession);
  if (S.screen === 'amraplog') return renderAmrapLog();
  return renderActive();
}
/* "get set up" countdown before each block (skippable). 10 seconds unless
   the plan says otherwise; 0 skips it. */
const readySec = () => {
  const n = S.plan.getReady != null ? Number(S.plan.getReady) : 10;
  return block()?.format === 'cadence' ? Math.max(10, n) : n;    // the push-up test always gets its 10s briefing
};
function renderGetReady() {
  const b = block();
  if (readySec() <= 0) { beep('go'); return renderActive(); }
  onScreen('ready');
  shell(`<div class="now-ex getready"><div class="label">${t('Get ready')}</div><div class="name">${t(b.name)}</div>${b.format === 'cadence' ? `<div class="cad-start">${t('Start on the <b>double beep</b>')}</div>` : ''}
      ${S.plan.quick ? '' : `<div class="side">${b.role}</div>`}</div>
    <div class="timer-wrap">${timerSvg('ready')}</div>
    <div class="actionbar"><button class="btn lg" id="go">${t("I'm ready ▸")}</button></div>`);
  const begin = () => { R.clearStep(S); onStepDone = null; renderActive(); };
  if (beginStep(readySec(), 'rest', 'ready')) {
    beep('go');
    if (b.format === 'cadence') {
      /* short enough to finish before the spoken 3-2-1 */
      say(t("Push-up test. Start on the double beep. Then one push-up on every beep. I'll count."), 5500);
    } else say(S.plan.quick || String(b.name).includes('·') ? t('Get ready.') : `${t('Get ready.')} ${b.name}.`)   // a Training Timer's name is not a thing to read out;
  }
  onStepDone = begin;
  document.getElementById('go').addEventListener('click', () => {
    /* THE FIRST TAP IS THE ONLY MOMENT AUDIO CAN BE UNLOCKED.
       A session used to begin because somebody pressed something inside the
       app, so the AudioContext was already unlocked by that press. It now
       begins on PAGE LOAD - the dashboard hands over as index.html?run=<day>
       and boot() starts the workout - and a page load is not a user gesture.
       Every browser refuses to start audio or speech without one, so the
       context was created suspended and stayed there: no beeps, no voice,
       for the whole session, silently.
       This is that gesture. */
    initAudio();
    beep('go'); buzz(40);   // the start has a sound, tapped or counted down
    begin();
  });
}
function buildEntries(b) {
  S.captured[b.id] = (b.items || []).map(it => ({
    exId: it.exId, name: it.name, measure: it.measure, unit: UNIT[it.measure], load: it.load, noPR: it.noPR,
    sets: [],
  }));
  R.save(S);
}
const b0 = () => block();
function renderActive() {
  countUpStart = null;
  onScreen('active');
  const f = block().format;
  if (f === 'superset') return renderSuperset();
  if (f === 'circuit') return renderCircuit();
  if (f === 'amrap') return b0().bites ? renderBites() : renderAmrap();
  if (f === 'tabata' || f === 'emom') return renderInterval();
  if (f === 'fortime') return renderForTime();
  if (f === 'igyg') return renderIgyg();
  if (f === 'cadence') return renderCadence();
  if (f === 'skill') return renderSkill();
  if (f === 'benchmark' || f === 'max_test') return renderBenchmark();
  return renderSets();              // straight · tempo · isometric · yates · rest_pause
}
function completeBlock() {
  R.clearStep(S); onStepDone = null;
  const b = block();
  if (S.blockStart) { S.blockTimes[b.id] = Math.max(0, Math.round((Date.now() - S.blockStart) / 1000)); S.blockStart = null; R.save(S); }
  if (b.type === 'Mobility' || b.format === 'jointprep') return sectionNext();
  /* a Quick Timer flows straight on: no confirm screen between sets of
     intervals, and the finish screen already shows the result */
  if (S.plan.quick && (['tabata', 'emom', 'fortime', 'cadence', 'igyg'].includes(b.format) || b.bites)) return sectionNext();   // max reps (AMRAP) too: its reps were tapped in, the last check was the confirm
  if (['tabata', 'emom', 'fortime', 'cadence', 'igyg'].includes(b.format)) return renderSummary();
  return renderLog();          // amrap + sets + circuit → fully editable grouped log
}
/* short prescription line for the "up next" card (so you know time / sets before you start) */
function nextRx(b) {
  const it = b.items && b.items[0];
  if (b.format === 'amrap') return `AMRAP · ${b.minutes || 5} min${b.items && b.items.length === 1 ? ` · ${t('max reps')}` : ''}`;
  if (b.format === 'tabata') return `Tabata · ${t('{n} rounds', { n: b.rounds || 8 })} · ${t('{a} s on / {b} s off', { a: b.work || 20, b: b.rest ?? 10 })}`;
  if (b.label && b.intervals) return `${t(b.label)} · ${b.intervals} × ${b.work} s${b.rest ? ` / ${b.rest} s` : ''}`;
  if (b.format === 'emom') return `EMOM · ${b.rounds || 10} min`;
  if (b.format === 'fortime') return b.minutes ? `${t('For time')} · ${t('{n} min cap', { n: b.minutes })}` : t('For time');
  if (b.format === 'superset') return `${t('Superset')} · ${t('{n} rounds', { n: b.rounds || 3 })} · ${t('rest {n} s', { n: b.rest ?? 75 })}`;
  if (b.format === 'skill') return `${t('Skill')} · ${t2(b.items.length, '{n} drill', '{n} drills')}`;
  if (b.format === 'circuit') return `${t('{n} rounds', { n: b.rounds || 1 })} · ${t2(b.items.length, '{n} move', '{n} moves')}`;
  if (it) {
    if (it.toFailure || it.warmups) return `${it.warmups ? it.warmups + ' ' + t('warm-up') + ' → ' : ''}${t('all-out')}${it.reps ? ` (~${it.reps})` : ''}`;
    if (it.measure === 'hold') return `${it.sets || 1} × ${it.hold} s${it.rest ? ` · ${t('rest {t}', { t: fmt(it.rest) })}` : ''}`;
    return `${it.sets || 1} × ${it.reps ?? it.target ?? ''}${it.perSide ? t('/side') : ''}${it.rest ? ` · ${t('rest {t}', { t: fmt(it.rest) })}` : ''}`;
  }
  return '';
}
function sectionNext() {
  onStepDone = null;          // no clearStep: a reopen lands here mid-rest and keeps it
  if (isLastBlock()) return finishSession();
  onScreen('trans');
  const done = block();
  const next = S.plan.blocks[S.bi + 1];
  const firstItem = (next.items && next.items[0]) || { name: next.name };
  const exList = (next.items && next.items.length ? next.items.map(it => it.name) : [next.name]).slice(0, 6);
  const remaining = S.plan.blocks.slice(S.bi + 1);
  /* a block can say how long the break after it is (the Quick Timer's rest
     between sets); 0 goes straight on */
  const rest = done.restAfter ?? 60;
  if (rest <= 0) { enterBlock(S.bi + 1, { skipReady: true }); return; }
  const pct = Math.round(((S.bi + 1) / S.plan.blocks.length) * 100);
  // "2 main blocks · 1 finisher to go"
  const work = remaining.filter(b => /work/i.test(b.role)).length;
  const fin = remaining.filter(b => /finish/i.test(b.role)).length;
  const other = remaining.length - work - fin;
  const sp = [];
  if (work) sp.push(t2(work, '{n} main block', '{n} main blocks'));
  if (fin) sp.push(t('{n} finisher', { n: fin }));
  if (other) sp.push(t('{n} more', { n: other }));
  const summary = t('{x} to go', { x: sp.join(' · ') || t2(remaining.length, '{n} block', '{n} blocks') });
  const motiv = t(pct >= 80 ? 'Almost there. Finish strong. 🔥' : pct >= 50 ? "Past halfway. Hold the pace." : pct >= 25 ? "Locked in. Keep stacking blocks." : "Settle in. You've got this.");
  host.innerHTML = `
    <div class="screen run fade-in transscreen ${S.plan.coachMode ? 'bgn' : ''}">
      <div class="run-head">
        <button class="x back" id="backBtn">‹</button>
        <div class="blk">✓ ${t('{x} done', { x: t(done.name) })}</div>
        <div class="right"><span class="sessclock" id="sessClock">${fmt(R.sessionElapsed(S))}</span><button class="x pausebtn" id="pauseBtn" aria-label="Pause"><svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><rect x="1" y="1" width="4" height="14" rx="1.2"/><rect x="9" y="1" width="4" height="14" rx="1.2"/></svg></button><button class="x" id="exitBtn">✕</button></div>
      </div>

      <div class="trans-rest">
        <div class="eyebrow">${t('Rest')}</div>
        <div class="timer-wrap">${timerSvg('rest')}</div>
        <div class="btn-row tight"><button class="btn secondary" id="sub20">−20s</button><button class="btn secondary" id="add20">+20s</button></div>
      </div>

      <div class="hero-next" id="heroNext">
        <div class="hn-media"><div class="hn-play">▶</div><span class="hn-tag">${next.role} · up next</span></div>
        <div class="hn-body"><h2>${next.name}</h2><div class="hn-rx">${nextRx(next)}</div>${exList.length > 1 ? `<div class="hn-list">${exList.join(' · ')}</div>` : ''}</div>
      </div>

      <div class="left-card">
        <div class="lc-top"><span class="lc-summary">${summary}</span><span class="lc-pct">${pct}%</span></div>
        <div class="lc-bar"><div class="lc-fill" style="width:${pct}%"></div></div>
        <div class="lc-msg">${motiv}</div>
        <div class="lc-list">${remaining.map((bl, i) => `<div class="lc-row ${i === 0 ? 'up' : ''}"><span class="lc-bn">${bl.name}</span><span class="lc-role">${nextRx(bl)}</span></div>`).join('')}</div>
      </div>

      <div class="actionbar"><button class="btn lg" id="goNext">${t('Start {x} ▸', { x: next.name })}</button></div>
    </div>`;
  document.getElementById('exitBtn').addEventListener('click', confirmExit);
  document.getElementById('pauseBtn').addEventListener('click', pauseSession);
  document.getElementById('backBtn').addEventListener('click', backBlock);
  const begin = () => { R.clearStep(S); onStepDone = null; enterBlock(S.bi + 1, { skipReady: true }); };
  if (beginStep(rest, 'rest', 'trans')) say(t('Rest. Next, {x}.', { x: next.name })); onStepDone = begin;
  document.getElementById('add20').addEventListener('click', () => { S.stepDur += 20; R.save(S); });
  document.getElementById('sub20').addEventListener('click', () => { if (R.stepRemaining(S) > 25) { S.stepDur -= 20; R.save(S); } });
  document.getElementById('goNext').addEventListener('click', begin);
  document.getElementById('heroNext').addEventListener('click', () => openDemo(firstItem));
}
/* exercise demo overlay — wires the ▶ play button now; real clips drop in via demoUrl later */
function openDemo(item) {
  const ex = EXERCISES[item.exId] || {};
  const url = item.demoUrl || ex.demoUrl || videoEmbed(item.exId);
  const cue = item.cue || ex.cues || '';
  const q = encodeURIComponent(`${item.name || ex.name} ${t('form tutorial')}`);
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `
    <div class="overlay-card">
      <div class="eyebrow">${t('Demo')}</div>
      <h2 style="margin:6px 0 12px;">${item.name}</h2>
      ${url ? `<div class="video-wrap"><iframe src="${url}" frameborder="0" allow="autoplay; fullscreen" allowfullscreen></iframe></div>`
            : `<div class="video-stub"><div class="pl">▶</div><div>${t('Video coming soon')}</div>
                 <a class="ytlink" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">${t('Search YouTube meanwhile')}</a></div>`}
      <p class="cue-big">${cue}</p>
      <button class="btn" id="demoClose" style="margin-top:14px;">${t('Close')}</button>
    </div>`;
  host.appendChild(ov);
  ov.querySelector('#demoClose').addEventListener('click', () => ov.remove());
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
}

/* ---------------- shells ---------------- */
function shell(inner, { progress = true } = {}) {
  stopCadence();
  document.documentElement.classList.add('wm');   // Work Mode's look, whatever path drew this screen
  installHold();
  const b = block();
  const pct = overallPct();
  host.innerHTML = `
    <div class="screen run fade-in ${S.plan.coachMode ? 'bgn' : ''} ${S.plan.blocks.length === 1 ? 'single' : ''}">
      <div class="run-head">
        <button class="x back" id="backBtn" ${S.bi <= 0 ? 'disabled' : ''}>‹</button>
        <div class="blk">${new RegExp(`^${b.role}\\b`, 'i').test(b.name) ? t(b.name) : `${t(b.role)} · ${t(b.name)}`}</div>
        <div class="right"><span class="sessclock" id="sessClock">${fmt(R.sessionElapsed(S))}</span><button class="x pausebtn" id="pauseBtn" aria-label="Pause"><svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><rect x="1" y="1" width="4" height="14" rx="1.2"/><rect x="9" y="1" width="4" height="14" rx="1.2"/></svg></button><button class="x" id="exitBtn">✕</button></div>
      </div>
      <div class="wprog-row">
        <div class="wprog"><div class="wprog-fill" style="width:${pct}%"></div><span class="wprog-flag${pct >= 100 ? ' won' : ''}">🏁</span></div>
        <span class="wprog-pct">${pct}%</span>
      </div>
      <div class="blockstrip">${blockStrip()}</div>
      ${inner}
    </div>`;
  document.getElementById('exitBtn').addEventListener('click', confirmExit);
  document.getElementById('pauseBtn').addEventListener('click', pauseSession);
  document.getElementById('backBtn')?.addEventListener('click', backBlock);
  const now = host.querySelector('.bchip.now'); if (now) now.scrollIntoView({ inline: 'center', block: 'nearest' });
  reflectPause();
  requestAnimationFrame(fitNames);
}
/* tap anywhere on the timer circle to pause/resume that countdown (session clock keeps running) */
function reflectPause() {
  const paused = S && R.isStepPaused(S);
  document.querySelector('.timer')?.classList.toggle('paused', !!paused);
  const cap = document.getElementById('timerCap');
  if (cap) cap.textContent = (S && S.stepDur != null) ? (t(paused ? '❚❚ paused, tap to resume' : 'tap to pause')) : '';
}
/* overall workout completion (0–100), climbs with the clock */
function overallPct() {
  const n = S.plan.blocks.length || 1;
  return Math.min(100, Math.round(((S.bi + blockFrac()) / n) * 100));
}
function blockFrac() {
  const b = block(); if (!b) return 0;
  if (b.format === 'circuit' || b.format === 'superset') return Math.min(1, (S.round - 1) / (b.rounds || 1));
  if (['amrap', 'tabata', 'emom', 'skill', 'benchmark', 'max_test', 'fortime', 'cadence'].includes(b.format)) return 0.5;
  const items = b.items || []; const per = 1 / (items.length || 1);
  const item = items[S.ii] || {}; const total = b.format === 'yates' ? (item.warmups || 0) + 1 : (item.sets || 1);
  return Math.min(1, S.ii * per + (S.si / (total || 1)) * per);
}
/* done ✓ / now / next strip */
function blockStrip() {
  return S.plan.blocks.map((bl, i) => {
    const st = i < S.bi ? 'done' : i === S.bi ? 'now' : 'next';
    const nm = (bl.name || bl.role || '').replace(/—.*$/, '').trim();
    return `<div class="bchip ${st}">${st === 'done' ? '✓ ' : ''}${nm}</div>`;
  }).join('');
}
/* step back to the previous block (clears its log so it's re-done cleanly) */
function backBlock() {
  if (S.bi <= 0) return;
  const prev = S.plan.blocks[S.bi - 1];
  (S.captured[prev.id] || []).forEach(e => e.sets = []);
  R.clearStep(S); onStepDone = null; roundBuf = S.roundBuf = {};
  enterBlock(S.bi - 1);
}
function shellPlain(inner) {
  host.innerHTML = `<div class="screen fade-in center">
    <div class="run-head" style="justify-content:flex-end;"><span class="sessclock" id="sessClock">${fmt(R.sessionElapsed(S))}</span></div>
    ${inner}</div>`;
}
/* PAUSE THE WHOLE THING. The session clock, the running countdown and the
   push-up beat all stop; resume picks up exactly there. Persisted, so a
   phone call that ends with the app reloaded comes back still paused. */
function pauseSession() {
  if (!S || S.done || S.pausedAt) return;
  R.pauseStep(S); R.pause(S); buzz(30);
  try { speechSynthesis.cancel(); } catch (e) {}
  showPaused();
}
function showPaused() {
  paintPhase();
  document.getElementById('wmPaused')?.remove();
  const ov = document.createElement('div'); ov.className = 'wm-paused-ov'; ov.id = 'wmPaused';
  ov.innerHTML = `<div class="wm-paused-card">
    <div class="eyebrow">${t('Paused')}</div>
    <div class="wm-paused-t" id="pausedClock">${fmt(R.sessionElapsed(S))}</div>
    <p class="muted">${t('The clock is stopped. Take your time.')}</p>
    <button class="btn lg" id="wmResume">${t('Resume ▸')}</button>
    <div class="btn-row" style="margin-top:10px;"><button class="btn secondary" id="wmSettings">${t('Settings')}</button><button class="btn secondary" id="wmEnd">${t('End workout')}</button></div>
  </div>`;
  host.appendChild(ov);
  ov.querySelector('#wmResume').addEventListener('click', resumeSession);
  ov.querySelector('#wmSettings').addEventListener('click', () => openPrefs(host));
  ov.querySelector('#wmEnd').addEventListener('click', () => { ov.remove(); confirmExit(); });
}
function resumeSession() {
  if (!S) return;
  R.resumeStep(S); R.resume(S); initAudio(); beep('go'); buzz(30);
  document.getElementById('wmPaused')?.remove();
  paintPhase(); reflectPause(); tick();
}

/* Ending early used to throw the workout away while telling you it was
   saved. Now it is your call: keep what you did (it goes to history, PRs
   count), bin it, or change your mind. */
function confirmExit() {
  const logged = loggedSetCount();
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `
    <div class="overlay-card">
      <div class="eyebrow">${t('End workout')}</div>
      <h2 style="margin:6px 0 4px;">${t('Stop here?')}</h2>
      <p class="muted" style="margin:0 0 14px;">${logged
        ? t2(logged, "You've logged {n} set so far.", "You've logged {n} sets so far.")
        : t('Nothing logged yet.')}</p>
      ${logged ? `<button class="btn" id="exSave">${t('Save what I did')}</button>` : ''}
      <button class="btn ${logged ? 'ghost' : ''}" id="exDiscard" style="margin-top:8px;">${logged ? t('Discard it') : t('End workout')}</button>
      <button class="btn ghost" id="exKeep" style="margin-top:8px;">${t('Keep going')}</button>
    </div>`;
  host.appendChild(ov);
  ov.querySelector('#exSave')?.addEventListener('click', () => { ov.remove(); finishSession({ partial: true }); });
  ov.querySelector('#exDiscard').addEventListener('click', () => { ov.remove(); quit(); });
  ov.querySelector('#exKeep').addEventListener('click', () => { ov.remove(); if (S.pausedAt) showPaused(); });
}
function loggedSetCount() {
  return Object.values(S.captured || {}).flat()
    .reduce((n, e) => n + (e.sets || []).filter(s => s.value != null && s.value !== '').length, 0);
}

/* ---------------- timer + input fragments ---------------- */
/* THE RING. Drawn from the user's ring design (js/runner/ring.js: a preset
   from Timer settings, or one made in ring-lab.html). Same drawing for the
   get-ready, work and rest timers; only the phase colour changes. */
function timerSvg(cls) { ringBaseCss(); return ringHTML(cls); }
/* a new design picked mid-workout (pause → settings): swap the ring in place */
if (typeof document !== 'undefined') document.addEventListener('fj-ring-changed', () => {
  const t = document.querySelector('.timer-wrap .timer'); if (!t) return;
  const ph = t.classList.contains('rest') ? 'rest' : t.classList.contains('ready') ? 'ready' : 'work';
  t.outerHTML = timerSvg(ph); lastSec = null; if (S && !S.done) tick();
});
function updateTimer(rem, total) {
  const r = RING_R, c = 2 * Math.PI * r;   // RING_R from ring.js
  const fillEl = document.getElementById('timerFill'), txt = document.getElementById('timerText');
  let shown = rem, frac = total > 0 ? rem / total : 0;
  if (countUpDisplay) {
    shown = total - rem;
    const ft = document.getElementById('ftTotal');
    if (ft) ft.textContent = fmt(shown);
    const last = (S.laps || []).at(-1);
    if (last != null) shown = Math.max(0, upElapsed() - last);
    /* no cap: the ring sweeps once a minute, like a second hand */
    frac = total >= NO_CAP ? (shown % 60) / 60 : shown / total;
  }
  if (txt) txt.textContent = fmt(shown);
  const segRoot = document.querySelector('.timer-wrap .timer');
  /* SEGMENTS GO ONE AT A TIME. Whole seconds dropped 3 at once on a 20s
     step (60 segments); the exact time left drops each on its own beat. */
  if (!countUpDisplay && +(segRoot?.dataset?.seg || 0) && total > 0) { const ex = R.stepRemainingExact?.(S); if (ex != null) frac = ex / total; }
  frac = snapToSegments(segRoot, frac);   // segmented ring: whole segments only
  if (fillEl) fillEl.style.strokeDashoffset = String(c * (1 - frac));
  document.querySelectorAll('.timer-wrap .timer .core').forEach(el => { el.style.strokeDashoffset = String(c * (1 - frac)); });   // the core and its halo
  document.getElementById('timerGlare')?.classList.toggle('off', frac < 0.16);   // no glare floating past the end of the tube
  const paused = R.isStepPaused(S);
  const cap = document.getElementById('timerCap'); if (cap) cap.textContent = t(paused ? '❚❚ paused, tap to resume' : 'tap to pause');
  document.querySelector('.timer')?.classList.toggle('paused', paused);
}
function bigEditable(val, unit) {
  const step = /^(sec|s|seconds?)\b/i.test(String(unit || '').trim()) ? 5 : 1;   // a hold moves 5 seconds a tap
  return `<div class="big-edit" data-step="${step}"><button class="rnd" id="decBig">−</button>
    <div><input class="big-input" id="bigVal" type="number" inputmode="numeric" value="${val}" onfocus="this.select()"/><div class="unit">${unit}</div></div>
    <button class="rnd" id="incBig">+</button></div>`;
}
function wireBig() {
  const inp = document.getElementById('bigVal');
  const set = v => { curVal = Math.max(0, v); if (inp) inp.value = curVal; };
  const k = Number(document.querySelector('.big-edit')?.dataset.step) || 1;
  const go = d => { const v = Number(inp?.value) || 0; set(d > 0 ? Math.floor(v / k) * k + k : Math.ceil(v / k) * k - k); buzz(15); };
  document.getElementById('decBig')?.addEventListener('click', () => go(-1));
  document.getElementById('incBig')?.addEventListener('click', () => go(1));
  inp?.addEventListener('input', () => { curVal = Math.max(0, Number(inp.value) || 0); });
  inp?.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
}

/* ---------------- SETS (straight / tempo / isometric / yates / rest_pause) ---------------- */
/* last session's FULL sequence for this lift (warm-ups → work) so you can replicate + push */
function lastTimeLine(item) {
  if (!item || !item.exId) return '';
  const seq = store.getLastSets(item.exId);
  if (!seq || !seq.sets.length) return '';
  const uni = item.laterality === 'unilateral' || item.perSide;
  const parts = [];
  if (uni) {
    for (let i = 0; i < seq.sets.length; i += 2) {
      const a = seq.sets[i], b = seq.sets[i + 1];
      const w = a?.weight ?? b?.weight;
      parts.push(`${a ? `${a.side || 'L'}${a.value}` : ''}${b ? ` ${b.side || 'R'}${b.value}` : ''}${w ? ` @${w}` : ''}`.trim());
    }
  } else {
    for (const s of seq.sets) parts.push(`${s.value}${s.weight ? `@${s.weight}` : ''}`);
  }
  return `<div class="lasttime"><span class="lt-lbl">${t('last time')}</span> ${parts.join(' · ')}</div>`;
}
/* "beat last time" target on a top set — big & glanceable (weight pops, plain wording) */
function failureTarget(item) {
  const pr = item.exId ? store.getPR(item.exId) : null;
  let beat = '';
  if (pr) {
    if (pr.weight != null) {
      beat = (pr.l != null || pr.r != null)
        ? `<span class="w">${pr.weight}</span> lb · L${pr.l ?? '–'} R${pr.r ?? '–'}`
        : `<span class="w">${pr.weight}</span> lb · ${t('{n} reps', { n: pr.value })}`;
    } else {
      beat = `<span class="w">${pr.value}</span> ${pr.unit === 'sec' ? t('sec hold') : t(pr.unit)}`;
    }
  }
  // warm-ups done this session → a small ramp line
  const sets = (S.captured[block().id]?.[S.ii]?.sets || []).filter(s => s.value != null);
  const weights = [...new Set(sets.map(s => Number(s.weight)).filter(w => w > 0))];
  const warm = weights.length ? `${weights.join(' → ')} lb` : (sets.length ? [...new Set(sets.map(s => s.value))].join(' · ') : '');
  if (!beat && !warm) return '';
  return `<div class="failure-target">
    ${beat ? `<div class="ft-beat"><span class="ft-lbl">${t('🏆 best set, beat it')}</span><span class="ft-val">${beat}</span></div>` : `<div class="ft-beat first"><span class="ft-lbl">${t('first time, set the bar 💪')}</span></div>`}
    ${warm ? `<div class="ft-warm">${t('warm-ups today')} · ${warm}</div>` : ''}
  </div>`;
}
function renderSets() {
  countUpStart = null;
  const b = block();
  const item = b.items[S.ii];
  if (!item) return completeBlock();
  const unit = UNIT[item.measure];
  const isYates = b.format === 'yates';
  const warmups = isYates ? (item.warmups || 0) : 0;
  const totalSets = isYates ? warmups + 1 : (item.sets || 1);
  const setNo = S.si + 1;
  const failureSet = isYates && S.si === totalSets - 1;
  const label = isYates ? (failureSet ? t('ALL-OUT SET, to failure') : t('Warm-up {a}/{b}', { a: setNo, b: warmups })) : t('Set {a} / {b}', { a: setNo, b: totalSets });

  if (S.sub === 'rest') return renderRest(item);

  if (item.measure === 'hold') {                       // isometric / hold set → auto countdown
    const target = item.hold || 30;
    shell(`<div class="now-ex"><div class="label">${label}</div><div class="name">${item.name}</div></div>${exActions(item)}
      ${lastTimeLine(item)}
      <div class="timer-wrap">${timerSvg('buffer')}</div>
      <div class="actionbar"><button class="btn ghost" id="skip">${t('Skip ▸')}</button></div>`);
    document.getElementById('skip').addEventListener('click', () => { R.clearStep(S); onStepDone = null; capture(target); afterSet(); });
    if (beginStep(target, 'work', 'hold')) say(t('{x}. Hold it.', { x: item.name })); onStepDone = () => { capture(target); afterSet(); };
  } else {                                              // reps set → tap-to-type, weight + R/L
    const weighted = item.load === 'weighted';
    const uni = item.laterality === 'unilateral' || item.perSide;
    /* THE SET YOU ARE ON, WHEN THE COACH WROTE THEM SEPARATELY. Without
       a plan every set shows the same target, which is right for
       "3 x 10" and wrong for a top set with back-offs — the shape most
       real strength work has. */
    const step = Array.isArray(item.plan) ? item.plan[S.si] : null;
    const base = failureSet ? (item.reps || 0)
               : (step && step.reps != null ? step.reps : (item.reps || item.target || 0));
    curVal = base;
    /* WHAT YOU DID LAST TIME, OR WHAT THE COACH SAID TO START AT.

       This only ever offered the last logged weight, which is exactly
       right for a movement with a history and blank for one without — so
       the first session on anything new opened an empty box and the
       coach's intended load lived nowhere. A prescribed weight fills it
       when there is no history; history still wins once there is one,
       because by then the person's own numbers are the better answer. */
    /* a weight written for THIS set outranks both the log and the
       movement-wide starting weight, because it is the most specific
       thing anybody said */
    const lastW = (step && step.weight != null) ? step.weight
                : (item.exId ? (store.getLast(item.exId)?.weight ?? '') : '') || (item.weight ?? '');
    const wField = weighted
      ? `<div class="wfield"><input id="wMain" type="number" inputmode="decimal" placeholder="${t('weight')}" value="${lastW}" onfocus="this.select()"/><span class="u">${wu()}</span></div>` : '';
    const inputArea = uni
      ? `<div class="sides">
           <div class="side-col"><div class="lbl">${t('Left')}</div><input class="big-input" id="valL" type="number" inputmode="numeric" value="${base}" onfocus="this.select()"/></div>
           <div class="side-col"><div class="lbl">${t('Right')}</div><input class="big-input" id="valR" type="number" inputmode="numeric" value="${base}" onfocus="this.select()"/></div>
         </div><div class="center unit">${unit} · per side</div>`
      : `<div class="target">${bigEditable(base, `${t(unit)} · ${t('tap to type')}`)}</div>`;
    const showTarget = failureSet || (!isYates && weighted && setNo === 1);   // top set → show what to beat
    shell(`<div class="now-ex"><div class="label">${label}</div><div class="name">${item.name}</div>${item.tempo ? `<div class="side">${t('tempo')} ${item.tempo}</div>` : ''}</div>${exActions(item)}
      ${lastTimeLine(item)}
      ${showTarget ? failureTarget(item) : ''}
      ${inputArea}${wField}
      <div class="actionbar"><button class="btn lg" id="done">${failureSet ? t('Failure set done ✓') : t('Set done ✓')}</button></div>`);
    if (!uni) wireBig();
    document.querySelectorAll('.big-input, #wMain').forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') el.blur(); }));
    document.getElementById('done').addEventListener('click', () => {
      buzz(40);
      const w = weighted ? numAt('wMain') : null;
      if (uni) { capture(numAt('valL') ?? base, w, 'L'); capture(numAt('valR') ?? base, w, 'R'); }
      else capture(curVal, w);
      afterSet();
    });
  }
}
/* AMRAP / interval blocks log a rounds-completed count so they appear in history */
function captureRounds(n) {
  const arr = S.captured[block().id] || [];
  arr.forEach(e => { e.sets = [{ value: Number(n) || 0 }]; e.rounds = true; e.unit = 'rounds'; });
  R.save(S);
}
function capture(val, weight, side) {
  const rec = { value: val };
  if (weight != null && !Number.isNaN(weight)) rec.weight = weight;
  if (side) rec.side = side;
  S.captured[block().id][S.ii].sets.push(rec); R.save(S);
}
function afterSet() {
  const b = block(); const item = b.items[S.ii];
  const total = b.format === 'yates' ? (item.warmups || 0) + 1 : (item.sets || 1);
  if (S.si < total - 1) { S.si += 1; S.sub = 'rest'; R.save(S); return renderRest(item); }
  if (S.ii < b.items.length - 1) { S.ii += 1; S.si = 0; S.sub = 'rest'; R.save(S); return renderRest(item); }
  completeBlock();
}
/* the whole current block as a checklist — done ✓ / now / left, with set dots */
function blockProgress() {
  const b = block();
  const rows = b.items.map((it, ii) => {
    const total = b.format === 'yates' ? (it.warmups || 0) + 1 : (it.sets || 1);
    const perSet = (it.laterality === 'unilateral' || it.perSide) ? 2 : 1;
    const logged = (S.captured[b.id]?.[ii]?.sets || []).filter(s => s.value != null).length;
    const done = Math.floor(logged / perSet);
    const cur = ii === S.ii;
    const dots = Array.from({ length: total }, (_, si) => {
      const cls = si < done ? 'done' : (cur && si === S.si ? 'now' : 'todo');
      const yatesFail = b.format === 'yates' && si === total - 1;
      return `<span class="setdot ${cls}">${si < done ? '✓' : (yatesFail ? '★' : si + 1)}</span>`;
    }).join('');
    const allDone = done >= total;
    return `<div class="bp-row ${cur ? 'cur' : ''} ${allDone ? 'fin' : ''}"><span class="bp-name">${it.name}</span><span class="bp-dots">${dots}</span></div>`;
  }).join('');
  return `<div class="bp-head">${t('This block: ✓ done · ● now · left')}</div><div class="blockprog">${rows}</div>`;
}
function renderRest(prevItem) {
  const b = block();
  const isYates = b.format === 'yates';
  // rest:0 means NO rest (continuous) — only fall back to a default when rest is unset.
  // `Number(0) || 60` would wrongly become 60, so test for null explicitly.
  const suggested = prevItem.rest != null ? Number(prevItem.rest) : (isYates ? 120 : 60);
  const resume = () => block().format === 'skill' ? renderSkill() : renderSets();
  if (suggested <= 0) { S.sub = 'work'; R.save(S); return resume(); }
  shell(`<div class="now-ex"><div class="label">${t('Rest')}</div><div class="name">${t('Recover')}</div></div>
    <div class="timer-wrap">${timerSvg('rest')}</div>
    ${blockProgress()}
    <div class="actionbar"><div class="btn-row">
      <button class="btn secondary" id="sub20">−20s</button><button class="btn secondary" id="add20">+20s</button>
      <button class="btn" id="skip">${t('Skip ▸')}</button></div></div>`);
  if (beginStep(suggested, 'rest', 'rest')) say(t('Rest. {n} seconds.', { n: suggested }));
  onStepDone = () => { S.sub = 'work'; R.save(S); resume(); };
  document.getElementById('add20').addEventListener('click', () => { S.stepDur += 20; R.save(S); });
  document.getElementById('sub20').addEventListener('click', () => { if (R.stepRemaining(S) > 25) { S.stepDur -= 20; R.save(S); } });
  document.getElementById('skip').addEventListener('click', () => { R.clearStep(S); onStepDone = null; S.sub = 'work'; R.save(S); resume(); });
}

/* ---------------- SKILL — a sequence of drills (practice-timer or sets×hold/reps) ---------------- */
function renderSkill() {
  const b = block(); const item = b.items[S.ii];
  if (!item) return completeBlock();
  if (S.sub === 'rest') return renderRest(item);
  const n = b.items.length;
  const drillList = b.items.map((it, i) => `<div class="ci ${i === S.ii ? 'active' : ''}">${rowVid(it)}<span class="nm">${it.name}</span><span class="tg">${it.minutes ? it.minutes + ' min' : (it.sets || 1) + '×' + (it.measure === 'hold' ? (it.hold || 20) + 's' : (it.reps || 5))}</span></div>`).join('');
  const head = `<div class="now-ex"><div class="label">${t('Skill')} ${S.ii + 1}/${n}${item.minutes ? ` · ${t('practice')}` : ` · ${t('set {a}/{b}', { a: S.si + 1, b: item.sets || 3 })}`}</div><div class="name">${item.name}</div></div>${exActions(item)}`;

  if (item.minutes) {                         // freeform practice block for this drill
    shell(`${head}<div class="timer-wrap">${timerSvg('buffer')}</div><div class="circuit-list">${drillList}</div>
      <div class="actionbar"><button class="btn" id="doneSkill">${t('Done ▸')}</button></div>`);
    if (beginStep(item.minutes * 60, 'work', 'skillmin')) say(`${item.name}.`);
    const adv = () => { R.clearStep(S); onStepDone = null; afterSkillItem(); };
    onStepDone = adv;
    document.getElementById('doneSkill').addEventListener('click', adv);
  } else if (item.measure === 'hold') {        // timed-hold drill (e.g. wall handstand / front lever tuck)
    shell(`${head}<div class="timer-wrap">${timerSvg('buffer')}</div><div class="circuit-list">${drillList}</div>
      <div class="actionbar"><button class="btn ghost" id="skip">${t('Skip ▸')}</button></div>`);
    if (beginStep(item.hold || 20, 'work', 'skillhold')) say(t('{x}. Hold.', { x: item.name }));
    const adv = () => { capture(item.hold || 20); afterSkillSet(item); };
    onStepDone = adv;
    document.getElementById('skip').addEventListener('click', () => { R.clearStep(S); onStepDone = null; adv(); });
  } else {                                      // reps drill (e.g. negatives)
    curVal = item.reps || 0;
    shell(`${head}<div class="target">${bigEditable(curVal, UNIT[item.measure])}</div><div class="circuit-list">${drillList}</div>
      <div class="actionbar"><button class="btn lg" id="done">${t('Set done ✓')}</button></div>`);
    wireBig();
    document.getElementById('done').addEventListener('click', () => { buzz(40); capture(curVal); afterSkillSet(item); });
  }
}
function afterSkillSet(item) {
  const total = item.sets || 3;
  if (S.si < total - 1) { S.si += 1; S.sub = 'rest'; R.save(S); return renderRest(item); }
  afterSkillItem();
}
function afterSkillItem() {
  S.si = 0; S.sub = 'work';
  if (S.ii < block().items.length - 1) { S.ii += 1; R.save(S); renderSkill(); }
  else completeBlock();
}

/* ---------------- SUPERSET (A1 → A2 with no rest, then one rest, repeat) ----------------
   Modelled on the circuit runner but it logs WEIGHT per round, because on
   machines the load is the whole progression story. Reuses S.ci (which move
   in the pair) and S.round (which time through). */
function supersetRounds(b) { return b.rounds || 3; }
function pairStrip(b) {
  return `<div class="pairstrip">${b.items.map((it, i) => {
    const tgt = it.measure === 'hold' ? `${it.hold}s` : `${it.repsText || it.reps} ${UNIT[it.measure]}`;
    return `<div class="pi ${i === S.ci ? 'active' : ''} ${i < S.ci ? 'done' : ''}">
      <span class="pl">${it.pair || String.fromCharCode(65 + i)}</span>
      <span class="nm">${it.name}</span><span class="tg">${tgt}</span>${rowVid(it)}</div>`;
  }).join('')}</div>`;
}
function renderSuperset() {
  const b = block();
  if (S.ci == null) S.ci = 0;
  const item = b.items[S.ci];
  if (!item) return completeBlock();
  if (S.sub === 'rest') return renderSupersetRest();
  if (S.sub === 'buffer') return renderBuffer();

  const rounds = supersetRounds(b);
  if (rounds > 1 && S.round === rounds && S.ci === 0) sayOnce(`last|${S.bi}`, t('Last round.'));
  const dots = Array.from({ length: rounds }, (_, i) =>
    `<div class="r ${i + 1 < S.round ? 'done' : i + 1 === S.round ? 'now' : ''}">${i + 1}</div>`).join('');
  const label = `${item.pair || ''} · ${t('round {a} / {b}', { a: S.round, b: rounds })}`;
  const noRestHint = S.ci < b.items.length - 1
    ? `<div class="ss-hint">${t('No rest. Go straight into {x}', { x: b.items[S.ci + 1].name })}</div>`
    : `<div class="ss-hint">${t('Then rest {n} sec', { n: b.rest ?? 75 })}</div>`;

  if (item.measure === 'hold') {                       // e.g. chin-up top hold, dip support hold
    const target = item.hold || 20;
    shell(`<div class="rounds">${dots}</div>
      <div class="now-ex"><div class="label">${label}</div><div class="name">${item.name}</div></div>${exActions(item)}
      ${lastTimeLine(item)}
      <div class="timer-wrap">${timerSvg('buffer')}</div>
      ${pairStrip(b)}${noRestHint}<div class="spacer" style="height:86px;"></div>
      <div class="actionbar"><button class="btn ghost" id="skip">${t('Skip ▸')}</button></div>`);
    const adv = () => { roundBuf[S.ci] = { value: target }; afterSupersetItem(); };
    if (beginStep(target, 'work', 'sshold')) say(t('{x}. Hold.', { x: item.name }));
    onStepDone = adv;
    document.getElementById('skip').addEventListener('click', () => { R.clearStep(S); onStepDone = null; adv(); });
    return;
  }

  const weighted = item.load === 'weighted';
  const base = Number(item.reps) || 0;
  curVal = base;
  /* same rule as the straight-set path: history first, the coach's
     starting weight when there is none */
  const lastW = (item.exId ? (store.getLast(item.exId)?.weight ?? '') : '') || (item.weight ?? '');
  const wField = weighted
    ? `<div class="wfield"><input id="wMain" type="number" inputmode="decimal" placeholder="${t('weight')}" value="${lastW}" onfocus="this.select()"/><span class="u">${wu()}</span></div>` : '';
  const unitLbl = `${t(UNIT[item.measure])}${item.repsText ? ` · ${t('aim {x}', { x: item.repsText })}` : ''}`;
  shell(`<div class="rounds">${dots}</div>
    <div class="now-ex"><div class="label">${label}</div><div class="name">${item.name}</div></div>${exActions(item)}
    ${lastTimeLine(item)}
    <div class="target">${bigEditable(base, unitLbl)}</div>${wField}
    ${pairStrip(b)}${noRestHint}<div class="spacer" style="height:86px;"></div>
    <div class="actionbar"><button class="btn lg" id="done">${S.ci >= b.items.length - 1 ? t('Round done ✓') : t('Next ▸')}</button></div>`);
  wireBig();
  document.querySelectorAll('.big-input, #wMain').forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') el.blur(); }));
  document.getElementById('done').addEventListener('click', () => {
    buzz(40);
    roundBuf[S.ci] = { value: curVal, weight: weighted ? numAt('wMain') : null };
    afterSupersetItem();
  });
}
function afterSupersetItem() {
  const b = block();
  if (S.ci < b.items.length - 1) {
    S.ci += 1;
    // A pair still means moving to the second machine. transition>0 gives a
    // short set-up countdown (skippable with "Go now") so the screen names the
    // next move instead of jumping straight into it. It is a set-up, not a rest.
    const useBuffer = Number(b.transition) > 0;
    S.sub = useBuffer ? 'buffer' : 'work'; R.save(S);
    return useBuffer ? renderBuffer() : renderSuperset();
  }
  endSupersetRound();
}
function endSupersetRound() {
  const b = block();
  b.items.forEach((it, i) => {
    const r = roundBuf[i] || { value: it.hold ?? it.reps ?? 0 };
    const rec = { value: r.value };
    if (r.weight != null && !Number.isNaN(r.weight)) rec.weight = r.weight;
    S.captured[b.id][i].sets.push(rec);
  });
  R.save(S); buzz(60); say(t('Round {n} done.', { n: S.round }));
  if (S.round < supersetRounds(b)) { S.sub = 'rest'; R.save(S); return renderSupersetRest(); }
  completeBlock();
}
function renderSupersetRest() {
  const b = block(); const rest = b.rest ?? 75;
  const rounds = supersetRounds(b);
  const dots = Array.from({ length: rounds }, (_, i) =>
    `<div class="r ${i + 1 <= S.round ? 'done' : i + 1 === S.round + 1 ? 'now' : ''}">${i + 1 <= S.round ? '✓' : i + 1}</div>`).join('');
  const justDid = b.items.map((it, i) => {
    const last = S.captured[b.id][i].sets.at(-1);
    const v = it.measure === 'hold' ? `${last?.value ?? '–'} s` : t('{n} reps', { n: last?.value ?? '–' });
    return `<div class="ci"><span class="nm">${it.pair ? it.pair + ' · ' : ''}${it.name}</span><span class="tg">${v}${last?.weight != null ? ` @ ${last.weight} ${wu()}` : ''}</span></div>`;
  }).join('');
  shell(`<div class="center"><div class="eyebrow">${t('Round {a} of {b} done · rest', { a: S.round, b: rounds })}</div></div>
    <div class="rounds">${dots}</div>
    <div class="timer-wrap" style="margin:6px 0;">${timerSvg('rest')}</div>
    <div class="circuit-list">${justDid}</div>
    <div class="rir-note">${t('Leave 2 to 3 reps in the tank. Never to failure.')}</div>
    <div class="actionbar"><div class="btn-row">
      <button class="btn secondary" id="sub20">−20s</button><button class="btn secondary" id="add20">+20s</button>
      <button class="btn" id="nextRound">${t('Round {n} ▸', { n: S.round + 1 })}</button></div></div>`);
  const proceed = () => {
    R.clearStep(S); onStepDone = null;
    S.round += 1; S.ci = 0; roundBuf = S.roundBuf = {}; S.sub = 'work'; R.save(S);
    renderSuperset();
  };
  if (beginStep(rest, 'rest', 'ssrest')) say(t('Rest. {n} seconds.', { n: rest }));
  onStepDone = proceed;
  document.getElementById('add20').addEventListener('click', () => { S.stepDur += 20; R.save(S); });
  document.getElementById('sub20').addEventListener('click', () => { if (R.stepRemaining(S) > 25) { S.stepDur -= 20; R.save(S); } });
  document.getElementById('nextRound').addEventListener('click', proceed);
}

/* ---------------- CIRCUIT (rounds; hold items auto-TUT; log during inter-round rest) ---------------- */
function renderCircuit() {
  const b = block(); const item = b.items[S.ci || (S.ci = 0)];
  if (S.sub === 'roundrest') return renderRoundRest();
  if (S.sub === 'buffer') return renderBuffer();
  if ((b.rounds || 1) > 1 && S.round === b.rounds && S.ci === 0) sayOnce(`last|${S.bi}`, t('Last round.'));
  const unit = UNIT[item.measure];
  const dots = Array.from({ length: b.rounds || 1 }, (_, i) => `<div class="r ${i + 1 < S.round ? 'done' : i + 1 === S.round ? 'now' : ''}">${i + 1}</div>`).join('');
  const ps = it => (it.laterality === 'unilateral' || it.perSide) && !it.side ? ' /side' : '';
  const list = b.items.map((it, i) => `<div class="ci ${i === S.ci ? 'active' : ''}">${rowVid(it)}<span class="nm">${it.name}${it.side ? ' ' + it.side : ''}</span><span class="tg">${it.measure === 'hold' ? it.hold + 's' : (it.reps ?? it.target) + ' ' + UNIT[it.measure] + ps(it)}</span></div>`).join('');
  const uniNote = (item.laterality === 'unilateral' || item.perSide) && !item.side ? ' · per side' : '';

  if (item.measure === 'hold') {
    shell(`<div class="rounds">${dots}</div><div class="now-ex"><div class="label">${t('Round {a} / {b}', { a: S.round, b: b.rounds })}</div><div class="name">${item.name}${item.side ? ' ' + item.side : ''}</div></div>${exActions(item)}
      <div class="timer-wrap">${timerSvg('buffer')}</div><div class="circuit-list">${list}</div>
      <div class="actionbar"><button class="btn ghost" id="skip">${t('Skip ▸')}</button></div>`);
    if (beginStep(item.hold || 30, 'work', 'chold')) say(t('{x}. Go.', { x: item.name }));
    const adv = () => { roundBuf[S.ci] = item.hold; afterCircuitItem(); };
    onStepDone = adv;
    document.getElementById('skip').addEventListener('click', () => { R.clearStep(S); onStepDone = null; adv(); });
  } else {
    curVal = Number(roundBuf[S.ci] ?? item.reps ?? item.target) || 0;
    shell(`<div class="rounds">${dots}</div><div class="now-ex"><div class="label">${t('Round {a} / {b}', { a: S.round, b: b.rounds })}</div><div class="name">${item.name}</div></div>${exActions(item)}
      <div class="target">${bigEditable(curVal, unit + uniNote)}</div><div class="circuit-list">${list}</div>
      <div class="actionbar"><div class="btn-row">
        <button class="btn ghost" id="skipEx">${t('Skip')}</button>
        <button class="btn lg" id="next">${S.ci >= b.items.length - 1 ? t('Round done ✓') : t('Next ▸')}</button></div></div>`);
    wireBig();
    document.getElementById('next').addEventListener('click', () => { buzz(40); roundBuf[S.ci] = curVal; afterCircuitItem(); });
    document.getElementById('skipEx').addEventListener('click', () => { roundBuf[S.ci] = 0; afterCircuitItem(); });
  }
}
function renderBuffer() {
  const b = block(); const next = b.items[S.ci];
  // resume into whichever renderer owns this block — a superset uses the
  // buffer too, so this can no longer assume a circuit
  const resume = () => (block().format === 'superset' ? renderSuperset() : renderCircuit());
  shell(`<div class="now-ex"><div class="label">${t('Get ready')}</div><div class="name">${next.name}</div></div>
    <div class="timer-wrap">${timerSvg('buffer')}</div>
    <div class="actionbar"><button class="btn" id="go">${t('Go now ▸')}</button></div>`);
  const secsBefore = Number(b.transition) > 0 ? Number(b.transition) : 8;   // 8s default set-up before a hold
  if (beginStep(secsBefore, 'rest', 'buffer')) say(t('Next. {x}.', { x: next.name }));
  onStepDone = () => { S.sub = 'work'; R.save(S); resume(); };
  document.getElementById('go').addEventListener('click', () => { R.clearStep(S); onStepDone = null; S.sub = 'work'; R.save(S); resume(); });
}
function afterCircuitItem() {
  const b = block();
  if (S.ci < b.items.length - 1) {
    S.ci += 1;
    const nextItem = b.items[S.ci];
    // Set-up buffer (never a rest). A block with transition>0 (the warm-up) gets
    // the buffer before EVERY exercise so it flows continuously with just a short
    // "get into position" countdown. Otherwise it appears only before a hold.
    const useBuffer = Number(b.transition) > 0 || !!(nextItem && nextItem.measure === 'hold');
    S.sub = useBuffer ? 'buffer' : 'work'; R.save(S);
    return useBuffer ? renderBuffer() : renderCircuit();
  }
  endRound();
}
function endRound() {
  const b = block();
  b.items.forEach((it, i) => S.captured[b.id][i].sets.push({ value: roundBuf[i] ?? (it.hold ?? it.reps ?? it.target) }));
  R.save(S); buzz(60); say(t('Round {n} done.', { n: S.round }));
  if (S.round < (b.rounds || 1)) {
    if ((b.roundRest ?? 30) > 0) { S.sub = 'roundrest'; R.save(S); renderRoundRest(); }
    else { S.round += 1; S.ci = 0; roundBuf = S.roundBuf = {}; S.sub = 'work'; R.save(S); renderCircuit(); }
  } else completeBlock();          // last round → editable log (every round adjustable)
}
function renderRoundRest() {
  const b = block(); const rest = Number(b.roundRest) || 30;
  const rows = b.items.map((it, i) => logRow(it, `rr_${i}`, S.captured[b.id][i].sets.at(-1)?.value)).join('');
  const roundDots = Array.from({ length: b.rounds || 1 }, (_, i) => `<div class="r ${i + 1 <= S.round ? 'done' : i + 1 === S.round + 1 ? 'now' : ''}">${i + 1 <= S.round ? '✓' : i + 1}</div>`).join('');
  shell(`<div class="center"><div class="eyebrow">${t('Round {a} of {b} done · rest', { a: S.round, b: b.rounds })}</div></div>
    <div class="rounds">${roundDots}</div>
    <div class="timer-wrap" style="margin:6px 0;">${timerSvg('rest')}</div>
    <div class="card logcard">${rows}</div>
    <div class="actionbar"><button class="btn lg" id="nextRound">${t('Start round {n} ▸', { n: S.round + 1 })}</button></div>`, { progress: false });
  const proceed = () => {
    b.items.forEach((it, i) => { const v = readInput(`rr_${i}`); if (v != null) S.captured[b.id][i].sets[S.captured[b.id][i].sets.length - 1].value = v; });
    R.clearStep(S); onStepDone = null; S.round += 1; S.ci = 0; roundBuf = S.roundBuf = {}; S.sub = 'work'; R.save(S); renderCircuit();
  };
  beginStep(rest, 'rest', 'roundrest'); onStepDone = proceed;
  document.getElementById('nextRound').addEventListener('click', proceed);
}

/* ---------------- AMRAP (count-up window; tap rounds) ---------------- */
function renderAmrap() {
  const b = block(); const mins = b.minutes || 5;
  const single = b.items.length === 1 && !b.countRounds;   // single-exercise max-out → log reps, not rounds
  if (beginStep(mins * 60, 'work', 'amrap')) { say(`${single ? t('Max reps.') : t('As many rounds as possible.')}${mins > 1 ? ' ' + t('{n} minutes.', { n: mins }) : ''} ${t('Go.')}`); }
  const finish = () => {
    R.clearStep(S); onStepDone = null;
    if (single) { S.captured[b.id][0].sets = [{ value: curVal }]; R.save(S); return completeBlock(); }
    /* named moves: every round's reps, editable, because the last rounds
       are rarely the reps you planned */
    if (!b.countRounds && b.items.some(it => it.reps)) { S.blockTimes[b.id] = S.blockTimes[b.id] || Math.round((Date.now() - (S.blockStart || Date.now())) / 1000); S.blockStart = null; return renderAmrapLog(); }
    captureRounds(S.amrapRounds);
    (S.captured[b.id] || []).forEach(e => { e.amrap = { rounds: S.amrapRounds, extra: 0, splits: amrapTimes() }; });
    completeBlock();
  };
  onStepDone = finish;

  if (single) {
    const it = b.items[0];
    if (S.amrapReps == null) S.amrapReps = 0;
    curVal = S.amrapReps;
    shell(`<div class="now-ex"><div class="label">${t('Max reps')} · ${mins} min</div><div class="name">${it.name}</div></div>${exActions(it)}
      <div class="timer-wrap">${timerSvg('buffer')}</div>${S.plan.test ? '<div class="ghost-bar" id="ghostBar"></div>' : ''}
      <div class="target">${bigEditable(curVal, `${t(UNIT[it.measure] || 'reps')} · ${t('tap to log your total')}`)}</div>
      <div class="actionbar"><button class="btn lg" id="endAmrap">${t('Done ▸')}</button></div>`);
    wireBig();
    document.getElementById('bigVal')?.addEventListener('input', () => { S.amrapReps = curVal; R.save(S); });
    document.getElementById('endAmrap').addEventListener('click', () => { S.amrapReps = curVal; finish(); });
    return;
  }

  /* THE AMRAP SCREEN. The reps for this round sit beside each move with
     − and +, so a round that came up short (8 instead of 10) is fixed right
     there, between rounds. "Round done" records the round, its time and its
     reps, celebrates, and keeps today's numbers for the next round. Every
     round is listed, clocked; tap one to fix it. */
  if (!S.amrapRounds) S.amrapRounds = 0;
  if (!Array.isArray(S.amrapCur)) S.amrapCur = b.items.map(it => Number(it.reps) || 0);
  if (!Array.isArray(S.amrapLog)) S.amrapLog = [];
  const showReps = !b.countRounds && b.items.some(it => it.reps);
  const moveRows = () => b.items.map((it, i) => mvRow(it, showReps ? { val: S.amrapCur[i], unit: mvUnit(it), step: `data-am="${i}"`, wIdx: i } : { wIdx: i })).join('');
  const logRows = () => {
    const times = amrapTimes();
    return S.amrapLog.map((r, k) => ({ r, k, tm: times[k] })).reverse().map(({ r, k, tm }) => `<button class="am-r" data-amr="${k}"><span>${t('Round {n}', { n: k + 1 })}</span><b>${tm != null ? fmt(tm) : ''}</b><small>${showReps ? r.reps.join(' · ') : ''}</small></button>`).join('');
  };
  shell(`<div class="now-ex"><div class="label">AMRAP · ${mins} min</div></div>
${S.plan.test ? '<div class="ghost-bar" id="ghostBar"></div>' : ''}
    <div class="am-top"><div class="timer-wrap am-ring">${timerSvg('buffer')}</div>
      <div class="am-count"><small>${t('Rounds')}</small><b class="wm-pop" id="amrapN">${S.amrapRounds}</b><span id="amrapLast">${amrapLast()}</span></div></div>
    ${b.hideList ? '' : `<div class="am-moves"><div class="am-h">${t('Round {n}', { n: S.amrapRounds + 1 })}</div>${moveRows()}</div>`}
    <div class="am-log" id="amLog">${logRows()}</div>
    <div class="actionbar"><div class="btn-row am-bar"><button class="btn secondary" id="rdMinus" aria-label="${t('Undo last round')}">↶</button><button class="btn lg" id="rdPlus">${t('Round done ✓')}</button><button class="btn ghost" id="endAmrap">End</button></div></div>`);
  const redraw = () => renderAmrap();
  host.querySelectorAll('[data-am]').forEach(btn => btn.addEventListener('click', () => {
    const i = +btn.dataset.am; S.amrapCur[i] = nudge(b.items[i], S.amrapCur[i], Number(btn.dataset.d)); R.save(S);
    btn.parentElement.querySelector('b').innerHTML = `${S.amrapCur[i]}${mvUnit(b.items[i]) ? '<small>s</small>' : ''}`; buzz(10);
  }));
  host.querySelectorAll('[data-amr]').forEach(btn => btn.addEventListener('click', () => editAmrapRound(+btn.dataset.amr, redraw)));
  makeSortable(host.querySelector('.am-moves'), '.mvr', (from, to) => { reorderMoves(b, from, to); redraw(); });
  swipeMoves(host.querySelector('.am-moves'), '.mvr', b, redraw);
  host.querySelectorAll('[data-mvw]').forEach(el => el.addEventListener('click', () => editMoveWeight(b, +el.dataset.mvw, redraw)));
  document.getElementById('rdPlus').addEventListener('click', e => {
    S.amrapRounds++; S.amrapSplits = [...(S.amrapSplits || []), upElapsed()];
    S.amrapLog.push({ reps: [...S.amrapCur] }); R.save(S);
    celebrate(e.currentTarget, `+1`);
    const praise = S.amrapRounds % 2 === 0 ? pick('round') : null;   // every other round, a word (if recorded)
    say(`${t('Round {n}.', { n: S.amrapRounds })}${praise ? ' ' + praise : ''}`);
    redraw();
  });
  document.getElementById('rdMinus').addEventListener('click', () => {
    if (!S.amrapRounds) return;
    S.amrapRounds--; S.amrapSplits = (S.amrapSplits || []).slice(0, S.amrapRounds); S.amrapLog = S.amrapLog.slice(0, S.amrapRounds); R.save(S); buzz(20); redraw();
  });
  document.getElementById('endAmrap').addEventListener('click', finish);
}
/* fix a finished round's reps, mid-AMRAP, without stopping the clock */
function editAmrapRound(k, done) {
  const b = block(), r = S.amrapLog[k]; if (!r) return;
  const ov = document.createElement('div'); ov.className = 'overlay';
  const draw = () => {
    ov.innerHTML = `<div class="overlay-card"><div class="eyebrow">${t('Round {n}', { n: k + 1 })}${amrapTimes()[k] != null ? ` · ${fmt(amrapTimes()[k])}` : ''}</div>
      <h2 style="margin:6px 0 12px;">${t('What you did')}</h2>
      <div class="mvr-list">${b.items.map((it, i) => mvRow({ ...it, exId: null }, { val: r.reps[i], unit: mvUnit(it), step: `data-e="${i}"` })).join('')}</div>
      <button class="btn" id="amEditDone" style="margin-top:14px;">${t('Done')}</button></div>`;
    ov.querySelectorAll('[data-e]').forEach(btn => btn.addEventListener('click', () => { const i = +btn.dataset.e; r.reps[i] = nudge(b.items[i], r.reps[i], Number(btn.dataset.d)); R.save(S); draw(); }));
    ov.querySelector('#amEditDone').addEventListener('click', () => { ov.remove(); done(); });
  };
  draw(); host.appendChild(ov); requestAnimationFrame(fitNames);
}

/* A MOVE'S WEIGHT, MID-WORKOUT: tap its name. 5 lb / 2.5 kg steps in the
   person's unit, 0 takes the weight off. */
function editMoveWeight(b, i, done) {
  const it = b.items[i]; if (!it) return;
  const ov = document.createElement('div'); ov.className = 'overlay';
  const unit = wu(); let v = Number(it.weight) > 0 ? wIn(it) : 0;
  const draw = () => {
    ov.innerHTML = `<div class="overlay-card"><div class="eyebrow">${t('Weight')}</div>
      <h2 style="margin:6px 0 14px;">${it.name}</h2>
      <div class="mvr-list"><div class="mvr"><span class="mvr-sp"></span><span class="mvr-n">${v > 0 ? t('Added weight') : t('Bodyweight')}</span>
        <span class="mvr-st"><button data-w="-1" aria-label="Less">−</button><b>${num(v || 0, 1)}<small class="wm-wu">${unit}</small></b><button data-w="1" aria-label="More">+</button></span></div></div>
      <button class="btn" id="mwDone" style="margin-top:14px;">${t('Done')}</button></div>`;
    const k = unit === 'kg' ? 2.5 : 5;
    ov.querySelectorAll('[data-w]').forEach(btn => btn.addEventListener('click', () => {
      const d = Number(btn.dataset.w); v = Math.max(0, Math.round((d > 0 ? Math.floor(v / k + 1e-9) * k + k : Math.ceil(v / k - 1e-9) * k - k) * 10) / 10); buzz(10); draw(); }));
    ov.querySelector('#mwDone').addEventListener('click', () => {
      if (v > 0) { it.weight = v; it.wUnit = unit; } else { delete it.weight; delete it.wUnit; }
      R.save(S); ov.remove(); done();
    });
  };
  draw(); host.appendChild(ov);
}

/* REORDER A BLOCK'S MOVES MID-WORKOUT (hold and drag). Everything indexed
   by move follows it: the logged entries, the AMRAP reps, the rounds each
   interval logged. Returns new index by old index. */
/* TAKE A MOVE OUT, MID-WORKOUT (swipe left): everything indexed by move
   follows (the logged entries, the reps so far, each round's log) */
function removeBlockMove(b, i) {
  if (!b.items[i] || b.items.length <= 1) { buzz([20, 40, 20]); return false; }
  if (!confirm(t('Take {x} out of this workout?', { x: b.items[i].name }))) return false;
  const cut = a => { if (Array.isArray(a) && a.length > i) a.splice(i, 1); };
  const shiftObj = o => o && Object.fromEntries(Object.entries(o).filter(([k]) => +k !== i).map(([k, v]) => [+k > i ? +k - 1 : +k, v]));
  b.items.splice(i, 1); cut(S.captured[b.id]); cut(S.amrapCur); cut(S.stBrk); (S.stLog || []).forEach(l => { cut(l.reps); cut(l.w); cut(l.brk); }); (S.amrapLog || []).forEach(r => cut(r.reps));
  if (Array.isArray(S.bites)) { cut(S.bites); S.biteLog = (S.biteLog || []).filter(x => x[0] !== i).map(x => x[0] > i ? [x[0] - 1, x[1], x[2]] : x); S.biteReps = shiftObj(S.biteReps); S.tmrSec = shiftObj(S.tmrSec); }
  (S.ivLog || []).forEach(L => { if (!L) return; const keep = L.m.map((m, j) => [m, j]).filter(([m]) => m !== i); L.reps = keep.map(([, j]) => L.reps[j]); L.m = keep.map(([m]) => m > i ? m - 1 : m); });
  S.ivCurAt = null;
  R.save(S); buzz(30); return true;
}
/* swipe on a workout's move list: left takes it out, right swaps it */
function swipeMoves(list, rowSel, b, redraw) {
  makeSwipeable(list, rowSel, { leftLabel: t('Delete'), rightLabel: t('Swap'),
    onLeft: i => { if (removeBlockMove(b, i)) redraw(); },
    onRight: i => openWorkoutSwap(i, redraw) });
}
function reorderMoves(b, from, to) {
  const order = orderAfter(b.items.length, from, to), at = [];
  order.forEach((old, i) => { at[old] = i; });
  b.items = order.map(o => b.items[o]);
  const cap = S.captured[b.id]; if (Array.isArray(cap) && cap.length === order.length) S.captured[b.id] = order.map(o => cap[o]);
  if (Array.isArray(S.amrapCur) && S.amrapCur.length === order.length) S.amrapCur = order.map(o => S.amrapCur[o]);
  (S.amrapLog || []).forEach(r => { if (r.reps?.length === order.length) r.reps = order.map(o => r.reps[o]); });
  (S.ivLog || []).forEach(L => { if (L) L.m = L.m.map(old => at[old]); });
  R.save(S);
  return at;
}

/* a time out loud, from recorded pieces: "21 seconds", "3 minutes 12
   seconds", "4 minutes" (no "0 minutes") */
function spokenTime(secs) {
  const m = Math.floor(secs / 60), s = Math.round(secs % 60);
  return [m ? t2(m, '{n} minute', '{n} minutes') : '', s || !m ? t2(s, '{n} second', '{n} seconds') : ''].filter(Boolean).join(' ');
}

/* A ROUND DONE SHOULD FEEL LIKE ONE. A buzz pattern, a victory chime, a
   burst of neon sparks out of what was tapped, a "+1" that floats up, and
   the counter pops. Used by every "round / rung done" in Work Mode. */
function celebrate(from, text = '+1') {
  buzz([30, 40, 30, 40, 80]); beep('round');
  const r = (from || document.querySelector('.actionbar .btn'))?.getBoundingClientRect?.();
  const x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight * 0.7;
  const box = document.createElement('div'); box.className = 'wm-burst'; box.style.left = x + 'px'; box.style.top = y + 'px';
  const cols = ['var(--wm-accent)', 'var(--wm-neon)', '#fff', 'var(--wm-ready)'];
  box.innerHTML = Array.from({ length: 18 }, (_, i) => {
    const ang = (i / 18) * Math.PI * 2 + Math.random() * 0.4, dist = 60 + Math.random() * 70;
    return `<i style="--dx:${(Math.cos(ang) * dist).toFixed(0)}px;--dy:${(Math.sin(ang) * dist - 30).toFixed(0)}px;--c:${cols[i % cols.length]};animation-delay:${(Math.random() * 60).toFixed(0)}ms"></i>`;
  }).join('') + `<b>${text}</b>`;
  document.body.appendChild(box); setTimeout(() => box.remove(), 1100);
  document.querySelectorAll('.wm-pop').forEach(el => { el.classList.remove('popping'); void el.offsetWidth; el.classList.add('popping'); });
}

/* seconds each AMRAP round took, from the + taps */
const amrapTimes = () => (S.amrapSplits || []).map((t, i, a) => Math.round(t - (a[i - 1] || 0)));
function amrapLast() { const ts = amrapTimes(); return ts.length ? `${t('Last round {t}', { t: fmt(ts.at(-1)) })}${ts.length > 1 ? ` · ${t('best {t}', { t: fmt(Math.min(...ts)) })}` : ''}` : ''; }
/* AMRAP, done: each round's reps per move, prefilled with the plan, plus
   the reps of the round you didn't finish. What gets saved is what you
   actually did, round by round. */
function renderAmrapLog() {
  const b = block(); const n = S.amrapRounds || 0;
  onScreen('amraplog');
  const moveCells = (key, vals) => b.items.map((it, i) => `<div class="logset"><span class="sn">${it.name}</span>${cellInputs({ measure: it.measure }, `${key}_${i}`, vals[i], null, null)}</div>`).join('');
  const times = amrapTimes();
  const rounds = Array.from({ length: n }, (_, r) => `<div class="loggroup"><div class="gname">${t('Round {n}', { n: r + 1 })}${times[r] != null ? ` <small class="muted">${fmt(times[r])}</small>` : ''}</div>${moveCells(`ar${r}`, b.items.map((it, i) => S.amrapLog?.[r]?.reps?.[i] ?? it.reps ?? ''))}</div>`).join('');
  shell(`<div class="center"><div class="eyebrow">${t('AMRAP done')}</div><h2 style="font-size:22px;margin:8px 0 4px;">${t2(n, '{n} round', '{n} rounds')}</h2>
      <p class="muted" style="margin:0 0 14px;">${t('Fix any round where you dropped reps.')}</p></div>
    <div class="card logcard">${rounds}
      <div class="loggroup"><div class="gname">${t('Unfinished round')} <small class="muted">${t('extra reps')}</small></div>${moveCells('arx', b.items.map(() => 0))}</div>
    </div>
    <div class="actionbar"><button class="btn lg" id="confirm">${isLastBlock() ? t('Finish workout ✓') : t('Confirm ▸')}</button></div>`, { progress: false });
  document.getElementById('confirm').addEventListener('click', () => {
    let extra = 0;
    b.items.forEach((it, i) => {
      const e = S.captured[b.id][i]; if (!e) return;
      const sets = [];
      for (let r = 0; r < n; r++) sets.push({ value: readInput(`ar${r}_${i}`) ?? 0 });
      const x = readInput(`arx_${i}`) || 0;
      if (x > 0) { sets.push({ value: x, partial: true }); extra += x; }
      e.sets = sets; e.rounds = true;
    });
    b.items.forEach((_, i) => { const e = S.captured[b.id][i]; if (e) e.amrap = { rounds: n, extra, splits: amrapTimes() }; });
    R.save(S); sectionNext();
  });
}

/* ---------------- INTERVAL (tabata / emom): work/rest cycling items ---------------- */
/* `b.intervals`, when set, is the exact number of intervals (the Quick Timer
   writes "12 minutes of EMOM" this way, whatever the number of moves).
   Without it, a program block runs `rounds` passes through its moves. */
function intervalTotal(b) { return b.intervals || (b.rounds || 8) * (b.items.length || 1); }
function renderInterval() {
  const b = block();
  const work = b.work || (b.format === 'emom' ? 60 : 20);
  const rest = b.rest ?? (b.format === 'emom' ? 0 : 10);
  const rounds = b.rounds || 8;
  const per = b.items.length || 1;
  if (S.iv == null) { S.iv = 0; S.ivPhase = 'work'; R.save(S); }   // iv = interval index across rounds×items
  if (!Array.isArray(S.ivLog)) S.ivLog = [];
  const totalIv = intervalTotal(b);
  if (S.iv >= totalIv) { if (b.ladder) return endDeathBy(totalIv); captureIntervals(b, b.intervals || rounds); return completeBlock(); }
  /* `all`: every move inside each interval (A then B, every minute),
     instead of the moves taking turns one interval each */
  const all = !!b.allEach && per > 1;
  const item = all ? { name: t('Round {n}', { n: S.iv + 1 }) } : b.items[S.iv % per];
  const roundN = Math.floor(S.iv / per) + 1;
  const phaseWork = S.ivPhase === 'work';
  const kind = t(b.label || (b.format === 'emom' ? 'EMOM' : 'Tabata'));
  /* `perRound`: a round is every move once (Tabata with 2 moves, 8 rounds
     = 16 intervals), so count rounds, not intervals */
  const pr = b.perRound > 1 ? b.perRound : 0;
  const counter = pr ? ` · ${t('round {a}/{b}', { a: Math.floor(S.iv / pr) + 1, b: b.rounds })}`
    : b.intervals ? (totalIv > 1 ? ` · ${S.iv + 1}/${totalIv}` : '') : ` · ${t('round {a}/{b}', { a: roundN, b: rounds })}`;
  /* DEATH BY: the reps climb every interval until you can't finish inside
     it. Each move climbs on its own: `dbStart` + round × `dbStep` (burpees
     1 +1 beside squats 2 +2). An older plan's block-wide `ladder` =
     { start, step } still reads. */
  const lad = b.ladder;
  const ivMoves = iv => all ? b.items.map((_, i) => i) : [iv % per];
  /* TABATA / INTERVAL TIMER ARE TIME ON, TIME OFF: no rep target. The reps
     start at 0 and are what you log (− + during the rest). */
  const timeBased = b.format === 'tabata';
  const planned = (iv, i) => { const it = b.items[i] || {};
    /* time-based: no rep target, but a hold is held for the whole work */
    return timeBased ? (UNIT[it.measure] === 'sec' ? work : 0) : lad ? (it.dbStart != null ? +it.dbStart : lad.start) + iv * (it.dbStep != null ? +it.dbStep : lad.step) : Number(it.reps) || 0; };
  const moves = ivMoves(S.iv);
  if (lad && !all) item.reps = planned(S.iv, moves[0]);
  /* THE REPS YOU ACTUALLY DID this interval, one per move on it: start at
     the plan, fixed with − + (8 instead of 10), kept when the interval ends
     whether or not anything was tapped */
  if (S.ivCurAt !== S.iv) { S.ivCur = moves.map(i => planned(S.iv, i)); S.ivCurAt = S.iv; R.save(S); }
  const hasReps = lad || b.items.some(it => Number(it.reps) > 0) || (timeBased && b.items.some(it => it.exId || (it.name && !['Work', 'Time', 'Reps'].includes(it.name))));
  /* EMOM and Death By are "do the reps, then rest out the minute": Done
     clocks how long the reps took. Tabata / Timer are time on, time off. */
  const doneable = phaseWork && (b.format === 'emom' || lad) && hasReps;
  const logged = S.ivLog[S.iv];

  /* the whole block as bars: done lit, this one glowing; Death By climbs */
  const nBars = totalIv;
  const barVal = iv => { const L = S.ivLog[iv]; return L ? L.reps.reduce((a, x) => a + (Number(x) || 0), 0) : ivMoves(iv).reduce((a, i) => a + planned(iv, i), 0); };
  const maxV = lad ? Math.max(1, ...Array.from({ length: nBars }, (_, j) => barVal(j))) : 1;
  const W = 320, H = 40, gap = nBars > 40 ? 1 : 2, bw = (W - gap * (nBars - 1)) / nBars;
  const bars = Array.from({ length: nBars }, (_, j) => { const h = lad ? 4 + (H - 4) * barVal(j) / maxV : H;
    return `<rect data-ivb="${j}" class="${j < S.iv ? 'done' : j === S.iv ? 'now' : ''}" x="${(j * (bw + gap)).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, bw / 3).toFixed(1)}"/>`; }).join('');

  /* totals so far, per move (the interval on screen counts once logged) */
  const doneReps = b.items.map(() => 0);
  S.ivLog.forEach((L, iv) => { if (!L || iv >= S.iv && !(iv === S.iv && logged)) return; L.m.forEach((i, j) => { doneReps[i] += Number(L.reps[j]) || 0; }); });
  const planTot = b.items.map((_, i) => lad ? 0 : Array.from({ length: totalIv }, (_, iv) => ivMoves(iv).includes(i) ? planned(iv, i) : 0).reduce((a, x) => a + x, 0));
  const times = S.ivLog.filter(L => L && L.t != null).map(L => L.t);
  const doneCount = Math.min(S.iv + (logged ? 1 : 0), totalIv);

  /* time-based: in the rest after it, the move you just did stays up so you
     can put in your reps */
  const moveLines = phaseWork || (timeBased && hasReps) ? moves.map((i, j) => { const it = b.items[i];
    /* a timed move, in the work: ▶ runs its countdown (get-ready, then its seconds) and logs them */
    const tmr = phaseWork && it.measure === 'hold' ? `<button class="bt-c add bt-tmr iv-tmr" data-ivt="${j}">▶ ${fmt(Number(it.hold) || Number(it.reps) || 30)}</button>` : '';
    return mvRow(it, hasReps ? { val: S.ivCur[j], unit: mvUnit(it), step: `data-ivr="${j}"`, wIdx: i } : { wIdx: i }) + tmr; }).join('') : '';
  const nextItem = !all && S.iv + 1 < totalIv ? b.items[(S.iv + 1) % per] : null;
  /* only the numbers that say something: no "total reps" on a bare clock */
  const stats = [`<div><small>${t('Rounds')}</small><b class="wm-pop">${doneCount}${lad ? '' : `<i>/${totalIv}</i>`}</b></div>`,
    times.length ? `<div><small>${t('Last')}</small><b>${fmt(times.at(-1))}</b></div>` : '',
    hasReps ? `<div><small>${t('Total reps')}</small><b class="wm-pop">${doneReps.reduce((a, x) => a + x, 0)}</b></div>` : ''].filter(Boolean);
  /* EVERY ROUND, LOGGED, like AMRAP's: newest first, its move(s) and reps,
     its time when clocked; tap one to fix it */
  const short = n => String(n || '').replace(/\s*\(.*?\)/g, '');
  const roundLog = hasReps ? `<div class="am-log">${S.ivLog.map((L, k) => ({ L, k })).filter(({ L, k }) => L && k <= S.iv).reverse().map(({ L, k }) =>
    `<button class="am-r" data-ivl="${k}"><span>${t('Round {n}', { n: k + 1 })}</span><b>${L.t != null ? fmt(L.t) : ''}</b><small>${L.m.map((i, j) => `${per > 1 ? short(b.items[i]?.name) + ' ' : ''}${L.reps[j] ?? 0}`).join(' · ')}</small></button>`).join('')}</div>` : '';
  /* the move you are on lights up in the list (in a rest, the one coming) */
  const onNow = phaseWork ? moves : nextItem ? [b.items.indexOf(nextItem)] : [];
  const restLine = !phaseWork ? `<div class="mvr rest"><span class="mvr-sp"></span><span class="mvr-n">${t('Rest')}${nextItem ? ` <small>· ${t('next: {x}', { x: nextItem.name })}</small>` : ''}</span></div>` : '';

  shell(`<div class="now-ex"><div class="label">${kind}${counter}</div></div>
    <svg class="ld-bars iv-bars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${bars}</svg>
    <div class="mvr-list">${moveLines}${restLine}</div>
    <div class="timer-wrap iv-ring">${timerSvg(phaseWork ? 'buffer' : 'rest')}</div>
    <div class="ld-stats" style="grid-template-columns: repeat(${stats.length}, 1fr)">${stats.join('')}</div>
    ${hasReps && per > 1 ? `<div class="ld-reps iv-track">${b.items.map((it, i) => `<div class="${onNow.includes(i) ? 'now' : ''}"><span>${it.name}</span><b>${doneReps[i]}</b>${planTot[i] ? `<small>/ ${planTot[i]}</small>` : ''}<i style="width:${planTot[i] ? Math.min(100, 100 * doneReps[i] / planTot[i]).toFixed(1) : 0}%"></i></div>`).join('')}</div>` : ''}
    ${roundLog}
    <div class="actionbar"><div class="btn-row am-bar">${lad ? `<button class="btn ghost iv-out" id="dbOut">${t("Can't finish")}</button>` : `<button class="btn ghost" id="skip">${t('Skip ▸')}</button>`}
      ${doneable ? `<button class="btn lg ${logged?.t != null ? 'secondary' : ''}" id="ivDone">${logged?.t != null ? t('Done in {t} ✓', { t: fmt(logged.t) }) : t('Done ✓')}</button>` : ''}</div></div>`);
  const dur = phaseWork ? work : rest;
  if (dur <= 0) return nextInterval();
  /* the call at the top of each interval: halfway through the block and
     the last round get said out loud, then the move */
  /* THE CALL AT THE TOP OF EACH ROUND (coach-lines.js, the same in every
     timer): "Round 3.", halfway, three to go, last two, "Last round. Make
     it count.", then the move (and its reps, when they are a target), then
     the move's cue the first time it comes up */
  const isNew = beginStep(dur, phaseWork ? 'work' : 'rest', 'iv');
  if (isNew && phaseWork) {
    const step = pr || 1, nR = Math.round(totalIv / step), k = Math.floor(S.iv / step) + 1;
    const call = S.iv % step === 0 ? roundCall(k, lad ? null : nR) : '';
    const named = it => it && it.name && !/^(Work|Time|Reps|Rounds)$/.test(it.name);
    const what = all || !named(item) ? (lad && !all ? `${item.reps}.` : '') : `${item.reps && !timeBased ? item.reps + ' ' : ''}${item.name}.`;
    S.cued = S.cued || {};
    const cue = !all && item.exId && !S.cued[item.exId] && pref('cues') !== false ? cueFor(item.exId) : null;
    if (cue) { S.cued[item.exId] = 1; R.save(S); }
    say(`${call} ${what} ${cue || ''}`.replace(/\s+/g, ' ').trim());
  } else if (isNew && dur >= 20) {
    const r = pick('rest'); if (r) say(r);                    // a longer rest: a word, if recorded
  }
  host.querySelectorAll('[data-ivt]').forEach(btn => btn.addEventListener('click', () => {
    const j = +btn.dataset.ivt, it = b.items[moves[j]];
    runTimedSet(it, Number(it.hold) || Number(it.reps) || 30, done => { S.ivCur[j] = done; S.ivTouched = S.iv; if (S.ivLog[S.iv]) S.ivLog[S.iv].reps = [...S.ivCur]; R.save(S); renderInterval(); }, { askReps: false });
  }));
  host.querySelectorAll('[data-ivr]').forEach(btn => btn.addEventListener('click', () => {
    const j = +btn.dataset.ivr; S.ivCur[j] = nudge(b.items[moves[j]], S.ivCur[j], Number(btn.dataset.d)); S.ivTouched = S.iv;
    if (S.ivLog[S.iv]) { S.ivLog[S.iv].reps = [...S.ivCur]; R.save(S); buzz(10); return renderInterval(); }   // already logged: the log and totals move with it
    R.save(S); btn.parentElement.querySelector('b').innerHTML = `${S.ivCur[j]}${mvUnit(b.items[moves[j]] || {}) ? '<small>s</small>' : ''}`; buzz(10);
  }));
  host.querySelectorAll('[data-ivb]').forEach(r => r.addEventListener('click', () => { const k = +r.dataset.ivb; if (S.ivLog[k] && k < S.iv) editIvRound(k, renderInterval); }));
  /* hold a move in the list and drag it: the order the moves come in from
     the next interval on (all-in-one-interval Death By: the order inside it) */
  makeSortable(host.querySelector('.iv-track'), ':scope > div', (from, to) => {
    const at = reorderMoves(b, from, to);
    /* this interval's reps follow their moves too */
    if (S.ivCurAt === S.iv && Array.isArray(S.ivCur) && all) S.ivCur = orderAfter(S.ivCur.length, from, to).map(o => S.ivCur[o]);
    /* moves taking turns: if the move on screen changed, its reps start from its own plan */
    else if (!all && !S.ivLog?.[S.iv] && at[S.iv % per] !== S.iv % per) S.ivCurAt = null;
    R.save(S); renderInterval();
  });
  swipeMoves(host.querySelector('.iv-track'), ':scope > div', b, renderInterval);
  host.querySelectorAll('[data-mvw]').forEach(el => el.addEventListener('click', () => editMoveWeight(b, +el.dataset.mvw, renderInterval)));
  host.querySelectorAll('[data-ivl]').forEach(r => r.addEventListener('click', () => { const k = +r.dataset.ivl; if (S.ivLog[k]) editIvRound(k, renderInterval); }));
  document.getElementById('ivDone')?.addEventListener('click', e => {
    if (S.ivLog[S.iv]?.t != null) return;
    const used = Math.max(1, Math.round((S.stepDur || dur) - (R.stepRemaining(S) ?? 0)));
    S.ivLog[S.iv] = { m: moves, reps: [...S.ivCur], t: used }; R.save(S);
    celebrate(e.currentTarget, fmt(used));
    renderInterval();
  });
  document.getElementById('dbOut')?.addEventListener('click', () => { buzz(60); endDeathBy(S.iv); });
  onStepDone = nextInterval;
  document.getElementById('skip')?.addEventListener('click', () => { R.clearStep(S); onStepDone = null; nextInterval(); });
}
/* a finished interval's reps, fixed from its bar, without stopping the clock */
function editIvRound(k, done) {
  const b = block(), L = S.ivLog[k]; if (!L) return;
  const ov = document.createElement('div'); ov.className = 'overlay';
  const draw = () => {
    ov.innerHTML = `<div class="overlay-card"><div class="eyebrow">${t('Round {n}', { n: k + 1 })}${L.t != null ? ` · ${fmt(L.t)}` : ''}</div>
      <h2 style="margin:6px 0 12px;">${t('What you did')}</h2>
      <div class="mvr-list">${L.m.map((i, j) => mvRow({ ...(b.items[i] || {}), exId: null }, { val: L.reps[j], unit: mvUnit(b.items[i] || {}), step: `data-e="${j}"` })).join('')}</div>
      <button class="btn" id="ivEditDone" style="margin-top:14px;">${t('Done')}</button></div>`;
    ov.querySelectorAll('[data-e]').forEach(btn => btn.addEventListener('click', () => { const j = +btn.dataset.e; L.reps[j] = nudge(b.items[L.m[j]], L.reps[j], Number(btn.dataset.d)); R.save(S); draw(); }));
    ov.querySelector('#ivEditDone').addEventListener('click', () => { ov.remove(); done(); });
  };
  draw(); host.appendChild(ov); requestAnimationFrame(fitNames);
}
/* every interval's reps, per move, onto the block's entries: the total,
   each interval's reps, and the times of the ones you clocked */
function ivTotals(b) {
  const tot = b.items.map(() => 0), each = b.items.map(() => []);
  (S.ivLog || []).forEach(L => L && L.m.forEach((i, j) => { tot[i] += Number(L.reps[j]) || 0; each[i].push(Number(L.reps[j]) || 0); }));
  const clocked = (S.ivLog || []).map((L, k) => L && L.t != null ? k + 1 : 0).filter(Boolean);
  return { tot, each, times: clocked.map(k => S.ivLog[k - 1].t), clocked };
}
function captureIntervals(b, n) {
  captureRounds(n);
  const { tot, each, times, clocked } = ivTotals(b);
  if (tot.some(x => x > 0)) (S.captured[b.id] || []).forEach((e, i) => { e.ivReps = { total: tot[i], each: each[i] }; if (times.length) { e.laps = times; e.lapN = clocked; } });
  R.save(S);
}
/* Death By is over: `done` intervals finished, the one after it was not */
function endDeathBy(done) {
  const b = block(); R.clearStep(S); onStepDone = null;
  /* each move's reps in the last round finished */
  const lastOf = it => done > 0 ? (it.dbStart != null ? +it.dbStart : b.ladder.start) + (done - 1) * (it.dbStep != null ? +it.dbStep : b.ladder.step) : 0;
  /* the round you couldn't finish: whatever − + says you got */
  const per = b.items.length || 1, failedM = b.allEach && per > 1 ? b.items.map((_, i) => i) : [done % per];
  const partial = b.items.map((_, i) => { const j = failedM.indexOf(i); return S.ivCurAt === done && S.ivTouched === done && j >= 0 && done < intervalTotal(b) ? Number(S.ivCur?.[j]) || 0 : 0; });   // only reps the person put in
  const { tot, times, clocked } = ivTotals(b);
  (S.captured[b.id] || []).forEach((e, i) => { e.sets = [{ value: done }]; e.rounds = true; e.unit = 'rounds';
    e.deathBy = { rounds: done, lastReps: lastOf(b.items[i] || {}), partial: partial[i], total: tot[i] + partial[i] }; if (times.length) { e.laps = times; e.lapN = clocked; } });
  R.save(S); say(`${t('{n} rounds.', { n: done })} ${pick('done') || t('Strong work.')}`, 2500);
  completeBlock();
}
function nextInterval() {
  const b = block();
  /* no rest after the LAST interval: 10 seconds of nothing before "done" */
  const last = S.iv >= intervalTotal(b) - 1;
  /* an interval nobody tapped still counts, at the reps on screen */
  if (S.ivPhase === 'work' && Array.isArray(S.ivCur) && S.ivCurAt === S.iv) {
    const per = b.items.length || 1, m = b.allEach && per > 1 ? b.items.map((_, i) => i) : [S.iv % per];
    S.ivLog = S.ivLog || [];
    S.ivLog[S.iv] = S.ivLog[S.iv] ? { ...S.ivLog[S.iv], reps: [...S.ivCur] } : { m, reps: [...S.ivCur], t: null };
  }
  if (S.ivPhase === 'work' && !last && (b.rest ?? (b.format === 'emom' ? 0 : 10)) > 0) { S.ivPhase = 'rest'; R.save(S); return renderInterval(); }
  S.ivPhase = 'work'; S.iv += 1; R.save(S);
  renderInterval();
}

/* ---------------- CADENCE TEST (the push-up beep test) ----------------
   A low beep for down, a high beep for up, at `rpm` reps a minute (20 is
   the classic cadence test, 25 the NHL beep test). You keep the beat as
   long as you can and tap Stop when you miss it or break form; the score
   is the reps finished on the beat. Beeps are scheduled on the audio
   clock a little ahead, so the pace is exact even if the page stutters.
   `minutes` is an optional cap. */
let cadLoop = null;
/* the push-up test's first beep, booked on the audio clock for the exact
   instant the get-ready countdown ends (the ticker would land it late) */
let cadStartBooked = false;
function stopCadence() { if (cadLoop) clearInterval(cadLoop); cadLoop = null; }
function renderCadence() {
  const b = block(); const it = b.items[0] || { name: t('Push-ups') };
  const rpm = Number(b.rpm) || 20;
  const period = 60 / rpm;                          // seconds per rep: 3 at 20 a minute
  const cap = (Number(b.minutes) || 0) * 60;
  shell(`<div class="now-ex"><div class="label">${t('Push-up test')} · ${t('{n} a minute', { n: rpm })}</div><div class="name">${it.name}</div></div>
    <div class="cad">
      <div class="cad-cue" id="cadCue">${t('Down')}</div>
      <div class="cad-reps"><b id="cadReps">0</b><small>${t('reps on the beat')}</small></div>
      <div class="cad-time" id="cadTime">0:00${cap ? ` / ${fmt(cap)}` : ''}</div>
      <p class="muted cad-how">${t("Double beep = start. Then 1 beep every {n} seconds: down, then up before the next one. Tap Stop when you can't keep the rhythm.", { n: num(+period.toFixed(2), 2) })}</p>
    </div>
    <div class="actionbar"><button class="btn lg" id="cadStop">${t('Stop')}</button></div>`);
  /* ONE BEEP PER REP, AND THE COACH COUNTS. The first beep is the start
     (it lands the instant the get-ready countdown hits 0, chained to it);
     every beep after it says the reps finished so far, so the last number
     you hear is your score. */
  beginStep(cap || NO_CAP, 'rest', 'cadence');
  const t0 = () => S.stepStartedAt;
  const doneAt = ms => Math.max(0, Math.floor((ms - t0()) / 1000 / period));
  const finish = reps => {
    stopCadence(); R.clearStep(S); onStepDone = null;
    (S.captured[b.id] || []).forEach(e => { e.sets = [{ value: reps }]; e.unit = 'reps'; e.cadence = rpm; });
    R.save(S); say(t('{n} push-ups. Well done.', { n: reps }), 2500);
    completeBlock();
  };
  const beatAt = k => t0() + k * period * 1000;
  /* the first beat still due: anything under a second old still plays */
  let next = Math.max(0, Math.ceil(((Date.now() - t0()) / 1000 - 0.9) / period));
  if (cadStartBooked) { next = Math.max(next, 1); cadStartBooked = false; }   // beat 0 already played, on time
  let spoken = doneAt(Date.now());                  // a reopen must not read out every missed number
  stopCadence();
  const loop = () => {
    if (R.isStepPaused(S)) return;               // paused: no beeps, the beat resumes where it stopped
    const now = Date.now();
    while (beatAt(next) < now + 600) {             // schedule anything due in the next 0.6s, on the audio clock
      const at = (beatAt(next) - now) / 1000;
      /* a beat a moment late still plays (the very first one always is, by
         the time this runs); only a long-gone one, after a reopen, is skipped */
      if (at > -1) beep(next === 0 ? 'start' : 'rep', Math.max(0, at));
      next++;
    }
    const done = doneAt(now);
    if (done > spoken) { spoken = done; say(String(done)); buzz(25); }
    const since = Math.max(0, (now - t0()) / 1000);
    const down = (since % period) < period / 2;
    const go = since < Math.min(1.2, period / 2);       // the first moment: GO, not "down"
    const cue = document.getElementById('cadCue');
    if (cue) { cue.textContent = t(go ? 'Go' : down ? 'Down' : 'Up'); cue.className = 'cad-cue ' + (go ? 'go' : down ? 'down' : 'up'); }
    const r = document.getElementById('cadReps'); if (r) r.textContent = String(done);
    const tm = document.getElementById('cadTime'); if (tm) tm.textContent = fmt(since) + (cap ? ` / ${fmt(cap)}` : '');
  };
  loop();                                          // the start beep, now, not 60ms from now
  cadLoop = setInterval(loop, 60);
  onStepDone = () => finish(Math.floor(cap / period));
  document.getElementById('cadStop').addEventListener('click', () => { buzz(60); finish(doneAt(Date.now())); });
}

/* ---------------- FOR TIME / STOPWATCH (count up, tap when done) ----------------
   `minutes` is the cap; none means it runs until you stop it. Tapping the
   ring pauses it, which makes it a stopwatch too. */
const NO_CAP = 99 * 60;
/* seconds on the running count-up, to the millisecond, pause folded in */
const upElapsed = () => S.stepStartedAt == null ? 0 : Math.max(0, ((S.stepPausedAt || Date.now()) - S.stepStartedAt) / 1000);
function lapRows() {
  const laps = S.laps || []; if (!laps.length) return '';
  const word = t(block().label === 'Stopwatch' ? 'Lap' : block().rungs ? 'Step' : 'Round');
  const rows = laps.map((t, i) => ({ n: i + 1, split: t - (laps[i - 1] || 0), total: t })).reverse();
  return `<div class="laps">${rows.map(r => `<div class="lap"><span>${word} ${r.n}</span><b>${fmt(r.split)}</b><small>${fmt(r.total)}</small></div>`).join('')}</div>`;
}
/* THE LADDER SCREEN. Built for someone who looks up between rungs, not
   every second:
     · the whole ladder drawn as bars, so the shape (up, down, pyramid) and
       how far along you are read at a glance: done lit, this rung glowing
     · this rung's reps big, one per move; the next rung small
     · this rung's time, the total, and reps done of each move
     · one big target: the rung card AND the button both mean "rung done" */
function renderLadder() {
  const b = block();
  /* a rung of nothing is never a rung (older saved ladders could hold them) */
  const rungs = b.rungs.filter(r => (Array.isArray(r) ? r : [r]).some(x => Number(x) > 0)), n = rungs.length;
  const cap = (Number(b.minutes) || 0) * 60, dur = cap || NO_CAP;
  const k = Math.min((S.laps || []).length, n - 1);
  const val = (r, i) => Array.isArray(r) ? r[i] : r;
  const tot = r => b.items.reduce((a, _, i) => a + (Number(val(r, i)) || 0), 0);
  const maxT = Math.max(1, ...rungs.map(tot));
  const W = 320, H = 64, gap = n > 30 ? 1 : 2, bw = (W - gap * (n - 1)) / n;
  const bars = rungs.map((r, j) => { const h = 5 + (H - 5) * tot(r) / maxT;
    return `<rect class="${j < k ? 'done' : j === k ? 'now' : ''}" x="${(j * (bw + gap)).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, bw / 3).toFixed(1)}"/>`; }).join('');
  const named = b.items.map(it => it.name && it.name !== 'Reps' ? it.name : t('reps'));
  const done = b.items.map((_, i) => rungs.slice(0, k).reduce((a, r) => a + (Number(val(r, i)) || 0), 0));
  const all = b.items.map((_, i) => rungs.reduce((a, r) => a + (Number(val(r, i)) || 0), 0));
  const laps = S.laps || [], lastRung = laps.length ? laps.at(-1) - (laps.at(-2) || 0) : null;
  const next = rungs[k + 1];
  shell(`<div class="now-ex"><div class="label">${t('Ladder')} · ${t('step {a} of {b}', { a: k + 1, b: n })}${cap ? ` · ${t('cap {t}', { t: fmt(cap) })}` : ''}</div></div>
    ${S.plan.test ? '<div class="ghost-bar" id="ghostBar"></div>' : ''}
    <svg class="ld-bars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${bars}</svg>
    <button class="ld-card" id="ldCard" aria-label="Step done">
      <div class="ld-mvs ${b.items.length > 1 ? `rows n${Math.min(b.items.length, 5)}` : ''}">${b.items.map((it, i) => `<div class="ld-mv"><b class="wm-pop">${val(rungs[k], i)}</b><span>${named[i]}</span></div>`).join('')}</div>
      <div class="ld-next">${next != null ? `${t('Next:')} ${b.items.map((_, i) => `${val(next, i)} ${named[i]}`).join(' · ')}` : t('Last step. Finish it!')}</div>
    </button>
    <div class="ld-stats">
      <div><small>${t('This step')}</small><b id="timerText">0:00</b></div>
      <div><small>${t('Total')}</small><b id="ftTotal">0:00</b></div>
      <div><small>${t('Last step')}</small><b>${lastRung != null ? fmt(lastRung) : '–'}</b></div>
    </div>
    <div class="ld-reps">${b.items.map((_, i) => `<div><span>${named[i]}</span><b>${done[i]}</b><small>/ ${all[i]}</small><i style="width:${all[i] ? (100 * done[i] / all[i]).toFixed(1) : 0}%"></i></div>`).join('')}</div>
    ${lapRows()}   <!-- each rung done, newest first, with its time (as AMRAP shows its rounds) -->
    <div class="actionbar"><div class="btn-row am-bar"><button class="btn ghost" id="ftDone">${t('End')}</button><button class="btn lg" id="ftLap">${t('Step done ✓')}</button></div></div>`);
  const finish = secs => {
    R.clearStep(S); onStepDone = null;
    const ls = (S.laps || []).map((t, i, a) => Math.round(t - (a[i - 1] || 0)));
    const doneRungs = rungs.slice(0, (S.laps || []).length);
    (S.captured[b.id] || []).forEach((e, i) => { e.sets = [{ value: secs }]; e.unit = 'sec'; e.rounds = true; if (ls.length) e.laps = ls; e.ladReps = doneRungs.reduce((a, r) => a + (Number(val(r, i)) || 0), 0); });
    R.save(S); say(`${t('Done.')} ${spokenTime(secs)}.`, 2500);
    completeBlock();
  };
  if (beginStep(dur, cap ? 'work' : 'rest', 'fortime')) say(`${t('Go.')} ${b.items.map((_, i) => `${val(rungs[k], i)} ${named[i]}`).join(', ')}.`);
  onStepDone = () => finish(dur);
  const rungDone = el => {
    S.laps = [...(S.laps || []), upElapsed()]; R.save(S);
    const fin = S.laps.length >= n;
    celebrate(el, fin ? t('Done!') : `${S.laps.length}/${n}`);
    if (fin) return finish(Math.round(upElapsed()));
    say(`${roundCall(S.laps.length + 1, n)} ${b.items.map((_, i) => `${val(rungs[S.laps.length], i)} ${named[i]}`).join(', ')}.`);
    renderLadder();
  };
  document.getElementById('ftLap').addEventListener('click', e => rungDone(e.currentTarget));
  document.getElementById('ldCard').addEventListener('click', e => rungDone(e.currentTarget));
  document.getElementById('ftDone').addEventListener('click', () => { if (confirm(t('End the ladder here?'))) finish(Math.round(upElapsed())); });
  tick();
}
/* FOR TIME, BY BITES: 100 push-ups (or Murph's 100 / 200 / 300) done in
   whatever pieces you can, tapped in as you go: +5, +10, +20. Each move
   fills its own bar, the total fills the big one, and it finishes itself
   at 100%. A move with no rep count (a run) is one tap: done. */
/* the quick adds, small ones always there (some sets are 2 or 3 reps), and "+…" for any number */
const biteSteps = n => n <= 1 ? [1] : n <= 20 ? [1, 2, 3, 5] : n <= 60 ? [1, 2, 3, 5, 10] : n <= 200 ? [1, 3, 5, 10, 20] : [1, 5, 10, 20, 50];
let biteOwn = null;   // the row whose own-number stepper is open: { i, n }
/* THE SETS AND ROUNDS BEHIND THE TAPS (Nico, 25 Oct 2026: "12 pull-ups
   entered as 2 + 10… show how many sets, the average, the rounds and the
   time of each"). Adds to the same move within 25 s are one set; a set of a
   move already done in this round starts the next round. Times are when
   the reps were entered (the end of each set). */
function biteStats(log, names, timed = []) {
  const sets = [];
  (log || []).forEach(([i, n, at]) => {
    const last = sets[sets.length - 1];
    if (last && last.i === i && at - last.at <= 25) { last.n += n; last.at = at; } else sets.push({ i, n, at, from: at });
  });
  const rounds = []; let cur = null;
  sets.forEach(x => { if (!cur || cur.moves.has(x.i)) { cur = { moves: new Set(), sets: [], start: x.from }; rounds.push(cur); } cur.moves.add(x.i); cur.sets.push(x); });
  /* a round's time: from the end of the one before (the start, for the first) to its own end, rest included */
  rounds.forEach((r, k) => { r.end = r.sets[r.sets.length - 1].at; r.time = r.end - (rounds[k - 1]?.end ?? 0); });
  const per = names.map((name, i) => { const mine = sets.filter(x => x.i === i), reps = mine.reduce((a, x) => a + x.n, 0);
    return { name, timed: !!timed[i], sets: mine.length, reps, avg: mine.length ? Math.round(reps / mine.length * 10) / 10 : 0, best: Math.max(0, ...mine.map(x => x.n)) }; });
  return { sets: sets.length, rounds, per };
}
function biteStatsHtml(st) {
  if (!st || !st.sets) return '';
  const rt = st.rounds.map((r, k) => `<span class="bs-rt"><i>${k + 1}</i>${fmt(Math.max(0, Math.round(r.time)))}</span>`).join('');
  return `<div class="card bs"><div class="eyebrow">${t('Your sets')}</div>
    <div class="bs-top"><div><b>${st.rounds.length}</b><small>${t2(st.rounds.length, 'round', 'rounds')}</small></div><div><b>${st.sets}</b><small>${t2(st.sets, 'set', 'sets')}</small></div></div>
    ${st.per.filter(m => m.sets).map(m => { const v = x => m.timed ? fmt(Math.round(x)) : num(x, 1);
      return `<div class="bs-row"><span>${m.name}</span><small>${t2(m.sets, '{n} set', '{n} sets')} · ${t('{n} a set', { n: v(m.avg) })} · ${t('best {n}', { n: v(m.best) })}</small><b>${v(m.reps)}</b></div>`; }).join('')}
    ${st.rounds.length > 1 ? `<div class="bs-rh">${t('Each round, rest included')}</div><div class="bs-rts">${rt}</div>` : ''}</div>`;
}
/* A TIMED SET, inside a workout where the rest is tapped in (Nico, 1 Nov
   2026: "30 s per exercise… it only shows the 30 s, it doesn't help me";
   "3 min straight squats" next to rep moves). A get-ready countdown (the
   Timer settings one, 8 s), then the set counts down with its 3-2-1 and end
   beeps, and its seconds are logged. A rep move done on time (squats for
   3 min) can then take the reps it got, or skip. Stop ends it early and
   logs what was done. The workout's own clock keeps running underneath. */
function runTimedSet(it, secs, onDone, opts = {}) {
  const ready = Math.max(0, Number(pref('ready') ?? 8));
  const askReps = opts.askReps ?? !(it.exId && EXERCISES[it.exId]?.measure === 'hold');   // a hold is only seconds; squats on time also have reps
  const ov = document.createElement('div'); ov.className = 'overlay tm-ov';
  /* ONE SIDE AT A TIME: right for its seconds, 5 s to switch, then left; both sides are logged */
  const sides = oneSide(it), SWITCH = 5;
  let side = 'R', firstSide = 0;
  let phase = ready > 0 ? 'ready' : 'work', endAt = Date.now() + (phase === 'ready' ? ready : secs) * 1000, startedWork = phase === 'work' ? Date.now() : 0, last = null, iv = 0;
  const paint = rem => {
    const sideWord = sides ? ` · ${side === 'R' ? t('Right side') : t('Left side')}` : '';
    const len = phase === 'ready' ? ready : phase === 'switch' ? SWITCH : secs;
    ov.innerHTML = `<div class="overlay-card tm-card ${phase}"><div class="eyebrow">${phase === 'ready' ? t('Get ready') : phase === 'switch' ? t('Switch sides') : t('Go')}${sideWord}</div>
      <h2 class="tm-name">${it.name}</h2><div class="tm-big">${fmt(Math.max(0, rem))}</div>
      ${sides ? `<div class="tm-sides"><span class="${side === 'R' ? 'on' : 'done'}">${t('Right')} ${fmt(secs)}</span><span class="${side === 'L' ? 'on' : ''}">${t('Left')} ${fmt(secs)}</span></div>` : ''}
      <div class="tm-bar"><i style="width:${Math.max(0, Math.min(100, 100 - rem / len * 100))}%"></i></div>
      <button class="btn secondary" id="tmStop">${phase === 'ready' ? t('Cancel') : t('Stop, log what I did')}</button></div>`;
    ov.querySelector('#tmStop').addEventListener('click', () => phase === 'ready' ? end(firstSide) : phase === 'switch' ? end(firstSide) : end(firstSide + Math.round((Date.now() - startedWork) / 1000)));
  };
  const askFor = done => {
    let n = 10;
    const draw = () => { ov.innerHTML = `<div class="overlay-card tm-card"><div class="eyebrow">${t('{n} s done', { n: done })}</div><h2 class="tm-name">${it.name}</h2>
      <p class="muted">${t('How many reps did you get? (optional)')}</p>
      <div class="bt-ckr"><button class="bt-c" data-tr="-1">−</button><b>${n}</b><button class="bt-c" data-tr="1">+</button><button class="bt-c" data-tr="5">+5</button></div>
      <button class="btn lg" id="tmSave">${t('Save')}</button><button class="bt-ckback" id="tmSkip">${t('Skip')}</button></div>`;
      ov.querySelectorAll('[data-tr]').forEach(b => b.addEventListener('click', () => { n = Math.max(0, n + Number(b.dataset.tr)); buzz(10); draw(); }));
      ov.querySelector('#tmSave').addEventListener('click', () => { ov.remove(); onDone(done, n); });
      ov.querySelector('#tmSkip').addEventListener('click', () => { ov.remove(); onDone(done, null); }); };
    draw();
  };
  const end = done => { clearInterval(iv); if (!done) { ov.remove(); return; } if (askReps) return askFor(done); ov.remove(); onDone(done, null); };
  const step = () => {
    const rem = Math.ceil((endAt - Date.now()) / 1000);
    if (rem !== last) {
      last = rem;
      if (rem <= 3 && rem > 0) { beep('count'); buzz(20); }
      if (rem <= 0) {
        if (phase === 'ready' || phase === 'switch') { phase = 'work'; startedWork = Date.now(); endAt = startedWork + secs * 1000; last = null; beep('go'); buzz(40); say(sides ? (side === 'R' ? t('Right side. Go.') : t('Left side. Go.')) : t('Go.')); return paint(secs); }
        if (sides && side === 'R') { firstSide = secs; side = 'L'; phase = 'switch'; endAt = Date.now() + SWITCH * 1000; last = null; beep('end'); buzz(60); say(t('Switch sides.')); return paint(SWITCH); }
        beep('end'); buzz(60); return end(firstSide + secs);
      }
      paint(rem);
    }
  };
  document.body.appendChild(ov); paint(phase === 'ready' ? ready : secs);
  if (phase === 'ready') say(t('Get ready.')); else beep('go');
  iv = setInterval(step, 200);
}
/* REST BETWEEN SETS: a chrono of its own, in another of the timer's ring
   designs than the person's (so it reads "rest", inside the same look).
   The race clock keeps running under it; 3-2-1, go; Skip ends it. */
function runSetRest(secs, label, onDone, opts = {}) {
  ringBaseCss();
  const mine = ringChoice(), id = ['led', 'laser', 'chrono'].find(x => x !== mine);
  const ov = document.createElement('div'); ov.className = 'overlay tm-ov st-rest';
  /* the set just done, on the rest: tap it to fix its numbers (Nico: "adjust my reps during my break") */
  ov.innerHTML = `<div class="st-restc"><div class="eyebrow">${t('Rest')}</div><div class="st-next">${label}</div>
    ${opts.fix ? `<button class="st-fix" id="stFix"><small>${opts.line()}</small><i>✎ ${t('Fix')}</i></button>` : ''}
    <div class="timer-wrap st-ring">${ringHTML('rest', designFor(id), '-rest')}</div>
    <div class="st-adj"><button class="btn secondary" data-radj="-10">−10 s</button><button class="btn secondary" data-radj="10">+10 s</button></div>
    <button class="btn secondary" id="stSkip">${t('Skip rest')}</button></div>`;
  const ring = ov.querySelector('.timer'), txt = ov.querySelector('.read .t');
  let end = Date.now() + secs * 1000, last = null, iv = 0;
  /* more or less rest, 10 s at a time (Nico); the ring re-scales to the new length */
  ov.querySelectorAll('[data-radj]').forEach(b => b.addEventListener('click', () => {
    const d = Number(b.dataset.radj) * 1000; end = Math.max(Date.now() + 1000, end + d); secs = Math.max(1, secs + d / 1000); last = null; buzz(10); tick();
  }));
  const finish = () => { clearInterval(iv); ov.remove(); onDone?.(); };
  const tick = () => {
    const ms = end - Date.now(), rem = Math.ceil(ms / 1000);
    setRingProgress(ring, Math.max(0, Math.min(1, ms / (secs * 1000))));
    if (rem === last) return; last = rem;
    if (txt) txt.textContent = fmt(Math.max(0, rem));
    if (rem <= 3 && rem > 0) { beep('count'); buzz(20); }
    if (rem <= 0) { beep('go'); buzz(40); say(t('Go.')); finish(); }
  };
  ov.querySelector('#stSkip').addEventListener('click', () => { beep('go'); finish(); });
  ov.querySelector('#stFix')?.addEventListener('click', () => { opts.fix(); const ed = document.body.lastElementChild; const mo = new MutationObserver(() => { if (!ed.isConnected) { mo.disconnect(); const f = ov.querySelector('#stFix small'); if (f) f.innerHTML = opts.line(); } }); mo.observe(document.body, { childList: true }); });
  document.body.appendChild(ov); say(t('Rest.'));
  tick(); iv = setInterval(tick, 100);
}
/* SETS WITH A REST, ONE SET AT A TIME. Two uses:
   · the Calisthenics tests (Nico, 3 Nov 2026: "12 pull-ups, 20 dips, 40
     push-ups: show those three, I adjust what I did, then my rest"), with
     Unbroken / Broke at and a pass;
   · the SETS mode (b.setMode; Nico, 8 Nov 2026: "5 sets, 2 exercises, 2 min
     rest, add reps, weights… and fix them in my break or at the end"): each
     exercise its reps and its weight, the next set starts from what you did.
   Set done → the rest → the next set. Any set done can be fixed: tap it
   (in the list, during the rest, or on the last check). After the last
   planned set: one more set, or finish. The clock runs from the start. */
const stWeights = b => b.items.map(it => Number(it.weight) > 0 ? num(wIn(it), 1) : 0);
const stVal = (it, v) => `${v}${mvUnit(it) ? '<small>s</small>' : ''}${perSideTag(it)}`;
/* one set's line: "10 Pull-up · 12 Dip @ 20 lb" */
function stLine(b, l) {
  return l.reps.map((r, i) => { const it = b.items[i] || {}; const w = Number(l.w?.[i]) > 0 ? ` @ ${l.w[i]} ${l.wu || wu()}` : '';
    return `${mvUnit(it) ? fmt(r) : r}${oneSide(it) ? `/${t('side')}` : ''} ${String(it.name || '').replace(/\s*\(.*?\)/g, '')}${w}${l.brk?.[i] != null ? ` (✂ ${l.brk[i]})` : ''}`; }).join(' · ');
}
/* a number typed in (a tap on the big number): the keyboard, Done */
function askNumber(title, v, onSet) {
  const ov = document.createElement('div'); ov.className = 'overlay st-ask';
  ov.innerHTML = `<div class="overlay-card"><div class="eyebrow">${title}</div>
    <input class="st-askin" type="number" inputmode="numeric" value="${Number(v) || ''}" placeholder="0"/>
    <button class="btn" id="askOk" style="margin-top:14px;">${t('Done')}</button></div>`;
  const inp = ov.querySelector('input');
  const ok = () => { const n = Math.max(0, Math.round(Number(inp.value) || 0)); ov.remove(); onSet(n); };
  ov.querySelector('#askOk').addEventListener('click', ok);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov); setTimeout(() => { inp.focus(); inp.select(); }, 60);
}
/* FIX A SET THAT IS DONE: its reps (and its weight) per exercise */
function editSet(k, done) {
  const b = block(), l = S.stLog?.[k]; if (!l) return;
  if (!Array.isArray(l.w)) l.w = b.items.map(() => 0);
  const ov = document.createElement('div'); ov.className = 'overlay st-edit';
  const unit = l.wu || wu(), wk = unit === 'kg' ? 2.5 : 5;
  const draw = () => {
    ov.innerHTML = `<div class="overlay-card"><div class="eyebrow">${t('Set {n}', { n: k + 1 })}${l.t ? ` · ${fmt(l.t)}` : ''}</div>
      <h2 style="margin:6px 0 12px;">${t('What you did')}</h2>
      <div class="mvr-list">${b.items.map((it, i) => `<div class="mvr st-row"><span class="mvr-n">${it.name}${b.setMode ? `<span class="st-wst"><button data-ew="${i}" data-d="-1">−</button><em>${Number(l.w[i]) > 0 ? `${l.w[i]} ${unit}` : t('no weight')}</em><button data-ew="${i}" data-d="1">+</button></span>` : ''}</span>
        <span class="mvr-st"><button data-er="${i}" data-d="-1" aria-label="${t('Less')}">−</button><b>${stVal(it, l.reps[i] || 0)}</b><button data-er="${i}" data-d="1" aria-label="${t('More')}">+</button></span></div>`).join('')}</div>
      <button class="btn" id="seDone" style="margin-top:14px;">${t('Done')}</button></div>`;
    ov.querySelectorAll('[data-er]').forEach(btn => btn.addEventListener('click', () => { const i = +btn.dataset.er; l.reps[i] = nudge(b.items[i], l.reps[i], Number(btn.dataset.d)); R.save(S); buzz(10); draw(); }));
    ov.querySelectorAll('[data-ew]').forEach(btn => btn.addEventListener('click', () => { const i = +btn.dataset.ew, v = Number(l.w[i]) || 0, d = Number(btn.dataset.d);
      l.w[i] = Math.max(0, Math.round((d > 0 ? Math.floor(v / wk + 1e-9) * wk + wk : Math.ceil(v / wk - 1e-9) * wk - wk) * 10) / 10); l.wu = unit; R.save(S); buzz(10); draw(); }));
    ov.querySelector('#seDone').addEventListener('click', () => { ov.remove(); done?.(); });
  };
  draw(); document.body.appendChild(ov);
}
function renderSetTest() {
  const b = block(), planned = b.rounds || 1, target = b.items.map(it => Number(it.reps) || 0), setMode = !!b.setMode;
  /* the next set starts at its target; with none (Sets mode), at what the last set did */
  const startOf = () => b.items.map((it, i) => target[i] || (S.stLog?.length ? Number(S.stLog.at(-1).reps[i]) || 0 : 0));
  if (!Array.isArray(S.stLog)) { S.stLog = []; S.stCur = startOf(); S.stBrk = target.map(() => null); S.stFrom = 0; R.save(S); }
  if (!Array.isArray(S.stBrk)) S.stBrk = target.map(() => null);
  if (!Array.isArray(S.stCur) || S.stCur.length !== b.items.length) { S.stCur = startOf(); R.save(S); }
  const total = Math.max(planned, S.stTotal || planned), setNo = S.stLog.length + 1;
  const wTag = (it, i) => `<button class="st-wt ${Number(it.weight) > 0 ? 'on' : ''}" data-stw="${i}">${Number(it.weight) > 0 ? `${num(wIn(it), 1)} ${wu()}` : t('+ weight')}</button>`;
  const sub = (it, i) => setMode ? wTag(it, i) : `<small>${t('target {n}', { n: target[i] })}</small>`;
  shell(`<div class="now-ex"><div class="label">${t('Set {a} of {b}', { a: setNo, b: total })}</div><div class="name">${t(S.plan.name)}</div></div>
    <div class="timer-wrap bt-sm">${timerSvg('buffer')}</div>
    <div class="mvr-list st-list">${b.items.map((it, i) => `<div class="mvr st-row">${setMode ? rowVid(it) || '<span class="mvr-sp"></span>' : ''}<span class="mvr-n">${it.name}${sub(it, i)}
        ${setMode ? '' : S.stBrk[i] == null ? `<button class="st-brk ok" data-brk="${i}">✓ ${t('Unbroken')}</button>`
          : `<span class="st-brk no"><button data-brkd="${i}" data-d="-1">−</button>${t('Broke at {n}', { n: S.stBrk[i] })}<button data-brkd="${i}" data-d="1">+</button><button data-brkx="${i}" aria-label="${t('Unbroken')}">✕</button></span>`}</span>
      ${setMode && mvUnit(it) ? `<button class="bt-c add bt-tmr iv-tmr" data-stt="${i}">▶</button>` : ''}<span class="mvr-st"><button data-st="${i}" data-d="-1" aria-label="${t('Less')}">−</button><b data-stn="${i}" role="button">${stVal(it, S.stCur[i])}</b><button data-st="${i}" data-d="1" aria-label="${t('More')}">+</button></span></div>`).join('')}</div>
    ${S.stLog.length ? `<div class="st-done">${S.stLog.map((l, k) => `<button data-stl="${k}"><span>${t('Set {n}', { n: k + 1 })}</span><small>${stLine(b, l)}</small><b>${fmt(l.t)}</b><i>✎</i></button>`).join('')}</div>` : ''}
    <div class="actionbar"><div class="btn-row am-bar">${setMode && S.stLog.length ? `<button class="btn ghost" id="stEnd">${t('Finish')}</button>` : ''}<button class="btn lg" id="stDone">${t('Set done ✓')}</button></div></div>`);
  if (beginStep(NO_CAP, 'rest', 'fortime')) say(pick('go') || t('Go.'));
  onStepDone = null;
  const setCur = (i, v) => { S.stCur[i] = Math.max(0, v); R.save(S); const el = host.querySelector(`[data-stn="${i}"]`); if (el) el.innerHTML = stVal(b.items[i], S.stCur[i]); };
  host.querySelectorAll('[data-st]').forEach(btn => btn.addEventListener('click', () => { const i = +btn.dataset.st; setCur(i, nudge(b.items[i], S.stCur[i], Number(btn.dataset.d))); buzz(10); }));
  host.querySelectorAll('[data-stn]').forEach(el => el.addEventListener('click', () => { const i = +el.dataset.stn; askNumber(b.items[i].name, S.stCur[i], v => setCur(i, v)); }));
  host.querySelectorAll('[data-stt]').forEach(el => el.addEventListener('click', () => { const i = +el.dataset.stt, it = b.items[i];
    runTimedSet(it, Number(S.stCur[i]) || Number(it.hold) || 30, done => setCur(i, oneSide(it) ? Math.round(done / 2) : done), { askReps: false }); }));
  host.querySelectorAll('[data-stw]').forEach(el => el.addEventListener('click', () => editMoveWeight(b, +el.dataset.stw, renderSetTest)));
  host.querySelectorAll('[data-stl]').forEach(el => el.addEventListener('click', () => editSet(+el.dataset.stl, renderSetTest)));
  if (setMode) swipeMoves(host.querySelector('.st-list'), ':scope > .mvr', b, () => { S.stCur = null; renderSetTest(); });
  /* UNBROKEN, OR WHERE IT BROKE (Nico: "I did the 12 but broke at 8: I need to know, no badge until it is unbroken") */
  host.querySelectorAll('[data-brk]').forEach(btn => btn.addEventListener('click', () => { const i = +btn.dataset.brk; S.stBrk[i] = Math.max(1, Math.min(S.stCur[i] - 1, Math.round(S.stCur[i] * 0.66)) || 1); R.save(S); buzz(15); renderSetTest(); }));
  host.querySelectorAll('[data-brkd]').forEach(btn => btn.addEventListener('click', () => { const i = +btn.dataset.brkd; S.stBrk[i] = Math.max(1, Math.min(Math.max(1, S.stCur[i] - 1), S.stBrk[i] + Number(btn.dataset.d))); R.save(S); buzz(10); renderSetTest(); }));
  host.querySelectorAll('[data-brkx]').forEach(btn => btn.addEventListener('click', () => { S.stBrk[+btn.dataset.brkx] = null; R.save(S); buzz(10); renderSetTest(); }));
  const next = () => { S.stFrom = Math.round(upElapsed()); S.stCur = startOf(); S.stBrk = target.map(() => null); R.save(S); renderSetTest(); };
  const rest = (label) => b.roundRest > 0 ? runSetRest(b.roundRest, label, next, { fix: () => editSet(S.stLog.length - 1), line: () => `${t('Set {n}', { n: S.stLog.length })}: ${stLine(b, S.stLog.at(-1))}` }) : next();
  const finish = () => {
    const secs = Math.round(upElapsed());
    R.clearStep(S); onStepDone = null;
    const per = b.items.map((it, i) => S.stLog.reduce((a, l) => a + (l.reps[i] || 0), 0) * (oneSide(it) ? 2 : 1));   // per side: both sides count
    (S.captured[b.id] || []).forEach((e, i) => {
      e.bites = per[i];
      if (setMode) { e.sets = S.stLog.map(l => ({ value: l.reps[i] || 0, ...(Number(l.w?.[i]) > 0 ? { weight: Number(l.w[i]) } : {}) })).filter(x => x.value > 0); }   // real sets: the history, the records
      else { e.sets = [{ value: secs }]; e.unit = 'sec'; e.rounds = true; }
    });
    /* PASSED (a test): every planned set, every move at its target, nothing broken */
    const brk = S.stLog.map(l => l.brk || []);
    const passed = setMode ? null : S.stLog.length >= planned && S.stLog.slice(0, planned).every(l => l.reps.every((r, i) => r >= target[i] && (l.brk?.[i] == null)));
    S.stDetail = { names: b.items.map(it => it.name), targets: target, sets: S.stLog.map(l => l.reps), brk, times: S.stLog.map(l => l.t), planned, passed,
      ...(setMode ? { w: S.stLog.map(l => l.w || []), wu: wu() } : {}) };
    R.save(S); say(`Done. ${spokenTime(secs)}.`); completeBlock();
  };
  /* THE LAST CHECK: every set, tap one to fix it; one more, or finish */
  const lastCheck = () => {
    const ov = document.createElement('div'); ov.className = 'bt-check';
    const draw = () => {
      ov.innerHTML = `<div class="bt-checkc"><div class="eyebrow">${t('{n} sets done', { n: S.stLog.length })}</div>
        <div class="st-done st-chk">${S.stLog.map((l, k) => `<button data-ckl="${k}"><span>${t('Set {n}', { n: k + 1 })}</span><small>${stLine(b, l)}</small><i>✎</i></button>`).join('')}</div>
        <small class="muted">${t('Tap a set to fix it.')}</small>
        <button class="btn secondary" id="stMore">${t('+ One more set')}</button>
        <button class="btn lg" id="stFin">${t('Finish')}</button></div>`;
      ov.querySelectorAll('[data-ckl]').forEach(el => el.addEventListener('click', () => editSet(+el.dataset.ckl, draw)));
      ov.querySelector('#stMore').addEventListener('click', () => { ov.remove(); S.stTotal = Math.max(total, S.stLog.length) + 1; R.save(S); rest(t('Set {a} of {b} next', { a: S.stLog.length + 1, b: S.stTotal })); });
      ov.querySelector('#stFin').addEventListener('click', () => { ov.remove(); finish(); });
    };
    draw(); document.body.appendChild(ov);
  };
  document.getElementById('stEnd')?.addEventListener('click', lastCheck);
  document.getElementById('stDone').addEventListener('click', e => {
    const now = Math.round(upElapsed());
    S.stLog.push({ reps: [...S.stCur], w: stWeights(b), wu: wu(), brk: S.stCur.map((r, i) => S.stBrk[i] != null && S.stBrk[i] < r ? S.stBrk[i] : null), t: Math.max(1, now - (S.stFrom || 0)) }); R.save(S);
    celebrate(e.currentTarget, t('Set {n}', { n: S.stLog.length }));
    if (S.stLog.length < total) return rest(t('Set {a} of {b} next', { a: S.stLog.length + 1, b: total }));
    lastCheck();
  });
}
/* TAPPING REPS IN AS YOU GO, two ways:
   · a set amount (Rep goal → Free, Test yourself): each move fills to its
     total, the clock counts up, your time is the score;
   · MAX REPS (AMRAP with exercises, b.bites === 'max'): no target, the
     clock counts down, every tap adds; an exercise with its reps set gets
     a "+1 round" that adds a whole round of all of them. */
function renderBites() {
  const b = block(), max = b.bites === 'max';
  const cap = (Number(b.minutes) || 0) * 60;
  /* the cap can grow (+5 min, Keep going) once it is reached */
  const dur = max ? (cap || 600) : S.btCap || cap || NO_CAP;
  const goal = b.items.map(it => max ? Infinity : Math.max(1, (Number(it.reps) || 0) * (b.rounds || 1)));
  if (!Array.isArray(S.bites) || S.bites.length !== b.items.length) { S.bites = b.items.map(() => 0); S.biteLog = []; R.save(S); }
  const total = max ? 0 : goal.reduce((a, x) => a + x, 0);
  const done = () => S.bites.reduce((a, x, i) => a + (max && b.items[i].measure === 'hold' ? Number(S.biteReps?.[i]) || 0 : Math.min(x, goal[i])), 0);   // max reps: the total is reps (a timed move counts the reps it got, not its seconds)
  const done_ = done;
  const now = () => max ? -1 : S.bites.findIndex((x, i) => x < goal[i]);
  const roundable = max && b.items.length > 1 && b.items.every(it => Number(it.reps) > 0);   // a round = every move's reps
  const steps = (it, g) => max ? [...new Set([Number(it.reps) || 0, 1, 2, 3, 5, 10].filter(n => n > 0))].sort((x, y) => x - y).slice(0, 5)
    : Number(it.reps) > 0 ? biteSteps(g).filter(n => n <= g) : [];
  const row = (it, i) => {
    const g = goal[i], d = Math.min(S.bites[i], g), full = !max && d >= g, pct = max ? 0 : Math.round(d / g * 100);
    const timed = it.measure === 'hold', secs = S.tmrSec?.[i] || Number(it.hold) || Number(it.reps) || 30;
    const chips = full ? `<span class="bt-ok">✓</span>`
      : timed ? (biteOwn?.i === i
        ? `<button class="bt-c" data-own-d="-5">−</button><b class="bt-own">${fmt(biteOwn.n)}</b><button class="bt-c" data-own-d="5">+</button><button class="bt-c add" data-tsec="${i}" data-n="${biteOwn.n}">${t('Set')}</button>`
        : `<button class="bt-c add bt-tmr" data-tmr="${i}">▶ ${fmt(secs)}</button><button class="bt-c own" data-own="${i}" aria-label="${t('Change the time')}">⏱</button>`)
      : biteOwn?.i === i ? `<button class="bt-c" data-own-d="-1">−</button><b class="bt-own">${biteOwn.n}</b><button class="bt-c" data-own-d="1">+</button><button class="bt-c add" data-bt="${i}" data-n="${biteOwn.n}">${t('Add')}</button>`
      : (max || Number(it.reps) > 0 ? [...steps(it, g), 0] : [1]).map(n => n === 0 ? `<button class="bt-c own" data-own="${i}">+…</button>`
        : `<button class="bt-c" data-bt="${i}" data-n="${n}">${max || Number(it.reps) > 0 ? '+' + n : t('Done ✓')}</button>`).join('');
    return `<div class="bt-row ${full ? 'full' : ''} ${i === now() ? 'now' : ''}">
      <div class="bt-top"><span class="mvr-n">${it.name}</span><b class="bt-v">${timed ? `${max ? fmt(d) : `${fmt(d)}<small>/${fmt(g)}</small>`}${S.biteReps?.[i] ? ` <small>· ${t('{n} reps', { n: S.biteReps[i] })}</small>` : ''}` : max ? d : Number(it.reps) > 0 ? `${d}<small>/${g}</small>` : ''}</b></div>
      ${max ? '' : `<div class="bt-bar"><i style="width:${pct}%"></i></div>`}
      <div class="bt-cs">${chips}</div></div>`;
  };
  const draw = () => {
    if (max) {
      const st = biteStats(S.biteLog, b.items.map(it => it.name), b.items.map(it => it.measure === 'hold'));
      document.getElementById('btTank').innerHTML = `<span class="bt-max">${done()} <small>${t('reps')}</small></span>`;
      document.getElementById('btTankN').innerHTML = `${st.sets ? `${t2(st.rounds.length, '{n} round', '{n} rounds')} · ${t2(st.sets, '{n} set', '{n} sets')}` : ''}${roundable ? ` <button class="bt-c bt-rnd" data-round="1">${t('+1 round')}</button>` : ''}`;
    } else {
      const pct = Math.round(done() / total * 100);
      document.getElementById('btTank').innerHTML = `<div class="bt-fill" style="width:${pct}%"></div><span>${pct}%</span>`;
      document.getElementById('btTankN').textContent = b.items.length > 1 || Number(b.items[0].reps) > 0 ? `${done()} / ${total}` : '';
    }
    document.getElementById('btRows').innerHTML = b.items.map(row).join('');
    document.getElementById('btUndo').disabled = !S.biteLog.length;
  };
  shell(`<div class="now-ex"><div class="label">${max ? t('{n} min, max reps', { n: Math.round(dur / 60) }) : dur < NO_CAP ? t('cap {t}', { t: fmt(dur) }) : t('no cap')}</div><div class="name">${max ? 'AMRAP' : t(S.plan.quickCfg?.fmt === 'goal' ? 'Rep goal' : 'For time')}</div></div>
    <div class="timer-wrap bt-sm">${timerSvg('buffer')}</div>
    ${S.plan.test ? '<div class="ghost-bar" id="ghostBar"></div>' : ''}
    <div class="bt-tank" id="btTank"></div>
    <div class="bt-tankn"><span id="btTankN"></span><button class="bt-undo" id="btUndo" aria-label="${t('Undo')}">↶ ${t('Undo')}</button></div>
    <div class="bt-rows" id="btRows"></div>
    <div class="actionbar"><button class="btn lg" id="ftDone">${t('Done ✓')}</button></div>`);
  /* the time so far: the clock while it runs, from its start once the cap stopped it */
  const el = () => S.stepStartedAt != null ? upElapsed() : S.btStart ? (Date.now() - S.btStart) / 1000 : 0;
  const finish = secs => {
    R.clearStep(S); onStepDone = null;
    S.btSummary = biteStats(S.biteLog, b.items.map(it => it.name), b.items.map(it => it.measure === 'hold'));
    (S.captured[b.id] || []).forEach((e, i) => { e.sets = [{ value: secs }]; e.unit = 'sec'; e.rounds = true; e.bites = S.bites[i] || 0; if (S.biteReps?.[i]) e.timedReps = S.biteReps[i]; });
    R.save(S); say(max ? t('Time. {n} reps.', { n: done() }) : `Done. ${spokenTime(secs)}.`);
    completeBlock();
  };
  const bar = document.querySelector('.actionbar');
  const doneBar = () => { bar.innerHTML = `<button class="btn lg" id="ftDone">${t('Done ✓')}</button>`; bar.querySelector('#ftDone').addEventListener('click', () => { buzz(40); lastCheck(); }); };
  /* THE CAP IS REACHED: stop, five more minutes, or keep going to the reps */
  const capHit = () => {
    if (!S.btAtCap) { S.btStart = (chainAt ?? Date.now()) - dur * 1000; S.btAtCap = true; R.save(S); say(t('Time.')); beep('end'); }
    bar.innerHTML = `<div class="btn-row bt-capbar"><button class="btn secondary" id="btPlus5">${t('+5 min')}</button><button class="btn secondary" id="btOn">${t('Keep going')}</button><button class="btn" id="btFin">${t('Finish')}</button></div>`;
    const more = add => { S.btCap = add ? Math.ceil(el()) + add : NO_CAP; S.btAtCap = false; chainAt = S.btStart; R.save(S);
      beginStep(S.btCap, add ? 'work' : 'rest', 'fortime+' + S.btCap); onStepDone = capHit; beep('go'); doneBar();
      const lb = document.querySelector('.now-ex .label'); if (lb) lb.textContent = add ? t('cap {t}', { t: fmt(S.btCap) }) : t('no cap'); };
    bar.querySelector('#btPlus5').addEventListener('click', () => more(300));
    bar.querySelector('#btOn').addEventListener('click', () => more(0));
    bar.querySelector('#btFin').addEventListener('click', () => lastCheck());
  };
  /* BEFORE IT IS SAVED: anything else? One more round, or a few reps */
  const lastCheck = () => {
    const secs = max && S.stepStartedAt == null ? dur : Math.round(el());   // max reps: the clock ran out, the time is the time set
    const st = biteStats(S.biteLog, b.items.map(it => it.name), b.items.map(it => it.measure === 'hold')), lastRound = st.rounds.at(-1);
    const ov = document.createElement('div'); ov.className = 'bt-check';
    const paint = () => { ov.innerHTML = `<div class="bt-checkc"><div class="eyebrow">${t('Anything else?')}</div>
      ${b.items.map((it, i) => `<div class="bt-ckr"><span>${it.name}</span><button class="bt-c" data-ck="${i}" data-d="-1">−</button><b>${S.bites[i]}</b><button class="bt-c" data-ck="${i}" data-d="1">+</button></div>`).join('')}
      ${lastRound ? `<button class="btn secondary" id="ckRound">${t('+ One more round')}</button>` : ''}
      <button class="btn lg" id="ckSave">${t('Save and finish')}</button>
      <button class="bt-ckback" id="ckBack">${t('Back to the workout')}</button></div>`; };
    paint(); document.body.appendChild(ov);
    ov.addEventListener('click', e => {
      const k = e.target.closest('[data-ck]');
      if (k) { const i = +k.dataset.ck, d = +k.dataset.d; if (d < 0 && S.bites[i] <= 0) return; S.bites[i] += d; S.biteLog.push([i, d, secs]); R.save(S); buzz(10); if (d > 0) beep('add'); return paint(); }
      if (e.target.closest('#ckRound')) { lastRound.sets.forEach(x => { S.bites[x.i] += x.n; S.biteLog.push([x.i, x.n, secs + 1]); }); R.save(S); beep('round'); return paint(); }
      if (e.target.closest('#ckSave')) { ov.remove(); return finish(secs); }
      if (e.target.closest('#ckBack')) { ov.remove(); draw(); }
    });
  };
  draw();
  if (max) { if (beginStep(dur, 'work', 'maxreps')) say(pick('go') || 'Go.'); onStepDone = () => lastCheck(); doneBar(); }   // counts down; time up: the last check
  else if (S.btAtCap) capHit();
  else { if (beginStep(dur, cap ? 'work' : 'rest', S.btCap ? 'fortime+' + S.btCap : 'fortime')) { if (!S.btCap) say(pick('go') || 'Go.'); } onStepDone = capHit; doneBar(); }
  document.getElementById('btUndo').addEventListener('click', () => {
    const last = S.biteLog.pop(); if (!last) return;
    S.bites[last[0]] = Math.max(0, S.bites[last[0]] - last[1]); R.save(S); buzz(15); draw();
  });
  biteOwn = null;
  swipeMoves(document.getElementById('btRows'), '.bt-row', b, renderBites);
  /* max reps: a whole round of every move, in one tap */
  document.getElementById('btTankN').addEventListener('click', e => {
    if (!e.target.closest('[data-round]')) return;
    const at = Math.round(upElapsed());
    b.items.forEach((it, i) => { const n = Number(it.reps) || 0; if (n > 0) { S.bites[i] += n; S.biteLog.push([i, n, at]); } });
    R.save(S); celebrate(e.target, '+1'); draw();   // celebrate() has the chime
  });
  document.getElementById('btRows').addEventListener('click', e => {
    const o = e.target.closest('[data-own]');
    if (o) { const k = +o.dataset.own, tm = b.items[k].measure === 'hold'; biteOwn = { i: k, n: tm ? (S.tmrSec?.[k] || Number(b.items[k].hold) || Number(b.items[k].reps) || 30) : 3 }; buzz(10); return draw(); }
    const od = e.target.closest('[data-own-d]'); if (od) { biteOwn.n = Math.max(1, Math.min(3600, biteOwn.n + Number(od.dataset.ownD))); beep('tick'); return draw(); }
    const ts = e.target.closest('[data-tsec]'); if (ts) { S.tmrSec = S.tmrSec || {}; S.tmrSec[+ts.dataset.tsec] = +ts.dataset.n; biteOwn = null; R.save(S); return draw(); }
    const tm = e.target.closest('[data-tmr]');
    if (tm) {
      const i = +tm.dataset.tmr, it = b.items[i], secs = S.tmrSec?.[i] || Number(it.hold) || Number(it.reps) || 30;
      return runTimedSet(it, secs, (done, reps) => {
        const before = done_(), wasFull = S.bites[i] >= goal[i];
        S.bites[i] += done; S.biteLog.push([i, done, Math.round(upElapsed())]);
        if (reps != null) { S.biteReps = S.biteReps || {}; S.biteReps[i] = (S.biteReps[i] || 0) + reps; }
        R.save(S); setTimeout(() => beep('add'), 0); draw();
        if (!max && done_() >= total && before < total) { celebrate(tm, '100%'); return lastCheck(); }
        if (!max && !wasFull && S.bites[i] >= goal[i]) celebrate(document.querySelector('.bt-rows'), '✓');
      });
    }
    const c = e.target.closest('[data-bt]'); if (!c) return;
    biteOwn = null;
    const i = +c.dataset.bt, before = done(), wasFull = S.bites[i] >= goal[i];
    const n = max ? +c.dataset.n : Math.min(+c.dataset.n, goal[i] - S.bites[i]); if (n <= 0) return;
    S.bites[i] += n; S.biteLog.push([i, n, Math.round(upElapsed())]); R.save(S); buzz(20);
    setTimeout(() => beep('add'), 0);   // every add gets its little win; after the screen, never in its way
    const after = done();
    if (max) return draw();
    if (after >= total && before < total) { celebrate(c, '100%'); draw(); return lastCheck(); }   // the goal: a last check, then saved
    if (!wasFull && S.bites[i] >= goal[i]) celebrate(c, '✓');
    else if (before < total / 2 && after >= total / 2) say(pick('halfway') || t('Halfway.'));
    else if (before < total * 0.9 && after >= total * 0.9) { const w = pick('almost'); if (w) say(w); }
    draw();
  });
}
/* YOU GO, I GO (Burpee Club): a list of sets; your rest is as long as your
   set took, the way two teams swap (one works, the other rests), never
   under b.restMin. Or a fixed rest. A set can carry push-ups per rep
   ("pumps": 20 burpees with 5 push-ups each = 100 push-ups); then the tank
   counts push-ups, else reps. Each set: tap Done, rest runs, the next set
   starts by itself. */
function renderIgyg() {
  const b = block(), sets = b.sets || [];
  if (S.igI == null) { S.igI = 0; S.igPhase = 'work'; S.igLog = []; R.save(S); }
  const pumpsOn = sets.some(x => (x.pumps || 0) > 0);
  const val = x => pumpsOn ? x.reps * (x.pumps || 0) : x.reps;
  const goal = sets.reduce((a, x) => a + val(x), 0);
  const doneVal = () => sets.slice(0, S.igI).reduce((a, x) => a + val(x), 0);
  const label = x => `${x.reps} ${b.items[x.i].name}${x.pumps > 1 ? ` · ${t('{n} push-ups each', { n: x.pumps })}` : x.pumps === 1 ? ` · ${t('1 push-up each')}` : ''}`;
  const spoken = x => `${x.reps} ${b.items[x.i].name}.${x.pumps > 1 ? ' ' + t('{n} push-ups each.', { n: x.pumps }) : ''}`;
  const cur = sets[S.igI], next = sets[S.igI + 1], rest = S.igPhase === 'rest';
  const pct = Math.round(doneVal() / goal * 100);
  S.sub = `ig-${S.igI}-${S.igPhase}`;
  const unit = pumpsOn ? t('push-ups') : t('reps');
  shell(`<div class="now-ex"><div class="label">${t('Set {a} of {b}', { a: S.igI + 1, b: sets.length })} · ${rest ? t('rest') : t('your turn')}</div>
      <div class="name">${rest ? t('Rest') : label(cur)}</div>${rest && cur ? `<div class="side">${t('next: {x}', { x: label(cur) })}</div>` : next ? `<div class="side">${t('next: {x}', { x: label(next) })}</div>` : ''}</div>
    <div class="timer-wrap bt-sm">${timerSvg(rest ? 'rest' : 'buffer')}</div>
    <div class="bt-tank"><div class="bt-fill" style="width:${pct}%"></div><span>${pct}%</span></div>
    <div class="bt-tankn"><span>${doneVal()} / ${goal} ${unit}</span><span>${b.restMode === 'fixed' ? t('rest {t}', { t: fmt(b.rest) }) : t('rest = your set')}</span></div>
    <div class="mvr-list">${sets.map((x, k) => `<div class="mvr ${k === S.igI ? 'now' : ''} ${k < S.igI ? 'done' : ''}"><span class="mvr-sp">${k < S.igI ? '✓' : ''}</span><span class="mvr-n">${label(x)}</span>${S.igLog[k] != null ? `<b class="mvr-v">${fmt(S.igLog[k])}</b>` : ''}</div>`).join('')}</div>
    <div class="actionbar">${rest ? `<button class="btn secondary lg" id="igSkip">${t('Skip rest')}</button>` : `<button class="btn lg" id="igDone">${t('Set done ✓')}</button>`}</div>`);
  const finish = () => {
    R.clearStep(S); onStepDone = null;
    const per = b.items.map(() => 0); sets.forEach(x => per[x.i] += x.reps);
    (S.captured[b.id] || []).forEach((e, i) => { e.sets = [{ value: Math.round(R.sessionElapsed(S)) }]; e.unit = 'sec'; e.rounds = true; e.bites = per[i]; });
    R.save(S); say(pick('done') || t('Workout complete. Strong work.'), 2500);
    completeBlock();
  };
  const startSet = () => { S.igPhase = 'work'; R.clearStep(S); R.save(S); renderIgyg(); };
  if (rest) {
    const worked = S.igLog[S.igI - 1] || 0;
    const r = b.restMode === 'fixed' ? b.rest : Math.max(b.restMin || 10, Math.round(worked));
    if (beginStep(r, 'rest', 'step')) say(`${t('Rest. {n} seconds.', { n: r })} ${t('Next.')} ${spoken(cur)}`);
    onStepDone = startSet;
    document.getElementById('igSkip').addEventListener('click', () => { buzz(20); startSet(); });
  } else {
    if (beginStep(NO_CAP, 'rest', 'fortime')) say(S.igI === 0 ? `${spoken(cur)} ${pick('go') || t('Go.')}` : `${t('Go.')} ${spoken(cur)}`);
    onStepDone = null;
    document.getElementById('igDone').addEventListener('click', e => {
      S.igLog[S.igI] = Math.round(upElapsed()); S.igI++; buzz(30);
      if (S.igI >= sets.length) { celebrate(e.currentTarget, '100%'); return finish(); }
      celebrate(e.currentTarget, '✓');
      if (S.igI === Math.ceil(sets.length / 2)) say(pick('halfway') || t('Halfway.'));
      S.igPhase = 'rest'; R.clearStep(S); R.save(S); renderIgyg();
    });
  }
}
function renderForTime() {
  const b = block();
  if (Array.isArray(b.rungs) && b.rungs.length) return renderLadder();
  if (b.setMode || (b.bites && b.roundRest > 0 && (b.rounds || 1) > 1)) return renderSetTest();   // sets with a rest (the Sets mode, the Calisthenics tests)
  if (b.bites) return renderBites();
  const cap = (Number(b.minutes) || 0) * 60;
  const dur = cap || NO_CAP;
  /* Stopwatch: Lap. For time with rounds: Round, a split per round. The big
     number is the current lap; the running total sits under it. */
  /* LADDER: `rungs[k]` is the reps for rung k, one number per move (a
     number alone means the same for every move), so moves can climb and
     drop on their own: 1 pull-up + 40 push-ups, then 2 + 38… Each tap
     finishes a rung and records its time; the last rung finishes it. */
  const rungs = Array.isArray(b.rungs) && b.rungs.length ? b.rungs : null;
  const k = rungs ? Math.min((S.laps || []).length, rungs.length - 1) : 0;
  const lapWord = rungs ? t('Step done ✓') : b.label === 'Stopwatch' ? t('Lap') : (b.rounds > 1 ? t('Round ✓') : '');
  const rungReps = (r, i) => Array.isArray(r) ? r[i] : r;
  const repsOf = (it, i = b.items.indexOf(it)) => rungs ? rungReps(rungs[k], i) : it.reps;
  const one = b.items.length === 1;
  const rungLine = r => b.items.map((it, i) => one ? qty(rungReps(r, i)) : `${rungReps(r, i)} ${it.name}`).join(' · ');
  const list = b.hideList ? '' : `<div class="mvr-list">${b.items.map(it => mvRow(it, { val: repsOf(it) || null, unit: mvUnit(it) })).join('')}</div>`;
  const rounds = rungs ? `${t('step {a}/{b}', { a: k + 1, b: rungs.length })} · ` : b.rounds > 1 ? `${t('{n} rounds', { n: b.rounds })} · ` : '';
  shell(`<div class="now-ex"><div class="label">${rounds}${cap ? t('cap {t}', { t: fmt(cap) }) : b.hideList ? t('tap the ring to pause') : t('no cap')}</div>
      <div class="name">${rungs ? (one ? qty(rungReps(rungs[k], 0)) : t('Step {n}', { n: k + 1 })) : b.hideList ? t(b.label || 'Go') : t('For time')}</div>${rungs && rungs[k + 1] != null ? `<div class="side">${t('next: {x}', { x: rungLine(rungs[k + 1]) })}</div>` : ''}</div>
    <div class="timer-wrap">${timerSvg('buffer')}</div>${S.plan.test ? '<div class="ghost-bar" id="ghostBar"></div>' : ''}
    ${lapWord ? `<div class="ft-total">${t('Total')} <span id="ftTotal"></span></div>` : ''}
    <div id="lapList">${lapRows()}</div>
    ${list}
    <div class="actionbar">${lapWord ? `<div class="btn-row"><button class="btn secondary" id="ftLap">${lapWord}</button><button class="btn" id="ftDone">${t('Done ✓')}</button></div>` : `<button class="btn lg" id="ftDone">${t('Done ✓')}</button>`}</div>`);
  const finish = secs => {
    R.clearStep(S); onStepDone = null;
    const laps = (S.laps || []).map((t, i, a) => Math.round(t - (a[i - 1] || 0)));
    (S.captured[b.id] || []).forEach(e => { e.sets = [{ value: secs }]; e.unit = 'sec'; e.rounds = true; if (laps.length) e.laps = laps; });
    R.save(S); say(`Done. ${spokenTime(secs)}.`);
    completeBlock();
  };
  if (beginStep(dur, cap ? 'work' : 'rest', 'fortime')) say(pick('go') || 'Go.');
  onStepDone = () => finish(dur);
  document.getElementById('ftDone').addEventListener('click', () => { buzz(40); finish(dur - (R.stepRemaining(S) ?? 0)); });
  document.getElementById('ftLap')?.addEventListener('click', () => {
    S.laps = [...(S.laps || []), upElapsed()]; R.save(S); celebrate(document.getElementById('ftLap'), b.label === 'Stopwatch' ? 'Lap' : '+1');
    if (rungs) {
      if (S.laps.length >= rungs.length) return finish(Math.round(upElapsed()));
      say(`${rungLine(rungs[S.laps.length])}.`);
      return renderForTime();
    }
    document.getElementById('lapList').innerHTML = lapRows();
    tick();
  });
}

/* ---------------- BENCHMARK / MAX TEST ---------------- */
function renderBenchmark() {
  const b = block(); const item = b.items[0]; const unit = UNIT[item.measure];
  shell(`<div class="center"><div class="eyebrow">${t('Benchmark')}</div><div class="now-ex"><div class="name">${item.name}</div></div>
    <p class="muted" style="margin:0 0 16px;">${t('One all-out set. It sets your benchmark.')}</p></div>
    <div class="card logcard">${logRow(item, 'bench', '')}</div>
    <div class="actionbar"><button class="btn lg" id="saveBench">${t('Log my max ✓')}</button></div>`, { progress: false });
  document.getElementById('saveBench').addEventListener('click', () => {
    S.captured[b.id][0].sets = [{ value: readInput('bench') }]; R.save(S); completeBlock();
  });
}

/* ---------------- log card + summary ---------------- */
function renderLog() {
  const b = block(); const entries = S.captured[b.id];
  onScreen('log');
  // grouped: exercise name once, its sets underneath (no repeated names)
  const word = (b.format === 'circuit' || b.format === 'superset' || entries.some(e => e.rounds)) ? t('Round') : t('Set');
  const groups = entries.map((e, ei) => {
    const sets = e.sets.length ? e.sets : [{ value: null }];
    const rows = sets.map((st, si) => {
      const lbl = st.side ? st.side : (sets.length > 1 ? `${word} ${si + 1}` : word);
      return `<div class="logset"><span class="sn">${lbl}</span>${cellInputs({ measure: e.measure, load: e.load }, `b${ei}_${si}`, st.value, st.weight, e.exId)}</div>`;
    }).join('');
    return `<div class="loggroup"><div class="gname">${e.name}</div>${rows}</div>`;
  }).join('');
  shell(`<div class="center"><div class="eyebrow">${b.role}</div><h2 style="font-size:22px;margin:8px 0 4px;">${t('Log')} · ${b.name}</h2>
      <p class="muted" style="margin:0 0 14px;">${t('Tweak then confirm.')}</p></div>
    <div class="card logcard">${groups}</div>
    <div class="actionbar"><button class="btn lg" id="confirm">${isLastBlock() ? t('Finish workout ✓') : t('Confirm ▸')}</button></div>`, { progress: false });
  document.getElementById('confirm').addEventListener('click', () => {
    entries.forEach((e, ei) => {
      const sets = e.sets.length ? e.sets : [{}];
      sets.forEach((st, si) => { st.value = readInput(`b${ei}_${si}`); const w = document.getElementById(`w_b${ei}_${si}`); if (w && w.value !== '') st.weight = Number(w.value); });
      e.sets = sets;
    });
    R.save(S); sectionNext();
  });
}
function renderSummary() {
  const b = block();
  onScreen('summary');
  const rows = S.captured[b.id].map(e => `<div class="row"><span class="nm">${e.name}</span><span class="tg">${e.sets.map(s => s.value ?? '–').join(' · ')} ${t(e.unit)}</span></div>`).join('');
  shell(`<div class="center"><div class="eyebrow">${b.role}</div><h2 style="font-size:22px;margin:8px 0 4px;">${b.name} done</h2></div>
    <div class="card logcard">${rows || `<div class="muted">${t('Logged.')}</div>`}</div>
    <div class="actionbar"><button class="btn lg" id="confirm">${isLastBlock() ? t('Finish workout ✓') : t('Confirm ▸')}</button></div>`, { progress: false });
  document.getElementById('confirm').addEventListener('click', sectionNext);
}

function cellInputs(meta, key, value, weight, exId) {
  const unit = UNIT[meta.measure]; const step = meta.measure === 'hold' ? 5 : 1;
  const wField = meta.load === 'weighted'
    ? `<div class="weight-field ${weight == null ? 'empty' : ''}"><input id="w_${key}" type="number" inputmode="decimal" placeholder="–" onfocus="this.select()" value="${weight ?? (exId ? (store.getLast(exId)?.weight ?? '') : '')}"/><span class="u">${wu()}</span></div>` : '';
  const val = value == null || value === 'MAX' ? '' : value;
  return `${wField}<div class="stepper"><button data-step="-${step}" data-k="${key}">−</button>
      <input id="i_${key}" type="number" inputmode="numeric" value="${val}" placeholder="${value === 'MAX' ? 'max' : '0'}" onfocus="this.select()"/>
      <button data-step="${step}" data-k="${key}">+</button><span class="u">${unit}</span></div>`;
}
function logRow(meta, key, value, exId, weight) {
  return `<div class="row"><span class="nm">${meta.name}</span>${cellInputs(meta, key, value, weight, exId)}</div>`;
}
function readInput(key) { const el = document.getElementById(`i_${key}`); if (!el || el.value === '') return null; return Number(el.value); }
document.addEventListener('click', e => {
  const btn = e.target.closest('.stepper button[data-step]'); if (!btn) return;
  const input = document.getElementById(`i_${btn.dataset.k}`); if (!input) return;
  input.value = Math.max(0, (Number(input.value) || 0) + Number(btn.dataset.step));
});

/* ---------------- finish ---------------- */
/* meaningful, motivating pace bits — this session vs your history of the same workout */
function efficiencyCallouts(session) {
  let all = []; try { all = store.all.sessions; } catch (e) {}
  const prev = all.slice(0, -1).filter(s => s.name === session.name && s.seconds && !s.partial);   // prior runs of THIS workout; an ended-early run is no pace to beat
  const clean = n => (n || '').replace(/[—·].*$/, '').trim();
  const out = [];
  if (!prev.length) {
    if (session.seconds > 0) out.push({ icon: '📌', text: t('Baseline set: {t} for {x}. Beat it next time.', { t: fmt(session.seconds), x: session.name }) });
    return out;
  }
  const bestPrev = Math.min(...prev.map(s => s.seconds));
  if (session.seconds > 0 && session.seconds <= bestPrev) {
    out.push({ icon: '🏆', text: t('Most efficient {x} yet: {t} (was {p}). Tight work.', { x: session.name, t: fmt(session.seconds), p: fmt(bestPrev) }) });
  }
  // biggest single-block speed-up vs its own best
  let bestImp = null;
  (session.blocks || []).forEach(b => {
    if (!b.seconds) return;
    const pts = prev.flatMap(s => (s.blocks || []).filter(x => x.name === b.name && x.seconds).map(x => x.seconds));
    if (!pts.length) return;
    const bp = Math.min(...pts);
    if (b.seconds < bp && (!bestImp || bp - b.seconds > bestImp.imp)) bestImp = { name: clean(b.name), t: b.seconds, imp: bp - b.seconds };
  });
  if (bestImp) out.push({ icon: '⚡', text: t('Fastest {x} block yet: {t}.', { x: bestImp.name, t: fmt(bestImp.t) }) });
  if (!out.length && session.seconds > 0) out.push({ icon: '⏱', text: t('{t} today · best is {p}. Chase it next time.', { t: fmt(session.seconds), p: fmt(bestPrev) }) });
  return out.slice(0, 2);
}
/* ---- end-of-session feedback (coachMode plans only) ----
   Three taps and an optional box. Deliberately the last thing between
   him and "done", so it actually gets answered. */
function renderFeedback(next) {
  const flagged = store.flagsSince(new Date().setHours(0, 0, 0, 0));
  host.innerHTML = `
    <div class="screen fade-in bgn">
      <div class="center"><div class="big-emoji">💬</div>
        <h1 style="font-size:24px;margin:4px 0 2px;">${t('How did that feel?')}</h1>
        <p class="muted" style="margin:0 0 16px;">${t('One tap. It goes straight to your coach.')}</p></div>
      <div class="fb-grid">
        <button class="fb" data-r="easy"><span class="e">🙂</span><span>${t('Easy')}</span></button>
        <button class="fb" data-r="right"><span class="e">💪</span><span>${t('About right')}</span></button>
        <button class="fb" data-r="hard"><span class="e">🥵</span><span>${t('Too hard')}</span></button>
      </div>
      <textarea id="fbTxt" class="note-input" rows="3" placeholder="Anything else? (optional)"></textarea>
      ${flagged.length ? `<div class="callout warn"><span class="ico">🦵</span><span class="txt">${t('Knee flagged today:')} <b>${flagged.map(f => f.name).join(', ')}</b></span></div>` : ''}
      <div class="actionbar"><button class="btn lg" id="fbDone">${t('Done ✓')}</button></div>
    </div>`;
  let rating = null;
  host.querySelectorAll('.fb').forEach(el => el.addEventListener('click', () => {
    rating = el.dataset.r; buzz(30);
    host.querySelectorAll('.fb').forEach(x => x.classList.toggle('on', x === el));
  }));
  host.querySelector('#fbDone').addEventListener('click', () => {
    const text = host.querySelector('#fbTxt').value.trim();
    if (rating || text) store.addFeedback({ sessionId: S.plan.sessionId, name: S.plan.name, rating, text });
    next();
  });
}

/* Push-up test norms (topendsports.com). At 20 a minute, the cadence test:
   the healthy fitness zone is 20 to 40 for men, 10 to 25 for women. At 25
   a minute, the NHL beep test bands. Sex from the survey when we have it,
   both lines when we don't. */
function cadenceRating(reps, rpm) {
  let band, M, F;
  if (rpm === 20) {
    band = (r, [lo, hi]) => t(r > hi ? 'Above the healthy zone' : r >= lo ? 'Healthy zone' : 'Below the healthy zone');
    M = [20, 40]; F = [10, 25];
  } else if (rpm === 25) {
    band = (r, [e, x, g, a]) => t(r >= e ? 'Elite' : r >= x ? 'Excellent' : r >= g ? 'Good' : r >= a ? 'Average' : 'Below average');
    M = [50, 40, 30, 20]; F = [40, 30, 20, 12];
  } else return '';
  let sex = null;
  try { sex = JSON.parse(localStorage.getItem('fj.v1.profile.' + (S.plan.uid || localStorage.getItem('fj.v1.current'))) || 'null')?.a?.sex; } catch (e) {}
  const line = sex === 'f' ? band(reps, F) : sex === 'm' ? band(reps, M) : `${t('Men')}: ${band(reps, M)} · ${t('Women')}: ${band(reps, F)}`;
  return `<div class="eff-row"><span class="muted">${t('Rating')}</span><span style="margin-left:auto;">${line}</span></div>`;
}
/* the one number a Quick Timer produced, per block: rounds, reps or time */
function quickResult(session) {
  const rows = session.blocks.map(b => {
    const e = b.entries[0]; const v = e?.sets?.[0]?.value;
    if (v == null || b.name.startsWith('Countdown') || /^(Warm-up|Cool-down)/.test(b.name)) return '';   // a VO2 warm-up is not a result
    /* Sets: how long it took; the sets themselves are listed under it */
    if (S.plan.blocks.find(x => x.id === b.id)?.setMode) return `<div class="eff-row"><span>${b.name}</span><span class="pr-flash" style="margin-left:auto;">${fmt(b.seconds || session.seconds)}</span></div>${S.stDetail ? setsDetailHtml(S.stDetail) : ''}`;
    if (b.format === 'cadence') return `<div class="eff-row"><span>${b.name}</span><span class="pr-flash" style="margin-left:auto;">${t('{n} reps', { n: v })}</span></div>${cadenceRating(v, e.cadence)}`;
    /* max reps (AMRAP tapped in): the score is the reps */
    if (b.format === 'amrap' && b.entries.some(x => x.bites != null)) return `<div class="eff-row"><span>${b.name}</span><span class="pr-flash" style="margin-left:auto;">${t('{n} reps', { n: b.entries.reduce((a, x) => a + (x.bites || 0), 0) })}</span></div>`;
    const val = b.format === 'fortime' || b.format === 'igyg' ? fmt(v)
      : b.format === 'amrap' ? (e.amrap ? `${t('{n} rounds', { n: e.amrap.rounds })}${e.amrap.extra ? ` + ${t('{n} reps', { n: e.amrap.extra })}` : ''}` : `${v} ${t(e.unit || 'rounds')}`)
      : t2(v, '{n} interval', '{n} intervals');
    const word = t(b.label === 'Stopwatch' || b.name.startsWith('Stopwatch') ? 'Lap' : b.rungs || b.name.startsWith('Ladder') ? 'Step' : 'Round');
    const splits = e.laps?.length ? e.laps : e.amrap?.splits?.length ? e.amrap.splits : [];
    const laps = splits.map((sp, i) => `<div class="eff-row"><span class="muted">${word} ${e.lapN?.[i] ?? i + 1}</span><span style="margin-left:auto;">${fmt(sp)}</span></div>`).join('');
    if (e.deathBy) return `<div class="eff-row"><span>${b.name}</span><span class="pr-flash" style="margin-left:auto;">${qty(e.deathBy.rounds, 'rounds')}${e.deathBy.partial ? ` + ${qty(e.deathBy.partial)}` : ''}</span></div>`
      + b.entries.map(x => `<div class="eff-row"><span class="muted">${x.name} · ${t('last round')}</span><span style="margin-left:auto;">${qty(x.deathBy?.lastReps ?? 0)}</span></div>`
        + (x.deathBy?.total ? `<div class="eff-row"><span class="muted">${x.name} · ${t('total')}</span><span style="margin-left:auto;">${qty(x.deathBy.total)}</span></div>` : '')).join('') + laps;
    if (b.entries.some(x => x.ivReps)) return `<div class="eff-row"><span>${b.name}</span><span class="pr-flash" style="margin-left:auto;">${val}</span></div>`
      + b.entries.filter(x => x.ivReps).map(x => `<div class="eff-row"><span class="muted">${x.name} · ${t('total')}</span><span style="margin-left:auto;">${qty(x.ivReps.total)}</span></div>`).join('') + laps;
    return `<div class="eff-row"><span>${b.name}</span><span class="pr-flash" style="margin-left:auto;">${val}</span></div>${laps}`;
  }).join('');
  return rows ? `<div class="card"><div class="eyebrow">${t('Result')}</div>${rows}</div>` : '';
}
/* THE TALLY at the end of a timer workout: reps per move, total reps, the
   load (added weight + the share of body weight each bodyweight move
   lifts), and the same timer's last time. Saved to the timer's history. */
function repsOfEntry(e, b, item, partial) {
  if (e.bites != null) return e.bites;                     // For time by bites: what was tapped in
  if (e.ivReps) return e.ivReps.total;
  if (e.deathBy) return e.deathBy.total || 0;
  if (e.ladReps != null) return e.ladReps;
  if (e.amrap && e.unit !== 'rounds') return (e.sets || []).reduce((a, x) => a + (Number(x.value) || 0), 0);
  if (b.format === 'cadence' || (b.format === 'amrap' && e.unit !== 'rounds' && !e.amrap)) return Number(e.sets?.[0]?.value) || 0;
  if (b.format === 'fortime' && !partial && Number(item?.reps) > 0) return Number(item.reps) * (b.rounds || 1);
  return null;
}
/* TEST YOURSELF. The run's timeline, so it can be a ghost next time:
   reps over time (For time by bites), or the time of each lap (Ladder
   rungs, AMRAP rounds). */
function runTrace() {
  if (Array.isArray(S.biteLog) && S.biteLog.length && S.biteLog[0].length > 2) { let c = 0; return { kind: 'reps', pts: S.biteLog.map(([, n, tm]) => [tm, c += n]) }; }
  const laps = (S.laps || []).length ? S.laps : (S.amrapSplits || []);
  return laps.length ? { kind: 'laps', pts: laps.map(Math.round) } : null;
}
/* a set-by-set result: each set's reps per move, and its time */
function setsDetailHtml(d) {
  const brokeAt = [];
  d.sets.forEach((reps, k) => reps.forEach((r, i) => { if (d.brk?.[k]?.[i] != null) brokeAt.push(t('{x}, set {n}, at {r}', { x: d.names[i], n: k + 1, r: d.brk[k][i] })); }));
  const verdict = d.passed == null ? '' : d.passed
    ? `<div class="st-pass">${achieveImg('best', 'mini')}<span><b>${t('Passed. Unbroken.')}</b><small>${t('This level is yours.')}</small></span></div>`
    : `<div class="st-pass no"><span><b>${t('Not yet')}</b><small>${brokeAt.length ? t('Broke: {x}', { x: brokeAt.join(' · ') }) : d.sets.length < (d.planned || 0) ? t('Not every set was done') : t('Not every rep was done')}</small></span></div>`;
  return `${verdict}<div class="st-det">${d.sets.map((reps, k) => `<div><span>${t('Set {n}', { n: k + 1 })}</span><small>${reps.map((r, i) => `${r} ${d.names[i]}${Number(d.w?.[k]?.[i]) > 0 ? ` @ ${d.w[k][i]} ${d.wu || ''}` : ''}${d.brk?.[k]?.[i] != null ? ` (${t('broke at {n}', { n: d.brk[k][i] })})` : ''}`).join(' · ')}</small>${d.times?.[k] ? `<b>${fmt(d.times[k])}</b>` : ''}</div>`).join('')}</div>`;
}
function testResult(session, partial, tallyRec) {
  const T = S.plan.test, def = T.def;
  const first = session.blocks[0]?.entries?.[0]?.sets?.[0]?.value;
  const rec = { ...(tallyRec || { moves: [], total: 0, loadKg: 0 }), at: new Date().toISOString(), sig: T.sig, title: S.plan.name,
    seconds: session.seconds, partial: !!partial, cfg: S.plan.quickCfg || null, trace: runTrace(), ...(S.stDetail ? { detail: S.stDetail } : {}) };
  if (def.metric !== 'reps' && Number(first) > 0) rec.score = Number(first);    // the clock of the effort itself, not the get-ready
  const score = def.metric === 'reps' ? rec.total : (def.metric === 'time' && partial ? null : rec.score ?? rec.seconds);
  const best = T.best, newBest = score != null && (best == null || (def.metric === 'time' ? score < best : score > best));
  const show = v => def.metric === 'reps' ? t('{n} reps', { n: v }) : fmt(v);
  const gap = best != null && score != null ? Math.abs(score - best) : null;
  addHistory(rec);
  /* FIX IT BEFORE IT COUNTS (Nico: a pyramid entered by mistake became a
     3-second best; a dead hang ran on while he let go and reached for the
     phone). Seconds or reps up and down, or don't count this try at all. */
  let cur = score, dropped = false;
  const short = def.metric === 'time' && score != null && score < 20;
  const inner = () => {
    if (dropped) return `<div class="eyebrow">${t('Test yourself')} · ${t(def.name)}</div><div class="muted">${t('Not counted. Your best stays as it was.')}</div>`;
    const nb = cur != null && (best == null || (def.metric === 'time' ? cur < best : cur > best)), g = best != null && cur != null ? Math.abs(cur - best) : null;
    const steps = def.metric === 'reps' ? [[-5, '−5'], [-1, '−1'], [1, '+1'], [5, '+5']] : [[-5, '−5 s'], [-1, '−1 s'], [1, '+1 s'], [5, '+5 s']];
    return `<div class="eyebrow">${t('Test yourself')} · ${t(def.name)}</div>
      <div class="test-big">${cur != null ? show(cur) : t('Not finished')}</div>
      ${rec.detail ? setsDetailHtml(rec.detail) : ''}
      <div class="muted">${nb ? (best == null ? t('Your first result. Now beat it.') : t('New best! {x} better than before', { x: show(g) }))
        : best != null && cur != null ? t('{x} off your best ({b})', { x: show(g), b: show(best) }) : best != null ? t('Your best: {b}', { b: show(best) }) : ''}</div>
      ${short ? `<div class="tr-warn">${t('Very short. If it was a mistake, don\'t count it.')}</div>` : ''}
      ${cur != null ? `<div class="tr-adj"><span>${t('Fix it')}</span>${steps.map(([d, l]) => `<button class="bt-c" data-tadj="${d}">${l}</button>`).join('')}</div>` : ''}
      <button class="bt-ckback" id="trDrop">${t("Don't count this try")}</button>`;
  };
  const html = `<div class="card test-res ${newBest ? 'best' : ''}" id="testRes">${inner()}</div>`;
  const wire = () => {
    const el = document.getElementById('testRes'); if (!el) return;
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-tadj]');
      if (a) { cur = Math.max(def.metric === 'reps' ? 0 : 1, cur + Number(a.dataset.tadj)); buzz(10);
        updateHistory(rec.at, def.metric === 'reps' ? { total: cur } : { score: cur }); el.innerHTML = inner(); return; }
      if (e.target.closest('#trDrop')) { dropped = true; removeHistory(rec.at); buzz(20); el.classList.remove('best'); el.innerHTML = inner(); }
    });
  };
  if (newBest && best != null && !short) setTimeout(() => celebrate(document.querySelector('.test-res'), t('New best!')), 400);
  return { html, newBest, wire };
}
/* the live race against the best attempt's timeline, every second */
let ghostSaid = 0;
function ghostTick() {
  const T = S?.plan?.test, el = document.getElementById('ghostBar'); if (!T || !el) return;
  const g = T.ghost, now = upElapsed();
  let txt = '', d = 0, mile = 0;
  const show = v => T.def.metric === 'reps' ? t('{n} reps', { n: v }) : fmt(v);
  if (T.best == null) { el.textContent = t('First try: this sets your best'); return; }
  /* a hold: the clock counts down to your best, then past it */
  if (T.def.metric === 'hold') {
    d = Math.round(now - T.best); txt = d < 0 ? t('{t} to beat your best', { t: fmt(-d) }) : t('New best! +{t}', { t: fmt(d) });
    el.textContent = txt; el.className = 'ghost-bar ' + (d >= 0 ? 'ahead' : '');
    if (d >= 0 && !ghostSaid) { ghostSaid = 1; const w = pick('newbest'); if (w) say(w); }
    return;
  }
  if (!g) { el.textContent = t('Your best: {b}', { b: show(T.best) }); return; }
  if (g.kind === 'reps' && Array.isArray(S.biteLog)) {
    const mine = S.biteLog.reduce((a, x) => a + x[1], 0);
    let ghost = 0; for (const [tm, c] of g.pts) { if (tm <= now) ghost = c; else break; }
    d = mine - ghost; mile = Math.floor(mine / Math.max(1, g.pts.at(-1)[1]) * 4);
    txt = d > 0 ? t('{n} reps ahead of your best', { n: d }) : d < 0 ? t('{n} reps behind your best', { n: -d }) : t('Even with your best');
  } else if (g.kind === 'laps') {
    const mine = (S.laps || []).length ? S.laps : (S.amrapSplits || []), k = mine.length;
    if (!k) { txt = t('Your best: lap 1 in {t}', { t: fmt(g.pts[0] || 0) }); }
    else if (g.pts[k - 1] == null) { d = 1; txt = t('Past your best: {n} laps', { n: k }); }
    else { d = Math.round(g.pts[k - 1] - mine[k - 1]); txt = d > 0 ? t('{n} s ahead of your best', { n: d }) : d < 0 ? t('{n} s behind your best', { n: -d }) : t('Even with your best'); }
    mile = k;
  }
  el.textContent = txt; el.className = 'ghost-bar ' + (d > 0 ? 'ahead' : d < 0 ? 'behind' : '');
  /* the coach calls the race at each quarter (reps) or each lap, not more */
  if (mile > ghostSaid) { ghostSaid = mile; const w = pick(d > 0 ? 'ahead' : d < 0 ? 'behind' : 'even'); if (w) say(w); }
}
function quickTally(session, partial) {
  const body = bodyWeight();
  const unit = wu();
  const moves = new Map();                                 // by name: reps, an item to price it with
  session.blocks.forEach(sb => {
    const pb = S.plan.blocks.find(x => x.id === sb.id); if (!pb) return;
    sb.entries.forEach((e, i) => {
      const it = pb.items[i] || {}; const r = repsOfEntry(e, pb, it, partial);
      if (r == null || !it.name || /^(Work|Time|Reps|Rounds)$/.test(it.name)) return;
      const m = moves.get(it.name) || { name: it.name, reps: 0, item: it, timedReps: 0 };
      m.reps += r; m.timedReps += Number(e.timedReps) || 0; moves.set(it.name, m);   // timedReps: the reps a move done on time got
    });
  });
  const list = [...moves.values()].filter(m => m.reps > 0);
  if (!list.length) return null;
  /* reps and held seconds are different things: holds get their own line */
  const total = list.reduce((a, m) => a + (mvUnit(m.item) ? m.timedReps : m.reps), 0);
  const held = list.filter(m => mvUnit(m.item)).reduce((a, m) => a + m.reps, 0);
  const loadKg = b => list.reduce((a, m) => a + moveLoadKg(mvUnit(m.item) && m.timedReps ? { ...m.item, measure: 'reps' } : m.item, mvUnit(m.item) ? m.timedReps : m.reps, b), 0);
  const askBody = !body && needsBody(list.map(m => m.item));
  const fmtName = S.plan.blocks[0]?.label || S.plan.blocks[0]?.format || '';
  /* the timer is its type and ALL its moves (a move left at 0 reps today is still part of it) */
  const planNames = [...new Set(S.plan.blocks.flatMap(b => b.items || []).filter(it => it.name && !/^(Work|Time|Reps|Rounds)$/.test(it.name)).map(it => it.exId || it.name))];   // ids: the same timer in either language
  const sig = sigOf(S.plan.fmt || fmtName, planNames);
  const row = (l, r, cls = '') => `<div class="eff-row ${cls}"><span>${l}</span><span style="margin-left:auto;" class="tnum">${r}</span></div>`;
  const loadRow = () => { const kg = loadKg(bodyWeight()); return kg > 0 ? row(`${t('Total load')} <small class="muted">${t('est.')}</small>`, showWeight(kg, unit)) : ''; };
  const html = `<div class="card tally"><div class="eyebrow">${t('Totals')}</div>
    ${list.map(m => row(`${m.name}${Number(m.item.weight) > 0 ? ` <small class="muted">@ ${num(wIn(m.item), 1)} ${unit}</small>` : ''}`, `${mvUnit(m.item) ? fmt(m.reps) : m.reps} ${mvUnit(m.item) ? '' : t('reps')}${m.timedReps ? ` · ${t('{n} reps', { n: m.timedReps })}` : ''}`)).join('')}
    ${row(`<b>${t('Total reps')}</b>`, `<b>${total}</b>`, 'tally-sum')}
    ${held ? row(t('Total time held'), fmt(held)) : ''}
    <div id="tallyLoad">${loadRow()}</div>
    ${askBody ? `<div class="tally-body" id="tallyBody"><span>${t('Your body weight, to count bodyweight moves in the load')}</span>
      <span class="mvr-st"><input id="tbW" type="number" inputmode="decimal" placeholder="–"/><small>${unit}</small><button class="btn secondary" id="tbSave">${t('Save')}</button></span></div>` : ''}
    <div id="tallyLast" class="tally-last"></div></div>`;
  const rec = { at: new Date().toISOString(), sig, title: S.plan.name, seconds: session.seconds, partial: !!partial, cfg: S.plan.quickCfg || null,
    moves: list.map(m => ({ name: m.name, reps: m.reps, weight: m.item.weight || null, wUnit: m.item.wUnit || null })), total, loadKg: Math.round(loadKg(body)),
    ...(S.stDetail && !S.plan.test ? { detail: S.stDetail } : {}) };
  const wire = () => {
    document.getElementById('tbSave')?.addEventListener('click', () => {
      const v = Number(document.getElementById('tbW')?.value); if (!(v > 0)) return;
      setMe({ weightKg: Math.round((unit === 'kg' ? v : v / 2.20462) * 10) / 10 }); document.getElementById('tallyBody')?.remove();
      document.getElementById('tallyLoad').innerHTML = loadRow();
    });
    /* last time, for this same timer; then this one joins the history */
    readHistory().then(h => {
      const prev = h.find(x => x.sig === sig);
      const el = document.getElementById('tallyLast');
      if (prev && el) {
        const d = new Date(prev.at), diff = total - prev.total;
        el.innerHTML = `<div class="eff-row"><span class="muted">${t('Last time')} · ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><span style="margin-left:auto;">${t('{n} reps', { n: prev.total })} <b class="${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}">${diff > 0 ? `+${diff}` : diff < 0 ? diff : '='}</b></span></div>`;
      }
      if (!S.plan.test) return addHistory(rec);   // a test attempt is kept by testResult(), once
    });
  };
  return { html, wire, rec };
}

function finishSession(opts = {}) {
  const partial = !!opts.partial;
  if (!partial && S?.plan?.coachMode && !S.feedbackDone) {
    // freeze the clock first — answering the prompt must not inflate the session time
    S.finishElapsed = R.sessionElapsed(S);
    S.feedbackDone = true; S.screen = 'feedback'; R.save(S);
    stopTicker(); releaseAwake();
    return renderFeedback(finishSession);
  }
  stopTicker(); releaseAwake(); stopAudio(); stopCadence();
  delete document.documentElement.dataset.phase; document.documentElement.classList.remove('wm-paused');
  const elapsed = S.finishElapsed != null ? S.finishElapsed : R.sessionElapsed(S);
  /* the block you were in when you stopped has no finish time yet */
  const cur = block();
  if (partial && cur && S.blockStart && !S.blockTimes[cur.id]) S.blockTimes[cur.id] = Math.max(0, Math.round((Date.now() - S.blockStart) / 1000));
  /* an ended-early session keeps only what was actually done: sets with a
     number in them, and the blocks that have any */
  const entriesOf = b => (S.captured[b.id] || [])
    .map(e => partial ? { ...e, sets: (e.sets || []).filter(s => s.value != null && s.value !== '') } : e)
    .filter(e => !partial || e.sets.length)
    /* a typed-in move ("Burpees") has no library id: history keeps it, but it
       is not a movement a record or a "last time" can hang off */
    .map(e => e.exId ? e : { ...e, rounds: true });
  const session = {
    date: new Date().toISOString(), name: S.plan.name, sessionId: S.plan.sessionId,
    /* the plan's REAL length, not the program default: history printed
       "45 min plan" on a 10 minute mobility day until this */
    duration: planMinutes(S.plan), seconds: elapsed,
    ...(partial ? { partial: true } : {}),
    blocks: S.plan.blocks.map(b => ({ id: b.id, type: b.role, name: b.name, format: b.format, seconds: S.blockTimes[b.id] || 0, entries: entriesOf(b) }))
      .filter(b => !partial || b.entries.length),
  };
  /* a timer joins the workout day that is open, if any (js/runner/day.js) */
  const dayOn = S.plan.quick && !S.plan.demo, dayId = dayOn ? dayIdFor() : null;
  if (dayId) session.dayId = dayId;
  /* a Work Mode preview run (js/runner/demo.js) is a look, not training */
  const { prs } = S.plan.demo ? { prs: [] } : store.saveSession(session);
  const effs = (partial || S.plan.quick) ? [] : efficiencyCallouts(session);
  const resultHtml = S.plan.quick ? quickResult(session) : '';
  const tally = S.plan.quick && !S.plan.demo ? quickTally(session, partial) : null;
  const test = S.plan.test ? testResult(session, partial, tally?.rec) : null;
  R.clear();
  /* THE DAY SO FAR: the blocks done before this one, and this one */
  const blk = dayOn ? { key: session.date, name: S.plan.name, seconds: elapsed, reps: tally?.rec?.total || 0 } : null;
  const day = dayOn && getDay()?.open ? addToDay(dayId, blk) : null;
  const dayHtml = day && day.blocks.length > 1 ? `<div class="card day-card"><div class="eyebrow">${t('Today')} · ${t2(day.blocks.length, '{n} block', '{n} blocks')}</div>
    ${day.blocks.map((x, i) => `<div class="eff-row"><span>${i + 1}. ${x.name}</span><span style="margin-left:auto;" class="tnum">${x.reps ? `${t('{n} reps', { n: x.reps })} · ` : ''}${fmt(x.seconds)}</span></div>`).join('')}
    <div class="eff-row tally-sum"><span><b>${t('Total')}</b></span><span style="margin-left:auto;" class="tnum"><b>${fmt(day.blocks.reduce((a, x) => a + (x.seconds || 0), 0))}</b></span></div></div>` : '';
  const prText = p => p.weight != null
    ? ((p.l != null || p.r != null) ? `${p.weight} ${S.plan.quick ? wu() : 'lb'} · L${p.l ?? '–'} · R${p.r ?? '–'}` : `${p.weight} ${S.plan.quick ? wu() : 'lb'} × ${p.value}`)
    : `${p.value} ${p.unit}`;
  if (prs.length) say(`${t('New record.')} ${prText(prs[0])}.`);
  else if (test?.newBest) say(pick('newbest') || t('New record.'));
  else if (partial) say(t('Saved.'));
  else if (effs[0]?.icon === '🏆') say(t('Most efficient session yet. Great work.'));
  else say(pick('done') || t('Workout complete. Strong work.'));
  const prHtml = prs.length ? `<div class="card"><div class="eyebrow">${t('New PRs')}</div>${prs.map(p => `<div class="row" style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line);"><span>${p.name}</span><span class="pr-flash">${prText(p)}</span></div>`).join('')}</div>` : '';
  const effHtml = effs.length ? `<div class="card"><div class="eyebrow">${t('Pace')}</div>${effs.map(e => `<div class="eff-row"><span class="eff-ico">${e.icon}</span><span>${e.text}</span></div>`).join('')}</div>` : '';
  const planMin = planMinutes(S.plan);
  host.innerHTML = `<div class="screen fade-in center ${S.plan.coachMode ? 'bgn' : ''}">
    ${achieveImg(prs.length || test?.newBest ? 'best' : 'done', 'fin')}
    <h1 style="font-size:28px;">${t(prs.length ? 'New records!' : partial ? 'Saved.' : 'Done.')}</h1>
    <p class="muted">${S.plan.name} · ${fmt(elapsed)}${partial ? ` · ${t('ended early')}` : S.plan.quick ? '' : ` · ${t('{n} min plan', { n: planMin })}`}</p>
    <div style="height:16px;"></div>${test ? test.html : ''}${resultHtml}${S.btSummary ? biteStatsHtml(S.btSummary) : ''}${tally ? tally.html : ''}${prHtml}${effHtml}${dayHtml}${dayOn ? '<div style="height:70px"></div>' : ''}
    <div class="actionbar day-bar">${dayOn ? `<button class="btn secondary" id="dayMore">+ ${t('Keep going: add a block')}</button>` : ''}<button class="btn lg" id="home">${day ? t('Done for today') : t(S.plan.finishLabel || 'Back to week')}</button></div></div>`;
  if (tally) tally.wire();
  test?.wire?.();
  paintAchievements(document.body);
  /* KEEP GOING: the day stays open, back to the timers for the next block */
  const leave = async () => { const leavesPage = !!S?.plan?.returnTo; try { await R.flushRunState(); } catch (e) {} if (!leavesPage) clearWorkTheme(); cb.onFinish?.(); };
  document.getElementById('dayMore')?.addEventListener('click', () => { keepDay(dayId, blk); leave(); });
  if (day) document.getElementById('home').addEventListener('click', () => endDay(), { capture: true });
  document.getElementById('home').addEventListener('click', async () => { const leavesPage = !!S?.plan?.returnTo; try { await R.flushRunState(); } catch (e) {} if (!leavesPage) clearWorkTheme(); cb.onFinish?.(); });
}
