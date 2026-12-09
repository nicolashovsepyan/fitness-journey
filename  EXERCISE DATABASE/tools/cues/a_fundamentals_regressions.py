# -*- coding: utf-8 -*-
import json
C = {}
def E(i, view, frame, form, muscles, watch):
    C[i] = dict(view=view, frame=frame, form=form, muscles=muscles, watch=watch)

# ---------- THE FOUR FUNDAMENTALS ----------
E("bear_crawl", "Side view, landscape, figure moving to the left",
  "Mid-crawl: left hand and RIGHT knee forward (opposite limbs), the other hand and knee just leaving the floor",
  "On all fours with the knees hovering one fist off the floor. Hands flat under the shoulders, fingers spread and pointing forward. Knees under the hips, shins parallel to the floor, toes tucked so the ball of the foot is the contact point. Back flat and level from the tailbone to the back of the head, like a tabletop. Hips no higher than the shoulders. Head neutral, eyes on the floor a forearm ahead of the hands.",
  "Deep abdominals, obliques, front of the shoulders, triceps, quads",
  "The knees must HOVER, not rest on the floor, and the gap is small (one fist) not a raised-hip pike. Opposite hand and knee move together, never same-side. The back stays flat: no sag, no rounding, no hips in the air."),

E("romanian_deadlift", "Pure side view, portrait, figure facing right, barbell in both hands",
  "Bottom of the descent: bar just below the kneecaps, hips pushed furthest back",
  "Standing with feet hip width, knees softly bent and held at that same small bend throughout. Torso hinged forward to roughly 45 degrees, hips driven straight back behind the heels. Back perfectly flat from tailbone to head, chest proud. Arms hang straight and vertical, elbows locked, bar hanging directly below the shoulders and brushing the front of the thighs. Double overhand grip just outside the thighs. Shoulders slightly in front of the bar. Head follows the spine, chin tucked, eyes on the floor three feet ahead.",
  "Hamstrings (back of thigh) and glutes, with the spinal erectors along the lower back",
  "This is a HINGE, not a squat: the knee angle barely changes and the hips travel backward, not down. The bar must stay in contact with the legs, not drift forward. The lower back must not round. Both hands grip over the top of the bar with the thumbs wrapped underneath."),

E("cossack_squat", "Front view, landscape, figure facing the viewer",
  "Bottom position on the LEFT leg, right leg straight out to the side",
  "Feet very wide, far wider than the shoulders, both feet flat on the floor. The left knee is bent deeply so the left hip sits just above the left heel, left shin angled forward, left foot flat and pointing forward. The right leg is completely straight out to the side, right knee locked, right toes pulled up toward the shin so only the right heel touches the floor. Torso upright and tall, chest open, both arms reaching forward at shoulder height as a counterweight, hands lightly clasped.",
  "The bent leg's quad and glute, the straight leg's inner thigh (adductors)",
  "Both heels stay DOWN on the floor. The straight leg is fully locked and its toes point up, not flat. The torso leans forward only slightly: it does not collapse over the bent knee. The hips are low, roughly at the level of the bent knee, not a half squat."),

E("wall_handstand", "Pure side view, portrait, figure inverted with a flat wall behind the back",
  "Static hold, belly facing away from the wall, heels resting lightly on the wall",
  "Upside down, fully inverted, in one straight vertical line from wrists to toes. Palms flat on the floor shoulder width apart, fingers spread wide and pointing AWAY from the wall, fingertips gripping the floor. Arms completely straight and locked, elbows not bent, shoulders pushed up toward the ears so the shoulder blades elevate. Head between the arms with the ears in line with the biceps, eyes down at the floor between the hands. Ribs pulled down, hips stacked over the shoulders, legs together and straight, toes pointed. Heels touch the wall; the rest of the body does not.",
  "Shoulders (deltoids), triceps, upper back, deep abdominals",
  "CRITICAL ORIENTATION: the chest, belly button, kneecaps and toes must all face the SAME direction, away from the wall. Never draw the torso facing one way and the legs the other. The fingers point away from the wall, which puts the palms down and the back toward the wall. The head is between the arms, not in front of or behind them. Arms are straight: no bend at the elbow."),

