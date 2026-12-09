# Where the coaching doses come from

Every number and name in a cue that is credited to a person is checked against
that person's own site, never against a compilation. This file is the index.
The cached pages themselves sit in the subfolders here and are gitignored:
23 MB of raw HTML, already in Dropbox, no business being in the repo.

Checked 9 December 2026 by the fact-checker agent. Where a claim could not be
sourced, the cue stopped making it. That removed four attributions outright.

## The rule this exists to enforce

The popular internet conflates **Dr Aaron Horschig** (Squat University) with
**Ben Patrick** (Knees Over Toes Guy) badly, and the two disagree on the thing
that matters most: Horschig coaches a neutral spine and a knee tracking over
the toes, Patrick deliberately loads the knee past the toes and deliberately
rounds and unrounds the spine. A dose welded to the wrong name teaches the
wrong movement. **Attribute nothing to Horschig that is not on
squatuniversity.com, and nothing to Patrick that is not in his own program.**

## What each folder holds

| Folder | Holds | Settles |
|---|---|---|
| `squat-university-sources/` + `squatuniversity/` | squatuniversity.com articles, with dates | touchdown squat, side plank clamshell, tibial rotation, hip airplane, Spanish squat |
| `ben-patrick-verification/` | all 123 kneesovertoesguy.substack.com posts | the 23 physical standards, the KOT calf raise order, the seated good morning |
| `depth-jump-and-loaded-spinal-flexion-safety/` | NSCA position statement, Davies 2015, Sinaki 1984, Brooke-Wavell 2022, Yona 2026 | the depth jump gates, the Jefferson Curl contraindication |
| `90-90-hip-rotation/` | the 90/90 lift-off naming conventions | which way the lift-off rotates, and what the name means to everyone else |

## The four doses that were wrong, and what they actually belong to

1. **"20 reps at 37.5 percent of bodyweight in each hand"** is Patrick's
   *Full-Stretch Seated Deadlift*, standard 11 of 23 ("My 23 Physical
   Standards", 8 Aug 2024). His seated good morning has **no published
   standard**: it appears in one paragraph of 123 posts (14 Feb 2025), for
   inner-thigh flexibility. Removed from `seated_good_morning`.
2. **"5 reps holding 5 seconds"** is Horschig's *other* assisted hip airplane,
   a single-leg RDL that drops the pelvis into a glute stretch (13 Feb 2025,
   6 May 2018). The rotation drill has its own doses: 1 to 2 sets of 10 to 20
   rotations, about 5 seconds each, 3 seconds at the open end. Corrected in
   `hip_airplane_assisted`, and his regression is **one** hand, not two.
3. **"Let the knee travel forward over the toes"** on the touchdown squat is
   Patrick's doctrine, not Horschig's. Horschig's own cue is *drive the hip
   back and bring the chest forward*, knee *in direct alignment with the toes*
   (23 Sep 2024). Corrected in `touchdown_squat`. His step heights, 2 to 4
   inches building to 8 to 12, and 10 reps a side, are **confirmed**.
4. **The tibial rotation drill** trains **internal** rotation from a lunge with
   the band under the base of the big toe. The seated version with the band
   around the shin is his **test**, and he publishes no external rotation
   drill (23 Sep 2024, 12 Apr 2023). Corrected in `tibial_rotation`. The dose,
   10 reps at a 5 second hold, is **confirmed**.

## Two cues that described a different exercise than they named

- **`kot_calf`** was named for Patrick's knees-over-toes calf raise and cued as
  the straight-leg raise that comes *before* it in his order (5 Oct 2025).
  Renamed **Straight-Leg Calf Raise**, which is what it is. Its anatomy
  sentence was also backwards: the gastrocnemius is the head that crosses the
  knee, so a **straight** knee loads it and a **bent** knee hands the work to
  the soleus, which is itself part of the calf.
- **`seated_good_morning`** is floor-seated with straight legs, which is
  nobody's published version. Kept, because it is a sound movement, but it
  is no longer credited to anyone.

## Safety numbers now in the cues

- **Jefferson Curl.** Osteoporosis is a contraindication: Sinaki & Mikkelsen,
  *Arch Phys Med Rehabil* 1984;65(10):593-596 (PMID 6487063) found new
  vertebral fracture in **89 percent** of osteoporotic women doing flexion
  exercise against **16 percent** doing extension. Nine women in the flexion
  arm, not randomized, that population only, and it is quoted in the cue with
  those limits. Current guidance: Brooke-Wavell et al., UK consensus,
  *Br J Sports Med* 2022;56(15):837-846, Box 3, grade C. Cauda equina stop
  rule from the NHS England National Suspected Cauda Equina Pathway, Feb 2023.
  **There is no published safety or dose-response data for this exercise at
  all** (the only paper is Yona et al., *Int J Sports Phys Ther* 2026;21(11),
  acute EMG, 21 pain-free subjects), so the 5 pounds a month rule is labelled
  in the cue as ours, not as received wisdom.
- **Depth Jump.** The 18 inch ceiling over 220 lb is NSCA Position Statement,
  "Plyometric Exercises", *NSCA Journal* 1993;15(3):16-19, point 6, flagged in
  the cue as 33 years old. Foundational strength as the biggest contraindication
  is Davies, Riemann & Manske, *Int J Sports Phys Ther* 2015;10(6):760-786.
  48 hours between jumping sessions is NSCA point 7 and Davies.
  The **1.5x bodyweight squat** prerequisite was deliberately NOT used: the
  NSCA has published against it (Faigenbaum et al., *JSCR* 2009;23(5 Suppl),
  p. S63, "not supported by current research and clinical observations").

## Confirmed, unchanged

Side plank clamshell: 10 reps, 5 second hold, hips lifted, knee-supported,
Horschig's (23 Sep 2024; an earlier 7 Oct 2017 version gives 2x15 at 2
seconds). Both of his versions are **banded**, which the record now says.
Touchdown squat step heights and rep count. Tibial rotation dose. Hip airplane
before the knee work, not after. Depth jump at 3 to 5 reps fully rested, and
the silent Broad Jump and Box Jump gate.
