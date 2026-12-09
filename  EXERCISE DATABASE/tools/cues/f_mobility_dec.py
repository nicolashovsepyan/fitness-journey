# -*- coding: utf-8 -*-
# The 14 movements added 8 Dec 2026 under Nicolas's definition of mobility:
# you stretch INTO the position, then use muscle to move while you are in it,
# and the whole thing can be done softly. Same five fields as every other
# generator here. House style: 1-3 figures of the same man, left to right.
import json
C = {}
def E(i, view, frame, form, muscles, watch):
    C[i] = dict(view=view, frame=frame, form=form, muscles=muscles, watch=watch)

E("atg_split_squat", "Pure side view, landscape, figure facing left", "The bottom: front hamstring resting on the front calf, back knee down",
  "A very long split stance. The LEFT foot is planted flat well in front, that knee bent far past 90 degrees so the knee travels out over and beyond the toes, the left hamstring resting down on the left calf. The left heel stays FLAT on the floor. The RIGHT knee is down on the floor far behind, that shin flat and the toes tucked under. The torso is upright and tall over the hips, chest open, both arms reaching forward at shoulder height as a counterweight. Head neutral, eyes forward.",
  "The quad and hip flexor of the back leg, the front quad, the front ankle",
  "The front HEEL STAYS FLAT on the floor and the front knee travels well past the toes: both at once are the whole exercise. The torso stays upright, it does not fold forward over the front leg. The stance is long, not a short lunge."),

E("couch_stretch", "Pure side view, landscape, figure facing left, a plain wall behind on the right", "Upright finish: pelvis tucked under, back glute squeezed",
  "Half kneeling with the RIGHT knee down on a mat at the base of a plain vertical wall, the right shin running straight UP the wall with the top of the foot flat against it. The LEFT foot is planted flat on the floor in front, that knee bent to about 90 degrees. The torso is fully upright and tall, the pelvis tucked under so the lower back is flat rather than arched. Both hands rest on the front thigh. Chest open, head neutral, eyes forward.",
  "The quad and hip flexor of the kneeling back leg",
  "The back shin runs UP the wall with the top of the foot flat on it. The lower back is FLAT, never arched: the tucked pelvis is the whole point. The torso is upright, not leaning forward."),

E("shoulder_cars", "Front view, landscape, figure facing the viewer", "The top of the circle: right arm overhead, palm turned out, ribs still",
  "Standing tall, feet hip width, the LEFT arm hanging relaxed at the side. The RIGHT arm is raised straight overhead and slightly back, the elbow locked, the thumb leading and the palm turned OUT away from the head. The ribs stay down and the torso stays completely square and still, with no lean and no arch in the lower back. The head is neutral, eyes forward. A faint thin circular arc traces the path the hand has travelled.",
  "The whole shoulder: the rotator cuff, the deltoid, the upper back",
  "The torso does NOT lean or twist to help the arm: the stillness is the exercise. The arm is straight with the elbow locked. Only one arm moves. The faint arc is a thin guide line, not a motion blur on the figure."),

E("wall_slide", "Pure side view, landscape, figure standing with their back against a plain wall on the right", "Mid-slide: forearms overhead, wrists and head still touching the wall",
  "Standing with the back of the head, the upper back and the backside all touching a plain vertical wall, feet a short step out from it, knees softly bent. Both arms are bent and raised so the elbows are above shoulder height, and the BACKS of both forearms, both wrists and both hands stay flat against the wall. The ribs are pulled down so the lower back stays close to the wall rather than arching away from it. Head neutral, eyes forward.",
  "The upper back and the rotator cuff, the lower trapezius",
  "Head, upper back, both forearms and both wrists all keep CONTACT with the wall at the same time. The lower back does not arch away from the wall. The elbows stay bent."),

E("elephant_walk_ham", "Pure side view, landscape, figure facing left", "Mid-rep: left knee bent, right leg straight, both hands on the floor",
  "Folded forward from the hips with both hands flat on the floor a short distance in front of the feet, arms straight. The RIGHT leg is completely STRAIGHT with the knee locked and that heel pressing down. The LEFT knee is clearly BENT with that heel lifted off the floor. The hips stay high and the weight stays forward over the hands. The back is long, the head hangs between the arms, eyes back toward the feet.",
  "The hamstring and calf of the straight leg",
  "One leg straight and one bent at the same time is the whole exercise: do not draw both straight. The hips stay HIGH and the weight forward. This is the hamstring version, not the pike walk toward a handstand."),

E("thread_the_needle", "Three-quarter high view, landscape, figure on all fours facing left", "The threaded position: right arm under the body, right shoulder on the mat",
  "On all fours on a mat with the knees directly under the hips, shins flat and toes tucked. The LEFT hand stays flat on the floor under the left shoulder, that arm straight. The RIGHT arm has slid UNDER the body and across to the left, the right palm facing up, so the RIGHT shoulder and the right side of the head are resting down on the mat. The hips stay stacked high and square over the knees, they do not sink toward the heels or rotate with the arm.",
  "The upper back and the back of the threaded shoulder",
  "The hips stay HIGH and SQUARE over the knees while the shoulder goes down: that contrast is the exercise. The threaded palm faces UP. The supporting arm stays straight."),

E("frog_rocks", "Three-quarter high view from behind and to the side, landscape, figure face down on a mat", "Back of the rock: hips travelled back toward the heels",
  "Face down on the forearms on a mat, both elbows under the shoulders and the forearms flat and parallel. The knees are spread very WIDE out to the sides, well outside the hips, with the shins turned out and the INSIDES of both feet flat on the mat. Both knees are bent to about 90 degrees. The hips have rocked BACK toward the heels, the lower back flat and long, the head neutral and eyes down.",
  "The groin and inner thighs, the inside of the hips",
  "The INSIDES of both feet stay flat on the mat and the shins turn out: that is what makes it a frog. The lower back stays FLAT, it does not arch. Both knees stay bent at 90 degrees as the hips travel."),