# ---------- LADDER REGRESSIONS ----------
E("incline_side_plank", "Side-on view, landscape, figure's chest toward the viewer, a waist-high horizontal bar in a rack",
  "Static hold on the right arm",
  "Body in a straight diagonal line from head to heels, angled roughly 45 degrees up from the floor. The right hand grips the top of a waist-high bar, right arm completely straight and vertical beneath the shoulder. Left arm reaches straight up at the ceiling, stacked directly over the right. Feet stacked one on top of the other on the floor, legs straight, both knees locked. Hips lifted high so there is no dip at the waist. Head in line with the spine, eyes forward.",
  "Obliques on the down side, the supporting shoulder, glute medius on the top hip",
  "The supporting arm is straight, not bent, and sits directly under the shoulder, not in front of it. The hips must not sag toward the floor. The top hand grips the bar with the thumb wrapped under and around it, opposing the fingers."),

E("bear_hold", "Side view, landscape, figure facing left",
  "Static hold, all four limbs planted",
  "On hands and toes with the knees bent and hovering one fist above the floor. Hands flat directly under the shoulders, fingers spread and pointing forward, arms straight and locked. Knees directly under the hips, shins parallel to the floor, toes tucked. Back flat and level like a tabletop, hips level with the shoulders. Head neutral, eyes down just ahead of the hands.",
  "Deep abdominals and the whole front of the trunk, front shoulders, quads",
  "The knees hover a small, visible gap off the floor, not resting on it and not pushed into a pike. The spine is flat, no arch and no rounding. Arms stay locked straight."),

E("bent_knee_hollow_hold", "Pure side view, landscape, figure lying on the back, facing right",
  "Static hold at the lowest point the lower back can stay flat",
  "Lying face up on the floor. The whole lower back is pressed flat into the floor with no gap at all. Head, shoulder blades and arms are lifted clear of the floor. Arms reach straight back past the ears, biceps beside the ears, hands together. Knees bent to 90 degrees with the thighs angled slightly toward the chest and the shins parallel to the floor. Feet off the floor, toes pointed. Chin lightly tucked, eyes toward the knees. Only the lower and mid back touch the floor.",
  "The full rectus abdominis down the front of the trunk, hip flexors",
  "The lower back is FLAT on the floor: no arch, no daylight under the lumbar spine. The head and shoulder blades are off the floor, not resting on it. The knees stay bent at 90 degrees, not pulled to the chest and not straight."),

E("crab_hold", "Side view, landscape, figure facing right with the belly up",
  "Static hold, hips lifted",
  "Face up in a reverse tabletop. Hands flat on the floor behind the hips, shoulder width apart, FINGERS POINTING BACK toward the feet, arms straight and locked. Feet flat on the floor hip width apart, knees bent to 90 degrees and stacked over the ankles. Hips lifted so the torso and thighs form one straight flat line from the knees to the shoulders, parallel to the floor. Chest open, shoulder blades pulled together, head in line with the spine or tipped slightly back.",
  "Glutes, hamstrings, the back of the shoulders and triceps",
  "The fingers point BACKWARD toward the feet, not forward. The hips are lifted to table height so the torso is flat and level, not dropped toward the floor. Only hands and feet touch the floor."),

E("foot_supported_l_sit", "Three-quarter front view, landscape, figure seated on the floor",
  "Mid-rep with the hips just clearing the floor",
  "Seated on the floor with both legs straight out in front, heels hooked under a fixed low anchor such as the base of a rack. Hands flat on the floor beside the hips, fingers pointing forward, arms straight and locked, shoulders pushed down away from the ears. The hips press up off the floor a few inches while the legs stay straight and the heels stay hooked. Toes pointed, knees locked, torso upright and tall, chest open.",
  "Lower abdominals, hip flexors, triceps, shoulders",
  "The arms must be straight and locked with the shoulders pressed DOWN, not shrugged up around the ears. The legs stay straight: no bent knees. The hips lift clear of the floor; the glutes are not resting on it."),

