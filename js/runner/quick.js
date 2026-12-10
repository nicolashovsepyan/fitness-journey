/* ============================================================
   QUICK TIMER — the standalone timer, no program needed.
   Pick a type, set the numbers, optionally pick the moves, go.

   It does not run anything itself. It writes an ordinary RunPlan and
   hands it to Work Mode, the same runner a program day uses, so every
   timer fix lands here too: the wall-clock schedule, resume after the
   phone locks, beeps over music, save on exit.

   Opened as index.html?quick. Its look lives in this file (injected
   once) so the timer does not depend on anybody else's stylesheet.
   ============================================================ */
import { storage } from '../core/storage.js';
import { fmt } from '../timer.js';
import { EXERCISES } from '../data/exercises.js';
import '../data/exercises-cardio.js';   // the cardio and boxing drills join the library
import { exerciseImage } from '../data/exercise-images.js';
import { DEMOS } from './demo.js';
import { activeUserId } from '../users.js';
import { applyWorkTheme } from './theme.js';
import { modeIconSrc } from './mode-icons.js';
import { loadPrefs, openPrefs, pref } from './prefs.js';
import { installHold } from './hold.js';
import { makeSortable, makeSwipeable } from './drag.js';
import { attachSheet } from './sheet-close.js';
import { readHistory, addHistory, removeHistory, sigOf, showWeight } from './tally.js';
import { unit as meUnit, meAsked, setMe, convertWeight } from '../me.js';
import { openMeSheet } from './me-sheet.js';
import { ringHTML, ringBaseCss, ringDesign } from './ring.js';
import { t, t2, num, exName, exCues, lang, setLang } from '../i18n.js';
import { PICKS, LEVEL } from './quick-picks.js';
import { buildFromGoal, burpeeClub } from './rep-goal.js';
import { getDay, endDay } from './day.js';
import { TESTS, FAMILIES, MAIN_TEST, TYPES, typeOf, FAMILY_PIC, testSig, bestOf, attempts, scoreOf } from './tests.js';
import { videoEmbed, videoSearch } from '../data/exercise-videos.js';
import { VOICE_CUES } from '../data/voice-cues.js';
import { isInstalled, isIOS, isIOSSafari, isIOSOtherBrowser, isAndroid, canPromptInstall, promptInstall, onInstallStateChange } from '../install.js';

/* ?demo adds the Work Mode preview: a sample of every program format */
const showDemo = () => new URLSearchParams(location.search).has('demo');
const standalone = () => window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;

/* every type the setup screen offers, with its "how it works" */
const FORMATS = [
  /* simplest and best known first */
  { id: 'stopwatch', name: 'Stopwatch', sub: 'Count up, with laps', moves: false,
    how: ['Counts up from 0.', 'Tap the ring to pause. Tap Done to stop.'] },
  { id: 'timer', name: 'Interval timer', sub: 'Work, rest, rounds', moves: true,
    how: ['Work, rest, repeat.', 'Set how long to work. Add rest and more rounds to repeat it.',
      'Examples: a 2:00 plank (1 round, no rest). Or 5:00 work, 2:00 rest, 3 rounds.',
      'Customize can repeat the whole thing, with a longer break in between: 3 times 4 rounds, 2:00 off between them.'] },
  /* SETS (Nico, 8 Nov 2026: "5 sets, 2 exercises, 2 min rest, add my reps and
     weights… let the minutes be the time it takes me"): classic sets, at
     your pace. The clock only measures. */
  { id: 'sets', name: 'Sets', sub: 'Sets, exercises, rest', moves: true,
    how: ['Classic sets, at your pace.', 'Pick your exercises, how many sets and the rest in between. Each set shows your reps and weight, ready to adjust. Tap Set done: the rest runs, then the next set.',
      'Fix any set during the rest or at the end. The clock only tells you how long it took.',
      'Example: 5 sets of pull-ups and dips, 2 min rest.'] },
  { id: 'tabata', name: 'Tabata', sub: '20s on, 10s off', moves: true,
    how: ['20 seconds all out, 10 seconds rest, 8 rounds. 4 minutes.', 'With 2 moves it becomes 16 rounds, 8 of each, alternating: move 1, move 2, move 1… Lower the rounds if you want it shorter.', 'Change the times in Customize if you want a different mix.'] },
  { id: 'emom', name: 'EMOM', sub: 'Every minute on the minute', moves: true,
    how: ['Every minute on the minute.', 'When the minute starts, do your reps. Whatever is left of the minute is your rest. Then the next minute starts.',
      'With 2 or more moves, choose in Customize: take turns (minute 1 burpees, minute 2 squats) or all of them every minute.',
      'Example: 10 minutes, 10 burpees = 10 rounds, 1 every minute.'] },
  { id: 'amrap', name: 'AMRAP', sub: 'As many reps as possible', moves: true,
    how: ['As many reps as possible, before the clock runs out.', 'Set the minutes and your exercises. Go, and tap your reps in as you do them: +1, +2, +5, any number. Give an exercise its reps and one tap adds a whole round.',
      'At the end: your reps per exercise, your sets, your average set and your rounds.',
      'Example: 10 minutes of pull-ups, dips and push-ups. As many as you can.'] },
  /* FOR TIME is not on the carousel any more (Nico, 1 Nov 2026): a set amount, as fast as you can,
     is Rep goal → Free. It stays here for what runs it: Rep goal Free, Test yourself */
  { id: 'fortime', name: 'For time', sub: 'Finish fast, beat the clock', moves: true, hidden: true,
    how: ['Race the clock.', 'Do all the work as fast as you can, then tap Done. Your time is your score.',
      'Add a time cap and the clock stops you there if you are not finished.'] },
  { id: 'goal', name: 'Rep goal', sub: 'Your totals, built into a workout', moves: true,
    how: ['Set a total for each move, pick how to run it, the timer builds the workout.', 'Example: 200 push-ups, 75 pull-ups, 500 mountain climbers, 300 squats. As an EMOM: 40 minutes, every minute 5 push-ups, 2 pull-ups, 13 mountain climbers, 8 squats.',
      'Free: any order, as fast as you can, tap your reps in as you go; your time is your score. Ladder: the reps climb step by step and add up to your totals. Sets: your totals cut into short sets, rest as long as each set took.',
      'The sizes come from how long each rep takes, so every minute or rung is doable.'] },
  { id: 'vo2', name: 'VO2 max', sub: 'Proven cardio intervals', moves: false,
    how: ['Intervals that raise your VO2 max: the most oxygen your body can use. The best predictor of fitness and long life.',
      'Pick a protocol. Hard means hard: you should not be able to hold a conversation. Easy means moving, slowly.',
      'Any cardio works: bike, rower, running, ski erg, jump rope. Once or twice a week is plenty.'] },
  { id: 'ladder', name: 'Ladder', sub: 'Reps climb or drop', moves: true,
    how: ['A rep ladder, for time.', 'Each move has its own start and its own change per rung. Pull-ups start at 1 and go up by 1, push-ups start at 40 and go down by 2: rung 1 is 1 + 40, rung 2 is 2 + 38…',
      'Shape: one way (up or down), there and back (pyramid 1→10→1, or valley 10→1→10), or wave (1, 10, 2, 9…).',
      'Tap "Rung done" after each rung. Every rung gets its own time. The presets set it all up in 1 tap.'] },
  { id: 'igyg', name: 'You go, I go', sub: 'Rest as long as your set took', moves: true,
    how: ['Partner style: one team works, the other rests, then swap. Your rest is as long as your last set took.', 'List your sets in order. Tap "Set done" when you finish: the rest runs, the next set starts on its own.',
      'Burpees can carry push-ups: 20 burpees with 5 push-ups each = 100 push-ups. The Burpee Club picks build 1,000 push-ups that way.',
      'Rest can also be fixed (Rest: Fixed).'] },
  { id: 'deathby', name: 'Death By', sub: '+1 rep every minute', moves: true,
    how: ['Death By.', 'Minute 1: 1 rep. Minute 2: 2 reps. Minute 3: 3 reps. Every minute the reps go up.',
      'Keep going until you can\'t finish the reps inside the minute, then tap "I can\'t finish this one". Your score is the last round you completed.',
      'Customize changes the start, the jump each round, and the interval.'] },
  { id: 'test', name: 'Test yourself', sub: 'Race your own best', moves: false,
    how: ['Benchmarks you race your own best on: 100 push-ups for time, max push-ups in 2 minutes, the longest dead hang…', 'Your first try sets your best. After that, a line under the clock races you against it, live: "12 reps ahead of your best", "6 s behind". The coach calls it too.',
      'Beat it and it becomes your new best. Every attempt is in History.'] },
  { id: 'pushup', name: 'Push-up test', sub: '1 rep every 3 seconds', hidden: true, moves: false,
    how: ['The push-up beep test.', 'A 10-second countdown, then a DOUBLE beep: that is your start. After it, 1 beep every 3 seconds: on each one, go down and come back up before the next. That is 20 a minute. The coach counts every rep out loud.',
      'Keep the beat as long as you can. The test is over when you can no longer stay in rhythm or your form breaks: tap Stop. Your score is the reps you did on the beat.',
      'Want it harder? 25 a minute is the NHL version.'] },
];
/* field: [label, unit, step, min, max]. Time fields are seconds, shown m:ss. */
const FIELDS = {
  every:    ['Every',             'time', 15, 15, 600],
  mins:     ['Minutes',           'min',   1,  1,  90],
  cap:      ['Minutes',           'min',   1,  1,  90],
  ftCap:    ['Time cap',          'min',   1,  0,  90],
  ftRounds: ['Rounds',            '',      1,  1,  20],
  work:     ['Work',              'time',  5,  5, 3600],
  rest:     ['Rest',              'time',  5,  0, 1800],
  rounds:   ['Rounds',            '',      1,  1,  60],
  sets:     ['Repeat the whole thing', 'times', 1,  1,  10],
  setRest:  ['Break in between', 'time', 15,  0, 1800],
  pace:     ['Pace',              'a min', 1, 10,  40],
  dbEvery:  ['Every',             'time', 15, 15, 300],
  dbMax:    ['Stop after',        'rounds', 1, 1,  60],
  ldRungs:  ['Steps',             '',      1,  1,  50],
  ldCap:    ['Time cap',          'min',   1,  0,  90],
  ptCap:    ['Time cap',          'min',   1,  0,  10],
  igRestSec: ['Rest',             'time',  5,  5, 600],
  sNum:     ['Sets',              '',      1,  1,  20],   // Sets: how many
  sRest:    ['Rest',              'time', 15,  0, 600],   // Sets: the rest between them
  nEx:      ['Exercises',         '',      1,  1,  10],   // how many moves: the rows of the list
  gReps:    ['Total reps',        '',     10,  0, 5000],  // Rep goal: the sum of the moves' totals
  gMins:    ['Minutes',           'min',   1,  1, 120],   // Rep goal: the time you give yourself
};
const isTime = k => FIELDS[k][1] === 'time';
/* the numbers on the main screen, and the ones under "Customize" */
const MAIN = {
  emom: ['mins'], amrap: ['cap'], fortime: ['ftRounds', 'ftCap'], tabata: ['rounds'],
  timer: ['work', 'rest', 'rounds'], stopwatch: [], pushup: ['pace'],
  deathby: ['dbEvery', 'dbMax'], ladder: ['ldRungs', 'ldCap'], vo2: [], goal: [], igyg: [], test: [], sets: [],
};
const MORE = {
  emom: ['every'], amrap: [], fortime: [], tabata: ['work', 'rest'],
  timer: ['sets', 'setRest'], stopwatch: [], pushup: ['ptCap'],
  deathby: [], ladder: [], vo2: [], goal: [], igyg: [], test: [], sets: [],
};
const DEFAULTS = {
  /* A first-time phone opens on Stopwatch, the one format that needs no
     setup and no reading: press Start and it counts up. EMOM and the rest
     are one swipe away. A returning phone keeps whatever it used last. */
  fmt: 'stopwatch', every: 60, mins: 12, cap: 10, ftCap: 0, ftRounds: 1,
  work: 20, rest: 10, rounds: 8, sets: 1, setRest: 60,
  tWork: 120, tRest: 0, tRounds: 1, pace: 20, paceV: 2, ptCap: 0,
  dbEvery: 60, dbMax: 30,
  ldRungs: 10, ldShape: 'one', ldCap: 0,
  emomStyle: 'turns', ready: 10, vo2: 'n4x4', testId: 'p100', goalAs: 'emom', igRest: 'same', igRestSec: 30, gMins: 20, sNum: 5, sRest: 120,
};
const TABATA = { work: 20, rest: 10, rounds: 8 };
const PREF = 'quickTimer';

/* the timer workouts done on this device (tally.js), for "last time" */
let hist = [];
let cfg = null, favs = [], host = null, onStart = null, moreOpen = false, guest = false;
let favIdx = null;              // the saved timer currently loaded, if any

/* Tabata and Timer both have work / rest / rounds, with very different
   numbers (20s vs 5 min). Timer keeps its own copy so switching between
   them never turns a 5-minute round into 20 seconds. */
const TIMER_KEYS = { work: 'tWork', rest: 'tRest', rounds: 'tRounds' };
const key = k => (cfg.fmt === 'timer' && TIMER_KEYS[k]) || k;
/* TABATA ROUNDS ARE EVERY INTERVAL. 2 moves = 16 rounds (8 of each,
   alternating), set the moment the second move is added; lower it (or
   raise it) and that number holds until the number of moves changes. */
const tbTotal = () => { const n = perRound(); return cfg.tbN === n && cfg.tbTotal ? cfg.tbTotal : cfg.rounds * n; };
const val = k => k === 'nEx' ? MV().length : k === 'gReps' ? goalSum() : cfg.fmt === 'tabata' && k === 'rounds' ? tbTotal() : cfg[key(k)];
const setVal = (k, v) => {
  if (k === 'nEx') return setExCount(v);
  if (k === 'gReps') return spreadReps(v);
  if (cfg.fmt === 'tabata' && k === 'rounds') { cfg.tbTotal = v; cfg.tbN = perRound(); return; }
  cfg[key(k)] = v;
};
/* HOW MANY EXERCISES, on the home: rows added empty (picked on step 2) or
   taken off the end. Rep goal keeps its total and shares it again. */
function setExCount(n) {
  const list = MV(), tot = goalSum();
  while (list.length < n) list.push(newMove());
  if (list.length > n) list.splice(n);
  if (cfg.fmt === 'goal' && tot) spreadReps(tot, true);
}
/* REP GOAL'S TOTAL: the moves' totals added up. A new total is shared in
   the same proportions (evenly when asked, or when nothing is set yet). */
const goalSum = () => MV().reduce((a, m) => a + (Number(m.reps) || 0), 0);
function spreadReps(total, even = false) {
  const list = MV(), cur = goalSum(), w = list.map(m => !even && cur ? (Number(m.reps) || 0) / cur : 1 / list.length);
  const raw = w.map(x => x * total), out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  list.forEach((m, i) => { m.reps = out[i] || ''; });
}

export async function renderQuick(el, opts = {}) {
  host = el; onStart = opts.onStart; guest = !!opts.guest; page = 'home';
  injectStyle(); applyWorkTheme(); loadPrefs(); installHold();
  onInstallStateChange(() => { if (host && cfg && page === 'home') { host.innerHTML = ''; draw(); } });   // Android announces it can install a moment after load
  if (!window.__qtLang) { window.__qtLang = 1; document.addEventListener('fj-lang', () => { if (host && cfg) { host.innerHTML = ''; draw(); } }); }   // a new language: redraw
  readHistory().then(async h => {
    hist = h;
    /* ONCE, ON NICO'S PHONE (3 Nov 2026: "I did 55 on the push-up test, add it"): his history lives on his
       phone; it is the one with his 15:57 Calisthenics try. Added by hand, removable from the tries sheet */
    try {
      if (!localStorage.getItem('fj.seed.pushup55') && h.some(r => r.sig === 'test|caliI' && Math.round(r.seconds) === 957) && !h.some(r => r.sig === 'test|cadence')) {
        localStorage.setItem('fj.seed.pushup55', '1');
        await addHistory({ at: '2026-10-25T12:00:00.000Z', sig: 'test|cadence', title: 'Push-up Test', manual: true, partial: false, total: 55, seconds: 0, moves: [], cfg: null });
        hist = await readHistory();
      }
    } catch (e) {}
    if (host && cfg) draw();
  });
  /* The address itself names the person, so "Add to Home Screen" from here
     gives a timer icon that opens as THEM (an installed iPhone app cannot
     see Safari's storage). */
  try {
    const p = new URLSearchParams(location.search);
    if (!p.has('user') && activeUserId()) { p.set('user', activeUserId()); history.replaceState(null, '', `${location.pathname}?${p.toString().replace(/=(&|$)/g, '$1')}`); }
  } catch (e) {}
  let saved = null;
  try { saved = await storage().getDevicePref(PREF, null); } catch (e) {}
  /* someone who already picked kg in the timer keeps it as their unit */
  if (!meAsked() && saved?.last?.wUnit === 'kg' && !localStorage.getItem('fj.me')) setMe({ unit: 'kg' });
  cfg = openCfg({ ...DEFAULTS, ...(saved?.last || {}) });
  /* the push-up test first shipped at 25 a minute; the standard is 20 */
  if (saved?.last && saved.last.paceV !== 2) { cfg.pace = 20; cfg.paceV = 2; }
  favs = Array.isArray(saved?.favs) ? saved.favs : [];
  /* a shared timer: index.html?quick&t=<code> opens exactly that setup */
  let shared = false;
  try {
    const p = new URLSearchParams(location.search);
    if (p.get('t')) {
      const got = unpack(p.get('t'));
      /* a shared timer's moves belong to its type, whatever that type is */
      if (got && Array.isArray(got.moves)) { got.movesBy = { [got.fmt]: got.moves }; delete got.moves; }
      if (got) { cfg = openCfg({ ...DEFAULTS, ...got, paceV: 2 }); favIdx = null; persist(); shared = true; }
      p.delete('t'); history.replaceState(null, '', `${location.pathname}?${p.toString().replace(/=(&|$)/g, '$1')}`);
    }
  } catch (e) {}
  draw();
  if (shared) toast(t('Timer loaded: {x}', { x: planName() }));
  /* Opened from the dashboard's Challenge of the day (index.html?quick&chal=<id>):
     the timer carries the "Mark done" so completion lives here, not in a second
     button back on Today. Marking it writes the tick to the dashboard's own
     store and returns. */
  try {
    const p = new URLSearchParams(location.search);
    const chal = p.get('chal');
    if (chal) mountChallengeBar(chal, p.get('chalName') || 'the challenge', p.get('u') || '');
  } catch (e) {}
  /* THE ONE-TIME SETUP: lb or kg, body weight, age, male or female, language.
     It used to pop open on the first screen and sit in front of the timer
     before a single Start. The timer works without it (sensible defaults,
     load just unpersonalised), so it no longer auto-opens: press Start and
     go. The setup lives one tap away behind the gear (Timer settings). */
  /* lb ⇄ kg from Timer settings: every weight set converts, the screen follows */
  if (!window.__qtUnit) { window.__qtUnit = 1; document.addEventListener('fj-unit', e => { if (!cfg) return; convertAll(cfg.wUnit || 'lb', e.detail); persist(); if (host?.isConnected) draw(); }); }
}
/* The challenge-of-the-day bar. Pinned to the foot of the timer when it was
   opened for a challenge, with the one control that finishes it: Mark done.
   It writes straight to the dashboard's store (fj.v1.<uid>.dash) so Today
   shows it ticked, then returns there. Built with textContent, never innerHTML,
   because the name rides in from the URL. */
