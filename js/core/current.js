/* ============================================================
   THE CURRENT PROGRAM — one answer, and every screen asks it.

   THE PROBLEM THIS ENDS.

   This app had two answers to "what am I training this week", and which
   one you got depended on which page you happened to be looking at.

       dashboard.html   read the program the coach RELEASED
       js/screens/*     read a hardcoded Foundation Block from
                        js/data/program.js and js/data/sessions.js

   So the dashboard showed The Fundamentals and the app's own week screen
   showed somebody else's five-day block, on the same device, a tap apart.
   Finish a workout and you landed on the wrong one — which is exactly the
   moment a person looks at their program.

   Only app.js had ever been taught about the released program, and only
   for the single job of starting a workout. Everything else was still
   reading the file that shipped with the repo.

   Now: the released program is resolved ONCE at boot and held here, and
   every screen reads it through program() and sessions(). The built-in
   pair is what those return when a person has no released program — a
   fallback, which is what it always should have been.

   WHY IT RESOLVES ONCE, SYNCHRONOUSLY AFTERWARDS.

   The same reason identity does, and the reason is written at the top of
   js/users.js: reading a program is async, and if every screen had to
   await one then every screen would need a "not loaded yet" state, and
   a render that lands first would draw an empty week and call it the
   truth. app.js awaits this at boot, before anything renders. After that
   the answer is a synchronous call.

   THE OBJECTS ARE LIVE, NOT COPIES. js/screens/program.js builds a day
   and writes it straight into the session map. That still works, and it
   only works because these return the real object.
   ============================================================ */
import { PROGRAM as BUILTIN_PROGRAM } from '../data/program.js';
import { SESSIONS as BUILTIN_SESSIONS } from '../data/sessions.js';
import { parsePrescription } from '../program-adapter.js';
import { storage } from './storage.js';

let PROG = null;      // PROGRAM-shaped, or null for "use the built-in"
let SESS = null;      // SESSIONS-shaped, or null

/* The console writes a coach's words; the app sorts and styles by its own.
   Same map the runner's adapter uses, and for the same reason: Hold and
   Move have no runner equivalent and are not invented, they are the
   closest honest match. */
const ROLE = { Prime: 'Primer', Work: 'Work', Finish: 'Finisher', Hold: 'Work', Move: 'Mobility' };

/* The console's word for a block, in the runner's vocabulary. Both lists
   are short and neither is going to grow quietly, so this is written out
   rather than guessed at by lowercasing. */
const FORMAT = {
  Straight: 'straight', Superset: 'superset', Circuit: 'circuit',
  EMOM: 'emom', AMRAP: 'amrap', Tabata: 'tabata',
  Tempo: 'tempo', 'Rest-pause': 'rest_pause', Hold: 'isometric',
  Test: 'max_test', Volume: 'volume',
};

/* THE TWO SIDES SPELL THE SAME IDEAS DIFFERENTLY.

   The console's editor names a block's settings the way its own boxes are
   labelled: a Tabata has `work` and `off`, an AMRAP has a `cap`, an EMOM
   has an `interval` and a length in `mins`. The runner reads them off the
   block using ITS names: `work` and `rest`, `minutes`, and a round count.

   Those were never reconciled. `...b.cfg` spread the console's words onto
   the block and the runner looked for its own, found nothing, and used a
   default — so four of the seven settings a coach can type went nowhere.
   An EMOM written as twelve minutes on a ninety-second interval ran at
   sixty seconds, a Tabata's rest was always ten, an AMRAP's cap was
   always five. Nothing threw, because a missing field and a field that
   happens to equal the default look identical from the outside.

   This is the translation, in one place, per type. It is the only thing
   allowed to know both vocabularies. */
function runnerCfg(type, cfg, nItems) {
  const c = cfg || {};
  const n = Math.max(1, nItems || 1);
  switch (type) {
    case 'Superset': return { rounds: c.rounds, rest: c.rest };
    /* a circuit's rest is between ROUNDS, and that is what the runner
       calls it — `rest` on a circuit means something else there */
    case 'Circuit':  return { rounds: c.rounds, roundRest: c.rest };
    case 'AMRAP':    return { minutes: c.cap };
    case 'Tabata':   return { rounds: c.rounds, work: c.work, rest: c.off };
    /* The runner has no notion of "twelve minutes of EMOM": it counts
       intervals, cycling the items, `rounds` times through. So the
       coach's length becomes the round count that fills it. */
    case 'EMOM': {
      const iv = c.interval || 60;
      const mins = c.mins;
      return { work: iv, rest: 0,
               ...(mins ? { rounds: Math.max(1, Math.round((mins * 60) / (iv * n))) } : {}) };
    }
    default: return {};
  }
}

/* One console day, in the shape the screens already understand.

   The console writes prose — "3 × 8 each side" — and the screens want
   numbers. parsePrescription is the one place that translation happens,
   so it happens here too rather than growing a second dialect. A
   prescription it cannot read keeps its text and simply carries no
   numbers, which is the same promise the runner makes. */