E("loaded_beast", "Side view, landscape, figure facing left",
  "Static hold at the back end of the position, hips shifted toward the heels",
  "On hands and toes with the knees bent and hovering off the floor, but the weight shifted BACK: the hips sit back toward the heels so the thighs come close to the chest, the knees stay a fist off the floor, and the shoulders stay stacked over the hands. Hands flat, fingers spread and pointing forward, arms straight. Toes tucked, shins angled, back rounded very slightly into a long flat curve. Head neutral, eyes down.",
  "Deep abdominals, shoulders, triceps, quads",
  "This is a bear hold shifted back, not a child's pose: the knees stay OFF the floor and the arms stay straight. The shoulders stay over or just behind the hands, the chest does not drop toward the floor."),

E("dragon_flag_candlestick", "Pure side view, landscape, figure lying on a flat bench, head to the left",
  "Static hold at the top, body vertical",
  "Lying face up along a flat bench. Both hands reach back over the head and grip the edge of the bench beside the ears, elbows bent and pointing up. The shoulders and upper back stay pressed into the bench. From the shoulder blades up the body is vertical: hips stacked over the shoulders, legs straight and together pointing at the ceiling, toes pointed. The body forms a straight vertical line from the shoulders to the toes, like a candle. Only the shoulder blades, upper back and head contact the bench.",
  "The full rectus abdominis, hip flexors, lats",
  "The contact point is the SHOULDER BLADES, not the neck or the head. The legs and hips are stacked vertically over the shoulders, with the hips directly above, not behind. The hands grip the bench edge behind the head with the thumbs wrapped around the underside."),

E("tuck_l_sit", "Pure side view, landscape, figure facing right, two low parallettes",
  "Static hold, hips clear of the floor",
  "Supported on two low parallettes, one hand on each, arms completely straight and locked, elbows not bent, shoulders pressed down away from the ears so the chest lifts. Hands grip the bars with the thumbs wrapped under and around, wrists stacked over the bars. The whole body is off the floor. Knees are pulled up toward the chest and the shins are tucked, thighs roughly parallel to the floor, ankles crossed or together, toes pointed. Torso upright, chest open, back slightly rounded, head neutral looking forward.",
  "Lower abdominals, hip flexors, triceps, shoulders, lats",
  "Arms must be dead straight and the shoulders pressed DOWN, not shrugged. The whole body including the feet must be clear of the floor. The grip wraps the bar with the thumb underneath, not fingers resting on top."),

E("one_leg_l_sit", "Pure side view, landscape, figure facing right, two low parallettes",
  "Static hold, right leg straight, left leg tucked",
  "Supported on two low parallettes, arms completely straight and locked, shoulders pressed down, body clear of the floor. The right leg is straight out in front, parallel to the floor, knee locked, toes pointed, making an L with the torso. The left knee is pulled in toward the chest with the shin tucked. Torso upright and tall, chest open, head neutral and facing forward.",
  "Lower abdominals, hip flexors, quads, triceps, shoulders",
  "The straight leg is exactly horizontal and the knee is locked, not drooping. Arms are locked straight with shoulders down. Both feet clear the floor."),

E("tuck_dragon_flag_hold", "Pure side view, landscape, figure lying on a flat bench, head to the left",
  "Static hold with the body angled about 45 degrees above the bench",
  "Lying face up along a flat bench, hands reaching back over the head to grip the bench edge beside the ears, elbows bent and pointing up. Only the shoulder blades and upper back touch the bench. From the shoulder blades the body is lifted into a straight rigid line angled roughly 45 degrees up from the bench. The knees are tucked in toward the chest, shins folded, toes pointed. The hips do not bend further: the whole trunk and thigh unit moves as one rigid piece.",
  "The full rectus abdominis, hip flexors, lats",
  "Only the shoulder blades contact the bench, never the lower back or hips. The body is one rigid lever from the shoulders: do not draw a hip crease. The hands grip the bench behind the head, thumbs wrapped underneath."),