function mountChallengeBar(id, name, uid) {
  if (document.getElementById('qtChalBar')) return;
  const bar = document.createElement('div');
  bar.id = 'qtChalBar';
  Object.assign(bar.style, {
    position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: '9999',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
    padding: '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
    background: 'rgba(18,20,24,.96)', borderTop: '1px solid rgba(255,255,255,.1)',
    backdropFilter: 'blur(8px)', webkitBackdropFilter: 'blur(8px)',
    font: '500 14px -apple-system,system-ui,sans-serif', color: '#fff'
  });
  const label = document.createElement('span');
  label.textContent = 'Challenge · ' + name;
  Object.assign(label.style, { flex: '1', minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Mark done';
  Object.assign(btn.style, {
    flex: 'none', background: '#3ECBA8', color: '#06221c', border: '0',
    borderRadius: '10px', padding: '9px 16px', fontWeight: '700', fontSize: '14px', cursor: 'pointer'
  });
  btn.addEventListener('click', () => markChallengeDone(id, uid));
  bar.appendChild(label);
  bar.appendChild(btn);
  document.body.appendChild(bar);
}
function markChallengeDone(id, uid) {
  try {
    uid = uid || localStorage.getItem('fj.v1.current') || 'demo';
    if (uid) {
      const key = 'fj.v1.' + uid + '.dash';
      const st = JSON.parse(localStorage.getItem(key) || '{}');
      st.todos = st.todos || {};
      st.todos[id] = 1;
      localStorage.setItem(key, JSON.stringify(st));
    }
  } catch (e) {}
  location.href = 'dashboard.html';
}

/* setups saved before Intervals and Countdown became Timer */
/* A FOR TIME SAVED BEFORE 1 NOV 2026 (the last setup, a saved timer, a
   shared link, history) opens as Rep goal → Free: its moves with their
   totals (reps × rounds), its cap as the minutes */
function fromForTime(c) {
  if (c?.fmt !== 'fortime') return c;
  const r = Math.max(1, Number(c.ftRounds) || 1), list = c.movesBy?.fortime || c.moves || [];
  const moves = list.map(m => ({ ...m, reps: Number(m.reps) > 0 ? Number(m.reps) * r : m.reps }));
  return { ...c, fmt: 'goal', goalAs: 'fortime', gMins: Number(c.ftCap) || c.gMins || 20,
    movesBy: { ...(c.movesBy || {}), ...(moves.length ? { goal: moves } : {}) }, moves: undefined };
}
/* a setup the person opens (not one the timer builds inside a plan) */
/* the push-up test left the carousel (1 Nov 2026): it is a test in Test yourself */
const fromPushup = c => c?.fmt === 'pushup' ? { ...c, fmt: 'test', testId: 'cadence' } : c;
const openCfg = c => migrate(fromPushup(fromForTime(c)));
function migrate(c) {
  /* weights were saved in the timer's own lb / kg (lb before it existed): now in the person's unit */
  const wu = meUnit();
  if ((c.wUnit || 'lb') !== wu) Object.values(c.movesBy || {}).forEach(list => (list || []).forEach(m => { if (Number(m.wt) > 0) m.wt = convertWeight(Number(m.wt), c.wUnit || 'lb', wu); }));
  if (Array.isArray(c.moves) && (c.wUnit || 'lb') !== wu) c.moves.forEach(m => { if (Number(m.wt) > 0) m.wt = convertWeight(Number(m.wt), c.wUnit || 'lb', wu); });
  c.wUnit = wu;
  if (c.fmt === 'intervals') Object.assign(c, { fmt: 'timer', tWork: c.work, tRest: c.rest, tRounds: c.rounds });
  if (c.fmt === 'countdown') Object.assign(c, { fmt: 'timer', tWork: Math.max(5, (c.cdMin || 0) * 60 + (c.cdSec || 0)), tRest: 0, tRounds: 1, sets: 1 });
  if (!FORMATS.some(f => f.id === c.fmt)) c.fmt = 'emom';
  if (c.ldStyle) {
    const lo = Math.min(c.ldFrom || 1, c.ldTo || 10), hi = Math.max(c.ldFrom || 1, c.ldTo || 10), st = c.ldStep || 1;
    c.ldRungs = Math.floor((hi - lo) / st) + 1; c.ldShape = c.ldStyle === 'pyramid' ? 'mirror' : 'one';
    (c.moves || c.movesBy?.ladder || []).forEach(m => { m.ldStart = c.ldStyle === 'down' ? hi : lo; m.ldStep = c.ldStyle === 'down' ? -st : st; });
    delete c.ldStyle;
  }
  /* ONE MOVE LIST PER TYPE. A single shared list carried an EMOM's three
     moves into a Ladder that should start with one. Older saves (and shared
     links) bring their `moves` to the type they were saved under. */
  c.movesBy = { ...(c.movesBy || {}) };
  /* (a Ladder or Death By starts with one clean row: the old shared list
     was usually another type's moves) */
  if (Array.isArray(c.moves) && c.moves.length && !c.movesBy[c.fmt] && !['ladder', 'deathby'].includes(c.fmt)) c.movesBy[c.fmt] = c.moves;
  delete c.moves;
  return c;
}

function persist() {
  try { storage().setDevicePref(PREF, { last: cfg, favs }); } catch (e) {}
}

/* ---------------- plan ---------------- */
const clamp = (v, k) => { const [, , , lo, hi] = FIELDS[k]; return Math.min(hi, Math.max(lo, Math.round(Number(v) || 0))); };
/* a time field steps by what makes sense at its size: 5s under a minute,
   15s under 5 minutes, 30s above */
function stepTime(v, dir) {
  const probe = dir > 0 ? v : v - 1;
  const st = probe < 60 ? 5 : probe < 300 ? 15 : 30;
  return dir > 0 ? Math.floor(v / st) * st + st : Math.ceil(v / st) * st - st;
}
/* a rep total moves by what makes sense at its size: 10, 25, then 50 */
const repStep = (v, dir) => { const p = dir > 0 ? v : v - 1, st = p < 100 ? 10 : p < 500 ? 25 : 50; return dir > 0 ? Math.floor(v / st) * st + st : Math.ceil(v / st) * st - st; };
const bump = (k, dir) => { setVal(k, clamp(isTime(k) ? stepTime(val(k), dir) : k === 'gReps' ? (val(k) ? repStep(val(k), dir) : dir > 0 ? 100 : 0) : val(k) + dir * FIELDS[k][2], k)); };

/* the moves, as plan items. A move picked from the library carries its id,
   so the demo video, the cue and the swap all work on it. */
/* this type's move rows; a type starts with one empty row */
function MV() {
  const list = cfg.movesBy[cfg.fmt];
  if (Array.isArray(list) && list.length) return list;
  return (cfg.movesBy[cfg.fmt] = [newMove()]);
}
const newMove = () => cfg.fmt === 'deathby' || cfg.fmt === 'ladder' ? { name: '', reps: '', ldStart: 1, ldStep: 1 } : { name: '', reps: '' };
const namedMoves = () => (FORMATS.find(f => f.id === cfg.fmt)?.moves ? MV() : [])
  .filter(m => String(m.name || '').trim())
  .map(m => {
    const ex = m.exId && EXERCISES[m.exId];
    const n = Number(m.reps) > 0 && cfg.fmt !== 'tabata' && cfg.fmt !== 'timer' ? Number(m.reps) : null;   // time-based types carry no rep target
    const hold = isHold(m);   // seconds, from the move or as the person set it
    return ex
      ? { exId: m.exId, name: exName(m.exId, ex.name), measure: hold ? 'hold' : ex.measure === 'hold' ? 'reps' : ex.measure || 'reps', load: ex.load, laterality: ex.laterality, cue: exCues(m.exId, ex.cues), reps: n, ...(hold && n ? { hold: n } : {}), ...(Number(m.wt) > 0 ? { weight: Number(m.wt), wUnit: wUnit() } : {}), noPR: true }
      : { name: String(m.name).trim(), measure: hold ? 'hold' : 'reps', reps: n, ...(hold && n ? { hold: n } : {}), ...(Number(m.wt) > 0 ? { weight: Number(m.wt), wUnit: wUnit() } : {}), noPR: true };
  });

/* ONE SIDE AT A TIME (Nico, 8 Nov 2026: "side plank 30 s is per side: Right
   30 s | Left 30 s, 1 min of work, and the timer runs it twice"). A move the
   library marks one-sided is done on the right, then on the left. */
export const oneSide = m => !!(m && !m.side && (m.laterality === 'unilateral' || (m.exId && EXERCISES[m.exId]?.laterality === 'unilateral')));
/* Tabata and Timer: a one-sided move takes two intervals, right then left */
const sided = list => list.flatMap(m => oneSide(m) ? [{ ...m, side: 'R', name: `${m.name} · ${t('right')}` }, { ...m, side: 'L', name: `${m.name} · ${t('left')}` }] : [m]);
/* In Tabata and Timer a round is EVERY move once: 8 rounds of 2 moves is
   16 intervals, not 8 shared between them. */
const perRound = () => Math.max(1, sided(namedMoves()).length);
/* ---------------- ladder ----------------
   Every move carries its own start and its own change per rung (ldStart,
   ldStep on the move), so one can climb while another drops. The shape
   decides the order the rungs are walked in:
     one     rung 1 … N                  (up, down, or opposite pairs)
     mirror  1 … N … 1                   (pyramid, or valley if it drops)
     wave    1, N, 2, N-1 …              (the waving ladder) */
const LD_SHAPES = [['one', 'One way'], ['mirror', 'Up and back'], ['wave', 'Wave']];
const LD_PRESETS = [
  { id: 'up',     name: '1 → 10',        n: 10, shape: 'one',    m: [[1, 1]] },
  { id: 'down',   name: '10 → 1',        n: 10, shape: 'one',    m: [[10, -1]] },
  { id: 'pyr',    name: 'Pyramid 1→10→1', n: 10, shape: 'mirror', m: [[1, 1]] },
  { id: 'valley', name: 'Valley 10→1→10', n: 10, shape: 'mirror', m: [[10, -1]] },
  { id: 'seesaw', name: 'Seesaw: 1 up, 1 down', n: 10, shape: 'one', m: [[1, 1], [10, -1]] },
  { id: 'wave',   name: 'Wave 1-10-2-9', n: 10, shape: 'wave',   m: [[1, 1]] },
  { id: '21159',  name: '21-15-9',       n: 3,  shape: 'one',    m: [[21, -6]] },
];
const ldStart = m => Number.isFinite(+m.ldStart) && m.ldStart !== '' ? Math.max(1, +m.ldStart) : 1;   // never a 0-rep start, even from an old save
const ldStep = m => Number.isFinite(+m.ldStep) && m.ldStep !== '' ? +m.ldStep : 1;
/* the ladder's moves: the named ones, or the first row as plain "Reps" */
function ladderMoves() {
  const rows = MV().filter(m => String(m.name || '').trim());
  return rows.length ? rows : [MV()[0]];
}
/* NO RUNG EVER HITS 0. A dropping move can only go as far as 1, so the
   ladder stops there: 20 down by 2 is 10 rungs (20 … 2), whatever the
   rung count says. */
function maxRungs() {
  return ladderMoves().reduce((n, m) => {
    const st = ldStep(m), a = ldStart(m);
    return st < 0 && ldMode(m) !== 'flat' ? Math.min(n, Math.max(1, Math.floor((a - 1) / -st) + 1)) : n;
  }, 50);
}
const rungCount = () => Math.max(1, Math.min(cfg.ldRungs, maxRungs()));
function rungOrder() {
  const n = rungCount(), idx = [...Array(n).keys()];
  if (cfg.ldShape === 'mirror') return [...idx, ...idx.slice(0, -1).reverse()];
  if (cfg.ldShape === 'wave') { const o = []; for (let a = 0, b = n - 1; a <= b; a++, b--) { o.push(a); if (a !== b) o.push(b); } return o; }
  return idx;
}
const repsAt = (m, i) => Math.max(0, ldStart(m) + i * ldStep(m));
/* EACH MOVE ITS OWN SHAPE on the same rungs: Climb (start, then + or − the
   step each rung), Pyramid (climbs to the middle rung, then back down) or
   Same (the start number every rung). 10 pull-ups climbing, push-ups as a
   pyramid, 20 squats every rung. */
const LD_MODES = [['line', 'Climb'], ['pyr', 'Pyramid'], ['flat', 'Same']];
const ldMode = m => LD_MODES.some(x => x[0] === m?.ldMode) ? m.ldMode : 'line';
function moveSeq(m) {
  const order = rungOrder(), L = order.length, mode = ldMode(m);
  return order.map((i, j) => mode === 'flat' ? ldStart(m) : mode === 'pyr' ? Math.max(1, ldStart(m) + Math.min(j, L - 1 - j) * ldStep(m)) : repsAt(m, i));
}
/* rungs[k] = one number per move */
function rungs() { if (Array.isArray(cfg.ldList)) return cfg.ldList; const seqs = ladderMoves().map(moveSeq); return rungOrder().map((_, j) => seqs.map(q => q[j])); }
function ladderPreview(m) {
  const seq = moveSeq(m); const total = seq.reduce((a, b) => a + b, 0);
  if (ldMode(m) === 'flat') return t('{n} every step · {t} total', { n: ldStart(m), t: total });
  const shown = seq.length > 10 ? `${seq.slice(0, 5).join(', ')} … ${seq.slice(-2).join(', ')}` : seq.join(', ');
  return `${shown} · ${t('{n} total', { n: total })}`;
}
/* Death By: the first rounds, so the climb is obvious */
function deathPreview(m) {
  const r = [0, 1, 2, 3, 4].map(i => Math.max(0, ldStart(m) + i * Math.max(0, ldStep(m))));
  return t('round 1: {a}, round 2: {b}, round 3: {c} …', { a: r[0], b: r[1], c: r[2] });
}
function applyPreset(p) {
  cfg.ldRungs = p.n; cfg.ldShape = p.shape;
  const list = MV();
  while (list.length < p.m.length) list.push(newMove());
  list.forEach((m, i) => { const [a, d] = p.m[Math.min(i, p.m.length - 1)]; m.ldStart = a; m.ldStep = d; });
}
function emomCount() { return Math.max(1, Math.floor((cfg.mins * 60) / cfg.every)); }
/* VO2 MAX: the five protocols Nico picked (docs/WORK-MODE.md has the sources).
   work / rest in seconds, n rounds, an optional warm-up and cool-down. */
const VO2 = [
  { id: 'n4x4', name: 'Norwegian 4×4', sub: '4 min hard, 3 min easy, × 4', note: 'Hard is 90 to 95% of your max heart rate. The most studied VO2 max workout. Warm up 10 minutes first.', work: 240, rest: 180, n: 4 },
  { id: 'h2x2', name: 'Huberman 2×2', sub: '2 min max effort, 2 min rest, × 3', note: 'As hard as you can hold for the full 2 minutes.', work: 120, rest: 120, n: 3 },
  { id: 'z5', name: 'Zone 5 bike', sub: '20 s all-out, 10 s rest, × 8', note: 'Best on an assault bike. Every interval is a sprint.', work: 20, rest: 10, n: 8 },
  { id: 's2040', name: '20/40 sprints', sub: '20 s all-out, 40 s easy, × 8', note: 'Sprint, then keep moving easy while you recover.', work: 20, rest: 40, n: 8 },
  { id: 'g1min', name: 'The 1-minute workout', sub: '3 × 20 s all-out, 2 min easy between', note: 'Gibala\'s study: 2 min warm-up and 3 min cool-down included. 10 minutes in all.', work: 20, rest: 120, n: 3, warm: 120, cool: 180 },
];
const vo2 = () => VO2.find(p => p.id === cfg.vo2) || VO2[0];
function intervalSec(work, rest, rounds, sets = 1, setRest = 0) {
  const one = rounds * work + (rounds - 1) * rest;
  return sets * one + (sets - 1) * setRest;
}
/* total time, or null when there is no fixed end */
function totalSec() {
  switch (cfg.fmt) {
    case 'emom': return emomCount() * cfg.every;
    case 'amrap': return cfg.cap * 60;
    case 'fortime': return cfg.ftCap ? cfg.ftCap * 60 : null;
    case 'tabata': return intervalSec(cfg.work, cfg.rest, tbTotal());
    case 'timer': return intervalSec(cfg.tWork, cfg.tRest, cfg.tRounds * perRound(), cfg.sets, cfg.setRest);
    case 'pushup': return cfg.ptCap ? cfg.ptCap * 60 : null;
    case 'deathby': return cfg.dbMax * cfg.dbEvery;
    case 'ladder': return cfg.ldCap ? cfg.ldCap * 60 : null;
    case 'test': return null;
    case 'sets': return null;
    case 'goal': return (cfg.goalAs === 'igyg' ? 0 : cfg.gMins * 60) || null;
    case 'vo2': { const p = vo2(); return intervalSec(p.work, p.rest, p.n) + (p.warm || 0) + (p.cool || 0); }
    default: return null;
  }
}
/* the big "how long" above Start */
function totalBadge() {
  const t = totalSec();
  if (t) return { big: fmt(t), small: ['fortime', 'pushup', 'deathby', 'ladder'].includes(cfg.fmt) ? 'max' : 'total' };
  return { big: '∞', small: cfg.fmt === 'pushup' ? 'till you miss' : 'open' };
}
const secs = v => v >= 60 ? fmt(v) : t('{n} s', { n: v });
/* a move's name in the current language (library moves have a French name) */
const mvName = m => exName(m?.exId, String(m?.name || '').trim());
/* one line under it: what you're about to do, in plain words */
function summary() {
  const moves = namedMoves();
  switch (cfg.fmt) {
    case 'test': { const d = testDef(), b = bestOf(hist, d); return b ? t('Your best: {b}', { b: testShow(d, scoreOf(b, d)) }) : t('First try sets your best'); }
    case 'goal': { const g = goalBuilt(); if (!g) return t('Add your moves and their totals');
      const how = g.cfg.fmt === 'emom' ? 'EMOM' : g.cfg.fmt === 'ladder' ? t2(g.rows, '{n} step', '{n} steps') : g.cfg.fmt === 'igyg' ? t2(g.rows, '{n} set', '{n} sets') : t('Free');
      return `${goalTotals()} · ${how}`; }
    case 'igyg': return igygLine();
    case 'emom': {
      const style = moves.length > 1 ? (cfg.emomStyle === 'all' ? t(' · all {n} moves each round', { n: moves.length }) : t(' · {n} moves take turns', { n: moves.length })) : '';
      return t('{n} rounds, a new one every {every}', { n: emomCount(), every: secs(cfg.every) }) + style;
    }
    case 'amrap': return moves.length ? t('{m} min · max reps on {n}', { m: cfg.cap, n: t2(moves.length, '{n} exercise', '{n} exercises') }) : t('Tap + for every round you finish');
    case 'fortime': return `${t2(cfg.ftRounds, '{n} round', '{n} rounds')}, ${cfg.ftCap ? t('{n} min cap', { n: cfg.ftCap }) : t('no cap')}`;
    case 'tabata': {
      const n = perRound();
      return t('{n} rounds', { n: tbTotal() }) + (n > 1 ? t(', alternating {n} moves', { n }) : '') + t(', {on} on, {off} off', { on: secs(cfg.work), off: secs(cfg.rest) });
    }
    case 'vo2': return t(vo2().note);
    case 'timer': {
      const r = cfg.tRounds;
      const n = perRound();
      const core = `${r > 1 ? t('{n} rounds of ', { n: r }) : ''}${n > 1 ? t('{n} moves, ', { n }) : ''}${t('{t} work', { t: secs(cfg.tWork) })}${cfg.tRest && (r > 1 || n > 1) ? t(', {t} rest', { t: secs(cfg.tRest) }) : ''}`;
      return cfg.sets > 1 ? core + t(', done {n} times, {t} break in between', { n: cfg.sets, t: secs(cfg.setRest) }) : core;
    }
    case 'deathby': { const ms = ladderMoves(); return t('Round 1: {what}, then more every {t} until you can\'t', { what: ms.map(m => `${ldStart(m)}${mvName(m) ? ' ' + mvName(m) : ''}`).join(' + '), t: secs(cfg.dbEvery) }); }
    case 'ladder': {
      const ms = ladderMoves(), r = rungs();
      const tot = ms.map((m, i) => `${r.reduce((a, x) => a + x[i], 0)} ${mvName(m) || t('reps')}`).join(', ');
      return `${t2(r.length, '{n} step', '{n} steps')} · ${tot}${cfg.ldCap ? ` · ${t('{n} min cap', { n: cfg.ldCap })}` : ''}`;
    }
    case 'stopwatch': return t('Tap the ring to pause');
    case 'pushup': { const h = num(Math.round(3000 * 20 / cfg.pace / 2) / 1000, 2); return t('{n} a minute: {h} s down, {h} s up', { n: cfg.pace, h }) + (cfg.pace === 25 ? ' (NHL)' : ''); }
    default: return '';
  }
}
/* the name of what is about to run (header, result card, history) */
function planName() {
  const f = cfg.fmt;
  if (f === 'emom') return cfg.every === 60 ? `EMOM · ${cfg.mins} min` : `${t('Every {t}', { t: fmt(cfg.every) })} · ${cfg.mins} min`;
  if (f === 'amrap') return `AMRAP · ${cfg.cap} min`;
  if (f === 'fortime') return `${t('For time')}${cfg.ftCap ? ` · ${t('{n} min cap', { n: cfg.ftCap })}` : ''}`;
  if (f === 'tabata') return `Tabata · ${tbTotal()} × ${cfg.work}/${cfg.rest}`;
  if (f === 'timer') return `${t('Interval timer')} · ${cfg.tRounds > 1 ? `${cfg.tRounds} × ` : ''}${fmt(cfg.tWork)}${cfg.tRest && cfg.tRounds > 1 ? ` / ${fmt(cfg.tRest)}` : ''}${cfg.sets > 1 ? ` · ${t('{n} times', { n: cfg.sets })}` : ''}`;
  if (f === 'pushup') return `${t('Push-up test')} · ${t('{n} a min', { n: cfg.pace })}`;
  if (f === 'vo2') return `VO2 max · ${t(vo2().name)}`;
  if (f === 'deathby') { const ms = ladderMoves().filter(m => mvName(m)); return `Death By${ms.length ? ' · ' + ms.map(mvName).join(', ') : ''}${cfg.dbEvery !== 60 ? ` ${t('every {t}', { t: fmt(cfg.dbEvery) })}` : ''}`; }
  if (f === 'test') return t(testDef().name);
  if (f === 'sets') { const ms = namedMoves(); return `${t2(cfg.sNum, '{n} set', '{n} sets')}${ms.length ? ' · ' + ms.map(m => m.name).join(', ') : ''}`; }
  if (f === 'goal') return `${t('Rep goal')} · ${namedMoves().map(m => `${m.reps || 0} ${m.name}`).join(', ')}`;
  if (f === 'igyg') return `${t('You go, I go')} · ${t2(namedMoves().length, '{n} set', '{n} sets')}`;
  if (f === 'ladder') { const ms = ladderMoves(); return `${t('Ladder')} · ${ms.map(m => `${mvName(m) || t('reps')} ${ldMode(m) === 'flat' ? t('{n} each step', { n: ldStart(m) }) : `${ldStart(m)} ${ldStep(m) >= 0 ? '+' : '−'}${Math.abs(ldStep(m))}${ldMode(m) === 'pyr' ? ' ' + t('pyramid') : ''}`}`).join(', ')}${cfg.ldShape === 'mirror' ? t(' and back') : cfg.ldShape === 'wave' ? t(' wave') : ''}`; }
  return t('Stopwatch');
}

const withCfg = (c, plan) => (plan && (plan.quickCfg = c), plan);
/* the RunPlan Work Mode will play */
export function buildPlan(c = cfg) {
  const prev = cfg; cfg = migrate({ ...DEFAULTS, ...c });
  try {
    const moves = namedMoves();
    const id = n => `q${n}`;
    const base = { role: 'Work', items: moves };
    const name = planName();
    const work = [{ name: 'Work', measure: 'rounds' }];
    let blocks = [];
    switch (cfg.fmt) {
      case 'emom':
        blocks = [{ ...base, id: id(1), name, format: 'emom', label: cfg.every === 60 ? 'EMOM' : `Every ${fmt(cfg.every)}`,
          work: cfg.every, rest: 0, intervals: emomCount(), allEach: cfg.emomStyle === 'all',
          items: moves.length ? moves : work }];
        break;
      case 'amrap':
        /* with exercises: max reps, tapped in per exercise as you go (Nico, 1 Nov 2026); none: count rounds */
        blocks = [{ ...base, id: id(1), name, format: 'amrap', minutes: cfg.cap,
          ...(moves.length ? { bites: 'max' } : { countRounds: true, hideList: true, items: [{ name: 'Rounds', measure: 'rounds' }] }) }];
        break;
      case 'fortime':
        blocks = [{ ...base, id: id(1), name, format: 'fortime', minutes: cfg.ftCap, rounds: cfg.ftRounds, label: 'For time', roundRest: Number(cfg.ftRest) || 0,
          ...(moves.length ? { bites: true } : { hideList: true, items: [{ name: 'Time', measure: 'hold' }] }) }];   // moves: tap reps in as you go
        break;
      case 'stopwatch':
        blocks = [{ ...base, id: id(1), name, format: 'fortime', minutes: 0, label: 'Stopwatch', hideList: true,
          items: [{ name: 'Time', measure: 'hold' }] }];
        break;
      case 'pushup': {
        const pu = EXERCISES.pushup;
        blocks = [{ ...base, id: id(1), name, format: 'cadence', rpm: cfg.pace, minutes: cfg.ptCap,
          items: [{ exId: 'pushup', name: pu?.name || 'Push-ups', measure: 'reps', load: 'bw', cue: pu?.cues, noPR: true }] }];
        break;
      }
      case 'deathby':
        blocks = [{ ...base, id: id(1), name, format: 'emom', label: 'Death By', work: cfg.dbEvery, rest: 0, intervals: cfg.dbMax,
          ladder: { start: 1, step: 1 }, allEach: moves.length > 1,
          /* each move climbs on its own: its start, its jump per round */
          items: ladderMoves().map((m, i) => ({ ...(moves[i] || { name: 'Reps', measure: 'reps' }), dbStart: ldStart(m), dbStep: Math.max(0, ldStep(m)) })) }];
        break;
      case 'test': {
        /* the benchmark on its own timer, with the best attempt to race */
        const def = testDef(), testCfg = JSON.parse(JSON.stringify(cfg)), best = bestOf(hist, def);
        cfg = prev;
        const plan = buildPlan(def.custom ? { ...c, ...def.cfg } : { ...c, ...def.cfg, fmt: def.fmt, movesBy: { ...(c.movesBy || {}), [def.fmt]: testMoves(def) } });   // your own test: its whole setup
        if (!plan) return plan;
        plan.name = t(def.name); plan.quickCfg = testCfg;
        plan.test = { def, sig: testSig(def.id), best: scoreOf(best, def), ghost: best?.trace || null };
        if (def.fmt === 'stopwatch') plan.blocks.forEach(b => { b.name = t(def.name); b.label = def.name; });   // a hold: its name on the clock, Done only (no Lap)
        return plan;
      }
      case 'goal': {
        /* the goal, built into the type picked, then planned as that type */
        const g = goalBuilt(); if (!g) break;
        const goalCfg = JSON.parse(JSON.stringify(cfg));
        cfg = prev;   // restored below by the recursive call's finally
        const gp = withCfg(goalCfg, buildPlan({ ...c, ...g.cfg, movesBy: { ...(c.movesBy || {}), [g.cfg.fmt]: g.moves }, ...(g.list ? { ldList: g.list } : {}) }));
        if (gp && g.cfg.fmt === 'fortime') gp.name = name;   // Free: it is the Rep goal, not a For time
        return gp;
      }
      case 'igyg': {
        /* each set is a row; the moves (for the totals) are the rows' moves, once each */
        const pairs = MV().filter(m => String(m.name || '').trim()).map((m, i) => [m, moves[i]]).filter(([m]) => Number(m.reps) > 0);
        const keyOf = m => m.exId || mvName(m), uniq = [...new Set(pairs.map(([m]) => keyOf(m)))];
        const items = uniq.map(k => ({ ...pairs.find(([m]) => keyOf(m) === k)[1], reps: null }));
        const rows = pairs.map(([m]) => m);
        blocks = [{ ...base, id: id(1), name, format: 'igyg', label: 'You go, I go', items,
          sets: rows.map(m => ({ i: uniq.indexOf(keyOf(m)), reps: Number(m.reps), pumps: Number(m.pumps) || 0 })),
          restMode: cfg.igRest === 'fixed' ? 'fixed' : 'same', rest: cfg.igRestSec, restMin: 10 }];
        break;
      }
      case 'sets':
        /* one set at a time: reps and weight per exercise, Set done, the rest, the next */
        blocks = [{ ...base, id: id(1), name, format: 'fortime', label: 'Sets', setMode: true, bites: true, minutes: 0,
          rounds: cfg.sNum, roundRest: Number(cfg.sRest) || 0, items: moves.map(m => ({ ...m, noPR: false })) }];
        break;
      case 'ladder':
        blocks = [{ ...base, id: id(1), name, format: 'fortime', label: 'Ladder', minutes: cfg.ldCap, rungs: rungs(),
          ...(moves.length ? {} : { hideList: true, items: [{ name: 'Reps', measure: 'reps' }] }) }];
        break;
      case 'tabata':
        blocks = [{ ...base, id: id(1), name, format: 'tabata', label: 'Tabata',
          work: cfg.work, rest: cfg.rest, rounds: tbTotal(), perRound: 1, intervals: tbTotal(),
          items: moves.length ? sided(moves) : work }];
        break;
      case 'vo2': {
        /* the protocol on the interval engine (round calls, halfway, one
           minute left); a warm-up and cool-down are blocks of their own */
        const p = vo2(), easy = n => ({ name: n, measure: 'rounds' });
        if (p.warm) blocks.push({ ...base, id: id(1), name: 'Warm-up · easy pace', format: 'tabata', label: 'Warm-up', work: p.warm, rest: 0, rounds: 1, perRound: 1, intervals: 1, restAfter: 0, items: [easy('Work')] });
        blocks.push({ ...base, id: id(2), name, format: 'tabata', label: 'VO2 max', work: p.work, rest: p.rest, rounds: p.n, perRound: 1, intervals: p.n, restAfter: 0, items: work });
        if (p.cool) blocks.push({ ...base, id: id(3), name: 'Cool-down · easy pace', format: 'tabata', label: 'Cool-down', work: p.cool, rest: 0, rounds: 1, perRound: 1, intervals: 1, items: [easy('Work')] });
        break;
      }
      case 'timer':
        for (let i = 0; i < cfg.sets; i++) {
          blocks.push({ ...base, id: id(i + 1), format: 'tabata', label: 'Intervals',
            name: cfg.sets > 1 ? `${i + 1} of ${cfg.sets}` : name,
            work: cfg.tWork, rest: cfg.tRest, rounds: cfg.tRounds, perRound: perRound(), intervals: cfg.tRounds * perRound(), restAfter: cfg.setRest,
            items: moves.length ? sided(moves) : work });
        }
        break;
    }
    return {
      name, sessionId: 'quick', quick: true, duration: Math.round((totalSec() || 0) / 60),
      quickCfg: JSON.parse(JSON.stringify(cfg)),   // the setup, so the history can run it again or save it
      /* the get-ready countdown is one setting for every timer (Timer
         settings, 8 s unless changed); a plan built in code can still pin it */
      fmt: FORMATS.find(f => f.id === cfg.fmt)?.name || cfg.fmt,
      getReady: cfg.readyOverride ?? pref('ready') ?? 8, returnTo: 'index.html?quick', finishLabel: 'Done', blocks,
    };
  } finally { cfg = prev; }
}

/* ---------------- screen ----------------
   One decision per row, top to bottom: what type, the main numbers, how
   long it will take, Start. Everything else waits under "Customize". */
const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fmtDef = () => FORMATS.find(f => f.id === cfg.fmt) || FORMATS[0];

/* a big number with − and +: the main settings. A time shows as m:ss and
   opens a minutes / seconds picker when tapped. */
/* THE LADDER'S TOP (or bottom), not a rung count. "Up to 10" is how a
   person says it, and with There and back it reads "1 up to 10 and back".
   It follows the first move; the rest keep their own start and change.
   + and − always move the shown number up or down. */
/* ONE ROW, EVERY SETTING. A coloured label on top, then − value + across
   the full width: the same shape for the main numbers and for Customize.
   The label's colour says what kind of number it is. */
/* TWO TONES, BECAUSE THERE ARE TWO SLOTS. This was four — accent, neon, a
   hardcoded violet for counts and a hardcoded royal blue for caps — and it
   coloured the row's caption. Both are gone: the caption is neutral now
   (see .qt-hl), and a row's tone says one thing only, whether this field
   is work or rest, which is the same pair the running screen wears. It
   shows up where a finger lands: the −/+ pressed on a rest row flashes the
   rest colour. Everything else is work. */
const ROW_TONE = { rest: 'neon', setRest: 'neon', sRest: 'neon' };
/* ---------------- the screen's building blocks ----------------
   ONE LOOK FOR EVERYTHING. A section is a header and a card; a card is a
   stack of rows; every row has a small neutral label on top. Numbers are
   − value +; choices are equal buttons; a move is its name, then the same
   small −/+ controls. Nothing on this screen is drawn any other way. */
const sec = (title, right = '') => `<div class="qt-sec"><span>${t(title)}</span>${right}</div>`;
/* a row of equal choices (shape, countdown, EMOM style) */
function segRow(label, tone, opts, cur, attr, foot = '') {
  return `<div class="qt-srow tone-${tone}"><div class="qt-sl">${t(label)}</div>
    <div class="qt-seg2">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" ${attr}="${v}">${t(l)}</button>`).join('')}</div>
    ${foot ? `<div class="qt-su">${t(foot)}</div>` : ''}</div>`;
}
/* a timed move (plank, hang, wall sit): its numbers are seconds */
/* (or any move set to seconds: `unit`, picked in its number picker) */
const isHold = m => !!m && (m.unit ? m.unit === 'sec' : !!(m.exId && EXERCISES[m.exId]?.measure === 'hold'));
/* weights in lb or kg: the person's choice (js/me.js, asked once, changed
   in Timer settings → You), the same everywhere; a change converts every
   weight already set (fj-unit) */
const wUnit = () => meUnit();
/* a saved weight (history), shown in today's unit */
const showW = (v, from) => `${num(convertWeight(Number(v), from || 'lb', wUnit()), 1)} ${wUnit()}`;
const wStep = () => wUnit() === 'kg' ? 2.5 : 5;
const isWeighted = m => !!(m && m.exId && EXERCISES[m.exId]?.load === 'weighted');
/* ONE EXERCISE, STEP 2 (Nico's layout, 20 Oct 2026): the photo on the left
   (tap: the demo), the name in the middle with the weight tag under it
   (tap: the weight picker, lb or kg), and the number on the right in one
   box: tap its top for +, its bottom for −, the number itself for the
   picker (where reps or seconds is chosen, and Remove). A move with no
   approved photo shows its first letter. Ladder / Death By / You go I go
   add their own rows (Start at, Each step) in the home row look. */
const stepper = (attr, face, unit = '', tap = '') => `<button class="qt-hpm" ${attr} data-d="-1" aria-label="${t('Less')}">−</button>
  <span class="qt-hvw col"><button class="qt-hv" ${tap}>${face}</button>${unit ? `<small>${unit}</small>` : ''}</span>
  <button class="qt-hpm" ${attr} data-d="1" aria-label="${t('More')}">+</button>`;
const numBox = (i, face, unit) => `<div class="qt-nb">
  <button class="qt-nbu" data-mr="${i}" data-d="1" aria-label="${t('More')}">▲</button>
  <button class="qt-nbv" data-qr="${i}"><b>${face}</b><small>${unit}</small></button>
  <button class="qt-nbd" data-mr="${i}" data-d="-1" aria-label="${t('Less')}">▼</button></div>`;
function movePic(m, i) {
  if (!m.name) return `<button class="qt-pic add" data-pick-move="${i}" aria-label="${t('Choose exercise {n}', { n: i + 1 })}">+</button>`;
  const img = m.exId && exerciseImage(m.exId);
  return img ? `<button class="qt-pic" data-mdemo="${i}" aria-label="${t('Watch it')}"><img src="${img}" alt="" loading="lazy" decoding="async"/></button>`
    : `<button class="qt-pic none" data-mdemo="${i}" aria-label="${t('Watch it')}">${esc(mvName(m).charAt(0).toUpperCase())}</button>`;
}
function moveCard(m, i) {
  const lad = cfg.fmt === 'ladder', db = cfg.fmt === 'deathby', sec = isHold(m), goal = cfg.fmt === 'goal';
  const wt = Number(m.wt) > 0;
  const tag = m.name ? `<button class="qt-mtag ${wt ? 'on' : ''}" data-wt="${i}">${wt ? `${num(m.wt, 1)} ${wUnit()}` : `+ ${wUnit()}`}</button>` : '';
  const mid = `<div class="qt-mcl"><button class="qt-mcn ${m.name ? '' : 'empty'}" data-pick-move="${i}"><b>${m.name ? esc(mvName(m)) : t('Choose exercise {n}', { n: i + 1 })}</b></button>${tag}</div>`;
  const unit = sec ? t('sec') : goal ? t('total') : t('reps');
  const reps = !lad && !db && cfg.fmt !== 'tabata' && cfg.fmt !== 'timer';   // time-based: no rep target, you log reps in the workout
  const sub = [];
  if (lad || db) {
    const step = ldStep(m);
    sub.push(`<div class="qt-mcr"><span class="qt-hl">${t('Start at')}</span>${stepper(`data-lm="${i}" data-lf="ldStart"`, ldStart(m), sec ? t('sec') : '')}</div>`);
    if (!(lad && ldMode(m) === 'flat')) sub.push(`<div class="qt-mcr"><span class="qt-hl">${db ? t('Add') : t('Each step')}</span>${stepper(`data-lm="${i}" data-lf="ldStep"`, `${step > 0 ? '+' : ''}${step}`)}</div>`);
  }
  if (cfg.fmt === 'igyg' && canPump(m)) sub.push(`<div class="qt-mcr"><span class="qt-hl">${t('Push-ups each')}</span>${stepper(`data-mp="${i}"`, Number(m.pumps) || 0)}</div>`);
  const one = m.name && oneSide(m), tb = cfg.fmt === 'tabata' || cfg.fmt === 'timer';
  const sideLine = !one ? '' : tb ? t('One side per interval: right, then left')
    : Number(m.reps) > 0 ? (sec ? t('Right {a} | Left {a} · {b} of work', { a: secs(Number(m.reps)), b: secs(Number(m.reps) * 2) }) : t('Right {a} | Left {a} · {b} reps in all', { a: m.reps, b: Number(m.reps) * 2 })) : t('Per side: right, then left');
  const note = lad ? ladderPreview(m) : db ? deathPreview(m) : sideLine;
  return `<div class="qt-mc">
    <div class="qt-mch">${movePic(m, i)}${mid}${reps ? numBox(i, esc(m.reps) || '–', one ? `${unit}/${t('side')}` : unit) : ''}</div>
    ${sub.join('')}
    ${lad && m.name ? `<div class="qt-ldm">${LD_MODES.map(([v, l]) => `<button class="${ldMode(m) === v ? 'on' : ''}" data-ldmode="${i}" data-v="${v}">${t(l)}</button>`).join('')}</div>` : ''}
    ${note ? `<div class="qt-mnote">${note}</div>` : ''}
  </div>`;
}
function movesCard() {
  return `<div class="qt-mvlist">${MV().map(moveCard).join('')}</div>
    <button class="qt-hr qt-hexadd" id="qtAdd"><span>${t('+ Add an exercise')}</span><i>›</i></button>`;
}

/* GET IT ON THE HOME SCREEN. iPhones never offer it for a website (only
   Android does), so a new user who isn't told never finds it under Share.
   One card at the top until it is installed, in the words their phone
   needs: a real Install button on Android, the 3 Share steps in iPhone
   Safari, "open it in Safari first" anywhere it cannot be done (Chrome on
   iPhone, links opened inside Instagram / Facebook / WhatsApp). ✕ hides it
   for 2 weeks. */
const INSTALL_HIDE = 'fj.installCardHidden';
const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|Messenger|WhatsApp|Line\/|Snapchat|TikTok|LinkedInApp/i.test(navigator.userAgent || '');
function installCard() {
  if (isInstalled()) return '';
  try { const h = Number(localStorage.getItem(INSTALL_HIDE)); if (h && Date.now() - h < 14 * 864e5) return ''; } catch (e) {}
  const share = '<svg class="qt-ishare" viewBox="0 0 20 24" aria-hidden="true"><path d="M10 15V2M5.5 6.5L10 2l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10H3.5v12h13V10H14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let body = '';
  if (canPromptInstall()) {
    body = `<b>${t('Put the timer on your home screen')}</b><small>${t('Its own icon, full screen, works with no signal at the gym.')}</small>
      <button class="btn" id="qtInstall">${t('Install')}</button>`;
  } else if (isIOS() && (isIOSOtherBrowser() || inAppBrowser())) {
    body = `<b>${t('Open this in Safari to install it')}</b><small>${t('On iPhone, only Safari can put the timer on your home screen.')}</small>
      <ol><li>${t('Tap Copy link')}</li><li>${t('Open Safari, paste it in the address bar')}</li><li>${t('Then Share {i}, Add to Home Screen', { i: share })}</li></ol>
      <button class="btn secondary" id="qtCopyLink">${t('Copy link')}</button>`;
  } else if (isIOSSafari()) {
    body = `<b>${t('Put the timer on your home screen')}</b>
      <ol><li>${t('Tap Share {i} at the bottom of Safari', { i: share })}</li><li>${t('Scroll down, tap Add to Home Screen')}</li><li>${t('Tap Add. Then open it from the new icon.')}</li></ol>`;
  } else if (isAndroid()) {
    body = `<b>${t('Put the timer on your home screen')}</b>
      <ol><li>${t('Tap the ⋮ menu, top right')}</li><li>${t('Tap Install app or Add to Home screen')}</li><li>${t('Open it from the new icon')}</li></ol>`;
  } else return '';                                  // a computer: nothing to install
  return `<div class="qt-install" id="qtInstallCard"><button class="qt-ix" id="qtInstallX" aria-label="${t('Hide')}">✕</button>${body}</div>`;
}
function wireInstall($) {
  $('#qtInstallX')?.addEventListener('click', () => { try { localStorage.setItem(INSTALL_HIDE, String(Date.now())); } catch (e) {} $('#qtInstallCard')?.remove(); });
  $('#qtInstall')?.addEventListener('click', async () => { const r = await promptInstall(); if (r === 'accepted') $('#qtInstallCard')?.remove(); });
  $('#qtCopyLink')?.addEventListener('click', async e => {
    const url = location.origin + location.pathname + '?quick';
    try { await navigator.clipboard.writeText(url); e.target.textContent = t('Copied'); } catch (err) { prompt(t('Copy this link'), url); }
  });
}

/* LAST TIME, for this same timer (its type and its moves) */
const curSig = () => sigOf(fmtDef().name, namedMoves().map(m => m.exId || m.name));   // ids: the same timer in either language
const pastRuns = () => hist.filter(x => x.sig === curSig());
const shortDate = iso => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
function lastLine() {
  const runs = pastRuns(); if (!runs.length) return '';
  const r = runs[0];
  return `<button class="qt-last" id="qtLast"><span>${t('Last time')} · ${shortDate(r.at)}</span><b>${t('{n} reps', { n: r.total })}${r.loadKg ? ` · ${showWeight(r.loadKg, wUnit())}` : ''}</b><i>${runs.length > 1 ? `${t('{n} times', { n: runs.length })} ›` : '›'}</i></button>`;
}
function openHistory() {
  const runs = pastRuns();
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t(fmtDef().name)} · ${t('history')}</div>
    <div class="qt-hist">${runs.map(r => `<div class="qt-hrow"><div class="qt-hh"><b>${shortDate(r.at)}</b><span>${t('{n} reps', { n: r.total })}${r.loadKg ? ` · ${showWeight(r.loadKg, wUnit())}` : ''}${r.seconds ? ` · ${fmt(r.seconds)}` : ''}${r.partial ? ` · ${t('ended early')}` : ''}</span></div>
      <small>${r.moves.map(m => `${esc(m.name)} ${m.reps}${m.weight ? ` @ ${showW(m.weight, m.wUnit)}` : ''}`).join(' · ')}</small></div>`).join('')}</div>
    <button class="btn" id="qtHistOk">${t('Close')}</button>`, 'tall');
  ov.querySelector('#qtHistOk').addEventListener('click', close);
}
/* EVERY WORKOUT DONE on this device, newest first: the week at a glance,
   then each one with its time, total reps and reps per move; run it again
   or save it with the quick picks */
