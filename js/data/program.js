/* ============================================================
   DATA — PROGRAM (your week) + SESSION LIBRARY + PROFILE
   The PROGRAM references sessions by id. The LIBRARY is where new
   day-options get added per category (each grows to its target).
   ============================================================ */

/* Your current week — 5 days, periodized Foundation → Build → Peak */
export const PROGRAM = {
  id: 'main',
  name: 'Foundation Block',
  phases: ['Foundation', 'Build', 'Peak'],
  phaseWeeks: 4,                       // 4 weeks each → 12-week block
  defaultDuration: 30,
  week: [
    { day: 1, sessionId: 'quads_knees' },
    { day: 2, sessionId: 'push_handstand' },
    { day: 3, sessionId: 'hinge_posterior' },
    { day: 4, sessionId: 'pull_frontlever' },
    { day: 5, sessionId: 'full_body_engine' },
  ],
};

/* Library of day-options per category. `target` = how many options we want.
   We add new sessions here over time; the week can swap to any option. */
export const SESSION_LIBRARY = {
  quad:       { label: 'Quad days',          target: '2-3', options: ['quads_knees'] },
  hinge:      { label: 'Glute / Hamstring',  target: '2-3', options: ['hinge_posterior'] },
  push_skill: { label: 'Push + Skill',       target: '2-3', options: ['push_handstand'] },
  push:       { label: 'Push',               target: '2-3', options: [] },
  pull:       { label: 'Pull',               target: '2-3', options: ['pull_frontlever'] },
  push_pull:  { label: 'Push + Pull',        target: '2-3', options: [] },
  full_body:  { label: 'Full Body',          target: '3-4', options: ['full_body_engine'] },
};

/* ---- Rest fillers (non-competing supersets) ----
   A long-rest anchor block with `filler: true` gets a filler attached on the rest timer.
   The engine ROTATES the type per session (mobility → antagonist → core/skill → repeat),
   then picks a specific move — and NEVER one that shares the working block's pattern
   (so the primary muscle still fully rests). Antagonist = the opposite pattern's pool.   */
export const FILLERS = {
  /* Soft on purpose: a filler runs on someone else's rest timer, so nothing
     here may cost them their next working set. Picked from the `mobility: true`
     set, leaving out the ones that build real tension (Loaded Beast, German
     Hang) and the ones that need a rack. */
  mobility: ['cat_cow', 'thoracic_rotation', 'deep_squat_rock', 'leg_swings', 'hip_cars', 'wrist_prep',
             'hip_90_90', 'worlds_greatest_stretch', 'thread_the_needle', 'shoulder_cars',
             'wall_slide', 'frog_rocks', 'couch_stretch', 'kneeling_diagonal_stretch',
             'down_dog_up_dog', 'arm_circles', 'ankle_mobility',
             /* hips and glutes, 8 Dec: the end-of-range ones that cost nothing.
                Jefferson Curl is deliberately absent — it is loaded. */
             'hip_90_90_liftoff', 'shin_box_getup', 'quad_hip_circles', 'fire_hydrant',
             'standing_hip_flexor_raise', 'hinge_wall_drill', 'bw_good_morning', 'lizard_pose',
             'figure_4_stretch', 'supine_twist', 'childs_pose', 'butterfly_rocks', 'happy_baby',
             'down_dog'],
  push:     ['pushup', 'shoulder_tap'],                         // antagonist for PULL anchors
  pull:     ['banded_pullapart', 'scap_pullup', 'ring_row'],    // antagonist for PUSH anchors
  lower:    ['banded_sidewalk', 'single_leg_bridge', 'bird_dog',  // antagonist for UPPER anchors
             'clamshell', 'side_lying_abduction', 'frog_pump', 'glute_bridge'],
  core:     ['hollow_hold', 'hollow_rocks', 'dragon_flag'],     // core/skill filler
};
/* opposite-pattern map for the antagonist pick */
export const ANTAGONIST = { push: 'pull', pull: 'push', upper: 'lower', lower: 'core', quad: 'core', hinge: 'core', glute: 'core' };