/* A1, A2, B1, B2 — THE SAME IDEA UNDER TWO NAMES.

   The console groups a superset by writing `sg` on each row; the runner
   labels the movement you are on with `item.pair`. Neither knew about the
   other, so the brackets a coach drew in the builder reached the app as
   nothing at all and every movement in a superset ran unlabelled.

   The grouping becomes the label here. What it does NOT yet do is make
   the runner rest between one pair and the next: renderSuperset walks
   every item in the block before it rests, so a block holding two pairs
   is still run as one long set. The label is right; the execution is the
   next piece of work, and it is a real one rather than a rename. */
/* `base` carries the lettering across blocks, so a day of four superset
   blocks reads A, B, C, D the way the coach named them, not A four times. */
function pairLabels(items, base = 0) {
  const order = [], seen = new Map();
  for (const it of items) {
    if (it.sg == null) { order.push(null); continue; }
    if (!seen.has(it.sg)) seen.set(it.sg, { letter: String.fromCharCode(65 + base + seen.size), n: 0 });
    const g = seen.get(it.sg);
    order.push(g.letter + (++g.n));
  }
  /* a "group" of one is not a superset and gets no label */
  const counts = {};
  order.forEach(l => { if (l) counts[l[0]] = (counts[l[0]] || 0) + 1; });
  return order.map(l => (l && counts[l[0]] > 1) ? l : null);
}

function toSession(dayId, day, fixed) {
  let letters = 0;
  const labelsFor = (day.blocks || []).map(b => {
    const l = pairLabels(b.items || [], letters);
    letters += new Set(l.filter(Boolean).map(x => x[0])).size;
    return l;
  });
  const blocks = (day.blocks || []).map((b, i) => ({
    id: `${dayId}b${i}`,
    role: ROLE[b.role] || 'Work',
    /* A BLOCK CAN SAY WHAT KIND OF BLOCK IT IS NOW.

       This was hardcoded to 'straight' with a comment saying the console
       had no way to say "circuit" — true when it was written, and the
       reason a program could only ever be sets and reps. The runner has
       supported emom, amrap, circuit, tabata and the rest all along
       (js/data/formats.js); nothing could reach them.

       A block that says nothing is still straight sets, which is the
       right default and what every existing program means. */
    format: FORMAT[b.type] || 'straight',
    /* translated into the runner's words, not spread in the console's */
    ...runnerCfg(b.type, b.cfg, (b.items || []).length),
    name: b.name || b.role || 'Block',
    note: b.note || '',
    /* `minutes` is the AMRAP's cap to the runner and the block's length to
       everything else. runnerCfg has already set it for an AMRAP, so this
       must not overwrite that with the block's display minutes. */
    ...(b.type === 'AMRAP' ? {} : { minutes: +b.mins || 0 }),
    /* A HUMAN CHOSE THIS NUMBER. blockMinutes() estimates a block's length
       from sets, reps and rest, which is right for a session assembled by
       the app and wrong for one a coach wrote: they already said how long
       it takes. Without this the day screen re-derived 27 minutes for a
       session the dashboard calls 40, which is two numbers for one thing. */
    coachMinutes: +b.mins > 0,
    items: (b.items || []).map((it, j) => {
      const p = parsePrescription(it.pres);
      const o = { ex: it.ex, note: it.note || '', pres: p.raw };
      const lbl = labelsFor[i][j];
      if (lbl) o.pair = lbl;
      if (p.sets != null) o.sets = p.sets;
      if (p.reps != null) o.reps = p.reps;
      /* "10-15" is the target; the runner prints repsText as "aim 10-15"
         and fell back to the bottom of the range without it */
      if (p.repsMax != null) o.repsText = `${p.reps}-${p.repsMax}`;
      if (p.hold != null) o.hold = p.hold;
      /* A PRESCRIPTION IN SECONDS MAKES IT A TIMED MOVEMENT, whatever the
         library calls it.

         resolve.js was built for this — it spreads the session item OVER
         the library record and its own comment names the case: "a session
         may override the library measure (e.g. Dead Bug held for 30s
         instead of counted in reps)". Nothing ever sent the override. So
         `hold: 30` arrived on a movement the library measures in reps, the
         runner asked `measure === 'hold'`, got false, went to the reps
         branch and found no rep count.

         It showed a target of ZERO. Eight movements across four programs
         were doing this, three of them in a client's live day 3, and it
         has never once thrown. */
      if (p.hold != null) o.measure = 'hold';
      else if (p.reps != null) o.measure = 'reps';
      /* An em-dash means "as many as you get" — a real answer inside a
         Tabata or an AMRAP, where the clock decides and a rep target
         would be a lie. The parser has always produced this flag and
         this path dropped it, so the distinction between "no target on
         purpose" and "no target by accident" did not survive the trip.
         Nothing reads it yet; carrying it is what makes it possible to. */
      if (p.untargeted) o.untargeted = true;
      /* SCALED TO A TESTED MAX. "1 × max", "4 sets · 90/80/70/60% of max",
         "EMOM · 15–25% of max per minute" carry no fixed number — the
         person's own max set does. The parser reads them as open sets and
         keeps these fields; carry them so the Day screen shows the coach's
         own phrasing (describeItem) and a resolver can fill in reps once a
         max is on file. Dropped here, they never leave the parser. */
      if (p.maxEffort) o.maxEffort = true;
      if (p.pctOfMax) o.pctOfMax = p.pctOfMax;
      if (p.pctOfMaxRange) o.pctOfMaxRange = p.pctOfMaxRange;
      if (p.emom) o.emom = true;
      if (p.perSide) o.perSide = true;
      /* WHICH SIDE, when the coach named one. `perSide` is one set covering
         both; `side` is a row that IS the left one, with its own row for the
         right underneath. The runner and the day screen have both read
         `it.side` all along — it never arrived, because the port was
         flattening a named side into "each side" before it got here. */
      if (p.side) o.side = p.side;
      /* WHAT THE COACH PRESCRIBED, AS OPPOSED TO WHAT THE PERSON DID.

         The runner has always shown a weight box on a weighted movement
         and always filled it from the last set that person logged — which
         is right for a movement they have done and empty for one they
         have not. A coach can now say "start at forty", and js/runner
         seeds the field with it when there is no history to beat.

         `tempo` needed nothing on the runner's side: it has printed
         item.tempo beside the movement all along, and nothing upstream
         ever put one there. */
      if (it.weight != null) o.weight = it.weight;
      if (it.tempo) o.tempo = it.tempo;
      /* HOW LONG HE RESTS IS A PRESCRIPTION, NOT A PREFERENCE.

         This object is built field by field, and `rest` was simply never
         among them. Both readers want it: describeItem prints "rest 2:00"
         and blockMinutes costs the block by it, and with nothing there both
         fall back to 60 seconds. So every rest a coach has ever typed ran
         as one minute, silently, and the day screen quoted a length built
         on the same wrong number. It matters more than it looks: the
         console moves a block's rest down onto its rows when it normalises
         a superset or a circuit, so this field is where all coach rests
         now live. */
      if (it.rest != null) o.rest = it.rest;
      /* SETS THAT ARE NOT ALL THE SAME. `pres` can only say "four sets of
         five", and a top set with three back-offs is not that. When the
         console has written a per-set plan it travels as one, and the
         runner reads the entry for the set the person is on; `sets` and
         `reps` stay in step with it so everything that has not learned
         about plans still gets a true summary. */
      if (Array.isArray(it.plan) && it.plan.length) {
        o.plan = it.plan.map(st => ({ ...(st.v != null ? { reps: st.v } : {}),
                                      ...(st.w != null ? { weight: st.w } : {}) }));
        o.sets = it.plan.length;
      }
      return o;
    }),
  })).filter(b => b.items.length);

  return {
    id: dayId,
    name: day.name || 'Session',
    /* The console's tag is the one line describing what a day IS -
       "lower · squat", "upper · bench". Both of these are display only
       (the week row's subtitle, the day screen's chips), so the tag is
       the honest thing to put in them rather than an invented grouping. */
    category: day.tag || null,
    pattern: day.tag || null,
    coreDominant: false,
    tags: day.tag ? [day.tag] : [],
    why: day.why || '',
    /* A coach wrote these numbers. `fixed` is what stops the duration
       scaler quietly turning 4 x 5 into 3 x 5 because somebody picked a
       shorter session — and the program file itself says whether that is
       allowed, so this asks it rather than deciding. */
    fixed,
    blocks,
  };
}

