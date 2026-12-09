# -*- coding: utf-8 -*-
import json
C={}
def E(i,view,frame,form,muscles,watch): C[i]=dict(view=view,frame=frame,form=form,muscles=muscles,watch=watch)

# ---------- ESSENTIAL ----------
E("frog_stand","Three-quarter front view, landscape, figure crouched and balanced on the hands",
 "Static balance, feet off the floor",
 "Crouched forward with both palms flat on the floor shoulder width apart, fingers spread wide and pointing forward, fingertips pressing. The elbows are bent to about 90 degrees and turned slightly outward, and the inside of each knee rests on the back of the same-side upper arm, just above the elbow. Both feet are off the floor behind, ankles together, toes pointed. The back is rounded, the hips are high above the shoulders, the head is up slightly with the eyes on the floor a foot ahead of the hands.",
 "Shoulders, triceps, forearms, deep abdominals",
 "Both feet must be clear of the floor: only the two hands touch down. The knees rest on the BACKS of the upper arms, not on the elbows' points and not on the outside. The weight is forward over the hands, so the shoulders sit in front of the wrists."),

E("pike_pulses","Pure side view, landscape, figure facing left in a pike",
 "Top of the pulse: shoulders pushed forward past the wrists",
 "Hands flat on the floor shoulder width apart, fingers spread and pointing forward, arms completely straight and locked. Feet flat and close to the hands, legs straight with the knees locked, hips high in a sharp inverted V. The shoulders are actively pushed FORWARD past the wrists and up toward the ears, which tilts the body slightly toward the hands. Head between the arms, eyes back at the feet. Heels reaching for the floor.",
 "Shoulders and upper back, triceps",
 "The arms stay LOCKED STRAIGHT; the movement comes from the shoulders travelling forward, not from bending the elbows. Hips stay high. Head between the arms."),

E("seated_knee_tuck_raises","Pure side view, landscape, figure seated on the floor facing right",
 "Top of the rep: hips lifted, knees tucked",
 "Seated on the floor with both hands flat beside the hips, fingers pointing forward, arms completely straight and locked, shoulders pressed down and the chest open. The hips are pressed up off the floor and the knees are pulled in toward the chest with the shins tucked, toes pointed. Nothing touches the floor except the two hands. Torso upright and tall, head neutral, eyes forward.",
 "Lower abdominals, hip flexors, triceps, shoulders",
 "The hips must lift CLEAR of the floor: that is the rep. Arms locked straight, shoulders down not shrugged. The feet are off the floor too."),

E("pike_lean","Pure side view, landscape, figure facing left in a pike",
 "Static hold leaning forward over the hands",
 "Hands flat on the floor shoulder width apart, fingers spread and pointing forward, arms completely straight and locked. Feet flat, legs straight with the knees locked, hips high in a pike. The whole body has leaned FORWARD so the shoulders sit clearly in front of the wrists and most of the weight is over the hands; the heels have lifted off the floor and the figure is on the balls of the feet. Head between the arms, eyes down at the floor just behind the hands.",
 "Shoulders, upper back, triceps, deep abdominals",
 "The shoulders must be clearly IN FRONT of the wrists: that lean is the exercise. Arms locked straight. The heels lift because the weight has shifted forward."),

E("ring_support_hold","Pure side view, landscape, figure supported on top of two rings",
 "Static hold at the top, arms locked",
 "Supported ABOVE two gymnastic rings with both arms completely straight and locked at the elbow, pressed down hard at the sides. Each hand grips a ring with the thumb wrapped under and around it, the wrists straight and the rings turned so the palms face slightly inward or forward. The shoulders are pressed down away from the ears, the chest is open and tall. The body hangs in one straight vertical line below the hands, legs together, knees locked, toes pointed. Straps run up vertically out of frame.",
 "Shoulders, triceps, chest, upper back and the deep abdominals stabilising",
 "Arms are DEAD STRAIGHT and locked and the hands are pressed in at the hips, not out wide. The shoulders are depressed, not shrugged. Both straps hang vertically and the rings are level with each other."),

E("elephant_walk","Pure side view, landscape, figure facing left, folded forward",
 "Mid-step: right knee bent, left leg straight, heel pressing down",
 "Folded forward at the hips with both palms flat on the floor a short distance in front of the feet, arms straight. The legs are nearly straight and the hips are high. The right knee is bent and the right heel is lifted, while the LEFT leg is straight with the knee locked and the left heel pressing down toward the floor. The back is long, the head hangs between the arms looking back toward the feet.",
 "Hamstrings and calves, alternating side to side",
 "One leg straight with the heel pressing down while the other knee bends: never both straight or both bent. The hands stay flat on the floor. The back is long, not rounded into a hunch."),

E("planche_lean","Pure side view, landscape, figure face down in a high plank, facing left",
 "Static hold leaning far forward",
 "A high plank with the hands flat on the floor, fingers spread and pointing slightly OUT to the sides, arms completely straight and locked. The whole body has leaned far forward so the shoulders sit well in front of the wrists, the hips are in line with the shoulders, and the figure is up on the toes with the feet pushed back. The body is one straight rigid line from heels to head. The shoulder blades are pushed apart and the ribs pulled down. Head slightly up, eyes ahead.",
 "Front shoulders, chest, biceps and forearms, deep abdominals",
 "The shoulders are clearly IN FRONT of the wrists: the further forward, the harder. Arms stay locked straight. The body is one straight line, no sagging hips and no piked backside."),