E("single_leg_dragon_flag", "Pure side view, landscape, figure on a flat bench, head to the left",
  "Static hold with the body angled about 30 degrees above the bench",
  "Lying face up along a flat bench, hands gripping the bench edge behind the head beside the ears, elbows bent and up. Only the shoulder blades and upper back touch the bench. The body is held as one rigid line angled roughly 30 degrees above the bench. The right leg is straight, in line with the torso, knee locked, toes pointed. The left knee is bent and the left thigh is drawn toward the chest.",
  "The full rectus abdominis, hip flexors, lats",
  "Only the shoulder blades touch the bench. The straight leg stays in one unbroken line with the torso: no bend at the hip on that side. The lower back must not drop to the bench."),

E("single_leg_bridge", "Side view, landscape, figure lying face up on a mat, facing right",
  "Top of the rep, hips fully extended",
  "Lying face up on a mat. The right foot is flat on the floor with the right knee bent and the heel pulled close to the glutes. The left leg is lifted and straight, in one line with the torso, knee locked, toes pointed. Hips driven up so the shoulders, hips and the lifted left knee form one straight diagonal line. Arms flat on the floor at the sides, palms down. Shoulders and head stay on the mat. Hips level, with no drop on the lifted side.",
  "The working-side glute, hamstring, and the deep abdominals",
  "The hips must be LEVEL side to side: do not tilt down on the lifted-leg side. The lifted leg is straight in line with the torso, not bent and not vertical. Shoulders stay on the floor; the weight is on the shoulder blades and the planted foot."),

E("sliding_ham_curl", "Pure side view, landscape, figure lying face up, facing right, sliders under the heels",
  "Mid-rep, legs extending away with the hips still high",
  "Lying face up on a smooth floor with a small round slider disc under each heel. Hips lifted high so the body is a straight line from the shoulders to the knees. Legs almost straight, knees only slightly bent, heels on the sliders out in front. Arms flat on the floor at the sides, palms down, pressing lightly. Shoulders and head on the floor. Toes pulled up toward the shins.",
  "Hamstrings at the back of the thighs, glutes",
  "The hips must stay HIGH as the legs slide out: that is the whole point. Do not let the backside touch the floor. The discs sit under the HEELS, not under the whole foot or the toes."),

E("kb_deadlift", "Pure side view, landscape, figure facing right, one kettlebell on the floor between the feet",
  "Bottom position, hands on the handle just before standing up",
  "Feet hip width, flat on the floor, kettlebell on the floor directly between the arches. Hips pushed back and down, knees bent to roughly 100 degrees, shins near vertical. Back perfectly flat from tailbone to head, chest up, shoulders slightly in front of and above the kettlebell. Both arms hang straight and vertical, elbows locked, both hands gripping the single kettlebell handle side by side. Head follows the spine, eyes on the floor a few feet ahead.",
  "Hamstrings, glutes, spinal erectors along the back, forearms",
  "The lower back stays flat: no rounding at all. The arms are straight ropes, never bent. Both hands grip the one handle with the thumbs wrapped under and around it. The kettlebell stays between the feet, not out in front."),

E("hip_90_90", "Three-quarter front-high view, landscape, figure seated on the floor",
  "Seated hold, front shin across the body",
  "Seated on the floor with both knees bent to 90 degrees. The front leg is folded in front of the body with the shin running across the body, that knee pointing out to the left and the foot out to the right. The back leg is folded out to the right side with the thigh pointing out to the side and the shin running back behind, knee also bent to 90. Both knees and both ankles stay on the floor. Torso upright and tall, chest lifted, hands resting lightly on the floor in front for balance.",
  "Glutes and the deep rotators of the front hip, the inner thigh of the back leg",
  "Both legs are bent to 90 degrees and both knees stay on the floor. The torso is upright, not slumped back on the hands. The front shin runs across the body, not pointing straight forward."),

E("inchworm", "Pure side view, landscape, figure facing left",
  "Mid-movement, hands walked out to a long plank with the feet still in place",
  "Feet together flat on the floor, legs straight with the knees locked, hips high. Both hands are walked far out in front so the body is long and flat from the heels to the shoulders, arms straight and vertical under the shoulders, fingers spread and pointing forward. Back flat, hips neither sagging nor piked. Head neutral, eyes at the floor between the hands.",
  "Hamstrings, deep abdominals, shoulders",
  "The legs stay STRAIGHT with the knees locked while the hands walk out, that is the stretch. The hips must not sag toward the floor in the plank. Draw one clear position, not a sequence."),

