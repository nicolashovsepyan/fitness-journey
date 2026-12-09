# -*- coding: utf-8 -*-
# 8 Dec 2026. Three groups, one file:
#   1. the 12 hip-and-glute movements added on Nicolas's question about
#      exercises that are mobility AND glute/hip strength at once
#   2. the 9 explosive movements added on his follow-up ("explosive push ups
#      or clap push ups there? also box jump?")
#   3. the 13 lower-body records that were in the app as one-line stubs and
#      had never been given a drawing brief at all
# Same five fields as every other generator here. House style: 1-3 figures of
# the same man, left to right.
import json
C = {}
def E(i, view, frame, form, muscles, watch):
    C[i] = dict(view=view, frame=frame, form=form, muscles=muscles, watch=watch)

# ---------------- 1. HIPS AND GLUTES ----------------

E("hip_90_90_liftoff", "Three-quarter high view, landscape, figure seated on a mat", "The lift: the back knee held clear of the mat, hands pressing down",
  "Seated on a mat in the 90/90 shin box. The LEFT leg is in front, that knee bent to 90 degrees with the shin running across the body left to right and the outside of the left thigh and shin resting on the mat. The RIGHT leg is out to the right side, also bent to 90 degrees, shin pointing back. The RIGHT KNEE and the right thigh are LIFTED clear of the mat by about a hand's width, held in the air, while the right foot stays down. Both hands are flat on the mat beside the hips taking a little weight, arms straight, torso tall and square, chest open, head neutral.",
  "The deep rotators of the lifted hip, the glutes",
  "Only the BACK knee is off the mat, by a small amount, and the back foot stays DOWN: that gap is the whole exercise. Both knees stay at 90 degrees. The torso stays tall and square and does not lean away to help the lift."),

E("shin_box_getup", "Pure side view, landscape, figure facing left, on a mat", "The top: tall in half kneeling, hands off the floor",
  "Risen from the shin box into a tall half-kneeling position on a mat. The LEFT foot is planted flat on the mat in front with that knee bent to about 90 degrees. The RIGHT knee is down on the mat behind, that shin flat. The hips are pushed fully FORWARD so the body is straight and tall from the back knee up through the hips to the shoulders, with the back glute squeezed and the lower back flat rather than arched. BOTH hands are off the floor, held together at the chest. Chest open, head neutral, eyes forward.",
  "The glutes and the hips, the front quad",
  "The hands are clearly OFF the floor: doing it without the hands is the point. The hips are pushed all the way forward and the lower back is FLAT, not arched. The body is one straight tall line from the back knee to the shoulders."),

E("quad_hip_circles", "Three-quarter high view, landscape, figure on all fours facing left", "Mid-circle: the right knee out to the side at its widest point",
  "On all fours on a mat, both hands flat under the shoulders with straight arms, the LEFT knee and shin down under the left hip. The RIGHT leg is lifted with the knee bent to about 90 degrees and swung OUT to the right side at hip height, at the widest point of its circle. The back is flat and level like a table top and both hips stay SQUARE and level to the floor, with no tipping or twisting. Head neutral, eyes down and slightly forward. A faint thin circular arc traces the path the knee has travelled.",
  "The whole hip of the moving leg, the glutes",
  "Both hips stay LEVEL and square while the knee travels: no rolling onto the supporting side. The back stays flat like a table, it does not twist or sag. The faint arc is a thin guide line, not a motion blur on the figure."),

E("fire_hydrant", "Three-quarter rear view, landscape, figure on all fours facing away and slightly left", "The top: the right knee lifted out to the side, hips square",
  "On all fours on a mat, both hands flat under the shoulders with straight arms, knees under the hips. The RIGHT knee stays BENT at 90 degrees and is lifted straight OUT to the right side, the thigh raised to about hip height. The LEFT knee and shin stay planted. Both hips stay SQUARE and level to the floor and the torso does not tip to the left. The back is flat and level, head neutral, eyes down. A light resistance band sits just above both knees.",
  "The side glute of the lifted leg",
  "The body does NOT tip or roll away to let the leg go higher: square hips with a lower leg beats a high leg with twisted hips. The lifted knee stays bent at 90 degrees. The back stays flat and level."),