E("seated_straight_leg_raises","Pure side view, landscape, figure seated on the floor facing right",
 "Top of the rep: straight legs lifted clear of the floor",
 "Seated on the floor with both hands flat beside the hips, fingers pointing forward, arms completely straight and locked, shoulders pressed down. Both legs are straight out in front with the knees locked and the toes pointed, lifted a hand's width clear of the floor. The hips stay on the floor. Torso upright and tall, chest open, back long, head neutral.",
 "Lower abdominals, hip flexors, quads",
 "The legs stay completely straight with locked knees: this is what separates it from a tuck. Both heels are clear of the floor by the same amount. Arms locked, shoulders down."),

E("devil_s_press","Pure side view, landscape, figure facing right, two dumbbells",
 "Top of the movement: both dumbbells locked out overhead",
 "Standing tall with both arms extended straight overhead, one dumbbell in each hand, the dumbbells directly above the shoulders with the handles roughly parallel. Elbows locked, biceps beside the ears, shoulders pushed up and the shoulder blades rotated up. The grip is a closed fist around each handle with the thumb wrapped around opposing the fingers. Feet flat, hip width, legs straight, glutes and abs braced so the ribs stay down and the lower back does not arch. Eyes forward.",
 "Shoulders, triceps, upper back, plus the whole body from the burpee phase",
 "Draw ONE moment, the overhead lockout, not the whole burpee sequence. The dumbbells are directly over the shoulders, not in front of or behind the head. Both arms are locked and symmetric. The lower back does not arch backward."),

E("tuck_planche_hold","Pure side view, landscape, figure balanced on two hands",
 "Static hold, knees tucked, body horizontal",
 "Balanced on two hands only, palms flat on the floor beside the hips, fingers spread and pointing slightly out to the sides, arms completely straight and locked. The shoulders are pushed far forward in front of the wrists and the shoulder blades are protracted, rounding the upper back. The hips are lifted to shoulder height so the torso is roughly horizontal. The knees are tucked tight into the chest, shins folded, toes pointed. Nothing but the hands touches the floor.",
 "Front shoulders, chest, biceps, forearms, deep abdominals",
 "The ARMS ARE LOCKED STRAIGHT; a bent elbow makes it a different exercise. The hips are at shoulder height so the torso is horizontal, not piked up high. Only the hands touch the floor. The shoulders lean well in front of the wrists."),

# ---------- WARM-UP / MOBILITY ----------
E("down_dog_up_dog_bar","Pure side view, landscape, figure facing left, both hands on a waist-high bar in a rack",
 "The down-dog half: hips high, chest pressing back",
 "Standing a long stride back from a waist-high horizontal bar, both hands on top of the bar shoulder width apart, thumbs wrapped under and around the bar. Arms completely straight. The hips are pushed back and high so the body makes a long straight line from the hands to the hips, the chest presses down toward the floor between the straight arms, the back is flat and long. Legs straight, knees locked, feet flat and hip width. Head between the arms, eyes at the floor.",
 "The upper back and lats, shoulders, hamstrings",
 "Arms stay straight and the back stays flat, not rounded. Both hands grip the bar with thumbs wrapped underneath. Draw one position only, the down-dog, not both halves at once."),

E("kb_halo","Front view, landscape, figure facing the viewer, one kettlebell",
 "Mid-circle: the bell passing behind the head on the right side",
 "Standing tall with the feet hip width, knees soft. A single kettlebell is held UPSIDE DOWN by the horns, one hand on each side of the handle, the bell body above the hands. The arms are bent and the bell is being circled around the head: at this moment it is level with the right ear and travelling behind. Elbows tucked in close, the torso perfectly still and upright, ribs down, hips square, eyes forward.",
 "Shoulders and upper back, deep abdominals holding the torso still",
 "The kettlebell is held upside down by both horns with the bell body up. The torso stays completely still and vertical: only the arms move. Do not draw motion arrows as part of the figure."),

E("prying_goblet","Front view, landscape, figure facing the viewer, one kettlebell at the chest",
 "Bottom of the squat, elbows pressing the knees apart",
 "In a deep squat, hips well below the knees, both feet flat on the floor slightly wider than the shoulders, toes turned out. A single kettlebell is held at the chest by the horns, one hand on each side, the bell body hanging down between the forearms, elbows tucked down and INSIDE the knees. The elbows press gently out against the inside of the knees to open the hips. Torso upright and tall, back flat, chest open, eyes forward.",
 "The inner thighs and the front of the hips, quads, upper back",
 "The elbows are INSIDE the knees and pressing outward: that is the defining detail. Heels stay flat on the floor. The bell hangs between the forearms by the horns, held low at the chest."),