E("scorpion_reach", "High three-quarter view from above, landscape, figure face down on the floor",
  "Mid-reach, the right foot crossing over toward the left hand",
  "Lying face down with the arms out wide to the sides at shoulder height, palms flat on the floor, chest and both shoulders staying down. The right knee is bent and the right leg is swung up and across the body so the right foot reaches over toward the left hand. The right hip rolls up off the floor while the chest and both palms stay pressed down. The left leg stays straight and flat on the floor, toes pointed.",
  "The front of the right hip, the lower back, the chest and front shoulder",
  "BOTH shoulders and both palms stay flat on the floor: only the hip rotates up. The reaching foot crosses toward the OPPOSITE hand. The straight leg stays flat and still."),

E("duck_walk", "Three-quarter front view, landscape, figure moving toward the viewer",
  "Mid-step in a deep squat, right foot stepping forward",
  "In a full deep squat, hips below the knees, heels flat on the floor, knees pushed out over the toes. The torso stays upright and tall, chest up, arms folded in front of the chest or reaching forward for balance. The right foot steps forward while the hips stay low: the body never rises out of the squat. Feet about hip width, toes slightly turned out.",
  "Quads, glutes, the front of the hips",
  "The hips must stay DEEP throughout, below knee height, and the heels stay down. The torso is upright, not folded over the thighs. Do not draw a half squat."),

E("monkey_lateral", "Front view, landscape, figure facing the viewer, travelling to the left",
  "Mid-movement: both hands planted to the left, hips and both feet in the air",
  "Squatting low, both hands planted flat on the floor to the left, shoulder width apart, fingers spread and pointing forward, arms straight and taking the weight. Both feet have just left the floor and are travelling left together, knees bent and tucked, feet close to the hands. The hips stay low and close to the floor, the back is rounded softly, the head is up and looking forward in the direction of travel.",
  "Shoulders, triceps, deep abdominals, quads",
  "Both hands plant FIRST and the feet follow: do not draw hands and feet moving at once. The hips stay low, near the floor, not piked up high. Both feet travel together, not one at a time."),

E("incline_row", "Pure side view, landscape, figure facing left, a chest-high bar in a rack",
  "Top of the rep, chest at the bar",
  "Hanging underneath a chest-high horizontal bar with the body in a straight diagonal line from head to heels, leaning back at roughly 45 degrees. Both hands grip the top of the bar slightly wider than the shoulders, overhand, with the thumb wrapped under and around the bar opposing the fingers, wrists stacked in line with the forearms. Elbows pulled back and tucked at about 45 degrees from the ribs. The chest touches the bar at the top. Heels on the floor, legs straight, knees locked, toes pulled up. Hips lifted, body rigid, shoulder blades squeezed together.",
  "Lats and mid back, rear shoulders, biceps",
  "Look closely at the GRIP: the four fingers go over the top and down the front of the bar, the thumb wraps underneath from the other side, and no finger passes through the bar. The body is one straight line, hips not sagging. Both hands are the same distance from the bar's centre."),

E("scap_pullup", "Pure side view, portrait, figure facing right, hanging from a high bar",
  "Top of the rep: arms still straight, shoulders pulled down",
  "Hanging from a high horizontal bar with both arms completely straight and locked at the elbow. Overhand grip just wider than the shoulders, four fingers over the top of the bar and down the front, thumbs wrapped underneath from the other side, wrists stacked under the bar in line with the forearms. The elbows do not bend at all. Instead the shoulder blades pull down and together so the whole body rises an inch or two and the neck looks long, the chest lifts slightly. Legs straight and together, toes pointed, body still.",
  "Lower trapezius and the lats across the upper back",
  "The ELBOWS STAY LOCKED STRAIGHT: this is the whole point of the exercise. Only the shoulders move. Draw the grip carefully: thumb wrapped under the bar, fingers over the top, nothing passing through the bar."),