E("lizard_pose", "Pure side view, landscape, figure facing left, on a mat", "The low position: both hands inside the front foot, back knee down",
  "A deep lunge on a mat. The LEFT foot is planted flat and well forward, that knee bent past 90 degrees and drifting OUT to the left away from the body. BOTH hands are flat on the mat INSIDE the left foot, arms straight, so the left knee and the left arm are side by side. The RIGHT leg is long behind with the knee down on the mat and the shin flat. The hips are sunk LOW, close to the mat, the chest is open and lifted and the back is long. Head neutral, eyes forward.",
  "The front hip and groin, the hip flexor of the back leg",
  "Both hands are INSIDE the front foot, not outside it: that is what makes it a lizard rather than a lunge. The hips sink LOW toward the mat. The front knee drifts out to the side."),

E("standing_hip_flexor_raise", "Pure side view, landscape, figure facing left, a plain wall on the right", "The top: the knee held high, the torso perfectly upright",
  "Standing tall on the RIGHT leg, that knee straight and the foot flat. The RIGHT hand rests lightly on a plain vertical wall behind for balance. The LEFT knee is lifted HIGH in front, the thigh above horizontal, the shin hanging down relaxed, and NOTHING is holding it there. The torso is completely upright with the ribs down and the lower back flat, with no lean backwards and no tuck of the tailbone. Chest open, head neutral, eyes forward.",
  "The hip flexor of the lifted leg, the core",
  "The knee is held UP by the leg itself, with no hand pulling it: that is the whole exercise. The torso stays perfectly upright and does NOT lean back. The standing knee stays straight."),

E("bw_good_morning", "Pure side view, landscape, figure facing left", "The bottom: chest down to about parallel, back flat, hips pushed back",
  "Standing with the feet hip width, both hands laced behind the head with the elbows wide. The knees are only SOFTLY bent and stay that way. The hips have pushed straight BACK so the torso has folded forward to about parallel with the floor, the back completely FLAT and long from the tailbone to the head, the chest proud. The shins stay close to vertical. Head in line with the spine, eyes down and forward.",
  "The hamstrings and the glutes",
  "The back is FLAT, never rounded: this is a hinge, not a toe touch. The hips travel BACKWARDS, they do not just drop down. The knees stay softly bent at the same angle throughout and do not bend further."),

E("hinge_wall_drill", "Pure side view, landscape, figure facing left with a plain wall behind them on the right", "Contact: the backside just touching the wall, back flat",
  "Standing a short step in front of a plain vertical wall, facing away from it, feet hip width, arms hanging relaxed or folded at the chest. The hips have pushed straight BACK so the backside JUST touches the wall, the torso folded forward to about 45 degrees, the back completely flat and long. The knees are softly bent and the shins stay near vertical. Head in line with the spine, eyes down and forward. The gap between the heels and the wall is clearly visible.",
  "The hamstrings and the glutes",
  "The BACKSIDE touches the wall while the feet stay a clear step away from it: that gap is what proves it was a hinge and not a squat. The back is FLAT. The shins stay near vertical."),

E("jefferson_curl", "Pure side view, landscape, figure facing left, standing on a low plain box", "The bottom: the spine fully rounded, the weight hanging below the feet",
  "Standing on a low plain box with the feet together, legs COMPLETELY STRAIGHT and the knees locked. The body has rolled forward and down so the whole spine is evenly ROUNDED from the tailbone to the tucked chin, one smooth curve with no flat section and no sharp kink. Both arms hang straight down holding one light dumbbell in both hands, and the weight hangs in the air clearly BELOW the level of the feet. The head hangs heavy, chin tucked to the chest, eyes down.",
  "The hamstrings, the whole length of the back",
  "The knees stay LOCKED straight the entire time. The spine rounds EVENLY into one smooth curve, not folding at one spot. The weight is small and light and hangs below the feet. The chin is tucked."),