function openAllHistory() {
  const week = hist.filter(r => Date.now() - new Date(r.at) < 7 * 864e5);
  const sum = (a, k) => a.reduce((s, r) => s + (Number(r[k]) || 0), 0);
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('History')}</div>
    ${hist.length ? `<div class="qt-hweek"><div><b>${week.length}</b><small>${t('workouts this week')}</small></div><div><b>${num(sum(week, 'total'))}</b><small>${t('reps')}</small></div><div><b>${fmt(sum(week, 'seconds'))}</b><small>${t('time')}</small></div></div>` : `<p class="muted center">${t('Your workouts show up here when you finish them.')}</p>`}
    <div class="qt-hist">${hist.map((r, i) => `<div class="qt-hrow"><div class="qt-hh"><b>${shortDate(r.at)} · ${esc(r.title || '')}</b></div>
      <div class="qt-hnums">${r.seconds ? `<span>${fmt(r.seconds)}</span>` : ''}<span>${t('{n} reps', { n: r.total })}</span>${r.loadKg ? `<span>${showWeight(r.loadKg, wUnit())}</span>` : ''}${r.partial ? `<span>${t('ended early')}</span>` : ''}</div>
      <small>${r.moves.map(m => `${esc(m.name)} ${m.reps}${m.weight ? ` @ ${showW(m.weight, m.wUnit)}` : ''}`).join(' · ')}</small>
      ${r.cfg ? `<div class="qt-hacts"><button data-hagain="${i}">${t('Do it again')}</button><button data-hsave="${i}">★ ${t('Save')}</button></div>` : ''}</div>`).join('')}</div>
    <button class="btn" id="qtAllHistOk">${t('Close')}</button>`, 'tall');
  ov.querySelector('#qtAllHistOk').addEventListener('click', close);
  const load = r => { cfg = openCfg({ ...DEFAULTS, ...JSON.parse(JSON.stringify(r.cfg)), paceV: 2 }); favIdx = null; moreOpen = false; persist(); };
  ov.querySelectorAll('[data-hagain]').forEach(b => b.addEventListener('click', () => { load(hist[+b.dataset.hagain]); close(); draw(); scrollTo(0, 0); }));
  ov.querySelectorAll('[data-hsave]').forEach(b => b.addEventListener('click', () => {
    const r = hist[+b.dataset.hsave]; load(r); favs.unshift({ label: r.title || planName(), cfg: JSON.parse(JSON.stringify(cfg)), sub: summary() }); favs = favs.slice(0, 20); favIdx = 0;
    persist(); close(); draw(); toast(t('Saved')); }));
}
/* TEST YOURSELF (tests.js): the benchmark picked, your best and tries */
/* YOUR OWN TESTS (Nico, 1 Nov 2026): made from any setup (a Rep goal Free
   race, an AMRAP for max reps) or a hold by name; kept on the device */
const MY_TESTS = 'fj.myTests';
const myTests = () => { try { return JSON.parse(localStorage.getItem(MY_TESTS) || '[]'); } catch (e) { return []; } };
const saveMyTests = l => { try { localStorage.setItem(MY_TESTS, JSON.stringify(l)); } catch (e) {} };
const allTests = () => [...TESTS, ...myTests()];
const testDef = () => allTests().find(x => x.id === cfg.testId) || TESTS[0];
/* a set test's verdict and its sets, with where it broke */
const passTag = d => d?.passed == null ? '' : d.passed ? ` · ✓ ${t('Passed')}` : ` · ${t('Not yet')}`;
const setLine = (d, k) => d.sets[k].map((r, i) => `${r} ${esc(d.names[i] || '')}${d.brk?.[k]?.[i] != null ? ` (${t('broke at {n}', { n: d.brk[k][i] })})` : ''}`).join(' · ');
const testShow = (def, v) => v == null ? '' : def.metric === 'reps' ? t('{n} reps', { n: v }) : fmt(v);
/* FIND YOUR NEXT TEST (Nico, 8 Nov 2026: "search a max rep and see which
   exercises, or go by type… and get tempted"). Three ways: type in the
   search (a name, a move, "max", "100"…), browse by exercise or by type,
   or Surprise me (a test you have not tried yet). */
const testFam = x => x.custom ? 'Your tests' : x.fam || x.group;
const testHay = x => `${t(x.name)} ${x.name} ${t(x.sub)} ${t(testFam(x))} ${testFam(x)} ${t(typeOf(x))} ${typeOf(x)}`.toLowerCase();
function testRow(x) {
  const b = bestOf(hist, x), n = attempts(hist, x).length, last = attempts(hist, x)[0];
  /* a set-by-set test: what was done, not only the time (Nico, 3 Nov 2026), in a drop-down */
  const det = last?.detail && x.id === cfg.testId ? `<details class="qt-tdet"><summary>${t('Last')} · ${shortDate(last.at)} · ${t2(last.detail.sets.length, '{n} set', '{n} sets')} · ${testShow(x, scoreOf(last, x)) || t('Not finished')}${passTag(last.detail)}</summary>
    ${last.detail.sets.map((reps, k) => `<div><span>${t('Set {n}', { n: k + 1 })}</span><small>${setLine(last.detail, k)}</small>${last.detail.times?.[k] ? `<b>${fmt(last.detail.times[k])}</b>` : ''}</div>`).join('')}</details>` : '';
  return `<button class="qt-test ${x.id === cfg.testId ? 'on' : ''}" data-test="${x.id}">${testPic(x, 'sm')}<span><b>${t(x.name)}</b>${x.id === cfg.testId ? `<small>${t(x.sub)}</small>` : ''}</span>
    <em>${b ? `<i>${t('Best')}</i>${testShow(x, scoreOf(b, x))}` : `<i>${t('New')}</i>`}${n ? `<small>${t2(n, '{n} try', '{n} tries')}</small>` : ''}</em></button>${det}`;
}
const famPic = f => { const k = FAMILY_PIC[f] || 'mode:test';
  if (k.startsWith('mode:')) return `<span class="qt-fpic mode">${modeIcon(k.slice(5), 'qt-fpi')}</span>`;
  const img = exerciseImage(k); return img ? `<span class="qt-fpic"><img src="${img}" alt="" loading="lazy" decoding="async"/></span>` : `<span class="qt-fpic mode">${modeIcon('test', 'qt-fpi')}</span>`; };
/* a test's own picture: its first move, or the hold it is, else its family's */
const HOLD_PIC = { hang: 'dead_hang', wallsit: 'wall_sit', hollow: 'hollow_hold', lsit: 'l_sit', sideplank: 'side_plank', plank: 'forearm_plank', hstand: 'handstand', cadence: 'pushup' };
function testPic(x, cls = '') {
  const id = HOLD_PIC[x.id] || (Array.isArray(x.m?.[0]) ? x.m[0][0] : x.m?.[0]?.exId), img = id ? exerciseImage(id) : null;
  return img ? `<span class="qt-fpic ${cls}"><img src="${img}" alt="" loading="lazy" decoding="async"/></span>` : famPic(testFam(x)).replace('qt-fpic', `qt-fpic ${cls}`);
}
/* the families in order, with the tests in each (the main one first) */
function testFams() {
  const list = allTests(), fams = [...FAMILIES, 'Your tests'].filter(f => list.some(x => testFam(x) === f));
  list.forEach(x => { if (!fams.includes(testFam(x))) fams.push(testFam(x)); });
  return fams.map(f => ({ f, xs: list.filter(x => testFam(x) === f).sort((a, b) => (b.id === MAIN_TEST[f]) - (a.id === MAIN_TEST[f])) }));
}
/* SEARCH RESULTS: every word has to match the name, description, family or type */
function testsFound(q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const hits = allTests().filter(x => words.every(w => testHay(x).includes(w)));
  return hits.length ? `<div class="qt-tests">${hits.map(testRow).join('')}</div>` : `<p class="muted center">${t('No test matches. Make it your own.')}</p>`;
}
/* PICKING A TEST, LIKE PICKING A TIMER (Nico, 8 Nov 2026, two screenshots:
   "too busy… make it look like the timer selection"): one family at a time,
   big, in the middle (its picture, its name), the neighbours peeking in;
   swipe through. Its tests under it, slim. Search and Random sit on top. */
const curFam = () => { const fams = testFams(); return fams.find(g => g.f === cfg.testFam) || fams.find(g => g.xs.some(x => x.id === cfg.testId)) || fams[0]; };
const famTests = g => `<div class="qt-tests">${g.xs.map(testRow).join('')}</div>`;
function testsList() {
  const fams = testFams(), cur = curFam(), d = testDef(), n = attempts(hist, d).length;
  return `<div class="qt-hero qt-fhero"><div class="qt-hs" id="qtFHs">${fams.map(g => { const tried = g.xs.filter(x => attempts(hist, x).length).length;
    return `<div class="qt-hslide" data-fhs="${esc(g.f)}">${famPic(g.f)}<b class="qt-hname">${t(g.f)}</b><p class="qt-hline">${t2(g.xs.length, '{n} test', '{n} tests')}${tried ? ` · ${t('{n} tried', { n: tried })}` : ''}</p></div>`; }).join('')}</div>
    <div class="qt-hdots" aria-hidden="true">${fams.map(g => `<i class="${g.f === cur.f ? 'on' : ''}" data-fd="${esc(g.f)}"></i>`).join('')}</div></div>
    <div id="qtTRes">${famTests(cur)}</div>
    <div class="qt-tlinks"><button id="qtTries">${t(d.name)} · ${n ? t2(n, '{n} try', '{n} tries') : t('your tries')} ›</button><button id="qtMyTest">+ ${t('Your own test')}</button></div>`;
}
/* search, in a sheet */
function openTestSearch() {
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('Find a test')}</div><input class="qt-tsin" id="tsIn" type="search" placeholder="${esc(t('Search: max, burpees, 100, hold…'))}" autocomplete="off"/><div id="tsRes" class="qt-tsres"></div>`, 'tall');
  const inp = ov.querySelector('#tsIn'), res = ov.querySelector('#tsRes');
  const paint = () => { res.innerHTML = testsFound(inp.value);
    res.querySelectorAll('[data-test]').forEach(b => b.addEventListener('click', () => { const x = allTests().find(y => y.id === b.dataset.test); cfg.testId = x.id; cfg.testFam = testFam(x); testJump = true; persist(); close(); setTimeout(draw, 200); })); };
  inp.addEventListener('input', paint); setTimeout(() => inp.focus(), 80);
}
function openRandomTest() {
  const pool = () => { const p = allTests().filter(x => !attempts(hist, x).length); return p.length ? p : allTests(); };
  let x = null;
  const { ov, close } = sheet('<div class="qt-rnd"></div>');
  const box = ov.querySelector('.qt-rnd');
  const roll = () => {
    const p = pool().filter(y => y !== x); x = p[Math.floor(Math.random() * p.length)] || x;
    const b = bestOf(hist, x);
    box.innerHTML = `<div class="qt-sheet-h">🎲 ${t('Random')}</div>
      <div class="qt-rndc">${testPic(x)}<b>${t(x.name)}</b><small>${t(x.sub)}</small><em>${t(typeOf(x))} · ${t(testFam(x))}${b ? ` · ${t('Best')} ${testShow(x, scoreOf(b, x))}` : ` · ${t('New')}`}</em></div>
      <button class="btn lg" id="rndOk">${t("Let's do it")}</button>
      <button class="btn secondary" id="rndAgain">🎲 ${t('Another one')}</button>`;
    box.querySelector('#rndOk').addEventListener('click', () => { cfg.testId = x.id; cfg.testFam = testFam(x); testJump = true; persist(); close(); setTimeout(draw, 200); });
    box.querySelector('#rndAgain').addEventListener('click', () => { try { navigator.vibrate?.(8); } catch (e) {} roll(); });
  };
  roll();
}
let testJump = false;   // after Surprise me: bring the picked test into view
function wireTests(scope) {
  const res = scope.querySelector('#qtTRes'), hs = scope.querySelector('#qtFHs'); if (!res || !hs) return;
  const bind = () => res.querySelectorAll('[data-test]').forEach(b => b.addEventListener('click', () => { cfg.testId = b.dataset.test; persist(); draw(); }));
  /* the family carousel: scale by distance from the middle, settle on one */
  const paint = () => { const mid = hs.scrollLeft + hs.clientWidth / 2;
    hs.querySelectorAll('.qt-hslide').forEach(el => el.style.setProperty('--d', Math.min(1.6, Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid) / el.offsetWidth).toFixed(3))); };
  const center = smooth => { const el = hs.querySelector(`[data-fhs="${CSS.escape(curFam().f)}"]`); if (el) hs.scrollTo({ left: el.offsetLeft - (hs.clientWidth - el.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' }); paint(); };
  center(false); requestAnimationFrame(() => center(false)); setTimeout(() => center(false), 200);
  let raf = 0, settle = 0;
  hs.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); });
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!hs.isConnected) return;
      const mid = hs.scrollLeft + hs.clientWidth / 2; let best = null, bd = 1e9;
      hs.querySelectorAll('.qt-hslide').forEach(el => { const dd = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (dd < bd) { bd = dd; best = el; } });
      const f = best?.dataset.fhs;
      if (f && f !== curFam().f) {
        cfg.testFam = f; persist(); try { navigator.vibrate?.(6); } catch (e) {}
        scope.querySelectorAll('[data-fd]').forEach(i => i.classList.toggle('on', i.dataset.fd === f));
        res.innerHTML = famTests(curFam()); bind();
      }
    }, 120);
  }, { passive: true });
  hs.querySelectorAll('.qt-hslide').forEach(el => el.addEventListener('click', () => { if (el.dataset.fhs !== curFam().f) { cfg.testFam = el.dataset.fhs; center(true); } }));
  if (testJump) { testJump = false; requestAnimationFrame(() => res.querySelector('.qt-test.on')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); }
  scope.querySelector('#qtTFind')?.addEventListener('click', openTestSearch);
  scope.querySelector('#qtTLucky')?.addEventListener('click', openRandomTest);
}
const testMoves = def => def.m.map(([k, a, b]) => { const ex = EXERCISES[k], base = ex ? { exId: k, name: ex.name } : { exId: null, name: t(k) };
  return ['ladder', 'deathby'].includes(def.fmt) ? { ...base, reps: '', ldStart: a, ldStep: b } : { ...base, reps: a }; });
/* A TEST'S TRIES: each one with its date and score; take one out (a
   mistake), or add a result done before the app knew about it */
function openTries() {
  const d = testDef();
  const { ov, close: shut } = sheet('<div class="qt-tries"></div>', 'tall');
  const box = ov.querySelector('.qt-tries');
  let changed = false;
  const close = () => { shut(); if (changed) setTimeout(draw, 200); };   // the screen catches up once the sheet is gone (a redraw would take it away)
  ov.addEventListener('click', e => { if (e.target === ov && changed) setTimeout(draw, 250); });
  const paint = () => {
    const tries = attempts(hist, d), b = bestOf(hist, d);
    const isTime = d.metric !== 'reps';
    box.innerHTML = `<div class="qt-sheet-h">${t(d.name)}</div>
      ${tries.length ? `<div class="qt-favlist">${tries.map(r => { const sc = scoreOf(r, d);
        return `<div class="qt-tryrow ${r === b ? 'best' : ''}"><span><b>${sc != null ? testShow(d, sc) : t('Not finished')}</b><small>${shortDate(r.at)}${r === b ? ` · ${t('Best')}` : ''}${r.manual ? ` · ${t('added by hand')}` : ''}</small>${r.detail ? `<small>${r.detail.sets.map((x, k) => x.map((v, i) => r.detail.brk?.[k]?.[i] != null ? `${v}✂` : v).join('-')).join(' · ')}${passTag(r.detail)}</small>` : ''}</span>
          <button class="qt-mx" data-trx="${esc(r.at)}" aria-label="${t('Remove')}">✕</button></div>`; }).join('')}</div>` : `<p class="muted center">${t('No tries yet.')}</p>`}
      ${sec('Add a past result')}
      <div class="qt-tryadd">${isTime ? `<input id="trM" type="number" inputmode="numeric" placeholder="${t('min')}"/><b>:</b><input id="trS" type="number" inputmode="numeric" placeholder="${t('sec')}"/>`
        : `<input id="trR" type="number" inputmode="numeric" placeholder="${t('reps')}"/>`}<button class="btn" id="trAdd">${t('Add')}</button></div>
      ${d.custom ? `<button class="qt-link center qt-mvdel" id="trDelTest">${t('Delete this test')}</button>` : ''}
      <button class="qt-link center" id="trClose">${t('Close')}</button>`;
    box.querySelector('#trDelTest')?.addEventListener('click', () => {
      if (!confirm(t('Delete this test? Its tries stay in your history.'))) return;
      saveMyTests(myTests().filter(x => x.id !== d.id)); cfg.testId = TESTS[0].id; persist(); close(); draw();
    });
    box.querySelectorAll('[data-trx]').forEach(x => x.addEventListener('click', async () => {
      if (!confirm(t('Remove this try?'))) return;
      await removeHistory(x.dataset.trx); hist = await readHistory(); changed = true; paint();
    }));
    box.querySelector('#trAdd').addEventListener('click', async () => {
      const v = isTime ? (Number(box.querySelector('#trM').value) || 0) * 60 + (Number(box.querySelector('#trS').value) || 0) : Number(box.querySelector('#trR').value) || 0;
      if (!(v > 0)) return;
      await addHistory({ at: new Date().toISOString(), sig: testSig(d.id), title: t(d.name), manual: true, partial: false, moves: [], cfg: null,
        ...(isTime ? { score: v, seconds: v, total: 0 } : { total: v, seconds: 0 }) });
      hist = await readHistory(); changed = true; toast(t('Added: {x}', { x: testShow(d, v) })); paint();
    });
    box.querySelector('#trClose').addEventListener('click', close);
  };
  paint();
}
/* MAKE YOUR OWN TEST: a race or max reps is set up in its own mode, then
   saved as a test; a hold is just its name */
function openMakeTest() {
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('Create your own test')}</div>
    <button class="qt-opt" data-mk="time"><b>${t('A race')}</b><small>${t('Your exercises and reps, as fast as you can. Scored on time.')}</small></button>
    <button class="qt-opt" data-mk="reps"><b>${t('Max reps')}</b><small>${t('As many reps as you can in the minutes you set.')}</small></button>
    <button class="qt-opt" data-mk="hold"><b>${t('Max hold')}</b><small>${t('A hold, as long as you can. Scored on time held.')}</small></button>`);
  ov.querySelectorAll('[data-mk]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.mk; close();
    if (k === 'hold') return nameTest(name => ({ metric: 'hold', fmt: 'stopwatch', cfg: { fmt: 'stopwatch' }, sub: t('Max hold') }));
    cfg.makeTest = k; cfg.fmt = k === 'time' ? 'goal' : 'amrap'; if (k === 'time') cfg.goalAs = 'fortime';
    page = 'step2'; persist(); draw(); scrollTo(0, 0);
  }));
}
/* the name, then the test is saved and picked */
function nameTest(make) {
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('Name your test')}</div>
    <input class="qt-search" id="mtName" placeholder="${t('Give it a name')}" autocomplete="off"/>
    <button class="btn" id="mtSave">${t('Save as a test')}</button>`);
  setTimeout(() => ov.querySelector('#mtName').focus(), 60);
  ov.querySelector('#mtSave').addEventListener('click', () => {
    const name = ov.querySelector('#mtName').value.trim().slice(0, 40); if (!name) return ov.querySelector('#mtName').focus();
    const def = { id: 'my' + Date.now().toString(36), group: 'Yours', lvl: 2, custom: true, name, m: [], ...make(name) };
    saveMyTests([...myTests(), def]);
    delete cfg.makeTest; cfg.fmt = 'test'; cfg.testId = def.id; page = 'step2';
    persist(); close(); draw(); scrollTo(0, 0); toast(t('Test saved: {x}', { x: name }));
  });
}
function saveAsTest() {
  const snap = JSON.parse(JSON.stringify(cfg)); delete snap.makeTest;
  const time = cfg.makeTest === 'time';
  nameTest(() => ({ metric: time ? 'time' : 'reps', fmt: snap.fmt, cfg: snap, sub: summary() }));
}
/* REP GOAL (rep-goal.js): the totals, built into the type picked */
const GOAL_AS = [['fortime', 'Free'], ['emom', 'EMOM'], ['ladder', 'Ladder'], ['igyg', 'Sets']];   // 'fortime' = Free: the old For time mode
function goalBuilt() { return buildFromGoal(MV().map(m => ({ ...m, name: mvName(m) })), cfg.goalAs, cfg.gMins || 0); }
/* the line that says it all: total reps, the time, and the pace it takes */
function goalTotals() {
  const r = goalSum(), m = cfg.gMins;
  return cfg.goalAs === 'igyg' ? t('{r} reps', { r }) : t('{r} reps in {m} min', { r, m });
}
/* the time is tight when the reps alone take more than about 80% of it */
const goalTight = g => g && cfg.goalAs !== 'igyg' && g.work > cfg.gMins * 0.8;
function goalPreview() {
  const g = goalBuilt(); if (!g) return '';
  const tot = g.goal.map((m, i) => `${g.totals[i]} ${m.name}`).join(', ');
  switch (g.cfg.fmt) {
    case 'emom': return t('EMOM {n} min. Every minute: {what}. Total: {tot}', { n: g.cfg.mins, what: g.moves.map(m => `${m.reps} ${m.name}`).join(', '), tot });
    case 'ladder': return t('{n} steps, climbing. Step 1: {a}. Last step: {b}. Total: {tot}', { n: g.rows, a: g.list[0].map((r, i) => `${r} ${g.goal[i].name}`).join(', '), b: g.list.at(-1).map((r, i) => `${r} ${g.goal[i].name}`).join(', '), tot });
    case 'igyg': return t('{n} sets of about 40 s, rest as long as each set. Total: {tot}', { n: g.rows, tot });
    default: return t('All of it, any way you like, as fast as you can: {tot}', { tot });
  }
}
/* You go, I go: sets, and the push-ups the burpees carry */
function igygLine() {
  const rows = MV().filter(m => String(m.name || '').trim() && Number(m.reps) > 0);
  const pu = rows.reduce((a, m) => a + (Number(m.pumps) || 0) * Number(m.reps), 0);
  return `${t2(rows.length, '{n} set', '{n} sets')}${pu ? ` · ${t('{n} push-ups', { n: pu })}` : ''} · ${cfg.igRest === 'fixed' ? t('rest {t}', { t: fmt(cfg.igRestSec) }) : t('rest = your set')}`;
}
const canPump = m => /burpee/i.test(`${m.exId || ''} ${m.name || ''}`);
/* QUICK PICKS (quick-picks.js): ready-made workouts for this type, easy
   to hard, one tap fills the setup in */