E("australian_pullup", "Pure side view, landscape, figure facing left, a hip-high bar in a rack",
  "Top of the rep, chest at the bar",
  "Hanging underneath a hip-high horizontal bar, body in a straight line from head to heels at roughly 30 degrees to the floor. Overhand grip slightly wider than the shoulders, thumbs wrapped under the bar opposing the fingers. Elbows driven back behind the ribs, the chest touching the bar. Heels on the floor, legs completely straight, knees locked, toes pulled up toward the shins. Hips lifted so the body is rigid, glutes and abs braced, shoulder blades squeezed together.",
  "Lats and mid back, rear shoulders, biceps",
  "The body is lower and flatter than an incline row, nearly horizontal. The hips must not sag. The grip must read clearly: thumb under, fingers over, wrist straight."),

E("jumping_pullup", "Pure side view, portrait, figure facing right, a bar set just above head height",
  "Top of the jump, chin above the bar, toes just leaving the floor",
  "Standing under a bar set just above reach, mid jump. Both hands grip the bar overhand just wider than the shoulders, thumbs wrapped under and around, fingers over the top. The chin is clearly above the bar, elbows bent and driven down beside the ribs, chest close to the bar, shoulder blades pulled down and together. Knees are bent and the feet have just left the floor, toes pointing down. The body is slightly behind the bar line, not swinging.",
  "Lats, mid back, biceps, quads driving the jump",
  "The chin is above the bar, not level with it. The feet have just left the floor and remain low: this is a jump, not a kip or a swing. Grip: thumb wrapped under the bar."),

E("negative_pullup", "Pure side view, portrait, figure facing right, high bar",
  "Mid-descent: elbows at 90 degrees, lowering slowly",
  "Hanging from a high bar with an overhand grip just wider than the shoulders, thumbs wrapped under and around the bar. Elbows bent to about 90 degrees, pulled down beside the ribs, body hanging halfway between the top and a dead hang. Chest up, shoulder blades still pulled down and together, not shrugged. Legs straight and together, knees locked, toes pointed, body still and under control. Eyes forward just above the bar.",
  "Lats, mid back, biceps, forearms",
  "The shoulders stay pulled DOWN: do not draw the ears buried between shrugged shoulders. The body is still and vertical, no swing or kick. Grip: four fingers over the bar, thumb wrapped underneath."),

E("kb_high_pull", "Front view, landscape, figure facing the viewer, one kettlebell",
  "Top of the pull: bell at chest height, elbow high and wide",
  "Standing with feet slightly wider than the shoulders, knees softly bent, hips just finishing a powerful snap to full extension. One kettlebell is pulled up to chest height in the right hand, the right elbow high and out to the side above the wrist, the forearm roughly horizontal, the bell close to the chest with the handle level. The left arm counterbalances out to the side. Torso upright and tall, chest open, shoulders down, eyes forward.",
  "Glutes and hamstrings driving the hinge, upper traps, rear shoulders",
  "The elbow finishes ABOVE and OUTSIDE the wrist, not below it. The bell does not flip over the wrist: the handle stays below the forearm. One hand on the handle, thumb wrapped around the grip."),

E("wall_push_up", "Pure side view, landscape, figure facing left toward a flat wall",
  "Bottom of the rep, chest close to the wall",
  "Standing an arm's length from a wall and leaning in. Both hands flat on the wall at chest height, slightly wider than the shoulders, fingers spread and pointing up. Elbows bent to about 90 degrees and tucked to roughly 45 degrees from the ribs, not flared out sideways. The body is one straight rigid line from the heels to the head, leaning in toward the wall at roughly 70 degrees from the floor. Heels flat on the floor, legs straight, glutes and abs braced. Head in line with the spine, eyes at the wall.",
  "Chest, front shoulders, triceps",
  "The body stays one straight line: the hips must not pike back or sag forward. Elbows tuck at 45 degrees, not flared to 90. The heels stay flat on the floor."),