E("clamshell", "Pure front-on side view, landscape, figure lying on their left side on a mat facing the viewer", "The open position: the top knee lifted, both heels still touching",
  "Lying on the LEFT side on a mat, the head resting on the left arm. Both knees are bent to about 90 degrees and the legs are stacked, with the hips bent so the knees sit slightly in front of the body. BOTH HEELS stay pressed TOGETHER. The TOP knee has opened upwards like a clamshell to about 45 degrees while the heels stay joined. The hips stay stacked vertically one over the other and the body does NOT roll backwards. A light resistance band sits just above both knees. The right hand rests on the mat in front of the chest.",
  "The side glute of the top leg, the deep hip rotators",
  "The HEELS stay touching while the knee opens: separate the heels and the exercise is gone. The hips stay stacked and the body does NOT roll back. The range is small, maybe 45 degrees, not a wide split."),

E("side_lying_abduction", "Pure front-on side view, landscape, figure lying on their left side on a mat facing the viewer", "The top: the straight top leg raised to about 45 degrees, toes turned down",
  "Lying on the LEFT side on a mat, head resting on the left arm, the body in one straight line from the shoulders through the hips. The BOTTOM leg is bent for balance. The TOP leg is completely STRAIGHT with the knee locked and raised to about 45 degrees above the line of the body, and the TOES of that foot are turned slightly DOWN toward the floor rather than pointing up at the ceiling. The hips stay stacked and square and the torso does not roll back. The right hand rests on the mat in front of the chest.",
  "The side glute of the lifted leg",
  "The TOES point slightly DOWN, not up: toes up hands the work to the hip flexor. The lifted leg is fully straight. The body stays in one line and does not roll backwards or hinge at the waist."),

E("frog_pump", "Three-quarter high view, landscape, figure lying on their back on a mat, head to the left", "The top: hips driven up, soles of the feet together, knees wide",
  "Lying on the back on a mat, shoulders and head down. The SOLES of both feet are pressed TOGETHER and the knees have fallen WIDE out to the sides, with the heels drawn in close to the backside so the legs make a diamond. The hips are driven UP so there is a straight line from the shoulders through the hips to the knees, the glutes visibly squeezed and the ribs down so the lower back is not arched. Both arms rest flat on the mat at the sides, palms down. Head and neck relaxed on the mat, eyes up.",
  "The glutes",
  "The soles of the feet stay TOGETHER and the knees stay WIDE: turning the feet out is what takes the hamstrings out of it. The ribs stay down and the lift comes from the hips, not from arching the lower back. The heels stay close to the backside."),

# ---------------- 2. EXPLOSIVE ----------------

E("explosive_push_up", "Pure side view, landscape, figure facing left", "The moment of flight: both hands clearly off the floor, body rigid and straight",
  "A push-up at the top of its drive, airborne. The body is one completely RIGID STRAIGHT line from the heels through the hips to the head, with no pike at the hips and no sag. BOTH HANDS are clearly OFF the floor by a small visible gap, fingers spread, the arms almost straight. The toes stay on the floor. The head is in line with the spine, eyes down and slightly forward. A thin faint shadow under the hands shows the gap.",
  "The chest, the shoulders and the triceps",
  "Both hands are OFF the floor, with a small clear gap: that gap is the whole movement. The body is one rigid straight line and the HIPS DO NOT snap up or sag. The toes stay down."),

E("clap_push_up", "Pure side view, landscape, figure facing left", "Mid-air with the hands clapped together under the chest",
  "A push-up airborne at the top of its drive, the body one completely RIGID STRAIGHT line from the heels through the hips to the head. Both hands have come off the floor and are CLAPPED TOGETHER flat, palm to palm, directly under the chest, clearly above the floor. Both elbows are bent to bring the hands together. The toes stay on the floor. The head is in line with the spine, eyes down. A thin faint shadow on the floor under the chest shows the height.",
  "The chest, the shoulders and the triceps",
  "The palms are flat TOGETHER under the chest and clearly off the floor. The body stays one rigid straight line with no pike and no sag. The toes stay down."),