function picksRow() {
  const ps = PICKS[cfg.fmt] || [];
  const mine = favs.map((f, i) => [f, i]).filter(([f]) => f.cfg?.fmt === cfg.fmt);
  if (!ps.length && !mine.length) return '';
  return `${sec('Quick picks')}<div class="qt-picks">${mine.map(([f, i]) => `<span class="qt-pick mine ${i === favIdx ? 'on' : ''}" data-fav="${i}" role="button">
    <em>★ ${t('Saved')}</em><b>${esc(f.label)}</b><small>${esc(f.sub || '')}</small><i class="qt-pickx" data-favx="${i}" role="button" aria-label="${t('Remove')}">✕</i></span>`).join('')}${ps.map(p => `<button class="qt-pick l${p.lvl}" data-qp="${p.id}">
    <em>${t(LEVEL[p.lvl])}</em><b>${t(p.name)}</b><small>${t(p.sub)}</small></button>`).join('')}</div>`;
}
function applyPick(p) {
  Object.assign(cfg, p.cfg);
  const lad = ['ladder', 'deathby'].includes(cfg.fmt);
  if (p.gen === 'club') cfg.movesBy[cfg.fmt] = burpeeClub(p.total).map(x => ({ ...x }));
  else if (p.m.length) cfg.movesBy[cfg.fmt] = p.m.map(([k, a, b, pumps]) => {
    const ex = EXERCISES[k], base = ex ? { exId: k, name: ex.name } : { exId: null, name: t(k) };
    return lad ? { ...base, reps: '', ldStart: a, ldStep: b } : { ...base, reps: a, ...(pumps ? { pumps } : {}) };
  });
  favIdx = null; moreOpen = (p.m.length > 0 || !!p.gen) && !lad;
  persist(); draw(); toast(t('Loaded: {x}', { x: t(p.name) }));
}
/* ============================================================
   THE HOME, ONE SCREEN, NO SCROLL (Nico's pick, 19 Oct 2026, drafts on
   the "Training Timer Home Drafts" canvas):
     · the mode, huge, on a carousel you swipe; the neighbours peek in,
       small and faint, so it is obvious there is more
     · at most 3 big numbers for that mode (Work / Rest / Rounds…)
     · one big button: Start (with the total), or "Next: …" when the mode
       needs moves first
   STEP 2, only when needed (or asked for): the mode stays on top, then
   the moves or the list, the mode's ready-mades, and Start.
   ============================================================ */
let page = 'home';                       // 'home' | 'step2'
/* the plain line under each mode's name: what it is, for a beginner */
const LINE = {
  stopwatch: 'Counts up from zero. Tap Lap whenever you like.',
  timer: 'Work, rest, repeat. Set the times and the rounds.',
  tabata: '20 seconds all out, 10 seconds rest, 8 rounds. 4 minutes.',
  emom: 'A new round every minute. Whatever is left of the minute is your rest.',
  amrap: 'As many reps as you can before the clock runs out. Tap them in as you go.',
  goal: 'Set your reps. Do them your way, or let the timer plan them.',
  vo2: 'Proven cardio intervals that raise your fitness ceiling.',
  ladder: 'The reps go up (or down) every step. Tap when a step is done.',
  igyg: 'Partner style: you rest as long as your set took.',
  deathby: 'One more rep every minute, until you cannot keep up.',
  pushup: 'One push-up on every beep. How long can you hold the pace?',
  test: 'Race your own best, live. Beat it and it becomes your new best.',
  sets: 'Your sets, reps and weights, with a rest in between. At your pace.',
};
/* modes that cannot start without step 2, and what its button says */
const NEEDS = { sets: 'Next: your exercises', amrap: 'Next: pick exercises', ladder: 'Next: pick exercises', deathby: 'Next: pick a move', goal: 'Next: pick exercises', igyg: 'Next: your sets', test: 'Next: pick a test' };
const MOVES_OPTIONAL = new Set(['timer', 'tabata', 'emom', 'amrap']);
/* the numbers on the home, at most 3 */
const HOME = { timer: ['work', 'rest', 'rounds'], tabata: ['work', 'rest', 'rounds'], emom: ['mins', 'every'], amrap: ['cap', 'nEx'],
  ladder: ['ldRungs', 'nEx'], deathby: ['dbEvery', 'dbMax'], pushup: ['pace'], igyg: [], goal: ['nEx', 'gReps', 'gMins'], vo2: [], stopwatch: [], test: [], sets: ['sNum', 'nEx', 'sRest'] };
/* what step 2 adds below the moves (the numbers that are not on the home) */
const STEP2_MORE = { timer: ['sets', 'setRest'], pushup: ['ptCap'], ladder: ['ldCap'], goal: ['gMins'] };
const LABEL = { sNum: 'Sets', sRest: 'Rest', ldRungs: 'Steps', ftCap: 'Time cap', ftRounds: 'Rounds', gReps: 'Reps', gMins: 'Minutes', pace: 'Per minute' };

/* one home row: label, − value + (a time opens the picker, a number types) */
function homeRow(k) {
  const label = LABEL[k] || FIELDS[k][0], v = val(k);
  const none = ((k === 'ftCap' || k === 'ptCap' || k === 'ldCap') && !v) || ((k === 'rest' || k === 'setRest' || k === 'sRest') && !v) || (k === 'gReps' && !v);
  const face = isTime(k)
    ? `<button class="qt-hv" data-qt="${k}">${none ? t('none') : fmt(v)}</button>`
    : `<button class="qt-hv ${none ? 'none' : ''}" data-qn="${k}" aria-label="${esc(t(label))}">${none ? t('none') : v}</button>`;
  return `<div class="qt-hr tone-${ROW_TONE[k] || 'accent'}"><span class="qt-hl">${t(label)}</span>
    <button class="qt-hpm" data-q="${k}" data-d="-1" aria-label="${t('Less')}">−</button>
    <span class="qt-hvw">${face}</span>
    <button class="qt-hpm" data-q="${k}" data-d="1" aria-label="${t('More')}">+</button></div>`;
}
/* VO2 MAX ON THE HOME: the protocols on a carousel you swipe, like the
   modes above. Each card draws its own shape: a bar for every hard effort,
   as wide as it lasts, the gaps as long as the rest. */
function vo2Shape(p) {
  /* hard efforts tall, the easy parts (rest, warm-up, cool-down) low */
  const parts = [];
  if (p.warm) parts.push([p.warm, 0]);
  for (let i = 0; i < p.n; i++) { parts.push([p.work, 1]); if (i < p.n - 1) parts.push([p.rest, 0]); }
  if (p.cool) parts.push([p.cool, 0]);
  const total = parts.reduce((a, x) => a + x[0], 0), W = 200, H = 56, u = W / total;
  let x = 0, out = '';
  parts.forEach(([d, hard]) => { const w = Math.max(2, d * u - 1.5), h = hard ? H - 2 : 14;
    out += `<rect class="${hard ? 'h' : 'e'}" x="${(x * u).toFixed(1)}" y="${H - h}" width="${w.toFixed(1)}" height="${h}" rx="3"/>`; x += d; });
  return `<svg class="qt-vo2s" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`;
}
function vo2Carousel() {
  const cur = vo2().id;
  return `<div class="qt-vo2c" id="qtVo2"><div class="qt-vo2t" id="qtVo2T">${VO2.map(p => { const mins = Math.round((intervalSec(p.work, p.rest, p.n) + (p.warm || 0) + (p.cool || 0)) / 60);
    return `<button class="qt-vo2k ${p.id === cur ? 'on' : ''}" data-vo2="${p.id}"><span class="qt-vo2h1"><b>${t(p.name)}</b><em>${t('{n} min', { n: mins })}</em></span>${vo2Shape(p)}<small>${t(p.sub)}</small></button>`; }).join('')}</div>
    <div class="qt-hdots sm" aria-hidden="true">${VO2.map(p => `<i class="${p.id === cur ? 'on' : ''}"></i>`).join('')}</div></div>`;
}
function wireVo2(scope) {
  const tr = scope.querySelector('#qtVo2T'); if (!tr) return;
  const center = smooth => { const el = tr.querySelector('.qt-vo2k.on'); if (el) tr.scrollTo({ left: el.offsetLeft - (tr.clientWidth - el.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' }); };
  center(false); requestAnimationFrame(() => center(false));
  let settle = 0;
  tr.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!tr.isConnected) return;
      const mid = tr.scrollLeft + tr.clientWidth / 2; let best = null, bd = 1e9;
      tr.querySelectorAll('.qt-vo2k').forEach(el => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = el; } });
      const id = best?.dataset.vo2;
      if (id && id !== cfg.vo2) { cfg.vo2 = id; try { navigator.vibrate?.(6); } catch (e) {} persist(); drawBody(); }
    }, 140);
  }, { passive: true });
}
/* the mode's own choices on the home (no numbers) */
function homeExtras() {
  const f = cfg.fmt;
  if (f === 'ladder') return [segRow('Shape', 'violet', LD_SHAPES, cfg.ldShape, 'data-ldshape')];
  if (f === 'igyg') return [segRow('Rest', 'neon', [['same', 'Same as your set'], ['fixed', 'Fixed']], cfg.igRest, 'data-igrest'), ...(cfg.igRest === 'fixed' ? [homeRow('igRestSec')] : [])];
  if (f === 'vo2') return [vo2Carousel()];
  if (f === 'test') {
    /* YOUR RECORDS: a slim ribbon each (name, a pass mark for a set test, the score), the rest in its drop-down
       (Nico, 3 Nov 2026: "very slim, with a drop-down"; "say if I passed, red-ish when not").
       A set test shows its best PASSED try if there is one, else its latest. */
    const pick = x => { const all = attempts(hist, x); if (!all.length) return null;
      if (!x.cfg?.ftRest) return bestOf(hist, x);
      const ok = all.filter(r => r.detail?.passed);
      return ok.length ? ok.reduce((a, r) => (scoreOf(r, x) ?? 1e9) < (scoreOf(a, x) ?? 1e9) ? r : a) : all[0]; };
    const recs = allTests().map(x => ({ x, b: pick(x) })).filter(r => r.b).sort((a, b) => String(b.b.at).localeCompare(String(a.b.at))).slice(0, 3);
    const what = (x, b) => {
      const mv = (b.moves || []).filter(m => m.reps > 0), sets = Number(x.cfg?.ftRounds) || 1;
      if (b.detail) return '';   // its sets are listed below
      if (sets > 1 && mv.length && mv.every(m => m.reps % sets === 0)) return t('{n} sets of {x}', { n: sets, x: mv.map(m => `${m.reps / sets} ${esc(m.name)}`).join(' · ') });
      return mv.length > 1 || sets > 1 ? `${mv.map(m => `${m.reps} ${esc(m.name)}`).join(' · ')}${sets > 1 ? `, ${t2(sets, '{n} set', '{n} sets')}` : ''}` : '';
    };
    return recs.length ? [`${sec('Your records')}${recs.map(({ x, b }) => {
      const pass = b.detail?.passed, w = what(x, b);
      const mark = pass == null ? '' : pass ? `<i class="qt-pass ok">✓ ${t('Passed')}</i>` : `<i class="qt-pass no">${t('Not yet')}</i>`;
      return `<details class="qt-rec qt-recd ${pass === false ? 'fail' : pass ? 'win' : ''}"><summary><b>${t(x.name)}</b>${mark}<em>${testShow(x, scoreOf(b, x)) || '–'}</em><span class="qt-chev">▾</span></summary>
        <div class="qt-recsets">${w ? `<div><small>${w}</small></div>` : ''}
          ${b.detail ? b.detail.sets.map((reps, k) => `<div><span>${t('Set {n}', { n: k + 1 })}</span><small>${setLine(b.detail, k)}</small>${b.detail.times?.[k] ? `<b>${fmt(b.detail.times[k])}</b>` : ''}</div>`).join('') : ''}
          ${x.cfg?.ftRest && !b.detail ? `<div><small class="qt-recmeta">${t('Done before breaks were tracked: no pass or fail. Your next try says.')}</small></div>` : ''}
          <div><small class="qt-recmeta">${t2(attempts(hist, x).length, '{n} try', '{n} tries')} · ${shortDate(b.at)}${b.manual ? ` · ${t('added by hand')}` : ''}</small></div></div></details>`; }).join('')}`]
      : [`<div class="qt-note">${t('Your first try at any test sets your best. Then you race it.')}</div>`];
  }
  return [];
}
/* the hero: every mode on a carousel, in the person's order */
function heroHtml() {
  const order = typeOrder();
  return `<div class="qt-hero" id="qtHero" data-order="${order.join(',')}"><div class="qt-hs" id="qtHs">${order.map(id => { const f = FORMATS.find(x => x.id === id);
    return `<div class="qt-hslide" data-hs="${id}">${modeIcon(id, 'qt-hicon')}<button class="qt-hname" data-hname="1">${t(f.name)}</button><p class="qt-hline">${t(LINE[id] || f.sub)}</p></div>`; }).join('')}</div>
    <div class="qt-hdots" aria-hidden="true">${order.map(id => `<i class="${id === cfg.fmt ? 'on' : ''}" data-hd="${id}"></i>`).join('')}</div></div>`;
}
/* the slides scale and fade with their distance from the middle */
function paintHero() {
  const hs = host.querySelector('#qtHs'); if (!hs) return;
  const mid = hs.scrollLeft + hs.clientWidth / 2;
  hs.querySelectorAll('.qt-hslide').forEach(el => {
    const c = el.offsetLeft + el.offsetWidth / 2, d = Math.min(1.6, Math.abs(c - mid) / el.offsetWidth);
    el.style.setProperty('--d', d.toFixed(3));
  });
}
function centerHero(smooth = false) {
  const hs = host.querySelector('#qtHs'); if (!hs) return;
  const el = hs.querySelector(`[data-hs="${cfg.fmt}"]`); if (!el) return;
  hs.scrollTo({ left: el.offsetLeft - (hs.clientWidth - el.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' });
  paintHero();
}
function wireHero() {
  const hs = host.querySelector('#qtHs'); if (!hs) return;
  let raf = 0, settle = 0;
  hs.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintHero(); });
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!hs.isConnected || page !== 'home') return;   // left the home (Next, step 2) before it settled: a detached carousel reads as the first mode
      const mid = hs.scrollLeft + hs.clientWidth / 2;
      let best = null, bd = 1e9;
      hs.querySelectorAll('.qt-hslide').forEach(el => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = el; } });
      const id = best?.dataset.hs;
      if (id && id !== cfg.fmt) {
        cfg.fmt = id;
        if (id === 'tabata') Object.assign(cfg, TABATA, { tbN: null, tbTotal: null });
        try { navigator.vibrate?.(6); } catch (e) {}
        persist(); drawBody();
      }
    }, 120);
  }, { passive: true });
  hs.querySelectorAll('.qt-hslide').forEach(el => el.addEventListener('click', e => {
    if (el.dataset.hs !== cfg.fmt) { cfg.fmt = el.dataset.hs; centerHero(true); return; }   // a neighbour: roll it to the middle
    if (e.target.closest('[data-hname]')) openTypes();                                        // the name: the full list, to jump
  }));
}
/* the button at the bottom of the home */
function homeButton() {
  const need = NEEDS[cfg.fmt];
  if (need) return `<button class="qt-big" id="qtNext">${t(need)} ›</button>`;
  const tot = totalSec();
  return `<button class="qt-big" id="qtGo">${t('Start')}${tot ? ` <span>${fmt(tot)}</span>` : ''}</button>`;
}
/* THE EXERCISE ROW (EMOM, AMRAP, For time, while there is room for a third
   row): the move, tap to change it, and its reps with − + */
function exerciseRow() {
  const list = MV(), m = list[0], named = list.filter(x => String(x.name || '').trim());
  if (!String(m?.name || '').trim()) return `<button class="qt-hr qt-hexadd" data-pick-move="0"><span>+ ${t('Add an exercise')}</span><i>›</i></button>`;
  const sec = isHold(m);
  return `<div class="qt-hr qt-hex"><button class="qt-hexn" data-pick-move="0"><b>${esc(mvName(m))}</b>${named.length > 1 ? `<small>+${named.length - 1}</small>` : ''}</button>
    <button class="qt-hpm" data-mr="0" data-d="-1" aria-label="${t('Less')}">−</button>
    <span class="qt-hvw"><button class="qt-hv" data-qr="0" aria-label="${t('Reps')}">${esc(m.reps) || '–'}</button>${sec ? '<small>s</small>' : ''}</span>
    <button class="qt-hpm" data-mr="0" data-d="1" aria-label="${t('More')}">+</button></div>`;
}
const EXERCISE_ROW = new Set(['emom']);
function homeBody() {
  const rows = [...(HOME[cfg.fmt] || []).map(homeRow), ...homeExtras()];
  if (EXERCISE_ROW.has(cfg.fmt) && rows.length < 3) rows.push(exerciseRow());
  /* the slim split banner above Start: Customize on the left (when Start
     is the big button, so step 2 is otherwise out of reach), favorites on the right */
  const left = !NEEDS[cfg.fmt] && (MOVES_OPTIONAL.has(cfg.fmt) || STEP2_MORE[cfg.fmt])
    ? `<button class="qt-hsb" id="qtStep2"><span>${t('Customize')}</span><i>›</i></button>` : '';
  /* Rep goal: the totals in one line, and a warning when the time is tight */
  if (cfg.fmt === 'goal') { const g = goalBuilt(), tight = goalTight(g);
    rows.push(`<div class="qt-hnote ${tight ? 'warn' : ''}">${goalSum() ? `<b>${goalTotals()}</b>${tight ? `<span>${t('Tight: {n} min of work', { n: Math.ceil(g.work) })}</span>` : cfg.goalAs === 'igyg' ? '' : `<span>${t('{n} a minute', { n: Math.round(goalSum() / Math.max(1, cfg.gMins)) })}</span>`}` : `<span>${t('Set your total reps, then pick the exercises')}</span>`}</div>`); }
  return `<div class="qt-hrows">${rows.join('')}</div>
    <div class="qt-hfill"></div>
    <div class="qt-hsplit">${left}<button class="qt-hsb fav" id="qtModeFavs"><span>★ ${t('Favorites')}</span></button></div>
    ${homeButton()}`;
}
/* Favorites for this mode: what you saved, its ready-mades, save this one */
function openModeFavs() {
  const mine = favs.map((f, i) => [f, i]).filter(([f]) => f.cfg?.fmt === cfg.fmt), others = favs.length - mine.length;
  const picks = PICKS[cfg.fmt] || [];
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t(fmtDef().name)} · ${t('Favorites')}</div>
    ${mine.length ? `${sec('Saved')}<div class="qt-favlist">${mine.map(([f, i]) => `<button class="qt-favrow" data-fv="${i}"><span><b>${esc(f.label)}</b><small>${esc(f.sub || '')}</small></span></button>`).join('')}</div>` : ''}
    ${picks.length ? `${sec('Quick picks')}<div class="qt-favlist">${picks.map(p => `<button class="qt-favrow" data-qpk="${p.id}"><em class="qt-lvl l${p.lvl}">${t(LEVEL[p.lvl])}</em><span><b>${t(p.name)}</b><small>${t(p.sub)}</small></span></button>`).join('')}</div>` : ''}
    <button class="btn" id="fvSave">★ ${t('Save this timer')}</button>
    ${others ? `<button class="qt-link center" id="fvAll">${t('All saved workouts ({n})', { n: favs.length })}</button>` : ''}
    <button class="qt-link center" id="fvShare">${t('Share this timer')}</button>`, 'tall');
  ov.querySelectorAll('[data-fv]').forEach(b => b.addEventListener('click', () => {
    const f = favs[+b.dataset.fv]; if (!f) return;
    cfg = openCfg({ ...DEFAULTS, ...JSON.parse(JSON.stringify(f.cfg)), paceV: 2 }); favIdx = +b.dataset.fv;
    persist(); close(); draw(); toast(t('Loaded: {x}', { x: f.label }));
  }));
  ov.querySelectorAll('[data-qpk]').forEach(b => b.addEventListener('click', () => { const p = picks.find(x => x.id === b.dataset.qpk); if (p) { close(); applyPick(p); } }));
  ov.querySelector('#fvSave').addEventListener('click', () => { close(); openSave(); });
  ov.querySelector('#fvAll')?.addEventListener('click', () => { close(); openFavs(); });
  ov.querySelector('#fvShare').addEventListener('click', () => { close(); shareTimer(); });
}
/* what is still missing before this can start (step 2), or null */
function missing() {
  if (cfg.fmt === 'goal' && !goalBuilt()) return t('Add a move and its total first');
  if (cfg.fmt === 'sets' && !namedMoves().length) return t('Add an exercise first');
  if (cfg.fmt === 'igyg' && !MV().some(m => String(m.name || '').trim() && Number(m.reps) > 0)) return t('Add a set first: a move and its reps');
  return null;
}
/* step 2: the mode stays on top; then what it needs */
function step2Body() {
  const def = fmtDef(), f = cfg.fmt, named = namedMoves().length;
  const parts = [];
  if (f === 'goal') parts.push(segRow('Run it as', 'accent', GOAL_AS, cfg.goalAs, 'data-goalas'));
  if (f === 'igyg') parts.push(segRow('Rest', 'neon', [['same', 'Same as your set'], ['fixed', 'Fixed']], cfg.igRest, 'data-igrest'), ...(cfg.igRest === 'fixed' ? [homeRow('igRestSec')] : []));
  if (f === 'test') { const d = testDef(), n = attempts(hist, d).length;
    parts.push(testsList()); }
  if (cfg.makeTest && f !== 'test') parts.unshift(`<div class="qt-mkt"><span>${t('Building your test: set it up, then Save as a test.')}</span><button id="qtMkX" aria-label="${t('Cancel')}">✕</button></div>`);
  else if (def.moves) parts.push(`${sec(f === 'goal' ? 'Your totals' : f === 'igyg' ? 'Sets, in order' : 'Exercises', MOVES_OPTIONAL.has(f) ? `<small>${t('optional')}</small>` : f === 'ladder' ? `<button class="qt-seclink" id="qtPresets">${t('Presets')}</button>` : '')}${movesCard()}`);
  if (f === 'goal' && goalBuilt()) parts.push(`<div class="qt-goalbox ${goalTight(goalBuilt()) ? 'warn' : ''}"><b>${t('The plan')}</b><strong>${goalTotals()}</strong><span>${esc(goalPreview())}</span>${goalTight(goalBuilt()) ? `<em>${t('Tight: about {n} min of pure work. Give yourself more time or fewer reps.', { n: Math.ceil(goalBuilt().work) })}</em>` : ''}${cfg.goalAs !== 'ladder' ? `<button class="qt-link" id="qtGoalOpen">${t('Open it as {x} to adjust', { x: t(GOAL_AS.find(x => x[0] === cfg.goalAs)[1]) })}</button>` : ''}</div>`);
  if (f === 'emom' && named > 1) parts.push(segRow('How the moves run', 'accent', [['turns', 'Take turns'], ['all', 'All every minute']], cfg.emomStyle === 'all' ? 'all' : 'turns', 'data-style',
    cfg.emomStyle === 'all' ? t('All {n} moves inside each minute', { n: named }) : t('Minute 1 is move 1, minute 2 is move 2')));
  const more = (STEP2_MORE[f] || []).filter(k => k !== 'setRest' || cfg.sets > 1);
  if (more.length) parts.push(`${sec('More')}<div class="qt-hrows">${more.map(homeRow).join('')}</div>`);
  if (f === 'tabata' && (cfg.work !== TABATA.work || cfg.rest !== TABATA.rest)) parts.push(`<button class="qt-link" id="qtClassic">${t('Back to classic 20s / 10s')}</button>`);
  const tot = totalSec();
  return `<div class="qt-s2top">
      <button class="qt-back2" id="qtHome" aria-label="${t('Back')}">‹</button>
      ${f === 'test' ? '' : modeIcon(f, 'qt-micon s2')}
      <span class="qt-s2t"><b>${t(def.name)}</b>${f === 'test' ? '' : `<small>${esc(summary() || '')}</small>`}</span>
      ${f === 'test' ? `<button class="qt-star qt-tico" id="qtTFind" aria-label="${t('Find a test')}"><svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9.5" cy="9.5" r="6.5"/><path d="M14.5 14.5 20 20"/></svg></button><button class="qt-star qt-tico" id="qtTLucky" aria-label="${t('Random')}">🎲</button>`
        : NEEDS[f] ? `<em class="qt-s2step">${t('Step 2 of 2')}</em>` : ''}
      <button class="qt-star qt-s2gear" id="qtS2Prefs" aria-label="${t('Timer settings')}">⚙︎</button>
    </div>
    ${lastLine()}
    ${parts.join('')}
    ${picksRow()}
    <div style="height:150px"></div>
    <div class="actionbar qt-bar">${cfg.makeTest && f !== 'test' && !missing() ? `<button class="qt-big qt-mksave" id="qtMkSave">${t('Save as a test')}</button>` : ''}${missing() ? `<button class="qt-big" disabled>${esc(missing())}</button>` : `<button class="qt-big" id="qtGo">${f === 'test' ? t('Start the race') : t('Start')}${tot && f !== 'test' ? ` <span>${fmt(tot)}</span>` : ''}</button>`}</div>`;
}
/* the whole screen; a tap on a number redraws only what changed */
function draw() {
  if (page === 'home' && host.querySelector('#qtHero') && host.querySelector('#qtHero').dataset.order === typeOrder().join(',')) {
    drawBody();
    const on = host.querySelector(`[data-hs="${cfg.fmt}"]`), hs = host.querySelector('#qtHs');
    if (on && hs && Math.abs(on.offsetLeft + on.offsetWidth / 2 - (hs.scrollLeft + hs.clientWidth / 2)) > 4) centerHero(true);
    return;
  }
  const fade = host.querySelector('.screen.qt') ? '' : 'fade-in';
  if (page === 'step2') {
    host.innerHTML = `<div class="screen qt qt-s2 ${fade}">${step2Body()}</div>`;
    wire();
    return;
  }
  host.innerHTML = `
  <div class="screen qt qt-home ${fade}">
    <div class="qt-top">
      ${guest ? '' : `<button class="qt-back" id="qtBack" aria-label="${t('Back')}">‹</button>`}
      <h1>${t('Training Timer')}</h1>
      ${installCard() ? `<button class="qt-getapp" id="qtIbar" aria-label="${t('Put the timer on your home screen')}">${t('Install')}</button>` : ''}
      <button class="qt-star" id="qtHist" aria-label="${t('History')}" title="${t('History')}"><svg width="21" height="21" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a8 8 0 1 0 2.4-5.7"/><path d="M3 3v4h4"/><path d="M11 7v4l3 2"/></svg></button>
      <button class="qt-star" id="qtPrefs" aria-label="${t('Timer settings')}" title="${t('Timer settings')}">⚙︎</button>
    </div>
    ${dayBanner()}
    ${heroHtml()}
    <div class="qt-hbody" id="qtBody">${homeBody()}</div>
    ${guest ? `<button class="qt-link center qt-signin" id="qtSignIn">${t('Have a program from Nico? Sign in')}</button>` : ''}
  </div>`;
  const $ = s => host.querySelector(s);
  $('#qtBack')?.addEventListener('click', () => { location.href = 'dashboard.html'; });
  $('#qtSignIn')?.addEventListener('click', () => { try { localStorage.removeItem('fj.launchTimer'); } catch (e) {} location.href = 'index.html'; });
  wireInstall($);
  /* the install steps in a sheet: the home stays one screen */
  $('#qtIbar')?.addEventListener('click', () => {
    const { ov } = sheet(installCard().replace(/<button class="qt-ix"[^>]*>✕<\/button>/, ''));
    wireInstall(sel => ov.querySelector(sel));
  });
  $('#qtPrefs').addEventListener('click', () => openPrefs(document.body));   // on the page, not the timer's screen: a redraw (new unit, new language) keeps it open
  $('#qtHist').addEventListener('click', openAllHistory);
  $('#qtDayEnd')?.addEventListener('click', () => { endDay(); toast(t('Saved. One workout day.')); draw(); });
  wireHero();
  centerHero(false);   // right away, then again once the layout has settled (fonts, images)
  requestAnimationFrame(() => { centerHero(false); requestAnimationFrame(paintHero); });
  setTimeout(() => centerHero(false), 250);
  if (!window.__qtHeroResize) { window.__qtHeroResize = 1; addEventListener('resize', () => { if (page === 'home') centerHero(false); }); }
  wire();
}
/* A WORKOUT DAY IS OPEN (Keep going, js/runner/day.js): one slim line on
   top, what is done so far, and the way to close it */
function dayBanner() {
  const d = getDay(); if (!d?.open || !d.blocks?.length) return '';
  const secs = d.blocks.reduce((a, x) => a + (x.seconds || 0), 0);
  return `<div class="qt-day"><span><b>${t('Workout day')}</b><small>${t2(d.blocks.length, '{n} block done', '{n} blocks done')} · ${fmt(secs)}. ${t('Pick the next one.')}</small></span><button id="qtDayEnd">${t('Done for today')}</button></div>`;
}
function drawBody() {
  const b = host.querySelector('#qtBody'); if (!b) return draw();
  b.innerHTML = homeBody();
  host.querySelectorAll('#qtHero .qt-hdots i').forEach(i => i.classList.toggle('on', i.dataset.hd === cfg.fmt));
  wire(b);
}
/* the ★: saved workouts (all modes), save this one, share it */
function openFavs() {
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('Favorites')}</div>
    ${favs.length ? `<div class="qt-favlist">${favs.map((f, i) => `<button class="qt-favrow" data-fv="${i}">${modeIcon(f.cfg?.fmt || 'timer', 'qt-micon sm')}<span><b>${esc(f.label)}</b><small>${esc(f.sub || '')}</small></span></button>`).join('')}</div>`
      : `<p class="muted center">${t('Save a timer you like and it lives here, one tap away.')}</p>`}
    <button class="btn" id="fvSave">★ ${t('Save this timer')}</button>
    <button class="qt-link center" id="fvShare">${t('Share this timer')}</button>`, 'tall');
  ov.querySelectorAll('[data-fv]').forEach(b => b.addEventListener('click', () => {
    const f = favs[+b.dataset.fv]; if (!f) return;
    cfg = openCfg({ ...DEFAULTS, ...JSON.parse(JSON.stringify(f.cfg)), paceV: 2 }); favIdx = +b.dataset.fv; page = 'home';
    persist(); close(); draw(); toast(t('Loaded: {x}', { x: f.label }));
  }));
  ov.querySelector('#fvSave').addEventListener('click', () => { close(); openSave(); });
  ov.querySelector('#fvShare').addEventListener('click', () => { close(); shareTimer(); });
}
/* THE TOTAL, as a small version of the user's own timer ring with the
   time in the middle: what they are about to start, in the look they chose */