E("incline_push_up", "Pure side view, landscape, figure facing left, hands on a flat bench",
  "Bottom of the rep, chest just above the bench edge",
  "Hands flat on the edge of a knee-high flat bench, slightly wider than the shoulders, fingers spread and pointing forward. Body in one straight rigid line from heels to head, angled roughly 30 degrees above the floor. Elbows bent to about 90 degrees and tucked to roughly 45 degrees from the ribs, pointing back and slightly out. The chest lowers to just above the bench. Legs straight, feet together, weight on the balls of the feet. Head in line with the spine.",
  "Chest, front shoulders, triceps, with the abs bracing",
  "One straight line head to heels: no sagging hips and no piked backside. Elbows tuck back at 45 degrees, they do not flare straight out to the sides. The hands sit on the bench edge, not on the floor."),

E("pike_hold", "Pure side view, landscape, figure facing left",
  "Static hold in a deep pike",
  "Hands flat on the floor shoulder width apart, fingers spread and pointing forward, arms completely straight and locked. Feet flat on the floor, legs straight with the knees locked, feet walked in close to the hands so the hips are stacked high above the shoulders and the body forms a sharp inverted V. The back is flat and long, the head is between the arms with the eyes looking back toward the feet. Shoulders pushed open, ears near the biceps. Heels reaching for the floor.",
  "Shoulders, upper back, hamstrings",
  "The hips are HIGH and the angle sharp, close to 90 degrees between the torso and the legs. Arms and legs both stay locked straight. The head is between the arms, not lifted and looking forward."),

E("bench_dip", "Pure side view, landscape, figure facing right, hands on a flat bench behind",
  "Bottom of the rep, elbows at 90 degrees",
  "Seated in the air in front of a knee-high flat bench, both hands gripping the front edge of the bench behind the hips, shoulder width apart, FINGERS POINTING FORWARD over the edge toward the feet. Arms behind the torso, elbows bent to 90 degrees and pointing straight back, not flared out. Hips just in front of the bench and lowered until the upper arms are parallel to the floor. Legs straight out in front, heels on the floor, toes pulled up. Chest open, shoulders pulled down away from the ears, back close to the bench.",
  "Triceps, front shoulders, chest",
  "The elbows point STRAIGHT BACK, hinging in the sagittal plane; they must not flare out to the sides. The shoulders stay down, not shrugged up to the ears. The hips stay close to the bench, not drifted forward."),

E("banded_dip", "Pure side view, landscape, figure facing right, parallel dip bars with a resistance band",
  "Bottom of the rep, shoulders level with the elbows",
  "Supported on two parallel dip bars, one hand on each, gripping with the thumb wrapped under and around the bar opposing the fingers, wrists stacked over the bars. A thick resistance band is looped over both bars and runs under the bent knees, supporting the weight. Elbows bent so the upper arms are parallel to the floor, elbows tucked close to the ribs and pointing back. Torso leaning forward about 20 degrees, chest over the hands. Knees bent and resting in the band, ankles crossed. Shoulders pulled down away from the ears.",
  "Chest, triceps, front shoulders",
  "The band runs UNDER the knees or shins and is stretched taut across the two bars: do not draw it floating. The shoulders stay down and the elbows tuck in close; do not flare them wide. Grip: thumb wrapped under the bar."),

E("dip_bottom_hold", "Pure side view, landscape, figure facing right, parallel dip bars",
  "Static hold at the bottom, upper arms parallel to the floor",
  "Supported on two parallel dip bars, one hand on each, arms bent so the shoulders drop to the height of the elbows. Grip with the thumb wrapped under and around each bar, wrists stacked directly over the bars. Elbows point straight back and stay tucked close to the ribs. Torso leaning forward roughly 20 degrees. Legs together and hanging straight below with a slight knee bend, ankles crossed, toes pointed. Shoulders actively pulled down away from the ears, chest open, head neutral.",
  "Chest, triceps, front shoulders",
  "The shoulders must not shrug up around the ears, and the chest must not collapse forward: this is a controlled bottom, not a slump. The elbows point back, not out. Both hands grip bars at equal height."),