E("pogo_hop", "Pure side view, landscape, figure facing left", "Mid-hop: just off the floor, knees almost straight, ankles doing the work",
  "Standing tall and airborne by only an inch or two, the body straight and upright from the ankles to the head. Both knees are ALMOST STRAIGHT with only the faintest bend, and the feet are pointed down with the toes trailing, the ankles clearly extended. Both arms are bent at about 90 degrees and held in close at the sides. The ribs are down, the torso is tall and the head is neutral, eyes forward. A thin faint shadow on the floor shows the small height.",
  "The calves and the Achilles tendon, the feet",
  "The KNEES stay almost straight: bend them and it becomes a jump squat. The height is SMALL, an inch or two. The ankles are clearly pointed and doing the work."),

E("box_jump", "Pure side view, landscape, figure facing left, a plain sturdy box in front", "The landing: both feet flat on the box, absorbed into a quarter squat",
  "Landed on top of a plain sturdy box at about knee height, facing left. BOTH feet are flat on the box surface with the whole foot down, hip width apart, well inside the edges. The knees are bent into a QUARTER squat to absorb the landing, the hips pushed back a little, the chest up and the back flat. Both arms have swung forward and down in front. The head is neutral, eyes forward. The box is plain and solid with no logos.",
  "The quads and the glutes, the calves",
  "The WHOLE of both feet is flat on the box, not just the toes or the balls. The landing is absorbed into a soft quarter squat, not caught on straight legs. The box is low, about knee height, and the figure stands well inside the edges."),

E("broad_jump", "Pure side view, landscape, figure facing left", "The stick: landed on both feet in a quarter squat, no stumble",
  "Landed from a forward jump, facing left. Both feet are flat on the floor hip width apart, the knees bent into a QUARTER squat and the hips pushed back to absorb it, the chest up and the back flat. Both arms are forward at about shoulder height for balance. The whole body is still and balanced with no stumble and no extra hop, the weight even over both feet. Head neutral, eyes forward. A faint thin arc behind the figure traces the path of the jump.",
  "The quads, the glutes and the hamstrings, the calves",
  "The landing is STUCK: both feet flat, still, weight even, no stumble. The knees bend to absorb it and the hips push back. The faint arc is a thin guide line showing the distance, not a motion blur on the figure."),

E("tuck_jump", "Pure front view, landscape, figure facing the viewer", "The top: both knees pulled high to the chest, hands reaching down to meet them",
  "Airborne and upright, facing the viewer. BOTH knees are pulled up HIGH toward the chest, the thighs above horizontal, the shins hanging down and the feet tucked under. Both hands reach DOWN to meet the knees rather than the knees reaching up for the hands. The torso stays tall and upright with the chest open and the back flat, not folded forward over the knees. Head neutral, eyes forward. A thin faint shadow on the floor shows the height.",
  "The quads and the hip flexors, the calves",
  "The HANDS come down to the KNEES, not the other way round. Both knees are pulled high, above horizontal. The torso stays TALL and does not fold forward to meet the knees."),

E("lateral_bound", "Pure front view, landscape, figure facing the viewer", "The stuck landing: all the weight on the right leg, the left leg swung behind",
  "Landed sideways on the RIGHT leg only, facing the viewer. The right foot is flat on the floor and the right knee is bent into a quarter squat, tracking directly OVER the right foot with no collapse inwards. The LEFT leg is swung back and across behind the right like a speed skater, that foot off the floor. The torso leans slightly forward with the back flat and the chest up, the LEFT arm swung across in front of the body. The figure is balanced and still. Head neutral, eyes forward.",
  "The side glute and the quad of the landing leg",
  "The landing knee tracks OVER the foot and does NOT cave inwards: that is the whole point of the exercise. The landing is stuck and still on ONE leg. The trailing leg swings behind and across, off the floor."),