function badgeRing() {
  ringBaseCss();
  const tb = totalBadge();
  return `<div class="qt-badge2 ${tb.big.length > 5 ? 'long' : ''}" title="${t('Total time')}">${ringHTML('work', ringDesign(), '-badge').replace('>0:00<', `>${tb.big}<`)}</div>`;
}
/* the ladder presets, one tap away instead of a strip of chips */
function openPresets() {
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('Ladder presets')}</div>
    ${LD_PRESETS.map(p => `<button class="qt-opt" data-ldp="${p.id}"><b>${t(p.name)}</b><small>${t(presetHint(p))}</small></button>`).join('')}`);
  ov.querySelectorAll('[data-ldp]').forEach(b => b.addEventListener('click', () => { applyPreset(LD_PRESETS.find(p => p.id === b.dataset.ldp)); persist(); close(); draw(); }));
}
const presetHint = p => ({ up: 'Reps go 1, 2, 3 … 10', down: 'Reps go 10, 9, 8 … 1', pyr: 'Up to 10, then back down',
  valley: 'Down to 1, then back up', seesaw: 'One move climbs while the other drops', wave: '1, 10, 2, 9, 3, 8 …', '21159': 'The classic: 21, 15, 9' }[p.id] || '');

/* ---------------- share + save ----------------
   A timer travels as its settings in the link: base64 of the JSON, only
   the fields that matter. Anyone opening it lands on the same setup. */
const b64u = str => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = str => decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/'))));
function pack() {
  const keep = ['fmt', 'ready', ...(MAIN[cfg.fmt] || []), ...(MORE[cfg.fmt] || [])].map(k => (cfg.fmt === 'timer' && TIMER_KEYS[k]) || k);
  if (cfg.fmt === 'emom') keep.push('emomStyle');
  if (cfg.fmt === 'ladder') keep.push('ldShape');
  if (cfg.fmt === 'timer') keep.push('sets', 'setRest');
  if (cfg.fmt === 'vo2') keep.push('vo2');
  keep.push('wUnit');   // the weights' unit, so the link opens them right in the other person's unit
  const o = {}; keep.forEach(k => { if (cfg[k] != null) o[k] = cfg[k]; });
  const mv = MV().filter(m => String(m.name || '').trim()).map(m => ({ name: m.name, reps: m.reps || '', ...(m.exId ? { exId: m.exId } : {}), ...(cfg.fmt === 'ladder' || cfg.fmt === 'deathby' ? { ldStart: ldStart(m), ldStep: ldStep(m) } : {}), ...(Number(m.wt) > 0 ? { wt: Number(m.wt) } : {}) }));
  if (mv.length && fmtDef().moves) o.moves = mv;
  return b64u(JSON.stringify(o));
}
function unpack(code) {
  try { const o = JSON.parse(unb64u(code)); return o && typeof o === 'object' && o.fmt ? o : null; } catch (e) { return null; }
}
async function shareTimer() {
  const url = `${location.origin}${location.pathname}?quick&t=${pack()}`;
  const title = planName();
  try {
    if (navigator.share) { await navigator.share({ title: t('Timer: {x}', { x: title }), text: t('{x}. Tap to open it ready to go.', { x: title }), url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast(t('Link copied. Paste it anywhere.')); }
  catch (e) { prompt(t('Copy this link'), url); }
}
function toast(text) {
  document.getElementById('qtToast')?.remove();
  const t = document.createElement('div'); t.id = 'qtToast'; t.className = 'qt-toast'; t.textContent = text;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
const defaultLabel = () => { const m = namedMoves().map(x => x.name); return planName() + (m.length ? ` · ${m.slice(0, 2).join(', ')}${m.length > 2 ? '…' : ''}` : ''); };
/* name it, update it, save a copy, or delete it */
function openSave() {
  const cur = favIdx != null ? favs[favIdx] : null;
  const { ov, close } = sheet(`<div class="qt-sheet-h">${cur ? t('Saved timer') : t('Save this timer')}</div>
    <input class="qt-search" id="svName" value="${esc(cur ? cur.label : defaultLabel())}" placeholder="${t('Give it a name')}" autocomplete="off"/>
    ${cur ? `<button class="btn" id="svUpdate">${t('Save changes')}</button>
      <button class="btn secondary" id="svNew">${t('Save as a new timer')}</button>
      <button class="btn ghost" id="svDel">${t('Delete this timer')}</button>`
    : `<button class="btn" id="svNew">${t('Save')}</button>`}`);
  const name = () => (ov.querySelector('#svName').value.trim() || defaultLabel()).slice(0, 60);
  const snap = () => JSON.parse(JSON.stringify(cfg));
  ov.querySelector('#svUpdate')?.addEventListener('click', () => { favs[favIdx] = { label: name(), cfg: snap(), sub: summary() }; persist(); close(); draw(); toast(t('Saved')); });
  ov.querySelector('#svNew').addEventListener('click', () => { favs.unshift({ label: name(), cfg: snap(), sub: summary() }); favs = favs.slice(0, 20); favIdx = 0; persist(); close(); draw(); toast(t('Saved')); });
  ov.querySelector('#svDel')?.addEventListener('click', () => { favs.splice(favIdx, 1); favIdx = null; persist(); close(); draw(); });
  setTimeout(() => ov.querySelector('#svName').select(), 60);
}

/* ---------------- sheets ---------------- */
function sheet(inner, cls = '') {
  const ov = document.createElement('div'); ov.className = 'qt-sheet';
  ov.innerHTML = `<div class="qt-sheet-card ${cls}">${inner}</div>`;
  host.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('open'));
  const close = () => { ov.classList.remove('open'); setTimeout(() => ov.remove(), 180); };
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  attachSheet(ov, '.qt-sheet-card', close);   // swipe down or ✕ closes it too
  return { ov, close };
}
/* the type list */
/* THE TYPE LIST, in the person's order: simplest first out of the box,
   A to Z in one tap, or any order by holding and dragging a row. Reset
   brings the original back. Kept per device (fj.typeOrder). */
const TYPE_ORDER = 'fj.typeOrder';
function typeOrder() {
  let o = []; try { o = JSON.parse(localStorage.getItem(TYPE_ORDER) || '[]'); } catch (e) {}
  const ids = FORMATS.filter(f => !f.hidden).map(f => f.id);
  const out = o.filter(id => ids.includes(id));
  ids.forEach((id, i) => { if (out.includes(id)) return; const before = ids.slice(0, i).reverse().find(x => out.includes(x)); out.splice(before ? out.indexOf(before) + 1 : 0, 0, id); });   // a new mode lands where it sits in the list, not at the end
  return out;
}
const saveTypeOrder = o => { try { o ? localStorage.setItem(TYPE_ORDER, JSON.stringify(o)) : localStorage.removeItem(TYPE_ORDER); } catch (e) {} };
/* THE TYPE WHEEL: one type at a time in the middle, the others above and
   below, rolling under the finger like a picker wheel (scroll snap, the
   rows tilt and fade away from the middle). Tap the middle one or Choose.
   Edit order shows the list to drag; A to Z and Reset as before. */
const WH = 66;   // one row of the wheel
/* Each type's neon icon (images/modes/, Nico's approved set, transparent).
   modeIconSrc gives the glyph recoloured to the dashboard's two slots once
   it is ready, and the original PNG until then, so a render never waits.
   data-mode-icon lets mode-icons.js swap the src of one already on screen
   when the colours change under an open sheet. No srcset: the recoloured
   glyph is a single 256, which is sharper at 1x than the 128 was. */
const modeIcon = (id, cls = 'qt-micon') => `<img class="${cls}" data-mode-icon="${id}" src="${modeIconSrc(id)}" alt="" aria-hidden="true" draggable="false"/>`;
function openTypes() {
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('Type of timer')}</div>
    <div class="qt-wbox" data-noswipe><div class="qt-wband"></div><div class="qt-wheel" id="qtWheel"></div></div>
    <div class="qt-wdesc" id="qtWdesc"></div>
    <button class="btn lg" id="qtWgo">${t('Choose')}</button>
    <div class="qt-typelist" id="qtTypeList" hidden></div>
    <div class="qt-typefoot"><button class="qt-link" id="qtTypeEdit">${t('Edit order')}</button><button class="qt-link" id="qtTypeAZ">${t('A to Z')}</button><button class="qt-link" id="qtTypeReset">${t('Reset')}</button></div>`);
  const wheel = ov.querySelector('#qtWheel'), list = ov.querySelector('#qtTypeList'), desc = ov.querySelector('#qtWdesc');
  let order = typeOrder(), cur = Math.max(0, order.indexOf(cfg.fmt)), raf = 0;
  const fmtOf = i => FORMATS.find(f => f.id === order[i]);
  const choose = id => {
    if (cfg.fmt !== id) { cfg.fmt = id; if (cfg.fmt === 'tabata') Object.assign(cfg, TABATA, { tbN: null, tbTotal: null }); persist(); draw(); }
    close();   // the home shows it, with its own Start (no surprise start)
  };
  const paint = () => {
    raf = 0;
    const pos = wheel.scrollTop / WH, i = Math.max(0, Math.min(order.length - 1, Math.round(pos)));
    wheel.querySelectorAll('.qt-wi').forEach((el, k) => {
      const d = Math.max(-3, Math.min(3, k - pos)), a = Math.abs(d);
      el.style.transform = `perspective(500px) rotateX(${(-d * 20).toFixed(1)}deg) scale(${(1 - a * 0.1).toFixed(3)})`;
      el.style.opacity = Math.max(0.12, 1 - a * 0.32).toFixed(2);
      el.classList.toggle('mid', k === i);
    });
    if (i !== cur || !desc.textContent) {
      if (i !== cur) { try { navigator.vibrate?.(4); } catch (e) {} }
      cur = i; const f = fmtOf(i);
      desc.innerHTML = `<span>${t(f.sub)}</span><button class="qt-how" data-how="${f.id}" aria-label="${t('How {x} works', { x: t(f.name) })}">?</button>`;
      desc.querySelector('[data-how]').addEventListener('click', () => openHow(f.id));
    }
  };
  const renderWheel = () => {
    order = typeOrder();
    wheel.innerHTML = `<div class="qt-wpad"></div>${order.map((id, k) => { const f = FORMATS.find(x => x.id === id); return `<button class="qt-wi ${f.id === cfg.fmt ? 'now' : ''}" data-wi="${k}">${modeIcon(f.id)}<span>${t(f.name)}</span></button>`; }).join('')}<div class="qt-wpad"></div>`;
    wheel.querySelectorAll('[data-wi]').forEach(b => b.addEventListener('click', () => {
      const k = +b.dataset.wi;
      if (k === cur) return choose(order[k]);
      wheel.scrollTo({ top: k * WH, behavior: 'smooth' });
    }));
    desc.textContent = '';
    requestAnimationFrame(() => { wheel.scrollTop = cur * WH; paint(); });
  };
  wheel.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  ov.querySelector('#qtWgo').addEventListener('click', () => choose(order[Math.max(0, Math.min(order.length - 1, Math.round(wheel.scrollTop / WH)))]));   // where the wheel IS, not the last painted frame
  /* the list, to drag into a new order */
  const renderList = () => {
    list.innerHTML = typeOrder().map(id => FORMATS.find(f => f.id === id)).map(f => `<div class="qt-optrow" data-tid="${f.id}">${modeIcon(f.id, 'qt-micon sm')}<button class="qt-opt" data-pick="${f.id}"><b>${t(f.name)}</b><small>${t(f.sub)}</small></button><span class="qt-grip" aria-hidden="true">≡</span></div>`).join('');
  };
  makeSortable(list, '.qt-optrow', (from, to) => { const o = typeOrder(); o.splice(to, 0, o.splice(from, 1)[0]); saveTypeOrder(o); renderList(); renderWheel(); });
  const editBtn = ov.querySelector('#qtTypeEdit');
  editBtn.addEventListener('click', () => {
    const editing = list.hidden; list.hidden = !editing;
    ov.querySelector('.qt-wbox').hidden = editing; desc.hidden = editing; ov.querySelector('#qtWgo').hidden = editing;
    editBtn.textContent = editing ? t('Done') : t('Edit order');
    if (editing) renderList(); else renderWheel();
  });
  ov.querySelector('#qtTypeAZ').addEventListener('click', () => { saveTypeOrder([...FORMATS].sort((x, y) => t(x.name).localeCompare(t(y.name))).map(f => f.id)); cur = typeOrder().indexOf(order[cur]); renderList(); renderWheel(); });
  ov.querySelector('#qtTypeReset').addEventListener('click', () => { saveTypeOrder(null); cur = typeOrder().indexOf(order[cur]); renderList(); renderWheel(); });
  renderWheel();
}
/* types with nothing to set open straight into the clock */
const NO_SETUP = new Set(['stopwatch']);
/* how the chosen type works */
function openHow(id) {
  const def = FORMATS.find(f => f.id === id) || fmtDef();
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('How {x} works', { x: t(def.name) })}</div>
    <div class="qt-howbody"><p class="lead">${t(def.how[0])}</p>${def.how.slice(1).map(p => `<p>${t(p)}</p>`).join('')}</div>
    <button class="btn" id="qtHowOk">${t('Got it')}</button>`);
  ov.querySelector('#qtHowOk').addEventListener('click', close);
}
/* minutes and seconds, for any time field */
function openTime(k) {
  let v = val(k);
  const [label, , , lo, hi] = FIELDS[k];
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t(label)}</div>
    <div class="qt-tp">
      <div><button data-tp="m" data-d="1">+</button><b id="tpM"></b><small>min</small><button data-tp="m" data-d="-1">−</button></div>
      <span class="qt-tpc">:</span>
      <div><button data-tp="s" data-d="5">+</button><b id="tpS"></b><small>${t('sec')}</small><button data-tp="s" data-d="-5">−</button></div>
    </div>
    <button class="btn" id="tpOk">${t('Done')}</button>`);
  const show = () => { ov.querySelector('#tpM').textContent = Math.floor(v / 60); ov.querySelector('#tpS').textContent = String(v % 60).padStart(2, '0'); };
  ov.querySelectorAll('[data-tp]').forEach(b => b.addEventListener('click', () => {
    const d = Number(b.dataset.d);
    if (b.dataset.tp === 'm') v += d * 60;
    else { const s = (v % 60 + d + 60) % 60; v = Math.floor(v / 60) * 60 + s; }
    v = Math.min(hi, Math.max(lo, v)); show();
  }));
  ov.querySelector('#tpOk').addEventListener('click', () => { setVal(k, v); persist(); close(); draw(); });
  show();
}
/* EVERY NUMBER, THE SAME PICKER (Nico, 20 Oct 2026: "the Every bar is much
   cleaner, I want all of them like this"). A tap on any number opens the
   time picker's look: the big number between + and −, a few common values
   one tap away, Done. The big number can still be typed into. */
const NUM_CHIPS = { mins: [5, 10, 12, 15, 20, 30], cap: [5, 10, 12, 15, 20, 30], rounds: [3, 5, 8, 10, 12], ftRounds: [1, 3, 5, 10],
  sNum: [3, 4, 5, 6, 8, 10], sets: [1, 2, 3, 4], nEx: [1, 2, 3, 4, 5], gReps: [100, 200, 300, 500, 1000], gMins: [10, 15, 20, 30, 45, 60],
  ldRungs: [5, 8, 10, 12, 15], dbMax: [10, 15, 20, 30], pace: [20, 25], ftCap: [0, 10, 15, 20, 30], ldCap: [0, 10, 15, 20, 30], ptCap: [0, 3, 5, 10] };
/* `get()` says what to show (it is asked again after a Reps / Seconds or
   lb / kg switch); `onSet` keeps the number on Done or a quick value */
function numSheet(get, onSet) {
  let o = get(), v = o.v;
  const { ov, close } = sheet('<div class="qt-npw"></div>');
  const box = ov.querySelector('.qt-npw');
  const lim = x => { const n = Number(x) || 0; return Math.min(o.hi, Math.max(o.lo, o.dec ? Math.round(n * 10) / 10 : Math.round(n))); };
  const finish = () => { onSet(v); persist(); close(); draw(); };
  const render = () => {
    box.innerHTML = `<div class="qt-sheet-h">${esc(o.label)}</div>
      ${o.seg ? `<div class="qt-npseg">${o.seg.opts.map(([id, l]) => `<button class="${id === o.seg.cur ? 'on' : ''}" data-ns="${id}">${t(l)}</button>`).join('')}</div>` : ''}
      <div class="qt-tp"><div><button data-np="1" aria-label="${t('More')}">+</button>
        <input class="qt-npv" id="npV" type="number" inputmode="${o.dec ? 'decimal' : 'numeric'}" onfocus="this.select()"/><small>${o.unit ? t(o.unit) : '&nbsp;'}</small>
        <button data-np="-1" aria-label="${t('Less')}">−</button></div></div>
      ${o.chips?.length ? `<div class="qt-npc">${o.chips.map(c => `<button data-nc="${c}">${!c && o.none ? t('none') : num(c, 1)}</button>`).join('')}</div>` : ''}
      <button class="btn" id="npOk">${t('Done')}</button>
      ${o.foot ? `<button class="qt-npfoot" id="npFoot">${t(o.foot.label)}</button>` : ''}`;
    const inp = box.querySelector('#npV');
    const show = () => { inp.value = !v && o.none ? '' : v; inp.placeholder = o.none ? t('none') : '–'; box.querySelectorAll('[data-nc]').forEach(b => b.classList.toggle('on', +b.dataset.nc === v)); };
    box.querySelectorAll('[data-np]').forEach(b => b.addEventListener('click', () => { v = lim(o.next(v, +b.dataset.np)); show(); }));
    box.querySelectorAll('[data-nc]').forEach(b => b.addEventListener('click', () => { v = lim(+b.dataset.nc); finish(); }));
    box.querySelectorAll('[data-ns]').forEach(b => b.addEventListener('click', () => { const r = o.seg.onPick(b.dataset.ns, v); o = get(); v = lim(r ?? v); render(); }));
    box.querySelector('#npFoot')?.addEventListener('click', () => { o.foot.run(); persist(); close(); draw(); });
    inp.addEventListener('input', () => { v = lim(inp.value); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    box.querySelector('#npOk').addEventListener('click', finish);
    show();
  };
  render();
}
function openNum(k) {
  const [label, unit, step, lo, hi] = FIELDS[k];
  numSheet(() => ({ label: t(LABEL[k] || label), v: val(k) || 0, lo, hi, unit: unit === 'min' ? 'min' : '',
    none: ['ftCap', 'ptCap', 'ldCap'].includes(k), chips: NUM_CHIPS[k] || [],
    next: (v, d) => k === 'gReps' ? (v ? repStep(v, d) : d > 0 ? 100 : 0) : v + d * step }),
    v => setVal(k, clamp(v, k)));
}
const removeMove = i => { MV().splice(i, 1); if (!MV().length) MV().push(newMove()); };
/* a move's number: reps or seconds (switched here, per move), and Remove */
function openReps(i) {
  const m = MV()[i]; if (!m) return;
  const goal = cfg.fmt === 'goal';
  numSheet(() => { const hold = isHold(m);
    return { label: mvName(m) || t('Reps'), v: Number(m.reps) || 0, lo: 0, hi: goal ? 5000 : 999, unit: hold ? 'sec' : goal ? 'total' : 'reps',
      chips: hold ? [20, 30, 45, 60, 90] : goal ? [50, 100, 200, 300, 500] : [5, 8, 10, 12, 15, 20],
      seg: { opts: [['reps', 'Reps'], ['sec', 'Seconds']], cur: hold ? 'sec' : 'reps',
        onPick: (u, v) => { const was = isHold(m); m.unit = u; return u === 'sec' && !was && v < 15 ? 30 : u === 'reps' && was && !goal && v >= 30 ? 10 : v; } },
      foot: MV().length > 1 || m.name ? { label: 'Remove this exercise', run: () => removeMove(i) } : null,
      next: (v, d) => { const p = v + (d < 0 ? -1 : 0), k = hold ? 5 : goal ? (p >= 100 ? 25 : p >= 30 ? 10 : 5) : 1; return d > 0 ? Math.floor(v / k) * k + k : Math.ceil(v / k) * k - k; } }; },
    v => { m.reps = v || ''; });
}
/* every weight set in the timer (all types, and the saved timers), from one unit to the other */
function convertAll(from, to) {
  const conv = c => Object.values(c?.movesBy || {}).forEach(list => (list || []).forEach(m => { if (Number(m.wt) > 0) m.wt = convertWeight(Number(m.wt), from, to); }));
  conv(cfg); favs.forEach(f => { if ((f.cfg?.wUnit || from) !== to) { conv(f.cfg); if (f.cfg) f.cfg.wUnit = to; } });
  cfg.wUnit = to;
}
function openWeight(i) {
  const m = MV()[i]; if (!m) return;
  numSheet(() => ({ label: `${mvName(m)} · ${t('weight')}`, v: Number(m.wt) || 0, lo: 0, hi: 1000, dec: true, unit: wUnit(),
    chips: wUnit() === 'kg' ? [5, 8, 12, 16, 20, 24] : [10, 15, 25, 35, 45, 53],
    foot: Number(m.wt) > 0 ? { label: 'No weight', run: () => { m.wt = ''; } } : null,
    next: (v, d) => { const k = wStep(); return d > 0 ? Math.floor(v / k + 1e-9) * k + k : Math.max(0, Math.ceil(v / k - 1e-9) * k - k); } }),
    v => { m.wt = v || ''; });
}
/* ---------------- search ----------------
   Every word a person might use for a move: its name and aliases, the
   muscles it trains (main and secondary), the body part those belong to
   ("abs" and "core", "quads" and "legs"), the movement (push, pull,
   hinge), the equipment, the level. Muscles come from the shared catalog
   (spine/catalog.json); the app's own library is the fallback offline. */
const WORDS = {
  /* muscles → everything a person calls them */
  quad: 'quads quadriceps thighs legs leg lower body knees', glute: 'glutes butt bum booty hips legs lower body posterior chain',
  hamstring: 'hamstrings hams legs lower body posterior chain', calf: 'calves calf legs lower body ankles',
  tibialis: 'shins shin tibialis legs ankles', adductor: 'adductors groin inner thigh legs',
  chest: 'chest pecs pec upper body push', triceps: 'triceps tricep arms arm upper body', biceps: 'biceps bicep arms arm upper body',
  forearm: 'forearms forearm grip arms', grip: 'grip forearms hands hang', 'front-delt': 'shoulders shoulder front delts upper body',
  'side-delt': 'shoulders shoulder side delts', 'rear-delt': 'shoulders rear delts upper back back', serratus: 'serratus shoulder blades ribs',
  abs: 'abs abdominals core six pack stomach belly midsection', obliques: 'obliques core abs sides waist twist',
  'hip-flexor': 'hip flexors hips core', lat: 'lats back upper body wings', 'mid-back': 'back upper back rhomboids posture',
  'lower-back': 'lower back back spine erectors posterior chain', traps: 'traps trapezius upper back neck back',
  /* movement patterns */
  push: 'push upper body', press: 'press push shoulders overhead', pull: 'pull back upper body', core: 'core abs midsection',
  hinge: 'hinge deadlift posterior chain legs', squat: 'squat legs', lunge: 'lunge single leg legs', jump: 'jump jumping plyo plyometric explosive power',
  'h-push': 'horizontal push chest', 'v-push': 'vertical push overhead shoulders', 'h-pull': 'row rows horizontal pull back',
  'v-pull': 'pull up pull-up chin vertical pull back', 'straight-arm-push': 'planche straight arm', 'straight-arm-pull': 'front lever straight arm',
  'anti-extension': 'core abs plank', 'anti-rotation': 'core obliques', 'anti-lateral-flexion': 'core obliques side', flexion: 'crunch core abs',
  rotation: 'rotation twist obliques core', extension: 'back extension lower back', compression: 'compression l-sit core hip flexors',
  locomotion: 'crawl crawling animal flow', carry: 'carry walk grip', conditioning: 'cardio conditioning hiit sweat metcon engine burn',
  mobility: 'mobility stretch stretching flexibility warm up warmup', skill: 'skill calisthenics gymnastics', full: 'full body total body',
  /* equipment */
  bw: 'bodyweight body weight no equipment home', bb: 'barbell bar', db: 'dumbbell dumbbells', kb: 'kettlebell kettlebells',
  band: 'band bands resistance band', rings: 'rings gymnastic rings', pullupbar: 'pull up bar bar', parallettes: 'parallettes',
  dipbars: 'dip bars dip station', bench: 'bench', vest: 'weighted vest vest', machine: 'machine gym', cable: 'cable gym',
  slantboard: 'slant board', sliders: 'sliders', abwheel: 'ab wheel ab roller', mat: 'mat', rack: 'rack squat rack',
  /* level + shape */
  beg: 'beginner beginners easy easier novice starter start basic basics simple newbie new entry level regression level 1',
  int: 'intermediate medium moderate middle normal level 2',
  adv: 'advanced hard harder difficult tough expert elite pro challenging progression level 3', hold: 'hold isometric static', unilateral: 'single leg single arm one side unilateral',
};
const CHIPS = ['Easy', 'Medium', 'Hard', 'Core', 'Abs', 'Legs', 'Glutes', 'Push', 'Pull', 'Arms', 'Back', 'Shoulders', 'Full body', 'Cardio', 'No equipment'];
/* a move's level: the library's, else the catalog's; mobility and joint
   prep with none count as easy */
const LEVEL_NAME = { beg: 'beginner', int: 'intermediate', adv: 'advanced' };
function levelOf(e, c) { return e.level || c.level || (e.pattern === 'mobility' || c.role === 'joint-prep' ? 'beg' : null); }
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_/’']/g, ' ').replace(/\s+/g, ' ').trim();   // accents off: "developpe" finds Développé
let catalog = null, lib = null;
async function loadCatalog() {
  if (catalog) return;
  try { const r = await fetch('spine/catalog.json'); if (r.ok) catalog = (await r.json()).movements || {}; } catch (e) {}
  catalog = catalog || {}; lib = null;
}
/* Each move gets 3 word sets: its name, what it MAINLY trains (target
   muscles, pattern, equipment, aliases) and what it also touches (secondary
   muscles). Whole words only, so "lats" never matches "bilateral". */
const wordsOf = str => new Set(norm(str).split(' ').filter(Boolean));
let libLang = null;
function LIB() {
  if (lib && libLang === lang()) return lib;
  libLang = lang();
  const add = (set, v) => [].concat(v || []).forEach(x => { if (!x || typeof x !== 'string') return; set.push(x); if (WORDS[x]) set.push(WORDS[x]); });
  lib = Object.entries(EXERCISES).filter(([, e]) => e.name).map(([id, e]) => {
    const c = (catalog && catalog[id]) || {};
    const main = [], also = [];
    const lvl = levelOf(e, c);
    [e.pattern, c.patterns, e.family, e.families, e.region, e.equipment, c.muscles, c.modality, lvl].forEach(v => add(main, v));
    if (e.measure === 'hold') add(main, 'hold');
    if (e.laterality === 'unilateral') add(main, 'unilateral');
    Object.values(c.aliases || {}).forEach(v => add(main, v));
    add(also, c.musclesAlso);
    const muscles = (c.muscles || []).map(m => t(m.replace(/-/g, ' ')));
    const shown = exName(id, e.name);                 // the French name in French, searchable in both
    return { id, name: shown, n: norm(shown), lvl, mus: c.muscles || [], pat: [e.pattern, ...(c.patterns || [])].filter(Boolean), eq: e.equipment || [], gym: !!e.gymOnly, wn: wordsOf(`${e.name} ${shown} ${id}`), wm: wordsOf(main.join(' ')), wa: wordsOf(also.join(' ')),
      tag: [muscles.join(', ') || t(e.pattern || ''), t(LEVEL_NAME[lvl] || ''), e.gymOnly ? t('gym') : ''].filter(Boolean).join(' · ') };
  }).sort((a, b) => a.name.localeCompare(b.name));
  return lib;
}
/* a query word matches a word exactly, as its singular, or as the start of
   a longer word once 4 letters are typed ("dumb" finds dumbbell) */
function wordHit(set, w) {
  if (set.has(w)) return true;
  if (w.length > 3 && w.endsWith('s') && set.has(w.slice(0, -1))) return true;
  if (w.length >= 4) for (const x of set) if (x.startsWith(w)) return true;
  return false;
}
/* every word must match somewhere; name beats main muscle beats secondary */
/* "easy", "novice", "hard"… are a filter on the move's LEVEL, never a
   name match ("advanced pull" must not open on an intermediate move that
   has "Advanced" in its name) */
const LEVEL_WORD = {};
for (const lv of ['beg', 'int', 'adv']) for (const w of WORDS[lv].split(' ')) if (!/^(level|1|2|3|start|new|basic|entry|normal|middle|pro)$/.test(w)) LEVEL_WORD[w] = lv;
function search(q) {
  let words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return LIB();
  const levels = new Set(words.filter(w => LEVEL_WORD[w]).map(w => LEVEL_WORD[w]));
  words = words.filter(w => !LEVEL_WORD[w]);
  const pool = levels.size ? LIB().filter(e => levels.has(e.lvl)) : LIB();
  if (!words.length) return pool;
  const out = [];
  for (const e of pool) {
    let score = 0, ok = true;
    for (const w of words) {
      const s = wordHit(e.wn, w) ? 5 : wordHit(e.wm, w) ? 3 : wordHit(e.wa, w) ? 1 : 0;
      if (!s) { ok = false; break; }
      score += s;
    }
    if (ok) out.push({ e, score: score + (e.n.startsWith(words[0]) ? 2 : 0) });
  }
  return out.sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name)).map(x => x.e);
}
/* FILTERS YOU TAP, not words you type. A body part is the move's MAIN
   muscles (or its pattern); level and equipment are exact. They combine
   with each other and with the search box. */