E("chest_stretch","Three-quarter view, landscape, figure beside a doorway or a vertical upright",
 "Static stretch on the right side",
 "Standing beside a vertical door frame. The right arm is raised so the upper arm is horizontal at shoulder height and the elbow is bent to 90 degrees, with the forearm and palm pressed flat against the door frame, fingers pointing up. The figure has stepped the left foot forward and rotated the chest away from the arm, opening the front of the right shoulder and chest. Torso upright and tall, shoulders down, head turned slightly away from the arm.",
 "The chest and the front of the shoulder on the stretched side",
 "The upper arm stays HORIZONTAL at shoulder height with the elbow at 90 degrees. The forearm lies flat against the frame. The rotation comes from stepping and turning the body, not from yanking the arm back."),

E("hip_flexor_stretch","Pure side view, landscape, figure facing right in a half-kneeling position",
 "Static stretch, right hip forward",
 "Half kneeling: the LEFT knee is down on the floor with the left shin flat behind and the toes tucked or flat, and the RIGHT foot is planted flat in front with the right knee bent to 90 degrees over the ankle. The hips are pushed forward and the tailbone is tucked under so the front of the left hip opens and lengthens. The torso is tall and vertical, ribs down so the lower back does not arch, hands resting on the front knee or on the hips. Eyes forward.",
 "The front of the down-leg's hip, the hip flexors and the quad",
 "The tailbone is TUCKED and the ribs are down: the stretch must not come from arching the lower back. The torso stays vertical. The front shin stays vertical with the knee over the ankle."),

E("leg_swings","Pure side view, landscape, figure facing the viewer's right, one hand on a rack upright",
 "Top of the forward swing, right leg at hip height",
 "Standing tall on the left leg, the left hand resting lightly on a vertical upright for balance, the right hand on the hip. The right leg is swinging forward and is now at about hip height, straight with the knee locked, toes pulled up toward the shin. The standing leg is straight, the foot flat. The torso stays upright and square, the ribs down, the hips level, the chest open. Eyes forward.",
 "Hamstrings and the front of the hip, dynamically",
 "The torso does not fold forward to meet the leg: it stays upright and square. The swinging leg is straight. Only one leg swings; the other stays planted and straight."),

E("shoulder_stretch","Pure side view, landscape, figure facing right",
 "Static overhead triceps stretch on the right arm",
 "Standing tall, feet hip width. The right arm is lifted overhead and the right elbow is bent so the right hand drops down behind the head between the shoulder blades, the elbow pointing straight up at the ceiling. The left hand reaches up and holds the right elbow, drawing it gently back and inward. Torso upright, ribs down so the lower back does not arch, chest open, eyes forward.",
 "The triceps and the underside of the shoulder on the stretched arm",
 "The bent elbow points straight UP, not out to the side. The ribs stay down so the spine does not arch to make room. The opposite hand holds the elbow, not the wrist."),

E("thoracic_open","Side view, landscape, figure lying on the right side on the floor",
 "Top of the opening: left arm rotated back toward the floor",
 "Lying on the right side with both knees bent to 90 degrees and stacked, the right hand resting on the top knee to keep it down. The left arm has rotated open: it is sweeping back across the body so the left shoulder blade and the left side of the upper back move toward the floor, the left arm straight and reaching back at shoulder height, palm up. The head turns to follow the left hand. The knees stay stacked and pinned, so the rotation happens through the upper back only.",
 "The upper back and the chest on the opening side",
 "The KNEES STAY STACKED AND PINNED to the floor: if the hips roll the drill is lost. The rotation is in the upper back only. The reaching arm is straight and at shoulder height."),

E("thoracic_rotation","Three-quarter high view, landscape, figure in a quadruped position facing left",
 "Top of the rotation: right elbow pointing at the ceiling",
 "On hands and knees, hands flat under the shoulders and knees under the hips. The right hand is lifted and the right fingertips are placed lightly behind the right ear, the right elbow then rotated up so it points at the ceiling and the chest opens to the right. The left arm stays straight with the palm flat. The hips stay square and level and the lower back stays flat: the rotation happens in the upper back only. The head follows the rotating elbow.",
 "The upper back, the obliques, and the chest opening",
 "The hips stay SQUARE: do not let them rotate with the shoulders. The supporting arm stays straight. The rotating elbow points up at the ceiling, not out to the side."),

E("wrist_prep","Three-quarter high view, landscape, figure kneeling with the hands on the floor",
 "Static position: palms down, fingers pointing BACK toward the knees, rocking back",
 "Kneeling on the floor with both palms flat in front, FINGERS POINTING BACK toward the knees, arms straight and locked, heels of the hands pressed down. The figure rocks the hips back toward the heels so the wrists extend and the forearms lengthen, keeping the palms flat and the arms straight. Shoulders stacked over or just behind the wrists, back flat, chest open, head neutral and eyes down.",
 "The forearms, both the inside and the outside",
 "The fingers point BACK toward the knees: this reversed hand position is the whole drill. The palms stay FLAT with the heels of the hands pressed down as the body rocks back. The arms stay straight."),

json.dump(C, open('c.json','w'), indent=1, ensure_ascii=False); print(len(C))