E("dip_negative", "Pure side view, landscape, figure facing right, parallel dip bars",
  "Mid-descent, elbows at roughly 45 degrees, lowering slowly",
  "Supported on two parallel dip bars, lowering under control. Elbows bent to about 45 degrees and tucked close to the ribs, pointing back. Torso leaning forward about 15 degrees, chest over the hands. Grip with the thumb wrapped under and around each bar, wrists straight and stacked over the bars. Legs together below with a slight knee bend, ankles crossed, toes pointed. Shoulders pulled down away from the ears, back flat.",
  "Chest, triceps, front shoulders",
  "Elbows tuck back close to the body, never flare wide. The shoulders stay depressed. Both arms bend by the same amount."),

E("feet_on_wall_90_degree", "Pure side view, landscape, figure facing left, feet up a wall",
  "Static hold with the body in an L against the wall",
  "Hands flat on the floor about two feet from a wall, shoulder width apart, fingers spread and pointing toward the wall, arms completely straight and locked. The feet are up on the wall at hip height so the body makes a sharp L: the torso is vertical over the hands and the legs run horizontally out to the wall, knees locked, toes pointed and pressing into the wall. Shoulders stacked over the wrists and pushed up toward the ears. Head between the arms, eyes down at the floor. Hips directly above the shoulders.",
  "Shoulders, triceps, deep abdominals",
  "The torso must be VERTICAL and the legs HORIZONTAL, a clean 90 degree L; this is not an inclined pike. The arms are locked straight. The head is between the arms. The chest faces the floor, the feet press flat to the wall, and the whole body faces the same way."),

E("wall_walk", "Pure side view, landscape, figure facing left toward a wall",
  "Mid-walk, body at roughly 45 degrees, feet halfway up the wall",
  "Face down with both hands flat on the floor, fingers spread and pointing toward the wall, arms straight and locked. The feet are partway up a vertical wall behind, toes pressing into the wall, so the body makes a rigid straight diagonal line at roughly 45 degrees from the floor, head low and hips high. The hands have walked in toward the wall. Shoulders stacked over the wrists, head between the arms looking at the floor. Legs straight, knees locked, core braced so the back does not arch.",
  "Shoulders, triceps, deep abdominals, upper back",
  "The chest, belly and both feet face the WALL the same way: the torso cannot face one direction while the legs face another. Arms stay locked straight. The body is one rigid line, not an arched banana."),

E("box_squat", "Pure side view, landscape, figure facing right, a flat bench behind",
  "Bottom of the rep, backside just touching the bench",
  "Standing in front of a knee-high flat bench, squatting back and down until the backside just touches the bench without sitting down. Feet flat on the floor slightly wider than the hips, toes turned out a few degrees, knees tracking out over the toes. Shins near vertical, hips pushed back. Torso leaning forward about 30 degrees with a perfectly flat back and an open chest. Arms reaching straight forward at shoulder height as a counterweight. Head follows the spine, eyes forward.",
  "Quads, glutes, with the spinal erectors bracing",
  "The backside only TOUCHES the bench, the weight is not dumped onto it. The heels stay flat on the floor. The back stays flat, no rounding at the lower spine. Knees track over the toes, not collapsing inward."),

E("spanish_squat", "Pure side view, landscape, figure facing right, a thick band around the knees anchored to a rack",
  "Bottom of the rep, thighs parallel to the floor, torso upright",
  "A thick resistance band is looped behind both knees and anchored forward at knee height to a rack upright, pulled taut and horizontal. The figure sits back into the band so the shins stay vertical while the torso stays almost completely upright. Hips at about knee height, knees bent to 90 degrees. Feet flat on the floor hip width apart, heels down. Arms reaching straight forward at shoulder height. Chest open, back flat, head neutral.",
  "Quads, especially around the kneecap, plus the glutes",
  "The band sits in the crease BEHIND the knees and runs forward horizontally to the rack, taut. The torso is near vertical, which is what distinguishes this from a normal squat. Shins stay vertical and the heels stay down."),

json.dump(C, open('a.json','w'), indent=1, ensure_ascii=False)
print(len(C), "entries")