/**
 * Resolve this person's program once. Awaited by app.js at boot, before
 * anything renders. Returns true when a released program was found.
 */
export async function loadCurrentProgram(uid) {
  PROG = null; SESS = null;
  try {
    if (!uid) return false;
    const prg = await storage().getProgram(uid);
    const raw = prg && prg.profile && prg.profile.raw;
    if (!raw || !raw.days || !Object.keys(raw.days).length) return false;

    const sessions = {};
    const week = [];
    Object.entries(raw.days).forEach(([id, day], i) => {
      sessions[id] = toSession(id, day, !!raw.fixed);
      week.push({ day: i + 1, sessionId: id });
    });

    SESS = sessions;
    PROG = {
      id: raw.from || 'released',
      name: raw.name || prg.name || 'Your program',
      phases: ['Foundation', 'Build', 'Peak'],
      phaseWeeks: 4,
      defaultDuration: +raw.duration || 30,
      week,
    };
    return true;
  } catch (e) {
    /* A program we cannot read must not stop the app opening. The built-in
       pair is still there and the person still gets a working screen. */
    console.warn('[program] could not read the released program', e);
    PROG = null; SESS = null;
    return false;
  }
}

/** The week. The released one if there is one, the built-in otherwise. */
export function program() { return PROG || BUILTIN_PROGRAM; }

/** The sessions that week refers to, from the same source. */
export function sessions() { return SESS || BUILTIN_SESSIONS; }

/** True when the person is on a program a coach actually wrote for them. */
export function isReleased() { return !!PROG; }