E("pancake_rocks", "Front view, landscape, figure seated facing the viewer", "Mid-fold: chest leading forward, back long, legs wide and straight",
  "Seated on the floor with both legs out very WIDE to the sides, both knees locked straight and both sets of toes pointing UP at the ceiling. The torso has hinged FORWARD from the hips with the back long and flat, the chest leading and reaching out between the legs. Both hands rest flat on the floor in front. The head follows the line of the spine, eyes forward and down.",
  "The inner thighs and the hamstrings of both legs",
  "The back stays LONG and FLAT and the chest leads: a rounded back with the head reaching is the error. Both knees stay locked and both sets of toes point UP, never rolling inward."),

E("hip_airplane", "Three-quarter front view, landscape, figure balanced on the left leg", "Hips rotated open: the right hip turned up toward the ceiling",
  "Balanced on the LEFT leg with that knee softly bent, the torso hinged forward to a flat back roughly parallel with the floor. The RIGHT leg is straight out behind in line with the torso, the knee locked and the toes pointed. The hips have ROTATED OPEN so the right hip is turned up toward the ceiling and the pelvis is no longer square, while the shoulders stay level. Both arms are out to the sides at shoulder height for balance. The head stays in line with the spine, eyes down at the floor.",
  "The glutes and the rotators of the standing hip, the hamstring of the standing leg",
  "The HIPS rotate open while the shoulders stay level: that split is the exercise. The standing knee stays quiet and does not wander inward. The back leg stays straight and in line with the torso."),

E("fold_extend_switch", "Three-quarter high view, landscape, figure seated on a mat facing left", "Mid-switch: left leg folded in, right leg extended long, torso leaning out over it",
  "Seated on a mat. The LEFT leg is folded in with the knee out to the side and the shin across in front, the sole of the left foot facing in. The RIGHT leg is EXTENDED long out to the right side, that knee straight and the toes up. The torso leans out OVER the extended right leg, the back long, both hands lifted clear of the floor rather than propping. The chest turns toward the long leg, head following, eyes along the leg.",
  "The hips and the inside of the hips, the hamstring of the extended leg",
  "Both hands stay OFF the floor: getting there without the hands is the whole point. One leg folded and one extended at the same moment. The back stays long, not rounded over."),

E("crossed_leg_bridge", "Pure side view, landscape, figure lying face up on a mat facing left", "Top of the bridge: hips high, right ankle crossed over the left knee",
  "Lying face up on a mat with the shoulders and upper back down. The LEFT foot is planted flat on the floor with that knee bent, and the RIGHT ankle is crossed over and resting on the LEFT knee so the right knee falls open to the side. The hips have been driven HIGH so the torso and the left thigh form one straight line from the shoulders to the knee. Both arms lie flat on the mat alongside the body, palms down. The head stays on the mat, chin lightly tucked.",
  "The glute of the planted leg, and a stretch through the crossed hip",
  "Only ONE foot is on the floor and the other ankle rests on that knee. The hips reach a straight line from shoulder to knee at the top. The crossed knee falls OPEN to the side. The head and shoulders stay down."),

E("hollow_to_bridge", "Pure side view, landscape, two figures of the same man, left to right", "Left figure the hollow on the back, right figure the bridge",
  "TWO figures of the same man on a mat, side by side. LEFT figure: lying face up in a hollow, the lower back pressed flat into the mat, both legs straight and together and lifted just off the floor with the toes pointed, both arms reaching straight back past the ears, the head and shoulders lifted and the chin tucked. RIGHT figure: the bridge, face up with both hands flat on the mat under the shoulders with the fingers pointing back toward the feet, both feet flat on the floor with the knees bent, the hips and chest driven high so the body makes one long smooth arch, the head hanging back and relaxed between the arms.",
  "The deep abdominals in the hollow, the whole front of the body and the shoulders in the bridge",
  "Two figures only, left to right, the same man both times. In the hollow the lower back is FLAT on the mat. In the bridge the fingers point BACK toward the feet and the arms are straight. Never a motion blur between them."),

E("front_back_open_close", "Front view, landscape, figure facing the viewer", "Mid-rep: arms and legs open wide, weight light on the feet",
  "Standing with both legs stepped out WIDE to the sides, knees softly bent, the feet flat and the toes turned slightly out. Both arms are out wide at shoulder height, elbows straight and the palms facing forward, the chest open and the shoulder blades drawn together. The torso is upright and tall with the ribs down. The head is neutral, eyes forward.",
  "The shoulders and the upper back, the hips and the inner thighs",
  "Arms and legs are BOTH open at the same moment: that is the open half of the rep. The torso stays upright and square with the ribs down. One figure only, not a sequence."),

E("kneeling_diagonal_stretch", "Three-quarter high view, landscape, figure kneeling on a mat facing left", "Mid-reach: right arm long across to the left, hips settled back toward the heels",
  "Kneeling on a mat with both knees down and the hips settled BACK toward the heels. The LEFT hand is flat on the floor taking some weight, that arm straight. The RIGHT arm reaches long ACROSS the body and down to the LEFT, the palm flat on the floor and the arm fully extended, so the right side of the torso opens and lengthens. The chest turns slightly toward the floor, the head follows the reaching hand, eyes on it.",
  "The side of the torso, the lat and the back of the reaching shoulder",
  "The hips settle BACK toward the heels while the arm reaches across and forward: both at once make the diagonal. The reaching arm is fully straight with the palm flat. The eyes follow the hand."),

json.dump(C, open('f.json', 'w'), indent=1, ensure_ascii=False)
print(len(C))