/* ---- SECOND USER · beginner program ----
   2 lifting days + 2 mobility days, plus sport and daily walks tracked as
   habits (not as sessions). Deliberately the SAME 4 workouts every week:
   nothing to memorise, nothing to choose. They are not all on
   non-consecutive days any more, because the midweek belongs to his sport,
   so the schedule pairs Mon/Tue and Sat/Sun, a lift first and the mobility
   day after it. */
export const BEGINNER_PROGRAM = {
  id: 'beginner_return',
  name: 'Come Back Strong',
  phases: ['Show up'],
  phaseWeeks: 52,
  defaultDuration: 45,
  fixed: true,                         // never rescaled by a duration picker
  introWeeks: 2,                       // weeks 1-2: the extra pairs default to "skip" (still visible)
  /* 2 lifting days + 2 mobility days, placed around his sport.
     He plays soccer Wednesday and Friday and basketball Thursday, so the
     midweek is already three hard days on his legs. That leaves Mon, Tue,
     Sat, Sun, and the order puts a lift first and the mobility day right
     after it, which is also the day before the sport block starts. */
  week: [
    { day: 1, sessionId: 'b_upper_1',   kind: 'strength' },   // Mon
    { day: 2, sessionId: 'b_mob_hips',  kind: 'mobility' },   // Tue
    { day: 3, sessionId: 'b_full_3',    kind: 'strength' },   // Sat
    { day: 4, sessionId: 'b_mob_upper', kind: 'mobility' },   // Sun
  ],
  /* weekday per week slot (0 = Sunday), in week order. */
  schedules: {
    sport: { label: 'Mon · Tue · Sat · Sun', days: [1, 2, 6, 0],
             note: 'Around soccer Wed and Fri, basketball Thu' },
    open:  { label: 'Mon · Tue · Thu · Sat', days: [1, 2, 4, 6],
             note: 'For a week with no sport' },
  },
  defaultSchedule: 'sport',
  habits: [
    { id: 'walk',    label: '20 min walk after a meal',    daily: true },
    { id: 'no8pm',   label: 'No eating after 8pm',         daily: true },
    { id: 'protein', label: 'First meal was high protein', daily: true },
    { id: 'sport',   label: 'Sport session',               daily: false, note: 'soccer Wed and Fri, basketball Thu' },
  ],
  longWalk: 'One 1-hour walk on Saturday or Sunday',
};

/* All programs, by id. A user record points at one of these. */
export const PROGRAMS = {
  main: PROGRAM,
  beginner_return: BEGINNER_PROGRAM,
};

/* You — drives defaults, equipment filtering, units, constraints */
export const PROFILE = {
  units: 'lb',                         // kg ⇄ lb toggle, global
  equipment: ['bw', 'db', 'bb', 'rings', 'parallettes', 'band', 'vest', 'slantboard', 'rack', 'pullupbar', 'bench', 'sliders'],
  // no kettlebell — KB movements substitute to dumbbell
  constraints: { forearm: 'supinated_neutral' },
  goals: [
    { id: 'lower_size',   name: 'Lower-body size',           focus: 'high' },
    { id: 'strength',     name: 'Strength (upper + lower)',  focus: 'high' },
    { id: 'endurance',    name: 'Rep-max endurance',         focus: 'med'  },
    { id: 'conditioning', name: 'Zone-5 conditioning',       focus: 'med'  },
    { id: 'skill',        name: 'Skills (handstand / front lever)', focus: 'high' },
    { id: 'mobility',     name: 'Mobility / into the stretch', focus: 'low' },
  ],
};

/* Second user — full commercial gym, knee under rehab.
   `gymLibrary: true` is what unlocks the machine/cable movements in
   exercises-gym.js; without it they stay hidden, which is what keeps
   the two libraries from bleeding into each other. */
export const BEGINNER_PROFILE = {
  units: 'lb',
  gymLibrary: true,                    // unlocks the machine/cable movements
  equipment: ['bw', 'db', 'bb', 'band', 'bench', 'rack', 'pullupbar', 'machine', 'cable', 'kb', 'mat'],
  constraints: { knee: 'no running, no jumping, no deep knee flexion under load' },
  goals: [
    { id: 'habit',    name: 'Show up 4 times a week',        focus: 'high' },
    { id: 'muscle',   name: 'Build muscle, armour the joints', focus: 'high' },
    { id: 'fat_loss', name: 'Lose weight over time',        focus: 'med' },
  ],
};