const PARTS = [
  ['all', 'All'], ['chest', 'Chest'], ['back', 'Back'], ['shoulders', 'Shoulders'], ['arms', 'Arms'],
  ['core', 'Core'], ['legs', 'Legs'], ['glutes', 'Glutes'], ['full', 'Full body'],
];
const PART_TEST = {
  chest: e => e.mus.includes('chest'),
  back: e => e.mus.some(m => ['lat', 'mid-back', 'lower-back', 'traps'].includes(m)) || e.pat.includes('pull'),
  shoulders: e => e.mus.some(m => ['front-delt', 'side-delt', 'rear-delt'].includes(m)),
  arms: e => e.mus.some(m => ['biceps', 'triceps', 'forearm', 'grip'].includes(m)),
  core: e => e.mus.some(m => ['abs', 'obliques', 'hip-flexor'].includes(m)) || e.pat.includes('core'),
  legs: e => e.mus.some(m => ['quad', 'hamstring', 'calf', 'tibialis', 'adductor', 'glute'].includes(m)) || e.pat.some(p => ['quad', 'hinge', 'hamstring', 'calf', 'squat', 'lunge'].includes(p)),
  glutes: e => e.mus.includes('glute') || e.pat.includes('glute'),
  full: e => e.pat.some(p => ['full', 'conditioning', 'locomotion'].includes(p)) || e.mus.length >= 4,
};
const LEVELS = [['', 'Any level'], ['beg', 'Easy'], ['int', 'Medium'], ['adv', 'Hard']];
const EQUIP = [
  ['', 'Any kit'], ['none', 'No equipment'], ['db', 'Dumbbell'], ['kb', 'Kettlebell'], ['band', 'Band'],
  ['pullupbar', 'Pull-up bar'], ['bb', 'Barbell'], ['rings', 'Rings'], ['gym', 'Gym machine'],
];
const EQUIP_TEST = {
  none: e => e.eq.every(x => ['bw', 'mat'].includes(x)),
  gym: e => e.gym || e.eq.some(x => ['machine', 'cable'].includes(x)),
};
let moveFilter = { part: 'all', lvl: '', eq: '' };
function passes(e) {
  const f = moveFilter;
  if (f.part !== 'all' && !PART_TEST[f.part]?.(e)) return false;
  if (f.lvl && e.lvl !== f.lvl) return false;
  if (f.eq && !(EQUIP_TEST[f.eq] ? EQUIP_TEST[f.eq](e) : e.eq.includes(f.eq))) return false;
  return true;
}
/* THE MOVE LIST'S TOP, before anything is typed: your favourites (★ on any
   row), what you picked lately, moves like those, then the fundamentals
   everyone knows. Everything else sits under "All moves". Kept per device. */
const FUNDAMENTALS = ['pushup', 'pullup', 'bodyweight_squat', 'burpee', 'forearm_plank', 'dip', 'chin_up', 'mountain_climber',
  'jump_squat', 'glute_bridge', 'sit_up', 'ring_row', 'hollow_hold', 'dead_hang', 'wall_sit', 'kb_swing', 'goblet_squat',
  'deadlift', 'back_squat', 'bench_press', 'overhead_press', 'bent_over_row', 'farmers_carry'];
const lsList = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.filter(id => EXERCISES[id]) : []; } catch (e) { return []; } };
const lsSave = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const favMoves = () => lsList('fj.favMoves');
const recentMoves = () => lsList('fj.recentMoves');
function rememberPick(id) { if (id && EXERCISES[id]) lsSave('fj.recentMoves', [id, ...recentMoves().filter(x => x !== id)].slice(0, 8)); }
function toggleFav(id) { const f = favMoves(); lsSave('fj.favMoves', f.includes(id) ? f.filter(x => x !== id) : [id, ...f]); }
/* like what you picked lately: same movement pattern or main muscles */
function suggestedMoves(skip) {
  const rec = recentMoves().map(id => LIB().find(e => e.id === id)).filter(Boolean);
  if (!rec.length) return [];
  const pats = new Set(rec.flatMap(e => e.pat)), mus = new Set(rec.flatMap(e => e.mus));
  return LIB().filter(e => !skip.has(e.id))
    .map(e => ({ e, sc: e.pat.filter(x => pats.has(x)).length * 2 + e.mus.filter(x => mus.has(x)).length }))
    .filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc || a.e.name.localeCompare(b.e.name)).slice(0, 6).map(x => x.e);
}
/* SEE THE MOVE before picking it: the clip (or a YouTube search when there
   is none yet), the picture, the one cue, and "Use this move" */