E("reverse_lunge_jump", "Pure side view, landscape, figure facing left", "Mid-air with the feet swapping: legs split, both feet off the floor",
  "Airborne and upright in a split in mid-air, facing left, with BOTH feet clearly off the floor as the legs swap. The LEFT leg is forward with that knee bent, the RIGHT leg is back with that knee bent. The torso is completely UPRIGHT and tall over the hips with the ribs down, not leaning forward. The arms are bent at the sides, opposite arm to forward leg. Head neutral, eyes forward. A thin faint shadow on the floor shows the height.",
  "The quads and the glutes of both legs",
  "BOTH feet are off the floor at the same moment. The torso stays UPRIGHT and tall, it does not lean forward over the front leg. The legs stay split front and back, they do not come together."),

E("depth_jump", "Pure side view, landscape, two figures of the same man left to right, a plain low box on the left", "Two frames: stepping off the low box, then the immediate jump straight up",
  "TWO figures of the same man, left to right, both facing left. LEFT figure: stepping OFF the top of a plain low box at about knee height, one foot already in the air off the front edge, the body upright and tall, arms down, about to drop. RIGHT figure: on the floor just in front of the box and already airborne straight UP, the body straight and tall, both arms swung high overhead, the feet just off the ground with the toes pointed down. A thin faint shadow under each figure. Both heads neutral, eyes forward.",
  "The quads, the glutes and the calves, the Achilles tendon",
  "The box is LOW, about knee height, no higher. The man STEPS off it, he does not jump off it. The second figure is going straight UP, not forward. Two figures of the same man, left to right."),

# ---------------- 3. THE LOWER-BODY STUBS, FIRST BRIEF ----------------

E("reverse_nordic", "Pure side view, landscape, figure facing left, kneeling on a mat", "Mid-lean: the body one straight line leaning back, hips open",
  "Kneeling on a mat with both knees down hip width apart, the shins flat and the toes pointed BACK. The whole body has leaned BACKWARDS as one rigid piece so there is a straight line from the knees through the open hips to the shoulders and the head, tipped back to roughly 45 degrees. The hips stay OPEN, not folded. The glutes are squeezed and the ribs are down so the lower back is flat rather than arched. Both arms are crossed over the chest. Head in line with the spine, eyes up and forward.",
  "The quads and the hip flexors",
  "The HIPS STAY OPEN and the body leans back as ONE straight line from the knees to the head: folding at the hips is the usual fault and it removes the whole stretch. The lower back is FLAT, not arched. The toes point back."),

E("bulgarian_split", "Pure side view, landscape, figure facing left, a plain bench behind on the right", "The bottom: back knee just off the floor, front shin near vertical",
  "A split squat with the RIGHT foot resting on top of a plain bench behind, the laces down. The LEFT foot is planted flat on the floor far enough forward that at the bottom the left SHIN stays near VERTICAL and the left knee is bent to about 90 degrees. The right knee has dropped to just above the floor. The torso is upright and tall over the hips, the chest open. A dumbbell hangs straight down in each hand at the sides. Head neutral, eyes forward.",
  "The quad and the glute of the front leg",
  "The front SHIN stays near vertical and the front foot is far enough forward for that. The back leg is only a kickstand, the front leg does the work. The torso stays upright, it does not fold over the front thigh."),

E("horse_stance", "Pure front view, landscape, figure facing the viewer", "The hold: thighs parallel to the floor, feet wide and toes forward",
  "Standing in a wide stance facing the viewer, the feet well outside the hips, maybe one and a half shoulder widths apart, the toes pointing FORWARD or barely turned out. Both knees are bent until the THIGHS are parallel with the floor, the knees pushed OUT so each one sits directly over its own foot. The torso is completely UPRIGHT and tall with the tailbone down and the ribs down so the lower back is flat. Both arms are extended straight forward at shoulder height, palms down. Head neutral, eyes forward.",
  "The quads, the glutes and the inner thighs",
  "The thighs are PARALLEL with the floor, not higher. The toes point FORWARD, which is what makes it an adductor job. The torso is upright with the tailbone DOWN, not an arched lower back. The knees push out over the feet."),

