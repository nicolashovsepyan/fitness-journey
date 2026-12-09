# -*- coding: utf-8 -*-
# The 9 floor positions added 8 Dec 2026. Nicolas asked whether Downward Dog
# and Upward Dog were in the library: the flow through them was, the positions
# on their own were not, and the position is what you cue to a beginner.
import json
C = {}
def E(i, view, frame, form, muscles, watch):
    C[i] = dict(view=view, frame=frame, form=form, muscles=muscles, watch=watch)

E("down_dog", "Pure side view, landscape, figure facing left", "The hold: hips high, one heel down and one lifted mid-pedal",
  "Both hands flat on a mat shoulder width apart, fingers spread and pointing forward, both arms completely straight and locked. The hips are pushed high and back so the body forms a sharp inverted V, the back long and flat from the tailbone to the crown. Both legs are straight. The LEFT heel is pressed down to the mat and the RIGHT heel is lifted with that knee still straight, mid-pedal. The head hangs between the arms, eyes back toward the feet.",
  "The upper back and shoulders, the hamstrings and calves",
  "Arms and legs stay STRAIGHT and the back stays long and flat, never rounded. One heel down and one lifted shows the pedal. The head stays BETWEEN the arms, not lifted."),

E("up_dog", "Pure side view, landscape, figure facing left", "The hold: arms locked, chest and thighs lifted clear of the mat",
  "Face down with both hands flat on the mat directly under the shoulders, fingers forward, both arms pressed completely STRAIGHT. The chest is lifted and open and the THIGHS ARE OFF THE MAT, so only the hands and the tops of both feet touch it, the toes pointing back. The shoulders are pulled down and back away from the ears, the collarbones wide, the neck long with the eyes forward and slightly up. The legs are straight and together.",
  "The front of the hips and the abdominals, the chest, the shoulders",
  "The THIGHS ARE OFF THE MAT and only the hands and the tops of the feet touch: that is what separates it from Cobra. Arms fully straight. Shoulders down and away from the ears, not shrugged up."),

E("cobra", "Pure side view, landscape, figure facing left", "The hold: elbows bent, hips and thighs still down on the mat",
  "Face down on a mat with both hands flat under the shoulders and the ELBOWS BENT and tucked in close to the ribs. The chest is lifted but the HIPS AND BOTH THIGHS STAY DOWN in full contact with the mat. The legs are straight and together, the tops of the feet flat. The shoulders are drawn down and back, the neck long, eyes forward. The curve is spread evenly along the whole spine rather than folding at one point in the lower back.",
  "The front of the chest and the abdominals, the muscles along the spine",
  "The HIPS AND THIGHS STAY DOWN on the mat and the ELBOWS STAY BENT: both are what make it Cobra and not Upward Dog. The lift is spread along the whole spine, not a sharp hinge in the lower back."),

E("childs_pose", "Three-quarter high view, landscape, figure kneeling on a mat facing left", "Mid-walk: both hands walked around to the left side",
  "Kneeling on a mat with the knees spread WIDE and the big toes touching behind, the hips settled all the way back onto the heels. The torso folds forward between the thighs and the forehead rests on the mat. Both arms are extended long and have been WALKED AROUND to the LEFT side of the mat, the palms flat, so the right side of the back is stretched long. The back stays long rather than rounded hard.",
  "The lats and the side of the back, the hips and the lower back",
  "The knees are WIDE with the big toes together and the hips sit back ON the heels. Both hands are walked off to ONE side, not straight ahead. The forehead rests on the mat."),

E("pigeon_pose", "Three-quarter high view, landscape, figure on a mat facing left", "Upright version: hands down, torso tall, hips square",
  "On a mat with the RIGHT shin folded across in front of the body, the right knee out wide and the right foot pointing left. The LEFT leg is extended straight back behind, the top of the left foot flat on the mat and the left hip rolled down so it points at the mat rather than opening to the side. The torso is UPRIGHT and tall with both hands flat on the mat either side of the front shin, arms straight, the hips level and square. Head neutral, eyes forward.",
  "The outside of the front hip and the glute, the front of the back hip",
  "The back hip rolls DOWN toward the mat so the hips stay square: a hip rolled open is the common error. The torso is upright on both hands, not folded over. Draw the upright version."),

E("figure_4_stretch", "High three-quarter view, landscape, figure lying face up on a mat", "The hold: right ankle crossed over the left thigh, both hands pulling the left thigh in",
  "Lying face up on a mat with the head, shoulders and lower back all flat on it. The LEFT knee is bent and drawn up toward the chest, and the RIGHT ankle is crossed over and resting on the LEFT thigh just above the knee, so the right knee falls open to the side and the two legs make a figure 4. Both hands are laced behind the left thigh, pulling it gently toward the chest. The head stays down on the mat, chin lightly tucked, shoulders relaxed.",
  "The glute and the outside of the crossed hip",
  "The crossed ankle sits on the THIGH, not on the shin, and that knee falls OPEN. The head, shoulders and lower back all stay flat on the mat. Both hands are behind the thigh, not over the shin."),

E("butterfly_rocks", "Front view, landscape, figure seated facing the viewer", "Mid-rock: chest travelling forward over the feet, back long",
  "Seated on a mat with the SOLES of both feet pressed together in front and both knees falling out to the sides. Both hands hold the feet. The back is long and flat and the chest has travelled FORWARD over the feet, hinging from the hips, the head following the line of the spine with the eyes down and forward. The knees stay where they fall rather than being pushed down.",
  "The groin and the inner thighs, the hips",
  "The back stays LONG and the movement comes from the hips: a rounded back is the error. The knees are not pushed or bounced down with the hands or the elbows. The soles stay pressed together."),

E("happy_baby", "Three-quarter high view, landscape, figure lying face up on a mat", "The hold: both knees to the armpits, hands on the outsides of the feet",
  "Lying face up on a mat with the whole lower back flat on it. Both knees are drawn up and OUT toward the armpits, both shins VERTICAL with the soles of the feet facing the ceiling. Each hand holds the OUTSIDE edge of the matching foot and pulls down gently. The head and shoulders stay relaxed on the mat, the chin lightly tucked, the elbows outside the knees.",
  "The inner thighs and the hips, the lower back",
  "The shins are VERTICAL with the soles facing up and each hand holds the OUTSIDE of the foot. The lower back stays FLAT on the mat, it does not lift. The knees travel out wide toward the armpits."),

E("supine_twist", "High three-quarter view, landscape, figure lying face up on a mat", "The hold: both knees fallen to the left, both shoulders still pinned down",
  "Lying face up on a mat with both arms stretched out WIDE to the sides in a T, palms up. Both knees are bent and have fallen together to the LEFT side so the lower body is rotated and the left thigh rests toward the mat. BOTH shoulder blades stay pinned flat to the mat. The head is turned to the RIGHT, away from the knees, eyes to the right hand. The body makes a long gentle spiral.",
  "The lower back and the side of the torso, the chest",
  "BOTH shoulders stay flat on the mat while the knees go down: the far shoulder lifting is the whole error. The head turns the OPPOSITE way to the knees. Arms stay wide in a T with the palms up."),

json.dump(C, open('g.json', 'w'), indent=1, ensure_ascii=False)
print(len(C))