function openMoveDemo(id, onUse) {
  const ex = EXERCISES[id] || {}, name = exName(id, ex.name), url = videoEmbed(id), img = exerciseImage(id);
  const cue = VOICE_CUES[id] ? t(VOICE_CUES[id]) : '';
  const { ov, close } = sheet(`<div class="qt-sheet-h">${esc(name)}</div>
    ${url ? `<div class="qt-vid"><iframe src="${url}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
      : img ? `<img class="qt-demoimg" src="${img}" alt=""/>` : ''}
    ${cue ? `<p class="qt-democue">${esc(cue)}</p>` : ''}
    ${url ? '' : `<a class="btn secondary qt-yt" href="${videoSearch(ex.name || name)}" target="_blank" rel="noopener">▶ ${t('Watch on YouTube')}</a>`}
    ${onUse ? `<button class="btn" id="mdUse">${t('Use this move')}</button>
    <button class="qt-link center" id="mdBack">${t('Back to the list')}</button>` : `<button class="btn" id="mdBack">${t('Close')}</button>`}`, 'tall');
  ov.classList.add('qt-sheet-top');
  ov.querySelector('#mdUse')?.addEventListener('click', () => { close(); onUse?.(); });
  ov.querySelector('#mdBack').addEventListener('click', close);
}
async function openMovePicker(i) {
  const { ov, close } = sheet(`<div class="qt-sheet-h">${t('Pick a move')}</div>
    ${MV()[i]?.name ? `<button class="qt-link center qt-mvdel" id="mvDel">${t('Remove this exercise')}</button>` : ''}
    <input class="qt-search" id="mvQ" placeholder="${MV()[i]?.name ? t('{x} · search to change', { x: esc(mvName(MV()[i])) }) : t('Search by name, or tap the filters')}" autocomplete="off" value=""/>
    <div class="qt-filters" id="mvF"></div>
    <div class="qt-results" id="mvR"></div>`, 'tall');
  const q = ov.querySelector('#mvQ'), out = ov.querySelector('#mvR');
  ov.querySelector('#mvDel')?.addEventListener('click', () => { removeMove(i); persist(); close(); draw(); });
  const pick = m => { rememberPick(m.exId); MV()[i] = { ...MV()[i], ...m }; persist(); close(); draw(); };
  const chipRow = (opts, key) => `<div class="qt-frow">${opts.map(([v, l]) => `<button class="${moveFilter[key] === v ? 'on' : ''}" data-f="${key}" data-v="${v}">${t(l)}</button>`).join('')}</div>`;
  const filters = () => {
    ov.querySelector('#mvF').innerHTML = chipRow(PARTS, 'part') + chipRow(LEVELS, 'lvl') + chipRow(EQUIP, 'eq');
    ov.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { moveFilter[b.dataset.f] = b.dataset.v; filters(); list(); }));
  };
  const list = () => {
    const qs = norm(q.value);
    const all = search(qs).filter(passes);
    const filtered = moveFilter.part !== 'all' || moveFilter.lvl || moveFilter.eq;
    const exact = qs && LIB().some(e => e.n === qs);
    const favs = new Set(favMoves());
    const row = e => { const img = exerciseImage(e.id);
      return `<button class="qt-res pic" data-ex="${e.id}"><span class="qt-th">${img ? `<img src="${img}" alt="" loading="lazy" decoding="async"/>` : esc(e.name[0])}</span><span class="qt-rt"><b>${esc(e.name)}</b><small>${esc(e.tag)}</small></span><span class="qt-play ${videoEmbed(e.id) ? 'has' : ''}" data-demo="${e.id}" role="button" aria-label="${t('Watch it')}">▶</span><span class="qt-star ${favs.has(e.id) ? 'on' : ''}" data-fav="${e.id}" role="button" aria-label="${t('Favorite')}">${favs.has(e.id) ? '★' : '☆'}</span></button>`; };
    const head = (title, n) => `<div class="qt-count qt-grp">${title}${n != null ? ` <span>${n}</span>` : ''}</div>`;
    let html = '';
    if (qs) {
      html = (!exact ? `<button class="qt-res own" data-own="1"><b>${t('Use "{x}"', { x: esc(q.value.trim()) })}</b><small>${t('your own move, not from the library')}</small></button>` : '')
        + head(t2(all.length, '{n} move', '{n} moves')) + all.slice(0, 120).map(row).join('');
    } else {
      /* nothing typed: the groups first, then the rest, each move once */
      const byId = new Map(all.map(e => [e.id, e])), shown = new Set();
      const grp = ids => ids.map(id => byId.get(id)).filter(e => e && !shown.has(e.id) && shown.add(e.id));
      const fav = grp([...favs]), rec = grp(recentMoves()), sug = grp(suggestedMoves(new Set([...favs, ...recentMoves()])).map(e => e.id)), fun = grp(FUNDAMENTALS);
      const rest = all.filter(e => !shown.has(e.id));
      html = (fav.length ? head('★ ' + t('Favorites')) + fav.map(row).join('') : '')
        + (rec.length ? head(t('Recent')) + rec.map(row).join('') : '')
        + (sug.length ? head(t('Suggested for you')) + sug.map(row).join('') : '')
        + (fun.length ? head(t('Fundamentals')) + fun.map(row).join('') : '')
        + head(filtered ? t('More moves') : t('All moves'), rest.length) + rest.map(row).join('');
    }
    out.innerHTML = html;
    out.querySelectorAll('[data-demo]').forEach(pl => pl.addEventListener('click', e => { e.stopPropagation(); openMoveDemo(pl.dataset.demo, () => pick({ exId: pl.dataset.demo, name: EXERCISES[pl.dataset.demo].name })); }));
    out.querySelectorAll('[data-fav]').forEach(st => st.addEventListener('click', e => { e.stopPropagation(); toggleFav(st.dataset.fav); const top = out.scrollTop; list(); out.scrollTop = top; }));
    out.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => pick({ exId: b.dataset.ex, name: EXERCISES[b.dataset.ex].name })));
    out.querySelector('[data-own]')?.addEventListener('click', () => pick({ exId: null, name: q.value.trim() }));
  };
  q.addEventListener('input', list);
  filters();
  loadCatalog().then(() => { lib = null; list(); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const first = out.querySelector('.qt-res'); first?.click(); } });
  list();
  setTimeout(() => { q.focus(); q.select(); }, 60);
}

/* the controls of what was just drawn (the home's body, or step 2);
   the home's top bar and carousel are wired once, in draw() */
function wire(scope = host) {
  const host_ = host; { const host = scope;
  const $ = s => host.querySelector(s);
  $('#qtLast')?.addEventListener('click', openHistory);
  $('#qtStep2')?.addEventListener('click', () => { page = 'step2'; draw(); scrollTo(0, 0); });
  $('#qtNext')?.addEventListener('click', () => { page = 'step2'; draw(); scrollTo(0, 0); });
  $('#qtHome')?.addEventListener('click', () => { page = 'home'; draw(); scrollTo(0, 0); });
  $('#qtS2Prefs')?.addEventListener('click', () => openPrefs(document.body));   // the same settings as the home's gear, from every mode's step 2
  $('#qtModeFavs')?.addEventListener('click', openModeFavs);
  $('#qtTries')?.addEventListener('click', openTries);
  $('#qtMyTest')?.addEventListener('click', openMakeTest);
  $('#qtMkSave')?.addEventListener('click', saveAsTest);
  $('#qtMkX')?.addEventListener('click', () => { delete cfg.makeTest; persist(); draw(); });
  host.querySelectorAll('[data-qp]').forEach(b => b.addEventListener('click', () => { const p = PICKS[cfg.fmt]?.find(x => x.id === b.dataset.qp); if (p) applyPick(p); }));
  host.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { bump(b.dataset.q, Number(b.dataset.d)); persist(); draw(); }));
  host.querySelectorAll('[data-qt]').forEach(b => b.addEventListener('click', () => openTime(b.dataset.qt)));
  host.querySelectorAll('[data-qn]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); openNum(b.dataset.qn); }));
  host.querySelectorAll('[data-qr]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); openReps(+b.dataset.qr); }));
  host.querySelectorAll('[data-qf]').forEach(inp => {
    inp.addEventListener('change', () => { setVal(inp.dataset.qf, clamp(inp.value, inp.dataset.qf)); persist(); draw(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
  });
  host.querySelectorAll('[data-pace]').forEach(b => b.addEventListener('click', () => { cfg.pace = +b.dataset.pace; persist(); draw(); }));
  host.querySelectorAll('[data-ldshape]').forEach(b => b.addEventListener('click', () => { cfg.ldShape = b.dataset.ldshape; persist(); draw(); }));
  $('#qtPresets')?.addEventListener('click', openPresets);
  host.querySelectorAll('[data-vo2]').forEach(b => b.addEventListener('click', () => { if (cfg.vo2 === b.dataset.vo2) return; cfg.vo2 = b.dataset.vo2; persist(); draw(); }));
  wireVo2(host);
  host.querySelectorAll('[data-mr]').forEach(b => b.addEventListener('click', () => {
    const m = MV()[+b.dataset.mr], v = Number(m.reps) || 0, k = isHold(m) ? 5 : cfg.fmt === 'goal' ? (v >= 100 ? 25 : v >= 30 ? 10 : 5) : 1;
    /* seconds move 5 at a time, landing on a multiple of 5 (12 → 15, not 17) */
    const nv = Number(b.dataset.d) > 0 ? Math.floor(v / k) * k + k : Math.ceil(v / k) * k - k;
    m.reps = Math.max(0, Math.min(cfg.fmt === 'goal' ? 5000 : 999, nv)) || ''; persist(); draw();
  }));
  host.querySelectorAll('[data-mp]').forEach(b => b.addEventListener('click', () => {
    const m = MV()[+b.dataset.mp]; m.pumps = Math.max(0, Math.min(20, (Number(m.pumps) || 0) + Number(b.dataset.d))); persist(); draw();
  }));
  host.querySelectorAll('[data-ldmode]').forEach(b => b.addEventListener('click', () => { MV()[+b.dataset.ldmode].ldMode = b.dataset.v; persist(); draw(); }));
  host.querySelectorAll('[data-test]').forEach(b => b.addEventListener('click', () => { cfg.testId = b.dataset.test; persist(); draw(); }));
  wireTests(host);
  host.querySelectorAll('[data-goalas]').forEach(b => b.addEventListener('click', () => { cfg.goalAs = b.dataset.goalas; persist(); draw(); }));
  host.querySelectorAll('[data-igrest]').forEach(b => b.addEventListener('click', () => { cfg.igRest = b.dataset.igrest; persist(); draw(); }));
  $('#qtGoalOpen')?.addEventListener('click', () => {
    const g = goalBuilt(); if (!g) return;
    Object.assign(cfg, g.cfg); cfg.movesBy[g.cfg.fmt] = g.moves.map(m => ({ ...m })); favIdx = null; moreOpen = true;
    persist(); draw(); toast(t('Loaded: {x}', { x: planName() }));
  });
  host.querySelectorAll('[data-lm]').forEach(b => b.addEventListener('click', () => {
    const m = MV()[+b.dataset.lm], f = b.dataset.lf, d = +b.dataset.d;
    const k = isHold(m) ? 5 : 1;
    if (f === 'ldStart') m.ldStart = Math.min(500, Math.max(1, ldStart(m) + d * k));
    else m.ldStep = Math.min(50 * k, Math.max(cfg.fmt === 'deathby' ? 0 : -50 * k, ldStep(m) + d * k));
    persist(); draw();
  }));
  host.querySelectorAll('[data-style]').forEach(b => b.addEventListener('click', () => { cfg.emomStyle = b.dataset.style; persist(); draw(); }));
  host.querySelectorAll('[data-pick-move]').forEach(b => b.addEventListener('click', () => openMovePicker(+b.dataset.pickMove)));
  /* typing reps must not redraw (the keyboard would drop); the total line
     does not depend on reps, so nothing on screen goes stale */
  host.querySelectorAll('[data-mv]').forEach(inp => {
    inp.addEventListener('input', () => { MV()[+inp.dataset.mv][inp.dataset.k] = inp.value; persist(); });
    inp.addEventListener('change', () => draw());   // done typing: the plan, the totals and Start catch up
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
  });
  host.querySelectorAll('[data-wt]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); openWeight(+b.dataset.wt); }));
  host.querySelectorAll('[data-mdemo]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const m = MV()[+b.dataset.mdemo];
    if (m?.exId) openMoveDemo(m.exId); else openMovePicker(+b.dataset.mdemo); }));
  /* an exercise name (home and step 2): the full name, smaller if it needs it */
  host.querySelectorAll('.qt-hexn b, .qt-mcn b').forEach(el => { let f = 14; el.style.fontSize = '';
    while ((el.scrollHeight > 2.3 * 1.15 * f || el.scrollWidth > el.clientWidth + 1) && f > 10) { f -= 1; el.style.fontSize = f + 'px'; }
    el.style.overflowWrap = el.scrollWidth > el.clientWidth + 1 ? 'anywhere' : ''; });   // a word still too long: break it as a last resort   // 2 lines if it can, 3 for the very long ones
  /* hold a move and drag it to change the order */
  makeSortable(host.querySelector('.qt-mvlist'), '.qt-mc', (from, to) => {
    const list = MV(); list.splice(to, 0, list.splice(from, 1)[0]); persist(); draw();
  });
  /* swipe a card: left takes it out, right picks another exercise */
  makeSwipeable(host.querySelector('.qt-mvlist'), '.qt-mc', { leftLabel: t('Delete'), rightLabel: t('Swap'),
    onLeft: i => { removeMove(i); persist(); draw(); }, onRight: i => openMovePicker(i) });

  $('#qtAdd')?.addEventListener('click', () => {
    MV().push(newMove()); persist(); draw();
    openMovePicker(MV().length - 1);
  });
  $('#qtClassic')?.addEventListener('click', () => { Object.assign(cfg, TABATA, { tbN: null, tbTotal: null }); persist(); draw(); });
  host.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', () => {
    const f = favs[+b.dataset.fav]; if (!f) return;
    cfg = openCfg({ ...DEFAULTS, ...JSON.parse(JSON.stringify(f.cfg)), paceV: 2 }); favIdx = +b.dataset.fav; persist(); draw();
  }));
  host.querySelectorAll('[data-favx]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); if (!confirm(t('Remove "{x}" from your saved workouts?', { x: favs[+b.dataset.favx]?.label || '' }))) return;
    const i = +b.dataset.favx; favs.splice(i, 1);
    if (favIdx === i) favIdx = null; else if (favIdx > i) favIdx--;
    persist(); draw();
  }));
  $('#qtGo')?.addEventListener('click', () => { persist(); onStart?.(buildPlan()); });
  host.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => {
    const d = DEMOS.find(x => x.id === b.dataset.demo); if (d) onStart?.(d.plan());
  }));
  void host_; }
}

/* ---------------- look ----------------
   The dashboard's ground and colours (theme.js sets --wm-accent and
   --wm-neon from the user's own choice). Neon is edges and glow only;
   the accent is what you tap. */
function injectStyle() {
  if (document.getElementById('qt-style')) return;
  const st = document.createElement('style'); st.id = 'qt-style';
  st.textContent = `
  .qt { padding-bottom: 24px; }
  .qt-top { display:flex; align-items:center; gap: 6px; margin: 4px 0 16px; }
  .qt-top h1 { flex:1; margin: 0; font-size: 26px; letter-spacing: -0.03em; white-space: nowrap; }
  .qt-top h1:after { content:""; display:block; width: 34px; height: 3px; border-radius: 3px; margin-top: 6px;
    background: var(--wm-neon); box-shadow: var(--wm-glow-neon); }
  .qt-back, .qt-star { background:none; border:none; color: var(--muted); font-size: 28px; line-height:1; padding: 6px 8px; cursor:pointer; }
  .qt-back { padding-left: 0; }
  .qt-star { font-size: 24px; }

  .qt-favs { display:flex; gap: 6px; overflow-x:auto; margin: 0 -2px 14px; padding: 2px; scrollbar-width: none; }
  .qt-favs::-webkit-scrollbar { display:none; }
  .qt-fav { flex: none; display:inline-flex; align-items:center; background: var(--box); border: 1px solid var(--line); border-radius: 999px; }
  .qt-fav button { background:none; border:none; color: var(--text); font-size: 13.5px; padding: 8px 4px 8px 13px; cursor:pointer; white-space:nowrap; }
  .qt-fav .qt-favx { color: var(--faint); padding: 8px 11px 8px 6px; font-size: 11px; }

  .qt-ldm { display:flex; gap: 6px; margin: 2px 0 2px 2px; }
  .qt-ldm button { background: none; border: 1px solid var(--line); color: var(--muted); border-radius: 999px; padding: 3px 11px; font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .qt-ldm button.on { border-color: var(--wm-accent); color: var(--wm-accent); background: var(--wm-accent-soft, transparent); }
  .qt-play { flex: none; width: 34px; height: 34px; border-radius: 50%; display:grid; place-items:center; font-size: 12px; color: var(--muted); border: 1.5px solid var(--line); margin-right: 4px; cursor: pointer; }
  .qt-play.has { color: var(--wm-accent); border-color: var(--wm-accent); }
  .qt-vid { position: relative; width: 100%; aspect-ratio: 9 / 12; max-height: 52vh; border-radius: 14px; overflow: hidden; background: #000; margin-bottom: 10px; }
  .qt-vid iframe { position:absolute; inset:0; width:100%; height:100%; border:0; }
  .qt-demoimg { width: 100%; max-height: 40vh; object-fit: contain; border-radius: 14px; background: var(--box); margin-bottom: 10px; }
  .qt-democue { font-size: 17px; font-weight: 600; text-align: center; margin: 4px 0 14px; }
  .qt-yt { display:block; text-align:center; text-decoration:none; margin-bottom: 8px; }
  .qt-sheet-top { z-index: 95; }
  .qt-pick.mine { position: relative; border-color: var(--wm-accent); }
  .qt-pick b, .qt-pick small { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .qt-pick.mine b { padding-right: 14px; }
  .qt-pick.mine em { color: var(--wm-accent); }
  .qt-pickx { position:absolute; top: 6px; right: 8px; font-style: normal; color: var(--muted); font-size: 13px; padding: 4px; }
  .qt-hweek { display:grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
  .qt-hweek div { background: var(--box); border-radius: 12px; padding: 10px; text-align:center; }
  .qt-hweek b { display:block; font-family: var(--tnum); font-size: 20px; color: var(--wm-neon); } .qt-hweek small { color: var(--muted); font-size: 12px; }
  .qt-hnums { display:flex; gap: 10px; flex-wrap: wrap; font-family: var(--tnum); font-size: 15px; margin: 2px 0 4px; }
  .qt-hacts { display:flex; gap: 8px; margin-top: 8px; }
  .qt-hacts button { flex: 1; background: none; border: 1px solid var(--line); color: var(--text); border-radius: 10px; padding: 8px; font-weight: 700; font-size: 13.5px; }
  .qt-wbox { position: relative; height: ${5 * 66}px; margin: 4px 0 8px; -webkit-mask-image: linear-gradient(180deg, transparent, #000 28%, #000 72%, transparent); mask-image: linear-gradient(180deg, transparent, #000 28%, #000 72%, transparent); }
  .qt-wband { position: absolute; left: 0; right: 0; top: ${2 * 66}px; height: 66px; border-radius: 14px; border: 1px solid var(--wm-neon-line); background: var(--wm-neon-soft, rgba(255,255,255,.04)); box-shadow: 0 0 18px var(--wm-neon-soft, transparent); pointer-events: none; }
  .qt-wheel { position: relative; height: 100%; overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
  .qt-wheel::-webkit-scrollbar { display: none; }
  .qt-wpad { height: ${2 * 66}px; }
  .qt-wi { display:flex; align-items:center; justify-content:center; gap: 12px; width: 100%; height: 66px; scroll-snap-align: center; background: none; border: 0; color: var(--text); font-size: 21px; font-weight: 700; letter-spacing: -0.01em; cursor: pointer; transform-origin: 50% 50%; will-change: transform, opacity; }
  .qt-wi.mid { color: #fff; text-shadow: 0 0 14px var(--wm-neon-line); font-size: 24px; }
  .qt-wi.now::after { content: ' ✓'; color: var(--wm-neon); font-size: .7em; }
  .qt-micon { width: 52px; height: 52px; object-fit: contain; flex: none; pointer-events: none; -webkit-user-drag: none; }
  .qt-micon.sm { width: 40px; height: 40px; align-self: center; margin-right: 4px; }
  .qt-micon.big { width: 64px; height: 64px; margin: -6px 2px -6px -6px; }
  .qt-wi span { min-width: 7.5em; text-align: left; }
  .qt-wdesc { display:flex; align-items:center; justify-content:center; gap: 10px; min-height: 34px; color: var(--muted); font-size: 14.5px; text-align:center; margin-bottom: 12px; }
  .qt-grip { color: var(--muted); font-size: 20px; padding: 0 8px; }
  .qt-typefoot { display:flex; align-items:center; gap: 14px; margin-top: 10px; padding: 0 4px; }
  .qt-typefoot small { flex: 1; color: var(--muted); font-size: 12.5px; }
  .qt-typefoot .qt-link { padding: 4px 0; }
  .qt-day { display:flex; align-items:center; gap: 10px; margin: 0 0 6px; padding: 8px 10px 8px 14px; border-radius: 14px; background: color-mix(in srgb, var(--wm-neon) 12%, var(--box)); border: 1px solid color-mix(in srgb, var(--wm-neon) 45%, var(--line)); }
  .qt-day span { flex: 1; min-width: 0; display:flex; flex-direction:column; } .qt-day b { font-size: 14px; color: var(--wm-neon); } .qt-day small { font-size: 12px; color: var(--muted); }
  .qt-day button { flex: none; height: 34px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--wm-neon); background: none; color: var(--wm-neon); font-weight: 800; font-size: 13px; cursor: pointer; }
  .qt-fhero { margin-top: 0; padding-top: 2px; }
  .qt-fhero .qt-hslide .qt-fpic { width: min(150px, 19vh); height: min(150px, 19vh); border-radius: 28px; flex: none; pointer-events: none; }
  .qt-fhero .qt-hslide .qt-fpic .qt-fpi { width: 80%; height: 80%; }
  .qt-fhero .qt-hname { font-size: clamp(26px, 4.4vh, 36px); cursor: default; }
  .qt-fhero .qt-hline { min-height: 0; }
  .qt-s2 .qt-tests .qt-test { padding: 8px 12px; }
  .qt-tlinks { display:flex; justify-content:space-between; gap: 10px; margin: 6px 2px 0; }
  .qt-tlinks button { background: none; border: 0; color: var(--muted); font-size: 13.5px; font-weight: 700; padding: 8px 0; cursor: pointer; text-align:left; }
  .qt-tlinks button:last-child { color: var(--wm-accent); text-align:right; }
  .qt-tico { font-size: 19px; } .qt-s2top .qt-tico { width: 34px; min-width: 34px; padding: 0; } .qt-s2top:has(.qt-tico) { gap: 6px; }
  .qt-tsin { width: 100%; height: 48px; border-radius: 12px; border: 1px solid var(--line); background: var(--box); color: var(--text); padding: 0 14px; font-size: 16px; box-sizing: border-box; margin-bottom: 10px; }
  .qt-tsres { min-height: 40vh; }
  .qt-fstrip { display:flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 2px 2px 10px; margin: 0 -2px 4px; scrollbar-width: none; }
  .qt-fstrip::-webkit-scrollbar { display:none; }
  .qt-fam { flex: 0 0 104px; scroll-snap-align: center; display:flex; flex-direction:column; align-items:center; gap: 4px; padding: 8px 6px 10px; border-radius: 16px; border: 1px solid var(--line); background: var(--box); color: var(--text); cursor: pointer; }
  .qt-fam b { font-size: 13px; font-weight: 800; text-align:center; line-height: 1.15; } .qt-fam small { font-size: 11px; color: var(--muted); }
  .qt-fam.on { border-color: var(--wm-accent); box-shadow: 0 0 0 1px var(--wm-accent) inset; } .qt-fam.on b { color: var(--wm-accent); }
  .qt-fpic { width: 84px; height: 84px; border-radius: 14px; background: #fff; overflow: hidden; display:grid; place-items:center; }
  .qt-fpic img { width: 100%; height: 100%; object-fit: contain; } .qt-fpic.mode { background: var(--box2, rgba(255,255,255,.05)); } .qt-fpic .qt-fpi { width: 72px; height: 72px; }
  .qt-fpic.sm { flex: none; width: 44px; height: 44px; border-radius: 10px; } .qt-fpic.sm .qt-fpi { width: 38px; height: 38px; }
  .qt-rnd { display:flex; flex-direction:column; gap: 10px; }
  .qt-rndc { display:flex; flex-direction:column; align-items:center; gap: 6px; text-align:center; padding: 8px 0 6px; }
  .qt-rndc .qt-fpic { width: 140px; height: 140px; border-radius: 22px; } .qt-rndc .qt-fpic .qt-fpi { width: 110px; height: 110px; }
  .qt-rndc b { font-size: 24px; font-weight: 900; } .qt-rndc small { color: var(--muted); font-size: 14px; } .qt-rndc em { font-style: normal; font-size: 12.5px; color: var(--wm-accent); font-weight: 700; }
  .qt-tfind { display:flex; gap: 8px; margin: 4px 0 8px; }
  .qt-tfind input { flex: 1; min-width: 0; height: 44px; border-radius: 12px; border: 1px solid var(--line); background: var(--box); color: var(--text); padding: 0 14px; font-size: 16px; }
  .qt-tfind button { flex: none; height: 44px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--wm-accent); background: none; color: var(--wm-accent); font-weight: 800; font-size: 14px; cursor: pointer; }
  .qt-tfams { display:flex; flex-direction:column; gap: 8px; margin-bottom: 10px; }
  .qt-tfam { background: var(--box); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
  .qt-tfam.has { border-color: color-mix(in srgb, var(--wm-accent) 55%, var(--line)); }
  .qt-tfam > summary { list-style: none; display:flex; align-items:center; gap: 10px; padding: 14px 16px; cursor: pointer; }
  .qt-tfam > summary::-webkit-details-marker { display:none; }
  .qt-tfam > summary b { font-size: 17px; font-weight: 800; }
  .qt-tfam > summary small { color: var(--muted); font-size: 12.5px; margin-left: auto; }
  .qt-tfam > summary .qt-chev { flex: none; color: var(--muted); transition: transform .2s; }
  .qt-tfam[open] > summary .qt-chev { transform: rotate(180deg); }
  .qt-tfam .qt-tests { padding: 0 10px 10px; margin: 0; }
  .qt-tfam .qt-test { background: var(--box2, rgba(255,255,255,.04)); padding: 9px 12px; }
  .qt-tfam .qt-test b { font-size: 15px; }
  .qt-tests { display:flex; flex-direction:column; gap: 8px; margin-bottom: 8px; }
  .qt-test { display:flex; align-items:center; gap: 10px; text-align:left; background: var(--box); border: 1px solid var(--line); border-radius: 14px; padding: 11px 14px; color: var(--text); cursor:pointer; }
  .qt-test > span { flex: 1; display:flex; flex-direction:column; gap: 2px; min-width: 0; }
  .qt-test b { font-size: 16px; } .qt-test small { color: var(--muted); font-size: 12.5px; }
  .qt-test em { font-style: normal; display:flex; flex-direction:column; align-items:flex-end; font-family: var(--tnum); font-size: 17px; font-weight: 800; color: var(--wm-neon); }
  .qt-test em i { font-style: normal; font-family: var(--font); font-size: 10.5px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .qt-test.on { border-color: var(--wm-accent); box-shadow: 0 0 0 1px var(--wm-accent) inset; }
  /* ---- THE HOME: one screen, no scroll ---- */
  .qt-home { min-height: 100vh; min-height: 100dvh; box-sizing: border-box; display:flex; flex-direction:column; padding-bottom: calc(14px + env(safe-area-inset-bottom)); }
  .qt-home .qt-top { margin-bottom: 8px; }
  .qt-home .qt-top h1 { min-width: 0; font-size: clamp(20px, 6.2vw, 26px); overflow: hidden; text-overflow: ellipsis; }
  .qt-home .qt-top { gap: 4px; }
  .qt-getapp { flex: none; height: 32px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--wm-neon-line); background: var(--wm-neon-soft); color: var(--text); font-size: 12.5px; font-weight: 800; cursor: pointer; white-space: nowrap; }
  .qt-ibar { display:flex; align-items:center; gap: 6px; margin: 0 0 8px; border: 1px solid var(--wm-neon-line); border-radius: 12px; padding: 2px 4px 2px 12px; }
  .qt-ibarb { flex: 1; background: none; border: 0; color: var(--text); font-weight: 700; font-size: 14px; text-align: left; padding: 9px 0; cursor: pointer; }
  .qt-hero { position: relative; margin: 0 calc(-1 * var(--pad)); padding: 10px 0 6px; border-radius: 0;
    background: radial-gradient(90% 75% at 50% 35%, var(--wm-neon-soft), transparent 70%); }
  .qt-hs { position: relative; display:flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: 0 calc(50% - 76px); overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; }
  .qt-hs::-webkit-scrollbar { display: none; }
  .qt-hslide { flex: 0 0 152px; min-width: 0; overflow: visible; scroll-snap-align: center; display:flex; flex-direction:column; align-items:center; text-align:center; gap: 4px; cursor: pointer;
    transform: scale(calc(1 - var(--d, 0) * 0.42)); opacity: calc(1 - var(--d, 0) * 0.62); transition: transform .08s linear; will-change: transform, opacity; }
  .qt-hicon { width: min(150px, 19vh); height: min(150px, 19vh); object-fit: contain; pointer-events: none; -webkit-user-drag: none; filter: drop-shadow(0 0 18px var(--wm-neon-soft)); }
  .qt-hname { background: none; border: 0; color: var(--text); font-family: var(--font); font-size: clamp(30px, 5vh, 42px); font-weight: 900; letter-spacing: -0.02em; line-height: 1; padding: 2px 4px; cursor: pointer; white-space: nowrap; flex: none; opacity: calc(1 - var(--d, 0) * 2); }
  .qt-hline { margin: 2px 0 0; width: 320px; max-width: calc(100vw - 40px); flex: none; color: var(--muted); font-size: 14.5px; line-height: 1.35; opacity: calc(1 - var(--d, 0) * 2.4); min-height: 2.7em; text-wrap: balance; }
  .qt-hdots { display:flex; justify-content:center; gap: 5px; margin-top: 6px; }
  .qt-hdots i { width: 5px; height: 5px; border-radius: 3px; background: var(--line); transition: width .2s, background .2s; }
  .qt-hdots i.on { width: 18px; background: var(--wm-accent); }
  .qt-hbody { flex: 1; display:flex; flex-direction:column; gap: 10px; margin-top: 8px; }
  .qt-hrows { display:flex; flex-direction:column; gap: 8px; }
  .qt-hr { display:flex; align-items:center; gap: 8px; background: var(--box); border: 1px solid var(--line); border-radius: 18px; padding: 6px 7px 6px 16px; }
  /* THE CAPTION IS NOT WHERE THE COLOUR GOES. These labels used to carry
     the row's tone: accent for a time, neon for a rest, and a hardcoded
     violet and royal blue for counts and caps. Two problems in one.
     Four caption colours on one card is more colour than the card has
     meaning, and two of the four were fixed hexes that ignored the
     palette — pick Violet as your accent and ROUNDS stayed the same
     purple it was before. The words WORK and REST already say which is
     which; they do not need to be colour-coded as well.
     So the captions are neutral, a step brighter than --muted so the base
     carries them, and the tone survives only where a finger lands. */
  .qt-hl { flex: 1; font-size: 14px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--wm-label, #BCC5D0); }
  .qt-hpm { flex: none; width: 48px; height: 48px; border-radius: 14px; border: 1px solid var(--line); background: var(--bg-2, #15151d); color: var(--text); font-size: 24px; cursor: pointer; }
  .qt-hpm:active { border-color: var(--wm-accent); }
  .qt-hr.tone-neon .qt-hpm:active { border-color: var(--wm-neon); }
  .qt-hvw { width: 104px; display:flex; align-items:baseline; justify-content:center; gap: 3px; }
  .qt-hvw small { color: var(--muted); font-size: 12px; }
  .qt-hv { width: 100%; min-width: 0; background: none; border: 0; color: var(--text); font-family: var(--tnum); font-size: 32px; font-weight: 800; text-align: center; padding: 0; cursor: pointer; -moz-appearance: textfield; }
  .qt-hv::placeholder { color: var(--muted); font-size: 18px; }
  .qt-hv::-webkit-outer-spin-button, .qt-hv::-webkit-inner-spin-button { -webkit-appearance: none; }
  .qt-hlink { display:flex; align-items:center; gap: 10px; background: none; border: 1px dashed var(--line); border-radius: 16px; color: var(--text); padding: 13px 16px; font-size: 15px; font-weight: 700; text-align: left; cursor: pointer; }
  .qt-hlink span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .qt-hlink small, .qt-hlink b { font-weight: 500; color: var(--muted); } .qt-hlink b { color: var(--text); font-weight: 700; }
  .qt-hlink i { font-style: normal; color: var(--muted); font-size: 18px; }
  .qt-hfill { flex: 1; min-height: 4px; }
  .qt-hex { padding-left: 8px; }
  .qt-hexn { flex: 1; min-width: 0; display:flex; flex-direction:column; align-items:flex-start; gap: 1px; background: none; border: 0; color: var(--text); text-align: left; padding: 6px 4px 6px 8px; cursor: pointer; }
  .qt-hexn b { font-size: 14px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: var(--wm-neon); line-height: 1.15;
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: normal; }
  .qt-hexn small { color: var(--muted); font-size: 12.5px; font-weight: 700; }
  .qt-hexadd { width: 100%; justify-content: space-between; color: var(--text); font-size: 15.5px; font-weight: 700; padding: 18px 16px; border-style: dashed; cursor: pointer; }
  .qt-hexadd i { font-style: normal; color: var(--muted); font-size: 18px; }
  .qt-hsplit { display:flex; gap: 8px; }
  .qt-hsb { flex: 1; min-width: 0; height: 46px; display:flex; align-items:center; justify-content:space-between; gap: 6px; background: var(--box); border: 1px solid var(--line); border-radius: 14px; color: var(--text); padding: 0 14px; font-size: 14.5px; font-weight: 700; cursor: pointer; }
  .qt-hsb span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .qt-hsb i { font-style: normal; color: var(--muted); }
  .qt-hsb.fav { justify-content: center; color: var(--wm-neon); border-color: var(--wm-neon-line); }
  .qt-lvl { flex: none; font-style: normal; font-size: 10.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; padding: 2px 7px; border-radius: 999px; border: 1px solid currentColor; }
  .qt-lvl.l1 { color: var(--wm-neon); } .qt-lvl.l2 { color: var(--wm-accent); } .qt-lvl.l3 { color: #FF3B6B; }
  .qt-big { width: 100%; height: 66px; border: 0; border-radius: 22px; background: var(--wm-accent, var(--accent)); color: var(--on-accent, #0B0B10); font-family: var(--font); font-size: 21px; font-weight: 900;
    display:flex; align-items:center; justify-content:center; gap: 10px; cursor: pointer; box-shadow: 0 10px 30px var(--wm-accent-soft, rgba(0,0,0,.3)); }
  .qt-big span { font-family: var(--tnum); opacity: .7; }
  .qt-big:active { transform: scale(.985); }
  .qt-big:disabled { background: var(--box); color: var(--muted); box-shadow: none; font-size: 15px; font-weight: 700; border: 1px dashed var(--line); }
  .qt-vo2c { margin: 0 -16px; }
  .qt-vo2t { position: relative; display:flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px calc(50% - 115px) 2px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
  .qt-vo2t::-webkit-scrollbar { display:none; }
  .qt-vo2k { flex: 0 0 230px; scroll-snap-align: center; display:flex; flex-direction:column; gap: 8px; text-align:left; background: var(--box); border: 1px solid var(--line); border-radius: 20px; padding: 14px 16px; color: var(--text); cursor:pointer; opacity: .55; transform: scale(.94); transition: opacity .2s, transform .2s, border-color .2s, box-shadow .2s; }
  .qt-vo2k.on { opacity: 1; transform: none; border-color: var(--wm-accent); box-shadow: 0 0 0 1px var(--wm-accent) inset, 0 8px 28px color-mix(in srgb, var(--wm-accent) 22%, transparent); }
  .qt-vo2h1 { display:flex; align-items:baseline; gap: 8px; }
  .qt-vo2h1 b { flex:1; font-size: 18px; font-weight: 900; line-height: 1.15; }
  .qt-vo2h1 em { font-style: normal; font-family: var(--tnum); font-size: 14px; font-weight: 800; color: var(--wm-accent); white-space: nowrap; }
  .qt-vo2s { width: 100%; height: 64px; display:block; }
  .qt-vo2s rect.h { fill: var(--wm-accent); } .qt-vo2s rect.e { fill: var(--wm-neon); opacity: .45; }
  .qt-vo2k:not(.on) .qt-vo2s rect { fill: var(--muted); }
  @media (max-height: 740px) { .qt-vo2s { height: 44px; } .qt-vo2k { padding: 10px 14px; gap: 6px; } }
  .qt-vo2k small { color: var(--muted); font-size: 13px; line-height: 1.3; }
  .qt-hdots.sm { margin-top: 8px; } .qt-hdots.sm i.on { width: 12px; }
  .qt-hnote { display:flex; flex-wrap: wrap; justify-content:center; align-items:baseline; column-gap: 8px; padding: 2px 8px 0; text-align:center; }
  .qt-hnote b { font-family: var(--tnum); font-size: 15px; font-weight: 800; }
  .qt-hnote span { color: var(--muted); font-size: 13.5px; }
  .qt-hnote.warn span { color: var(--wm-warn, #FFB020); }
  .qt-rec { display:flex; align-items:center; gap: 12px; background: var(--box); border: 1px solid var(--line); border-radius: 16px; padding: 10px 14px; }
  .qt-rec span { flex: 1; display:flex; flex-direction:column; } .qt-rec b { font-size: 15.5px; } .qt-rec small { color: var(--muted); font-size: 12px; }
  .qt-rec em { font-style: normal; font-family: var(--tnum); font-size: 22px; font-weight: 800; color: var(--wm-neon); }
  .qt-recd { display:block; padding: 8px 12px; border-radius: 14px; } .qt-recd summary { display:flex; align-items:center; gap: 8px; list-style: none; cursor: pointer; min-height: 30px; } .qt-recd summary::-webkit-details-marker { display:none; }
  .qt-recd summary b { flex: 1; min-width: 0; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .qt-recd summary em { font-size: 20px; } .qt-chev { flex: none !important; color: var(--muted); font-size: 12px; transition: transform .2s; } .qt-recd[open] .qt-chev { transform: rotate(180deg); }
  .qt-pass { font-style: normal; font-size: 11.5px; font-weight: 800; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
  .qt-pass.ok { color: var(--wm-accent); border: 1px solid var(--wm-accent); } .qt-pass.no { color: #FF5A6E; border: 1px solid #FF5A6E; background: rgba(255,90,110,.1); }
  .qt-recd.fail { border-color: rgba(255,90,110,.55); background: linear-gradient(90deg, rgba(255,90,110,.10), transparent 60%), var(--box); } .qt-recd.fail summary em { color: #FF5A6E; }
  .qt-recd.win { border-color: var(--wm-accent); }
  .qt-recmeta { color: var(--muted); }
  .qt-recsets { display:flex; flex-direction:column; gap: 4px; margin-top: 8px; }
  .qt-recsets > div { display:flex; align-items:baseline; gap: 8px; font-size: 13px; } .qt-recsets span { font-weight: 800; } .qt-recsets small { flex: 1; color: var(--muted); } .qt-recsets b { font-family: var(--tnum); }
  .qt-note { color: var(--muted); font-size: 14px; text-align: center; padding: 8px 12px; }
  .qt-home .qt-sec { margin-top: 2px; }
  /* short phones (iPhone SE, mini): the same screen, tighter, Start still in view */
  @media (max-height: 740px) {
    .qt-home .qt-top { margin-bottom: 2px; }
    .qt-hicon { width: min(120px, 16vh); height: min(120px, 16vh); }
    .qt-hline { font-size: 13.5px; min-height: 0; }
    .qt-hero { padding: 4px 0 2px; }
    .qt-hbody { gap: 8px; margin-top: 4px; }
    .qt-hrows { gap: 6px; }
    .qt-hr { padding: 4px 6px 4px 14px; border-radius: 16px; }
    .qt-hpm { width: 42px; height: 42px; border-radius: 12px; }
    .qt-hv { font-size: 28px; }
    .qt-hlink { padding: 10px 14px; }
    .qt-big { height: 58px; font-size: 19px; }
    .qt-hsb { height: 40px; }
    .qt-hexadd { padding: 13px 14px; }
  }
  /* ---- STEP 2 ---- */
  .qt-s2top { display:flex; align-items:center; gap: 10px; margin: 4px 0 14px; }
  .qt-back2 { width: 44px; height: 44px; border-radius: 12px; border: 1px solid var(--line); background: var(--box); color: var(--text); font-size: 24px; cursor: pointer; flex: none; }
  .qt-micon.s2 { width: 52px; height: 52px; }
  .qt-s2t { flex: 1; min-width: 0; display:flex; flex-direction:column; } .qt-s2t b { font-size: 22px; font-weight: 900; }
  .qt-s2t small { color: var(--muted); font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .qt-s2gear { flex: none; }
  .qt-tryrow { display:flex; align-items:center; gap: 10px; background: var(--box); border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; }
  .qt-tryrow span { flex: 1; display:flex; flex-direction:column; } .qt-tryrow b { font-family: var(--tnum); font-size: 18px; } .qt-tryrow small { color: var(--muted); font-size: 12.5px; }
  .qt-tryrow.best { border-color: var(--wm-accent); } .qt-tryrow.best b { color: var(--wm-accent); }
  .qt-tries .qt-link { display:block; width:100%; text-align:center; }
  .qt-tdet { margin: -4px 4px 4px; background: var(--box); border: 1px solid var(--line); border-top: 0; border-radius: 0 0 14px 14px; padding: 8px 12px; }
  .qt-tdet summary { cursor: pointer; color: var(--wm-accent); font-size: 13px; font-weight: 700; }
  .qt-tdet > div { display:flex; align-items:baseline; gap: 8px; padding: 6px 0 0; font-size: 13px; }
  .qt-tdet span { font-weight: 800; } .qt-tdet small { flex: 1; color: var(--muted); } .qt-tdet b { font-family: var(--tnum); }
  .qt-tryadd { display:flex; align-items:center; gap: 8px; margin-bottom: 12px; }
  .qt-tryadd input { flex: 1; min-width: 0; height: 48px; border-radius: 12px; border: 1px solid var(--line); background: var(--box); color: var(--text); font-family: var(--tnum); font-size: 20px; text-align:center; }
  .qt-tryadd .btn { flex: 0 0 auto; width: auto; margin: 0; padding: 0 18px; height: 48px; }
  .qt-mkt { display:flex; align-items:center; gap: 10px; background: var(--wm-accent-soft, rgba(255,255,255,.05)); border: 1px solid var(--wm-accent); border-radius: 14px; padding: 10px 12px; margin-bottom: 10px; font-size: 14px; font-weight: 700; }
  .qt-mkt span { flex: 1; } .qt-mkt button { background: none; border: 0; color: var(--muted); font-size: 16px; }
  .qt-big.qt-mksave { background: transparent; color: var(--wm-accent); border: 2px solid var(--wm-accent); box-shadow: none; height: 54px; margin-bottom: 8px; font-size: 18px; }
  .qt-s2top .qt-s2t b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (max-width: 420px) { .qt-s2step { display: none; } }   /* a phone: the name and the gear need the room more than the step count */
  .qt-s2step { font-style: normal; font-size: 11px; font-weight: 800; letter-spacing: .1em; color: var(--muted); text-transform: uppercase; white-space: nowrap; }
  .qt-s2 .qt-bar .qt-big { box-shadow: 0 10px 30px var(--wm-accent-soft, rgba(0,0,0,.3)); }
  /* the ★ sheet */
  .qt-favlist { display:flex; flex-direction:column; gap: 8px; margin-bottom: 12px; }
  .qt-favrow { display:flex; align-items:center; gap: 10px; text-align:left; background: var(--box); border: 1px solid var(--line); border-radius: 14px; padding: 8px 12px; color: var(--text); cursor: pointer; }
  .qt-favrow span { display:flex; flex-direction:column; min-width: 0; } .qt-favrow small { color: var(--muted); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .qt-goalbox { display:flex; flex-direction:column; gap: 6px; margin: 10px 0 4px; padding: 12px 14px; border-radius: 14px; background: var(--box); border: 1px solid var(--wm-neon-line); }
  .qt-goalbox b { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--wm-neon); }
  .qt-goalbox span { font-size: 14.5px; line-height: 1.4; }
  .qt-goalbox strong { font-family: var(--tnum); font-size: 20px; font-weight: 800; }
  .qt-goalbox em { font-style: normal; font-size: 13.5px; color: var(--wm-warn, #FFB020); }
  .qt-goalbox.warn { border-color: var(--wm-warn, #FFB020); }
  .qt-goalbox .qt-link { align-self: flex-start; padding: 0; }
  .qt-picks { display:flex; gap: 10px; overflow-x: auto; margin: 0 calc(-1 * var(--pad)) 6px; padding: 2px var(--pad) 10px; scroll-snap-type: x mandatory; scroll-padding: 0 var(--pad); scrollbar-width: none; }
  .qt-picks::-webkit-scrollbar { display: none; }
  .qt-pick { flex: 0 0 158px; scroll-snap-align: start; display:flex; flex-direction:column; align-items:flex-start; gap: 4px; text-align:left; padding: 11px 12px 12px;
    background: var(--box); border: 1px solid var(--line); border-radius: 14px; color: var(--text); cursor:pointer; }
  .qt-pick:active { border-color: var(--wm-accent); }
  .qt-pick em { font-style: normal; font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; padding: 2px 8px; border-radius: 999px; border: 1px solid currentColor; }
  .qt-pick.l1 em { color: var(--wm-neon); } .qt-pick.l2 em { color: var(--wm-accent); } .qt-pick.l3 em { color: #FF3B6B; }
  .qt-pick b { font-size: 16px; line-height: 1.2; }
  .qt-pick small { color: var(--muted); font-size: 12.5px; line-height: 1.3; }
  .qt-type { width:100%; display:flex; align-items:center; gap: 12px; text-align:left; cursor:pointer;
    background: var(--box); border: 1px solid var(--wm-neon-line); border-radius: 18px; padding: 16px 18px; color: var(--text);
    box-shadow: 0 0 0 1px rgba(0,0,0,.2), var(--wm-glow-neon); }
  .qt-type-t { flex:1; display:flex; flex-direction:column; }
  .qt-type small { color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
  .qt-type b { font-size: 26px; letter-spacing: -0.02em; margin: 2px 0 1px; }
  .qt-type em { font-style: normal; color: var(--muted); font-size: 14px; }
  .qt-chev { color: var(--wm-neon); font-size: 18px; }

  .qt-tiles { display:grid; gap: 10px; margin-top: 12px; grid-template-columns: 1fr 1fr; }
  .qt-tiles.n1 { grid-template-columns: 1fr; }
  .qt-tiles.n3 { grid-template-columns: 1fr 1fr 1fr; }
  .qt-tile { background: var(--box); border: 1px solid var(--line); border-radius: 18px; padding: 14px 10px 10px; text-align:center; }
  .qt-tl { color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
  .qt-tv { width:100%; background:none; border:none; text-align:center; color: var(--text); font-family: var(--tnum);
    font-size: 54px; font-weight: 700; letter-spacing: -0.04em; padding: 2px 0 0; -moz-appearance: textfield; }
  .qt-tiles.n3 .qt-tv { font-size: 38px; }
  .qt-tiles.n1 .qt-tv { font-size: 72px; }
  .qt-tv.none::placeholder { color: var(--faint); font-size: .55em; }
  .qt-tv::-webkit-outer-spin-button, .qt-tv::-webkit-inner-spin-button { -webkit-appearance:none; }
  .qt-tu { color: var(--muted); font-size: 12px; margin-top: -2px; }
  .qt-tb { display:flex; gap: 8px; margin-top: 10px; }
  .qt-tb button { flex:1; height: 46px; border-radius: 12px; border: 1px solid var(--line); background: var(--box-2); color: var(--text);
    font-size: 24px; cursor:pointer; touch-action: manipulation; }
  .qt-tb button:active { border-color: var(--wm-accent); color: var(--wm-accent); }
  .qt-empty { margin-top: 12px; text-align:center; color: var(--muted); padding: 26px 0; border: 1px dashed var(--line); border-radius: 18px; }

  .qt-more { display:block; margin: 14px auto 0; background:none; border:none; color: var(--muted); font-size: 14px; font-weight: 600; padding: 10px 14px; cursor:pointer; }
  .qt-more span { color: var(--wm-accent); font-weight: 600; margin-left: 4px; }
  .qt-details { animation: qtIn .18s ease-out; }
  @keyframes qtIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
  .qt-sec { color: var(--muted); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; margin: 18px 2px 8px; }
  .qt-sec small { text-transform:none; letter-spacing:0; font-weight: 500; color: var(--faint); margin-left: 4px; }
  .qt-card { background: var(--box); border: 1px solid var(--line); border-radius: 16px; padding: 4px 12px; }
  .qt-row { display:flex; align-items:center; justify-content:space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 15px; font-weight: 600; }
  .qt-row:last-child { border-bottom: none; }
  .qt-step { display:flex; align-items:center; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; overflow:hidden; }
  .qt-step button { background:none; border:none; color: var(--text); font-size: 20px; width: 40px; height: 40px; cursor:pointer; touch-action: manipulation; }
  .qt-step input { width: 48px; text-align:center; background:none; border:none; color: var(--text); font-size: 17px; font-weight: 700; font-family: var(--tnum); -moz-appearance: textfield; }
  .qt-step input::-webkit-outer-spin-button, .qt-step input::-webkit-inner-spin-button { -webkit-appearance:none; }
  .qt-u { color: var(--muted); font-size: 12px; padding-right: 10px; min-width: 34px; }
  .qt-move { display:flex; gap: 6px; margin: 8px 0; }
  .qt-move input { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; color: var(--text); font-size: 16px; padding: 10px; min-width: 0; }
  .qt-move input:focus { outline: none; border-color: var(--wm-accent); }
  .qt-mname { flex: 1 1 auto; } .qt-mreps { flex: 0 0 70px; text-align:center; }
  .qt-mx { background:none; border:none; color: var(--faint); font-size: 14px; width: 30px; cursor:pointer; }
  .qt-link { background:none; border:none; color: var(--wm-accent); font-size: 14px; font-weight: 600; padding: 8px 0 10px; cursor:pointer; }
  .qt-seg { display:flex; gap: 6px; }
  .qt-seg button { flex:1; background: var(--box); border: 1px solid var(--line); border-radius: 12px; color: var(--text); padding: 12px 0; font-size: 15px; font-weight: 600; cursor:pointer; }
  .qt-seg button.on { border-color: var(--wm-accent); color: var(--wm-accent); background: var(--wm-accent-soft); }
  .qt-hint { color: var(--muted); font-size: 13px; margin: 14px 2px 6px; line-height: 1.4; }

  .qt-demos { display:flex; flex-direction:column; gap: 6px; }
  .qt-demo { display:grid; grid-template-columns: 1fr auto; text-align:left; background: var(--box); border: 1px solid var(--line); border-radius: 12px; padding: 11px 12px; color: var(--text); cursor:pointer; }
  .qt-demo b { font-size: 15px; } .qt-demo small { grid-column: 1; color: var(--muted); font-size: 12.5px; margin-top: 2px; }
  .qt-demo span { grid-column: 2; grid-row: 1 / span 2; align-self:center; color: var(--muted); font-size: 18px; }

  .qt-bar { background: linear-gradient(180deg, transparent 0, var(--bg) 18px); padding-top: 22px; }

  .qt-typerow { display:flex; gap: 8px; align-items: stretch; }
  .qt-typerow .qt-type { flex: 1; }
  .qt-how { flex: none; width: 52px; border-radius: 18px; background: var(--box); border: 1px solid var(--line); color: var(--wm-neon);
    font-size: 22px; font-weight: 700; cursor:pointer; }
  button.qt-tv { cursor:pointer; line-height: 1.15; }
  .qt-presets { display:flex; gap: 6px; margin-top: 8px; }
  .qt-presets button { flex:1; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; color: var(--muted); padding: 8px 0; font-size: 13px; font-weight: 600; cursor:pointer; }
  .qt-presets button.on { color: var(--wm-accent); border-color: var(--wm-accent); }
  .qt-sv { min-width: 64px; background:none; border:none; color: var(--text); font-size: 17px; font-weight: 700; font-family: var(--tnum); cursor:pointer; }
  .qt-mpick { flex: 1 1 auto; min-width: 0; display:flex; align-items:center; justify-content:space-between; gap: 8px; text-align:left;
    background: var(--bg); border: 1px solid var(--line); border-radius: 10px; color: var(--text); font-size: 16px; padding: 10px; cursor:pointer;
    white-space:nowrap; overflow:hidden; text-overflow: ellipsis; }
  .qt-mpick.empty { color: var(--faint); }
  .qt-mpick span { color: var(--wm-accent); flex: none; }
  .qt-choice { display:flex; flex-direction:column; gap: 8px; }
  .qt-choice button { text-align:left; background: var(--box); border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; color: var(--text); cursor:pointer; }
  .qt-choice b { display:block; font-size: 16px; } .qt-choice small { display:block; color: var(--muted); font-size: 13px; margin-top: 2px; }
  .qt-choice button.on { border-color: var(--wm-accent); background: var(--wm-accent-soft); } .qt-choice button.on b { color: var(--wm-accent); }
  .qt-note { color: var(--muted); font-size: 13px; margin: -2px 2px 8px; }
  .qt-total { display:flex; align-items: baseline; justify-content: center; gap: 10px; margin-bottom: 2px; }
  .qt-total small { color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
  .qt-total b { font-family: var(--tnum); font-size: 30px; letter-spacing: -0.03em; color: var(--text); }
  .qt-howbody { padding: 0 6px 6px; }
  .qt-howbody p { color: var(--muted); font-size: 15px; line-height: 1.45; margin: 0 0 10px; }
  .qt-howbody p.lead { color: var(--text); font-size: 18px; font-weight: 700; }
  .qt-sheet-card .btn { margin-top: 8px; }
  .qt-tp { display:flex; align-items:center; justify-content:center; gap: 14px; padding: 6px 0 12px; }
  .qt-tp > div { display:flex; flex-direction:column; align-items:center; }
  .qt-tp b { font-family: var(--tnum); font-size: 60px; line-height: 1.1; letter-spacing: -0.04em; min-width: 90px; text-align:center; }
  .qt-tp small { color: var(--muted); font-size: 12px; margin-bottom: 6px; }
  .qt-tp button { width: 76px; height: 44px; border-radius: 12px; border: 1px solid var(--line); background: var(--box-2); color: var(--text); font-size: 24px; cursor:pointer; }
  .qt-tpc { font-family: var(--tnum); font-size: 48px; color: var(--muted); }
  .qt-npv { font-family: var(--tnum); font-size: 60px; font-weight: 700; line-height: 1.1; letter-spacing: -0.04em; width: 200px; text-align:center; background:none; border:0; color: var(--text); padding: 0; -moz-appearance: textfield; }
  .qt-npv::-webkit-outer-spin-button, .qt-npv::-webkit-inner-spin-button { -webkit-appearance:none; }
  .qt-npv::placeholder { color: var(--muted); font-size: 34px; }
  .qt-npc { display:flex; flex-wrap:wrap; justify-content:center; gap: 6px; margin: 0 0 14px; }
  .qt-npc button { min-width: 48px; height: 40px; padding: 0 8px; border-radius: 12px; border: 1px solid var(--line); background: var(--box-2); color: var(--text); font-family: var(--tnum); font-size: 16px; font-weight: 700; cursor: pointer; }
  .qt-npc button.on { border-color: var(--wm-accent); color: var(--wm-accent); }
  .qt-repb { cursor: pointer; min-width: 2ch; padding: 0 2px; }
  .qt-hv.none { color: var(--muted); font-size: 18px; }
  .qt-sheet-card.tall { height: 82vh; display:flex; flex-direction:column; }
  .qt-search { width:100%; background: var(--bg); border: 1px solid var(--wm-neon-line); border-radius: 12px; color: var(--text); font-size: 17px; padding: 13px 14px; }
  .qt-search:focus { outline: none; border-color: var(--wm-accent); }
  .qt-results { flex: 1; overflow-y: auto; margin-top: 8px; -webkit-overflow-scrolling: touch; }
  .qt-res { width:100%; display:flex; flex-direction:column; text-align:left; background:none; border:none; border-bottom: 1px solid var(--line); color: var(--text); padding: 12px 4px; cursor:pointer; }
  .qt-res b { font-size: 16px; font-weight: 600; } .qt-res small { color: var(--muted); font-size: 12.5px; margin-top: 2px; }
  .qt-res.own b { color: var(--wm-accent); }
  .qt-res.pic { flex-direction:row; align-items:center; gap: 12px; }
  .qt-rt { flex: 1; }
  .qt-star { flex: 0 0 auto; width: 40px; height: 40px; display:grid; place-items:center; font-size: 22px; color: var(--faint); cursor:pointer; }
  .qt-star.on { color: var(--wm-neon); text-shadow: 0 0 10px var(--wm-neon); }
  .qt-grp { margin-top: 14px; color: var(--wm-accent); font-weight: 800; text-transform: uppercase; letter-spacing: .1em; font-size: 11px; }
  .qt-grp span { color: var(--faint); font-weight: 600; margin-left: 4px; }
  .qt-rt { display:flex; flex-direction:column; min-width:0; }
  .qt-th { flex: 0 0 64px; width:64px; height:64px; border-radius: 12px; overflow:hidden; background: #eef1f5; display:grid; place-items:center; font-weight:800; font-size:20px; color: var(--wm-accent); }
  .qt-th:not(:has(img)) { background: color-mix(in srgb, var(--wm-accent) 14%, transparent); }
  .qt-th img { width:100%; height:100%; object-fit:contain; }
  .qt-star.on { color: var(--wm-neon); text-shadow: var(--wm-glow-neon); }
  .qt-star svg { display:block; }
  .qt-fav.on { border-color: var(--wm-neon); } .qt-fav.on button:first-child { color: var(--wm-neon); }
  .qt-ldstyle { margin-top: 10px; }
  .qt-signin { display:block; margin: 26px auto 0; color: var(--muted); font-weight: 500; }
  .qt-presets2 { padding-top: 10px; }
  .qt-lmove { padding: 4px 0 10px; border-bottom: 1px solid var(--line); }
  .qt-lmove:last-of-type { border-bottom: none; }
  .qt-lrow { display:flex; align-items:center; gap: 8px; font-size: 13px; color: var(--muted); font-weight: 600; }
  .qt-lrow .qt-step button { width: 36px; height: 36px; }
  .qt-lv { min-width: 34px; text-align:center; font-family: var(--tnum); font-size: 17px; color: var(--text); }
  .qt-lprev { color: var(--wm-accent); font-size: 12.5px; margin-top: 6px; font-family: var(--tnum); }
  .qt-sheet-card .btn + .btn { margin-top: 8px; }
  .qt-toast { position: fixed; left: 50%; bottom: calc(120px + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 95;
    background: var(--bg-2); border: 1px solid var(--wm-neon-line); box-shadow: var(--wm-glow-neon); color: var(--text);
    padding: 11px 18px; border-radius: 999px; font-size: 14px; font-weight: 600; white-space: nowrap; animation: qtIn .2s ease-out; }
  .qt-optrow { display:flex; align-items:center; border-top: 1px solid var(--line); }
  .qt-optrow .qt-opt { flex: 1; border-top: none; }
  .qt-optrow .qt-how { flex: none; width: 40px; height: 40px; border-radius: 50%; margin-right: 2px; font-size: 17px; }
  .qt-opt b i { color: var(--wm-accent); font-style: normal; font-size: 15px; margin-left: 4px; }
  .qt-go { display:flex; align-items:center; gap: 12px; }
  .qt-go .btn { flex: 1; }
  .qt-badge2 { flex: none; width: 92px; height: 92px; position: relative; }
  .qt-badge2 .timer { width: 92px !important; height: 92px !important; position: relative; }
  .qt-badge2 .timer .read { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }
  .qt-badge2 .timer .read .t { font-size: 20px !important; letter-spacing: -0.03em; }
  .qt-badge2.long .timer .read .t { font-size: 15px !important; }
  .qt-badge2 .timer .read .cap { display: none; }
  .qt-badge { flex: none; width: 84px; height: 84px; border-radius: 50%; display:flex; flex-direction:column; align-items:center; justify-content:center;
    border: 3px solid var(--wm-neon); background: radial-gradient(circle at 50% 35%, var(--wm-neon-soft), var(--bg) 70%);
    box-shadow: 0 0 22px var(--wm-neon-line), inset 0 0 14px var(--wm-neon-soft); }
  .qt-badge b { font-family: var(--tnum); font-size: 22px; letter-spacing: -0.04em; color: var(--text); line-height: 1; text-shadow: 0 0 10px var(--wm-neon-line); }
  .qt-badge.long b { font-size: 17px; }
  .qt-badge small { color: var(--wm-neon); font-size: 10px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; margin-top: 3px; }
  .qt-chips { display:flex; gap: 6px; overflow-x:auto; padding: 10px 0 2px; scrollbar-width: none; flex: none; }
  .qt-chips::-webkit-scrollbar { display:none; }
  .qt-chips button { flex: none; background: var(--box); border: 1px solid var(--line); border-radius: 999px; color: var(--text); font-size: 13.5px; padding: 7px 13px; cursor:pointer; }
  .qt-chips button.on { border-color: var(--wm-neon); color: var(--wm-neon); background: var(--wm-neon-soft); }
  .qt-filters { flex: none; padding-top: 8px; }
  .qt-frow { display:flex; gap: 6px; overflow-x:auto; padding: 4px 0; scrollbar-width: none; }
  .qt-frow::-webkit-scrollbar { display:none; }
  .qt-frow button { flex: none; background: var(--box); border: 1px solid var(--line); border-radius: 999px; color: var(--muted); font-size: 13.5px; font-weight: 600; padding: 8px 13px; cursor:pointer; }
  .qt-frow button.on { color: var(--text); border-color: var(--wm-neon); background: var(--wm-neon-soft); }
  .qt-frow + .qt-frow button.on { border-color: var(--wm-accent); background: var(--wm-accent-soft); }
  .qt-count { color: var(--faint); font-size: 12px; padding: 8px 4px 2px; }
  .qt-rows { display:flex; flex-direction:column; gap: 3px; margin-top: 12px; border-radius: 18px; overflow: hidden; }
  .qt-srow { background: var(--box); padding: 12px 14px 10px; text-align:center; }
  /* same rule as .qt-hl on the home: the caption is neutral */
  .qt-sl { font-size: 12px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: var(--wm-label, #BCC5D0); }
  .qt-sline { display:flex; align-items:center; justify-content: space-between; gap: 8px; }
  .qt-pm { flex: none; width: 56px; height: 52px; background: none; border: none; color: var(--text); font-size: 30px; font-weight: 300; cursor:pointer; border-radius: 14px; touch-action: manipulation; }
  .qt-pm:active { background: var(--box-2); }
  .qt-sval { flex: 1; min-width: 0; }
  .qt-sval .qt-tv { font-size: 44px; width: 100%; padding: 0; line-height: 1.15; }
  .qt-su { color: var(--faint); font-size: 11.5px; margin-top: -2px; }
  /* the unified rows (draw: sec, segRow, mini, moveCard) */
  .qt-sec { display:flex; align-items:center; justify-content:space-between; }
  .qt-sec small { text-transform:none; letter-spacing:0; font-weight:500; color: var(--faint); }
  .qt-seclink { background:none; border:none; color: var(--wm-accent); font-size: 13px; font-weight: 700; letter-spacing: .02em; padding: 0; cursor:pointer; text-transform:none; }
  .qt-seg2 { display:flex; gap: 6px; margin-top: 8px; }
  .qt-seg2 button { white-space: nowrap; flex:1; min-height: 42px; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; color: var(--muted); font-size: 14px; font-weight: 600; cursor:pointer; padding: 0 6px; }
  /* CHOSEN IS CHOSEN, AND IT IS ONE COLOUR. This was three, two of them
     fixed hexes, so the same control looked different from row to row for
     no reason a user could name. Selected is the accent, everywhere. */
  .qt-seg2 button.on { color: var(--wm-accent); border-color: var(--wm-accent); background: var(--wm-accent-soft); }
  .qt-srow .qt-su { margin-top: 6px; }
  .qt-move2 { text-align:left; }
  /* THE EXERCISE CARD, step 2: the home's row look */
  .qt-mvlist { display:flex; flex-direction:column; gap: 8px; }
  .qt-mc { background: var(--box); border: 1px solid var(--line); border-radius: 18px; padding: 8px; display:flex; flex-direction:column; gap: 4px; }
  .qt-mch, .qt-mcr { display:flex; align-items:center; gap: 8px; min-height: 58px; }
  .qt-mch { gap: 10px; min-height: 80px; }
  .qt-pic { flex: 0 0 64px; width: 64px; height: 64px; border-radius: 14px; background: #fff; border: 0; padding: 0; overflow: hidden; display:grid; place-items:center; cursor:pointer; }
  .qt-pic img { width: 100%; height: 100%; object-fit: contain; }
  .qt-pic.none { background: var(--box-2); color: var(--muted); font-size: 26px; font-weight: 800; }
  .qt-pic.add { background: none; border: 1.5px dashed var(--line); color: var(--wm-accent); font-size: 28px; }
  .qt-nb { flex: 0 0 76px; align-self: stretch; min-height: 78px; display:grid; grid-template-rows: 1fr auto 1fr; border-radius: 14px; background: var(--box-2); border: 1px solid var(--line); overflow: hidden; }
  .qt-nbu, .qt-nbd { background:none; border:0; color: var(--wm-accent); font-size: 12px; line-height: 1; padding: 0; min-height: 22px; cursor:pointer; touch-action: manipulation; }
  .qt-nbu { display:flex; align-items:flex-end; justify-content:center; padding-bottom: 1px; }
  .qt-nbd { display:flex; align-items:flex-start; justify-content:center; padding-top: 1px; }
  .qt-nbu:active, .qt-nbd:active { background: var(--wm-accent-soft, rgba(255,255,255,.06)); }
  .qt-nbv { background:none; border:0; padding: 0; color: var(--text); display:flex; flex-direction:column; align-items:center; cursor:pointer; }
  .qt-nbv b { font-family: var(--tnum); font-size: 28px; font-weight: 800; line-height: 1.05; }
  .qt-nbv small { font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .qt-mcr { min-height: 50px; padding-left: 8px; border-top: 1px solid var(--line); }
  .qt-mcr .qt-hpm { width: 40px; height: 40px; }
  .qt-mcl { flex: 1; min-width: 0; display:flex; flex-direction:column; align-items:flex-start; gap: 3px; }
  .qt-mcn { max-width: 100%; background:none; border:0; padding: 2px 0 0; text-align:left; cursor:pointer; }
  .qt-mcn b { font-size: 14px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: var(--wm-neon); line-height: 1.15;
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: normal; }
  .qt-mcn.empty b { color: var(--wm-accent); text-transform: none; letter-spacing: 0; font-size: 15px; }
  .qt-mtag { height: 24px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--wm-accent); background: none; color: var(--wm-accent); font-family: var(--tnum); font-size: 12.5px; font-weight: 700; cursor:pointer; opacity: .45; }
  .qt-mtag.on { opacity: 1; }
  .qt-hvw.col { flex-direction: column; align-items:center; gap: 0; }
  .qt-hvw.col .qt-hv { line-height: 1.05; }
  .qt-hvw.col small { font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; margin-top: -1px; }
  .qt-mc .qt-ldm { padding: 2px 6px 4px; }
  .qt-mc .qt-mnote { padding: 0 8px 6px; }
  #qtAdd.qt-hexadd { margin-top: 8px; }
  .qt-npseg { display:flex; gap: 6px; justify-content:center; margin: 2px 0 10px; }
  .qt-npseg button { min-width: 110px; height: 42px; border-radius: 999px; border: 1px solid var(--line); background: var(--box-2); color: var(--text); font-size: 14.5px; font-weight: 700; cursor:pointer; }
  .qt-npseg button.on { border-color: var(--wm-accent); color: var(--wm-accent); background: var(--wm-accent-soft, transparent); }
  .qt-mvdel { color: var(--wm-neon); margin: -4px 0 8px; }
  .qt-npfoot { display:block; width:100%; margin-top: 10px; padding: 10px; background:none; border:0; color: var(--wm-neon); font-size: 15px; font-weight: 700; text-align:center; cursor:pointer; }
  .qt-mvlist .qt-mnote { margin: 0 0 6px; }
  .qt-install { position: relative; background: linear-gradient(135deg, var(--wm-accent-soft), transparent 70%), var(--box); border: 1.5px solid var(--wm-accent); border-radius: 18px; padding: 14px 40px 14px 16px; margin-bottom: 12px; display:flex; flex-direction:column; gap: 6px; box-shadow: 0 0 18px var(--wm-accent-soft); }
  .qt-install b { font-size: 16px; } .qt-install small { color: var(--muted); font-size: 13px; }
  .qt-install ol { margin: 2px 0 0; padding-left: 20px; display:flex; flex-direction:column; gap: 5px; font-size: 14.5px; }
  .qt-install .btn { margin-top: 6px; }
  .qt-ishare { width: 15px; height: 18px; vertical-align: -3px; color: var(--wm-accent); margin: 0 2px; }
  .qt-ix { position:absolute; top: 8px; right: 8px; width: 30px; height: 30px; background:none; border:none; color: var(--faint); font-size: 15px; cursor:pointer; }
  .qt-vo2 { display:flex; flex-direction:column; gap: 8px; text-align:left; }
  .qt-vo2p { display:flex; flex-direction:column; gap: 2px; text-align:left; background: var(--bg); border: 1.5px solid var(--line); border-radius: 14px; padding: 11px 14px; color: var(--text); cursor:pointer; font: inherit; }
  .qt-vo2p b { font-size: 16px; } .qt-vo2p small { color: var(--muted); font-size: 13px; }
  .qt-vo2p.on { border-color: var(--wm-accent); background: var(--wm-accent-soft); box-shadow: 0 0 14px var(--wm-accent-soft); }
  .qt-last { width:100%; display:flex; align-items:center; gap: 8px; margin-top: 8px; background: var(--box); border: 1px solid var(--line); border-radius: 14px; padding: 10px 14px; color: var(--text); cursor:pointer; font: inherit; text-align:left; }
  .qt-last span { color: var(--muted); font-size: 13px; flex: 1; } .qt-last b { font-family: var(--tnum); font-size: 14px; } .qt-last i { font-style: normal; color: var(--wm-accent); font-size: 13px; }
  .qt-hist { display:flex; flex-direction:column; gap: 8px; margin-bottom: 12px; text-align:left; }
  .qt-hrow { background: var(--bg); border-radius: 12px; padding: 10px 12px; }
  .qt-hh { display:flex; justify-content:space-between; gap: 8px; } .qt-hh span { font-family: var(--tnum); font-size: 13.5px; }
  .qt-hrow small { display:block; color: var(--muted); font-size: 12px; margin-top: 4px; }
  .qt-mhead { display:flex; align-items:center; gap: 8px; }
  .qt-mname2 { flex:1; min-width:0; display:flex; align-items:center; justify-content:space-between; gap: 8px; background:none; border:none; padding: 2px 0;
    color: var(--text); font-size: 17px; font-weight: 700; text-align:left; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .qt-mname2.empty { color: var(--faint); font-weight: 600; }
  .qt-mname2 span { color: var(--wm-accent); font-size: 15px; flex:none; }
  .qt-mnums { display:flex; gap: 10px; margin-top: 8px; }
  .qt-mini { flex:1; min-width:0; background: var(--bg); border-radius: 12px; padding: 6px 4px 4px; text-align:center; }
  .qt-ml { display:block; font-size: 10.5px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .qt-mline { display:flex; align-items:center; justify-content:space-between; }
  .qt-pm.sm { width: 40px; height: 38px; font-size: 22px; }
  .qt-mv { flex:1; font-family: var(--tnum); font-size: 22px; font-weight: 700; color: var(--text); }
  .qt-mv input { width: 100%; background:none; border:none; text-align:center; color: var(--text); font: inherit; -moz-appearance: textfield; padding: 0; }
  .qt-mv input::-webkit-outer-spin-button, .qt-mv input::-webkit-inner-spin-button { -webkit-appearance:none; }
  .qt-mnote { color: var(--faint); font-size: 12px; margin-top: 7px; font-family: var(--tnum); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .qt-addrow { width:100%; border: none; color: var(--wm-accent); font-size: 15px; font-weight: 700; cursor:pointer; padding: 14px; }
  .qt-more { display:flex; align-items:center; justify-content:center; gap: 8px; width:100%; margin: 14px 0 0; }
  .qt-more i { font-style: normal; font-size: 18px; transform: rotate(90deg); transition: transform .2s; color: var(--muted); }
  .qt-more.open i { transform: rotate(-90deg); }
  .qt-more em { font-style: normal; color: var(--wm-accent); font-size: 13px; }
  .qt-sum { text-align:center; color: var(--muted); font-size: 14px; margin: 0 0 10px; line-height: 1.35; }

  .qt-sheet { position: fixed; inset: 0; z-index: 60; background: rgba(8,10,12,0); display:flex; align-items:flex-end; transition: background .18s; }
  .qt-sheet.open { background: rgba(8,10,12,.62); }
  .qt-sheet-card { width:100%; max-width: 560px; margin: 0 auto; background: var(--bg-2); border-top: 1px solid var(--wm-neon-line);
    border-radius: 22px 22px 0 0; padding: 10px 14px calc(18px + env(safe-area-inset-bottom)); box-shadow: var(--wm-glow-neon);
    transform: translateY(100%); transition: transform .2s cubic-bezier(.22,1,.36,1); }
  .qt-sheet.open .qt-sheet-card { transform: none; }
  .qt-sheet-h { text-align:center; color: var(--muted); font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; padding: 8px 0 10px; }
  .qt-opt { position:relative; width:100%; display:flex; flex-direction:column; text-align:left; background:none; border:none; border-top: 1px solid var(--line);
    color: var(--text); padding: 13px 34px 13px 6px; cursor:pointer; }
  .qt-opt b { font-size: 18px; } .qt-opt small { color: var(--muted); font-size: 13px; margin-top: 2px; }
  .qt-opt.on b { color: var(--wm-accent); }
  .qt-opt i { position:absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--wm-accent); font-style: normal; font-size: 18px; }
  `;
  document.head.appendChild(st);
}