E("jump_squat", "Pure side view, landscape, figure facing left", "The landing: absorbed into a quarter squat, whole foot down",
  "Landed from a jump, facing left, both feet flat on the floor hip width apart. The knees are bent into a QUARTER squat with the hips pushed back to absorb the landing, the chest up and the back flat. Both arms are swung down and slightly back. The whole foot is down, heels included. The figure is balanced and still. Head neutral, eyes forward. A thin faint shadow on the floor under the feet.",
  "The quads and the glutes, the calves",
  "The landing is absorbed into a SOFT quarter squat with the whole foot down, not caught on straight legs or on the toes. The back stays flat and the chest up. Hip width, not wide."),

E("deadlift", "Pure side view, landscape, figure facing left, a loaded barbell on the floor", "The start: shins almost touching the bar, back flat, hips higher than the knees",
  "Set up to pull a barbell off the floor, facing left. The bar sits over the MIDDLE of both feet with the shins almost touching it, feet hip width. Both hands grip the bar just outside the knees, arms completely straight and vertical. The hips are clearly HIGHER than the knees and the shoulders are slightly in front of the bar. The back is completely FLAT and long from the tailbone to the head, the chest set. The head is in line with the spine, eyes down and forward at the floor a few feet ahead.",
  "The glutes and hamstrings, the whole back",
  "The back is FLAT, never rounded. The bar is over the MIDDLE of the foot with the shins almost touching it, not out in front. The hips are HIGHER than the knees: this is not a squat position. The arms are straight and vertical."),

E("db_swing", "Pure side view, landscape, figure facing left", "The top: dumbbell floating at chest height, hips snapped through, body tall",
  "Standing tall facing left, having snapped a hinge through to the top. One dumbbell is held in BOTH hands by ONE END, hanging from straight arms that have floated up so the dumbbell is at about chest height in front. The body is completely straight and TALL from the heels through the locked-out hips to the head, glutes squeezed, ribs down and the lower back flat. The knees are straight. Head neutral, eyes forward.",
  "The glutes and hamstrings, the whole back",
  "The dumbbell is held by ONE END in both hands. The arms are straight and are only floating, not lifting: the hips threw it. The body is one tall straight line with the lower back FLAT, not leaning back or arched."),

E("single_leg_rdl", "Three-quarter front view, landscape, figure facing left and slightly toward the viewer", "The bottom: free leg straight back, hips square to the floor",
  "Balanced on the LEFT leg, that knee softly bent, the foot flat. The torso has hinged forward to about parallel with the floor, the back completely FLAT and long. The RIGHT leg has travelled straight BACK behind the body in line with the torso, that knee straight and the toes pointed down. Both HIPS stay SQUARE and level to the floor, with no opening of the right hip to the side. A dumbbell hangs straight down from the RIGHT hand toward the floor, the left arm out to the side for balance. Head in line with the spine, eyes down.",
  "The hamstring and glute of the standing leg",
  "Both hips stay SQUARE and LEVEL: the free hip opening out to the side is the usual fault and it is what the exercise is actually fighting. The back is FLAT. The free leg and the torso make one straight line."),

E("banded_glute_bridge", "Three-quarter high view, landscape, figure lying on their back on a mat, head to the left", "The top: hips locked out, knees driven out against the band",
  "Lying on the back on a mat, shoulders and head down, both feet flat on the mat with the heels drawn in CLOSE to the backside and the shins near vertical. A resistance band sits just above both knees and both knees are pushed OUT against it, clearly wider than the feet. The hips are driven UP so there is a straight line from the shoulders through the hips to the knees, the glutes squeezed and the ribs down so the lower back is not arched. Both arms rest flat on the mat at the sides, palms down. Eyes up.",
  "The glutes, especially the side glutes",
  "The knees are pushed OUT against the band and stay wider than the feet for the whole rep: letting them fall in is how it gets wasted. The heels stay CLOSE to the backside. The ribs stay down and the lift comes from the hips, not an arched lower back."),

