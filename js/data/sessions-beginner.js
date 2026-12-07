/* ============================================================
   DATA — BEGINNER SESSION LIBRARY (second user)
   Same block/format schema as sessions.js, so the existing
   resolver + work-mode player run these with no special casing.

   Session flags used here:
     fixed: true        never rescale by duration — same workout every week
     coachMode: true    turn on notes / knee flag / end-of-session feedback
     intro: true        this session takes part in the week 1–2 ramp-in

   Item extras used here:
     repsText  display string for a rep range ('10-15') — the numeric
               `reps` stays as the pre-filled default in the logger
     pair      'A1' | 'A2' … superset pairing label
     zone      grouping + equipment name for the Day 2 circuit
     subs      explicit swap options offered before the generic library
     name      overrides the library name for this session only
     measure   overrides the library measure (e.g. a rep move held for time)
     fromWeek  block only appears from that week onward (ramp-in)
   ============================================================ */

/* ---- Warm-up A (Day 1, and the upper day in the library) ---- */
const WARMUP_A = [
  {
    role: 'Primer', format: 'circuit', name: 'Warm-up A · Loosen up', note: 'Never rushed, but no stopping. Flow straight through. This is the part that protects the joints.',
    rounds: 1, transition: 8, roundRest: 0,
    items: [
      { ex: 'arm_circles', reps: 20, noPR: true, note: '10 forward, 10 back, one arm at a time' },
      { ex: 'down_dog_up_dog', reps: 5, noPR: true, note: '5 sec hold at each end', subs: ['down_dog_up_dog_bar'] },
      { ex: 'hip_90_90', reps: 8, noPR: true, note: 'Knee-friendly hip opener', subs: ['worlds_greatest_stretch', 'cat_cow'] },
    ],
  },
  {
    role: 'Primer', format: 'circuit', name: 'Warm-up A · Circuit', note: '3 rounds, continuous. No rest inside a round',
    rounds: 3, transition: 8, roundRest: 0,
    items: [
      { ex: 'pushup', reps: 4, repsText: '3-5', noPR: true,
        cue: 'Hands under your shoulders, body in one straight line. Chest to the floor, press back up. Do them on a bar or bench if the floor is too hard right now.', subs: ['incline_push_up', 'pushup_on_dumbbells', 'straight_bar_push_up'] },
      { ex: 'dead_hang', hold: 20, noPR: true, cue: 'Just hang from the bar with straight arms and let your shoulders stretch out. Feet can touch the floor if you need them to.' },
      { ex: 'banded_pullapart', reps: 12, repsText: '10-15', noPR: true, cue: 'Band in both hands, arms straight out in front. Pull it apart until your arms are wide, squeezing your shoulder blades together. Slow back. No band? Swap to the Superman.', subs: ['superman'] },
      { ex: 'mountain_climber', reps: 10, noPR: true, cue: 'Push-up position. Bring one knee toward your chest, then swap. Keep your hips low. Swap it for the standing march if this bothers the knee.', subs: ['high_knee_march'] },
      { ex: 'glute_bridge', reps: 12, noPR: true,
        cue: 'On your back, knees bent, feet flat. Push through the heels, lift the hips, squeeze the glutes at the top. Wakes the hips up before you squat and hinge.' },
    ],
  },
];