E("banded_sidewalk", "Pure front view, landscape, figure facing the viewer", "Mid-step: staying low in a quarter squat, one foot stepping wide",
  "Facing the viewer in a QUARTER squat, held low, with a resistance band just above both knees stretched tight. The LEFT foot has stepped out WIDE to the left and is planted flat, the RIGHT foot still under the right hip, so the stance is wider than the hips and the band is visibly under tension. Both knees stay pushed OUT over the feet and do not cave inwards. The torso is upright and tall, the chest up, the back flat, both hands held together at the chest. Head neutral, eyes forward.",
  "The side glutes",
  "The figure stays LOW in the quarter squat through the step: standing up between steps is the usual way it gets wasted. The knees push OUT and do not cave in. The band is visibly stretched."),

E("hip_thrust", "Pure side view, landscape, figure facing left, a plain bench behind", "The lockout: hips level with the shoulders and knees, shins vertical, chin tucked",
  "Upper back resting across the top of a plain bench, both feet planted flat on the floor far enough forward that at the top the SHINS are VERTICAL and the knees are bent to 90 degrees. A barbell with a thick pad sits across the hips, held in place by both hands on the bar. The hips are driven up to FULL lockout so there is a straight line from the knees through the hips to the shoulders. The chin is TUCKED down toward the chest and the eyes look at the knees. The ribs are down so the lower back is flat.",
  "The glutes",
  "The chin is TUCKED and the eyes are on the knees, not up at the ceiling. The SHINS are vertical at the top. The lockout is a straight line from knees to shoulders with the lower back FLAT, not arched over the top."),

E("nordic_curl", "Pure side view, landscape, figure facing left, kneeling on a mat", "Mid-descent: body straight from the knees up, falling forward under control",
  "Kneeling on a mat with the heels PINNED down under a solid anchor behind, the shins flat. The whole body is leaning FORWARD as one rigid straight line from the knees through the hips to the shoulders and the head, tipped forward to about 45 degrees, with the hips NOT folded. Both arms are held out in front ready to catch the floor, hands open. The glutes are squeezed and the ribs down so the lower back is flat. Head in line with the spine, eyes down and forward.",
  "The hamstrings",
  "The HIPS STAY OPEN and the body falls as ONE straight line from knees to head: folding at the hips removes the whole exercise. The heels are clearly pinned under an anchor. The hands are ready to catch, not already on the floor."),

E("kot_calf", "Pure side view, landscape, figure facing left, standing on a plain step", "Two frames: heels dropped deep below the step, then up on the toes",
  "TWO figures of the same man, left to right, both in pure side view facing left, both standing with only the balls of the feet on the edge of a plain solid step and both KNEES LOCKED completely STRAIGHT. LEFT figure: the heels have dropped DEEP below the level of the step, as far as they will go, the calves clearly stretched long, the body upright and tall, one hand on a wall or rail for balance. RIGHT figure: pressed all the way UP onto the toes, the heels high above the step, the ankles fully extended. Both torsos upright, heads neutral, eyes forward.",
  "The calves",
  "The KNEES are LOCKED STRAIGHT in both frames: a bent knee hands the work to a different muscle. The bottom frame shows the heels DEEP below the step, the top frame shows them high. Two figures of the same man, left to right."),

E("tibialis_raise", "Pure side view, landscape, figure facing left with their back against a plain wall on the right", "The top: toes pulled high toward the shins, legs straight, back on the wall",
  "Standing with the upper back and the backside against a plain vertical wall, both heels planted on the floor about a foot out from the wall, both legs completely STRAIGHT with the knees locked. Both feet have the TOES pulled UP high off the floor toward the shins, as high as they will go, so the ankles are sharply flexed and only the heels touch the floor. The torso is upright against the wall, the arms hang relaxed at the sides. Head neutral, eyes forward.",
  "The muscle on the front of the shin",
  "The knees stay LOCKED STRAIGHT and the back stays against the wall. Only the HEELS touch the floor, with the toes pulled high. The further the heels are from the wall the harder it is."),