/* ---- Warm-up B (Day 2 circuit) ---- */
const WARMUP_B = [
  {
    role: 'Primer', format: 'circuit', name: 'Warm-up B · Sequence 1', note: 'Flow straight through, no stopping.',
    rounds: 1, transition: 8, roundRest: 0,
    items: [
      { ex: 'arm_circles', reps: 20, noPR: true, note: '10 forward, 10 back, one arm at a time' },
      { ex: 'down_dog_up_dog', reps: 5, noPR: true, note: '5 sec hold at each end', subs: ['down_dog_up_dog_bar'] },
      { ex: 'hip_90_90', reps: 8, noPR: true, note: 'Knee-friendly hip opener', subs: ['worlds_greatest_stretch', 'cat_cow'] },
    ],
  },
  {
    role: 'Primer', format: 'circuit', name: 'Warm-up B · Sequence 2', note: '2 rounds, continuous. No rest inside a round',
    rounds: 2, transition: 8, roundRest: 0,
    items: [
      { ex: 'banded_sidewalk', name: 'Banded Side-Step March', hold: 60, noPR: true,
        cue: 'Band around your legs, stay low in a quarter-squat, step sideways without letting your feet click together. 60 seconds, back and forth.' },
      { ex: 'pushup', reps: 4, repsText: '3-5', noPR: true,
        cue: 'Hands under your shoulders, body in one straight line. Chest to the floor, press back up. Do them on a bar or bench if the floor is too hard right now.', subs: ['incline_push_up', 'pushup_on_dumbbells', 'straight_bar_push_up'] },
      { ex: 'dead_hang', hold: 20, noPR: true, cue: 'Just hang from the bar with straight arms and let your shoulders stretch out. Feet can touch the floor if you need them to.' },
      { ex: 'superman', reps: 12, repsText: '10-15', noPR: true, name: 'Superman',
        cue: 'Lie face down, arms stretched out in front, thumbs pointing up. Lift your arms, chest, and legs off the floor together, hold a second, lower with control. Hits the glutes, back and shoulders. Have a band? Swap to pull-aparts.', subs: ['banded_pullapart'] },
      { ex: 'mountain_climber', reps: 10, noPR: true, cue: 'Push-up position. Bring one knee toward your chest, then swap. Keep your hips low. Swap it for the standing march if this bothers the knee.', subs: ['high_knee_march'] },
    ],
  },
];