# ---------------- 4. THE FOUR SOURCED SQUAT UNIVERSITY / ATG DRILLS ----------------

E("hip_airplane_assisted", "Three-quarter front view, landscape, figure facing left and slightly toward the viewer, a plain wall on the left", "Mid-rotation: hips rotated open to the ceiling, both hands on the wall",
  "Balanced on the RIGHT leg, that knee softly bent, hinged forward from the hips so the torso is near parallel with the floor and the back is completely FLAT. The LEFT leg is straight out BEHIND in line with the torso, toes pointed. BOTH hands are flat on a plain vertical wall in front at about chest height, arms straight, clearly taking some weight. The pelvis has ROTATED OPEN so the left hip has turned up toward the ceiling and the left shoulder has followed slightly. The standing knee stays still and does not wander. Head in line with the spine, eyes down.",
  "The deep rotators and the glute of the standing hip",
  "BOTH hands are on the wall taking weight: that is what makes it the assisted version. The standing knee stays STILL. The pelvis rotates open while the torso and the free leg stay in one straight line."),

E("side_plank_clamshell", "Three-quarter front view, landscape, figure in a side plank on their left side on a mat, facing the viewer", "The open position: hips lifted, top knee opened, heels still together",
  "A side plank resting on the LEFT forearm, the elbow directly under the shoulder, on a mat. Both knees are BENT to about 90 degrees and stacked, with the lower shin and knee down on the mat taking the weight. The HIPS are LIFTED clear of the mat so there is a straight line from the knees through the hips to the shoulders. BOTH HEELS stay pressed TOGETHER. The TOP knee has opened upwards like a clamshell to about 45 degrees. The right hand rests on the top hip. Head in line with the spine, eyes forward.",
  "The side glute of the top leg, the side glute holding the hip up",
  "The hips stay LIFTED off the mat the whole time: dropping them turns it into an ordinary clamshell. The HEELS stay touching while the knee opens. The supporting elbow is directly under the shoulder."),

E("tibial_rotation", "Three-quarter high view, landscape, figure seated on a mat facing left", "The open position: the shin and foot rotated outward, the thigh still",
  "Seated on a mat, leaning back slightly on the left hand, the RIGHT knee bent to about 90 degrees with that foot flat on the mat in front. A resistance band is looped around the right SHIN just below the knee, both ends held in the RIGHT hand and pulled off to the side. The right shin and foot have ROTATED OUTWARD so the toes point away from the body while the right THIGH and knee stay pointing straight ahead and completely still. The left leg is straight out and relaxed. Torso tall, head neutral, eyes on the working leg.",
  "The small rotators of the lower leg at the knee",
  "The THIGH and the knee stay still and pointing straight ahead while only the SHIN and foot rotate: that separation is the entire exercise. The band is around the shin just below the knee. This is rotation, not a toes-up raise."),

E("seated_good_morning", "Pure side view, landscape, figure facing left, seated on a mat", "The bottom: chest folded down over straight legs, back flat",
  "Seated on a mat with both legs straight out in front, knees LOCKED and the heels down, the feet together. Both hands are laced behind the head with the elbows wide. The torso has hinged FORWARD over the legs with the back completely FLAT and long from the tailbone to the head, the chest proud, folded as far as the hamstrings allow. Head in line with the spine, eyes down and forward along the legs.",
  "The hamstrings and the lower back",
  "The back is FLAT, never rounded: this is the opposite of a Jefferson Curl. The knees stay LOCKED straight and the heels stay down. Sitting is what stops the hips helping, so the hips do not rock back."),

json.dump(C, open('h.json', 'w'), indent=1, ensure_ascii=False)
print(len(C), 'briefs written to h.json')