export const BEGINNER_SESSIONS = {

  /* ================= DAY 1 · FULL BODY ================= */
  b_upper_1: {
    id: 'b_upper_1', name: 'Day 1 · Full Body', category: 'full_body', pattern: 'full',
    fixed: true, coachMode: true, locked: true, tags: ['full body', 'supersets'],
    blocks: [
      ...WARMUP_A,
      {
        role: 'Work', format: 'superset', name: 'A · Push-Ups + Lat Pulldown',
        note: 'A1 straight into A2 with no rest, then rest 75 sec, then go again.',
        rounds: 3, rest: 75, transition: 5, anchor: true, optional: true,
        items: [
          { ex: 'straight_bar_push_up', pair: 'A1', reps: 12, repsText: '10-15', name: 'Straight Bar Push-Up', load: 'bw',
            cue: 'Set a bar in the rack about waist height. Hands on the bar, body straight, walk your feet back. Chest to the bar, press away. The lower the bar, the harder it gets.',
            subs: ['pushup_on_dumbbells', 'incline_push_up', 'knee_push_up'] },
          { ex: 'lat_pulldown', pair: 'A2', reps: 10 },
        ],
      },
      {
        role: 'Work', format: 'superset', name: 'B · Bench Squat + Cable Row',
        note: 'B1 straight into B2 with no rest, then rest 75 sec.',
        rounds: 3, rest: 75, transition: 5, anchor: true, optional: true,
        items: [
          { ex: 'box_squat', pair: 'B1', name: 'Bench Squat', reps: 10,
            cue: 'Stand in front of a bench, feet a bit wider than the hips. Sit back until you just touch it, then stand. Touch, do not drop. The bench sets the depth so the knee never goes deeper than it should.',
            subs: ['wall_sit', 'spanish_squat'] },
          { ex: 'seated_cable_row', pair: 'B2', reps: 10 },
        ],
      },
      {
        role: 'Work', format: 'superset', name: 'C · Dip + RDL + Lateral Raise',
        note: '3 in a row, no rest between them, then rest 75 sec. Nothing here fights the others, so it is one long effort rather than 3 hard ones.',
        rounds: 3, rest: 75, transition: 5, anchor: true, optional: true,
        items: [
          { ex: 'assisted_dip', pair: 'C1', reps: 8, note: 'Take one plate off the assist when 8 feels easy.' },
          { ex: 'db_rdl', pair: 'C2', reps: 10, name: 'DB Romanian Deadlift',
            cue: 'Push your hips back and slide the dumbbells down the front of your legs. Knees almost straight. Feel the stretch behind your thighs, then stand tall.' },
          { ex: 'lateral_raise', pair: 'C3', reps: 12 },
        ],
      },
      {
        role: 'Work', format: 'superset', name: 'D · Reverse Fly + Curl',
        note: 'D1 into D2, no rest, then 75 sec. Reverse fly is never heavy, light and slow.',
        rounds: 3, rest: 75, transition: 5, optional: true, extra: true,
        items: [
          { ex: 'reverse_fly', pair: 'D1', reps: 12, repsText: '12-15',
            cue: 'Chest flat on an incline bench, light dumbbells hanging. Arms almost straight, raise them out wide to the sides, squeeze the back of your shoulders, lower slowly. Light weight, always.',
            subs: ['rear_delt_row', 'face_pull', 'cable_rear_delt_fly', 'prone_ytw'] },
          { ex: 'barbell_curl', pair: 'D2', reps: 12 },
        ],
      },
      {
        role: 'Finisher', format: 'circuit', name: 'Finisher · Kettlebell Swings',
        note: '3 rounds of 12, rest 20 sec between rounds.', optional: true,
        rounds: 3, transition: 0, roundRest: 20,
        items: [{ ex: 'kb_swing', reps: 12, note: 'Snap the hips. The arms are just rope. Start 12-16 kg.' }],
      },
    ],
  },

  /* ================= UPPER · MACHINES (in the library, out of the week)
     Not named for a day slot any more: the week's second lifting day is the
     circuit, and two sessions both called "Day 2" is how the wrong one gets
     released. ================= */
  b_upper_2: {
    id: 'b_upper_2', name: 'Upper · Machines', category: 'upper', pattern: 'upper',
    fixed: true, coachMode: true, locked: true, tags: ['upper', 'supersets'],
    blocks: [
      ...WARMUP_A,
      {
        role: 'Work', format: 'superset', name: 'A · Chest Press + Row',
        note: 'A1 into A2, no rest, then rest 75 sec.',
        rounds: 3, rest: 75, transition: 5, anchor: true, optional: true,
        items: [
          { ex: 'chest_press_machine', pair: 'A1', reps: 10 },
          { ex: 'chest_supported_row', pair: 'A2', reps: 12 },
        ],
      },
      {
        role: 'Work', format: 'superset', name: 'B · Shoulder Press + Pullover',
        note: 'B1 into B2, no rest, then rest 75 sec.',
        rounds: 3, rest: 75, transition: 5, anchor: true, optional: true,
        items: [
          { ex: 'shoulder_press_machine', pair: 'B1', reps: 10 },
          { ex: 'db_pullover', pair: 'B2', reps: 12,
            cue: 'Lie on the bench, elbows slightly bent and fixed. Lower the dumbbell to about head level only. Feel the stretch in the lats and ribs, not deep in the shoulder. Start light, 20-25 lb.' },
        ],
      },
      {
        role: 'Work', format: 'superset', name: 'C · Back Extension + Dip Hold',
        note: 'C1 into C2, no rest, then rest 75 sec.', optional: true, extra: true,
        rounds: 3, rest: 75, transition: 5,
        items: [
          { ex: 'back_extension_45', pair: 'C1', reps: 12 },
          { ex: 'dip_support_hold', pair: 'C2', hold: 20, cue: 'Hold yourself up on the dip bars with your arms locked straight. Shoulders pushed down, chest tall. Just hold, no bending.' },
        ],
      },
      {
        role: 'Finisher', format: 'circuit', name: "Finisher · Farmer's Carry",
        note: '4 rounds · walk 30-40 m · rest 45-60 sec between rounds. No straps, grip is the point. Start 40-50 lb per hand.', optional: true,
        rounds: 4, transition: 0, roundRest: 60,
        items: [
          { ex: 'farmers_carry', hold: 40, name: "Farmer's Carry", noPR: true,
            cue: 'A dumbbell in each hand, no straps. Walk tall, shoulders back, 30-40 m. Set them down when the round is done, not when your grip fails. Slipping early means go lighter.' },
        ],
      },
    ],
  },

  /* ================= DAY 2 · FULL BODY CIRCUIT (the HIIT-ish day) ================= */
  b_full_3: {
    id: 'b_full_3', name: 'Day 2 · Circuit', category: 'full_body', pattern: 'full',
    fixed: true, coachMode: true, locked: true, tags: ['full body', 'circuit'],
    blocks: [
      ...WARMUP_B,
      {
        role: 'Work', format: 'circuit', name: 'Full Body Circuit',
        note: 'Straight through, 3-5 rounds. Rest 90 sec between rounds ONLY, no rest between exercises. One pair of dumbbells: start 25-30 lb per hand (the shoulder press is the limiter). The RDL and row will feel light on purpose for now, and that is fine for the first month.',
        rounds: 4, transition: 8, roundRest: 90, anchor: true, optional: true,
        items: [
          { ex: 'db_rdl', reps: 8, name: 'DB Romanian Deadlift',
            cue: 'Push your hips back, slide the dumbbells down the front of your legs, knees almost straight. Feel the stretch behind your thighs, then stand tall.' },
          { ex: 'db_shoulder_press', reps: 6,
            cue: 'Sit or stand tall, dumbbells at shoulder height. Press straight overhead, ribs down. Lower to ear height under control. This is the one that sets your weight.' },
          { ex: 'bent_over_row', reps: 6, name: 'DB Bent-Over Row',
            cue: 'Hinge at the hips, flat back, dumbbells hanging. Row them to your ribs, squeeze the shoulder blades, lower slowly. No jerking.' },
          { ex: 'pushup_on_dumbbells', reps: 6, name: 'DB Push-Ups',
            cue: 'Hands gripping the two dumbbells on the floor so your wrists stay straight. Body in one line, chest down between them, press back up.',
            subs: ['incline_push_up', 'straight_bar_push_up'] },
          { ex: 'forearm_plank', hold: 30, name: 'Plank Hold',
            cue: 'Elbows under your shoulders, body in one straight line. Squeeze your glutes so your hips do not sag. Breathe.', subs: ['incline_plank'] },
          { ex: 'wall_sit', hold: 30, name: 'Wall Sit',
            cue: 'Back flat on the wall, slide down until your thighs are somewhere comfortable. The higher you stay, the easier on the knee. Hold still.',
            subs: ['spanish_squat', 'banded_tke'] },
        ],
      },
      {
        role: 'Finisher', format: 'circuit', name: 'Finisher · Core Circuit',
        note: '30 sec each, no rest between exercises. 2-3 rounds, 45 sec between rounds.', optional: true,
        rounds: 3, transition: 0, roundRest: 45,
        items: [
          { ex: 'dead_bug', measure: 'hold', hold: 30, cue: 'On your back, arms up, knees over hips. Lower one arm and the opposite leg slowly, then swap. Keep your low back pressed into the floor.' },
          { ex: 'side_plank', measure: 'hold', hold: 30, side: 'L', cue: 'On your side, elbow under your shoulder, knees bent at 90°. Lift your hip so your body is one line. Do not let it sag.', subs: ['incline_side_plank'] },
          { ex: 'side_plank', measure: 'hold', hold: 30, side: 'R', cue: 'On your side, elbow under your shoulder, knees bent at 90°. Lift your hip so your body is one line. Do not let it sag.', subs: ['incline_side_plank'] },
          { ex: 'bird_dog', measure: 'hold', hold: 30, cue: 'On hands and knees. Reach one arm forward and the opposite leg back, hold a beat, swap. Do not let your hips tip.' },
          { ex: 'lying_leg_raise', measure: 'hold', hold: 30, name: 'Leg Raises', cue: 'On your back, hands under your hips. Lift both legs up, lower them slowly. Stop before your low back lifts off the floor.' },
        ],
      },
    ],
  },

  /* ================= MOBILITY A - HIPS AND LOWER BACK =================
     The brief: hips, lower back, shoulders. This one owns hips and lower
     back. Tight hip flexors tilt the pelvis and load the lumbar, weak
     glutes make the lower back do their job, and a hip that will not
     rotate makes the spine rotate instead, so those three are the spine
     of the session. Nothing bends the knee deeply under load. */
  b_mob_hips: {
    id: 'b_mob_hips', name: 'Mobility - Hips, Back + Core', category: 'mobility', pattern: 'full',
    fixed: true, coachMode: true, locked: true, mobility: true, tags: ['mobility', 'hips', 'lower back'],
    blocks: [
      {
        role: 'Work', format: 'circuit', name: 'Hips and Lower Back Flow',
        note: '2 rounds, straight through. Easy pace, breathe out as you go into each one. Nothing should pinch. If it does, use less range.',
        rounds: 2, transition: 8, roundRest: 0, anchor: true,
        items: [
          { ex: 'cat_cow', reps: 10, noPR: true,
            cue: 'On hands and knees. Round your back up to the ceiling, then let it sag and lift your chest. Slow, follow your breath. This wakes the lower back up.' },
          { ex: 'hip_90_90', reps: 8, noPR: true,
            cue: 'Sit with both knees bent to about 90 degrees, one shin in front, one out to the side. Rotate your hips to swap sides. A hip that rotates means the lower back does not have to.',
            subs: ['worlds_greatest_stretch'] },
          { ex: 'hip_flexor_stretch', hold: 40, noPR: true,
            cue: 'Half-kneeling, back knee on something soft. Squeeze the back glute and push your hips forward a little. 20 seconds each side. Tight hip flexors pull the lower back into an arch, so this one matters most.' },
          { ex: 'glute_bridge', reps: 12, noPR: true,
            cue: 'On your back, knees bent, feet flat. Push through your heels and lift your hips, squeeze the glutes hard at the top, lower slow. Strong glutes take the work off your lower back.' },
          { ex: 'bird_dog', reps: 10, noPR: true,
            cue: 'On hands and knees. Reach one arm forward and the opposite leg back, hold 2 seconds, swap. Keep the hips level. This is the best thing there is for a lower back.' },
          { ex: 'lunge_to_forward_fold', reps: 6, noPR: true,
            cue: 'Step one foot forward, sink into an easy lunge, then straighten the front leg and fold over it. Rock between the two. Hamstrings and hips, 3 each side.',
            subs: ['worlds_greatest_stretch'] },
        ],
      },
      {
        role: 'Finisher', format: 'circuit', name: 'Core',
        note: '2 rounds, 30 sec each, a few seconds to set up between them, 30 sec between rounds. Slow and braced, this is not a race.',
        rounds: 2, transition: 8, roundRest: 30, optional: true,
        items: [
          { ex: 'dead_bug', measure: 'hold', hold: 30,
            cue: 'On your back, arms up, knees over hips. Lower one arm and the opposite leg slowly, then swap. Low back stays pressed into the floor the whole time.' },
          { ex: 'side_plank', measure: 'hold', hold: 30, side: 'L',
            cue: 'On your side, elbow under the shoulder, knees bent at 90 degrees. Lift the hip so the body is one line.', subs: ['incline_side_plank'] },
          { ex: 'side_plank', measure: 'hold', hold: 30, side: 'R',
            cue: 'On your side, elbow under the shoulder, knees bent at 90 degrees. Lift the hip so the body is one line.', subs: ['incline_side_plank'] },
        ],
      },
    ],
  },

  /* ================= MOBILITY B - SHOULDERS AND UPPER BACK =================
     Owns shoulders, and keeps working the back: a stiff upper back makes
     the lower back rotate in its place, so thoracic rotation belongs in
     the lower-back answer too. */
  b_mob_upper: {
    id: 'b_mob_upper', name: 'Mobility - Shoulders + Core', category: 'mobility', pattern: 'upper',
    fixed: true, coachMode: true, locked: true, mobility: true, tags: ['mobility', 'shoulders', 'back'],
    blocks: [
      {
        role: 'Work', format: 'circuit', name: 'Shoulders and Back Flow',
        note: '2 rounds, straight through. Easy pace. Never force a shoulder, go to the edge and breathe.',
        rounds: 2, transition: 8, roundRest: 0, anchor: true,
        items: [
          { ex: 'arm_circles', reps: 20, noPR: true,
            cue: 'One arm at a time. 10 big slow circles forward, 10 backward. Wakes the shoulder up before you stretch it.' },
          { ex: 'thoracic_rotation', reps: 10, noPR: true,
            cue: 'On hands and knees, one hand behind your head. Rotate that elbow down under you, then open it up to the ceiling. 5 each side. A stiff upper back makes the lower back twist instead.' },
          { ex: 'down_dog_up_dog', reps: 5, noPR: true,
            cue: 'Hips high in an upside-down V, then sweep the chest through and forward until the arms are straight. Hold 5 seconds at each end.',
            subs: ['down_dog_up_dog_bar'] },
          { ex: 'scorpion_reach', reps: 8, noPR: true,
            cue: 'Face down, arms out wide. Reach one foot across and behind toward the opposite hand. Keep both shoulders on the floor. Opens the front of the shoulder and unwinds the lower back.' },
          { ex: 'chest_stretch', hold: 40, noPR: true,
            cue: 'Forearm on a doorframe, elbow at shoulder height. Step through until the chest opens. 20 seconds each side. This is the one that undoes all the pressing.' },
          { ex: 'shoulder_stretch', hold: 40, noPR: true,
            cue: 'Reach both arms overhead and lean back a little, ribs down. Opens the lats and the overhead position.' },
          { ex: 'cat_cow', reps: 10, noPR: true,
            cue: 'Finish on hands and knees. Round up, then sag and lift the chest. Slow, with your breath.' },
        ],
      },
      {
        role: 'Finisher', format: 'circuit', name: 'Core',
        note: '2 rounds, 30 sec each, no rest between them, 30 sec between rounds.',
        rounds: 2, transition: 8, roundRest: 30, optional: true,
        items: [
          { ex: 'forearm_plank', measure: 'hold', hold: 30, name: 'Plank Hold',
            cue: 'Elbows under the shoulders, body in one line. Squeeze the glutes so the hips do not sag. Breathe.', subs: ['incline_plank'] },
          { ex: 'bird_dog', measure: 'hold', hold: 30,
            cue: 'On hands and knees. Reach one arm forward and the opposite leg back, hold 2 seconds, swap. Hips stay level.' },
          { ex: 'lying_leg_raise', measure: 'hold', hold: 30, name: 'Leg Raises',
            cue: 'On your back, hands under the hips. Lift both legs, lower slowly. Stop before the low back lifts off the floor.' },
        ],
      },
    ],
  },
};

/* Progression rules — shown on every beginner workout screen. */
export const BEGINNER_RULES = [
  'Stop every set with 2 to 3 reps left in the tank. Never train to failure.',
  'Hit the top rep number on all sets? Add the smallest weight increment next session.',
  'Nothing should hurt the knee. If a movement pinches, skip it and flag it.',
];
export const BEGINNER_RULES_FINE = [
  'Push-ups progress by lowering the bar one notch, not by adding reps.',
  'Dips progress by taking one plate off the assistance.',
  'Holds progress by making the movement harder, never by holding longer.',
];
