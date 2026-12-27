# Exercise demo video prompts

Prompts for generating Tali's exercise demo clips with Seedance (written for Seedance 2.5).
Every exercise the app shows today is listed below with its prompt, timing and status. Reuse the
same **character and scene block** in every prompt so the same person, outfit and studio appear
in every clip. Once a clip is made, it goes into the app as described in CLAUDE.md, "Exercise
demo videos".

**Ready-to-paste lists** (every exercise and warm-up, with the demonstrator blocks) are in
`docs/video-prompts/`.

**Model: stay on Seedance 2.5** (Benn, 4 Dec 2026). MAGI-2 was tested on 4 Dec 2026 (two reverse
lunge takes, 900 credits each, about half Seedance's price) and rejected: too much artifacting and
lost detail. Its second take also copied the person in its reference still as the demonstrator, so
a look reference for any model should be a still with nobody in it. Don't re-test MAGI-2 without
Benn's OK.

## Status: every exercise in the app

54 exercises appear in a workout, Tali plan workout, lighter day or warm-up; **25 have a clip, 29 still need one.** Generated from the app's data on 8 Oct 2026.

### Still needed

| Exercise (as named in the app) | Kind | Used in |
|---|---|---|
| Calf raise | reps | Legs |
| Leg extension (machine) | reps | Legs |
| Plank | hold | Legs |
| Lateral raise | reps | Push |
| Cable crunch | reps | Pull |
| Chest-supported dumbbell row | reps | Pull |
| Seated cable row | reps | Pull, Tali: Full body A |
| Brisk walk | timed (steady pace) | Cardio |
| Chair pose | hold | Tali: Balance & Mobility |
| Dead bug | reps | Tali: Full body A |
| Leg curl (machine) | reps | Tali: Full body A |
| One-arm dumbbell row | reps | Tali: Strength & Balance A, Tali: Strength & Balance B, Tali: Full body C |
| Step-up | reps | Tali: Strength & Balance A |
| Tree pose | hold | Tali: Strength & Balance A, Tali: Balance & Mobility |
| Cat–cow | reps | Lighter: mobility, Tali: Balance & Mobility, Warm-up |
| Easy walk | timed (steady pace) | Lighter: walk |
| Lying hamstring stretch | hold | Lighter: mobility |
| Lying knee rolls | reps | Lighter: mobility |
| Arm circles | reps | Warm-up |
| Band pull-apart | reps | Warm-up |
| Bodyweight squat | reps | Warm-up |
| Hip 90/90 switch | reps | Warm-up |
| Hip circles | reps | Warm-up |
| Inchworm | reps | Warm-up |
| Leg swings | reps | Warm-up |
| Open book | reps | Warm-up |
| Thread the needle | hold | Warm-up |
| Wall slide | reps | Warm-up |
| World's greatest stretch | reps | Warm-up |

### Done (on Bunny)

| Exercise | Kind | Used in | Bunny video |
|---|---|---|---|
| Barbell squat | reps | Legs | `736acf7f…` |
| Romanian deadlift (dumbbell or barbell) | reps | Legs, Tali: Full body B | `9375b37c…` |
| Barbell bench press | reps | Push | `df890da8…` |
| Dumbbell shoulder press (seated) | reps | Push, Tali: Full body B | `29092357…` |
| Incline dumbbell press | reps | Push, Tali: Full body C | `01693135…` |
| Triceps rope pushdown (cable) | reps | Push | `db9a8075…` |
| Biceps curl (barbell or dumbbell) | reps | Pull | `67eda569…` |
| Face pull (cable) | reps | Pull, Tali: Full body C | `6d5a1fa4…` |
| Lat pulldown | reps | Pull, Tali: Full body B | `9d104b30…` |
| Bird-dog | reps | Tali: Strength & Balance B | `28383feb…` |
| Dumbbell bench press | reps | Tali: Full body A | `c3115e41…` |
| Dumbbell split squat | reps | Tali: Full body C | `cf04a486…` |
| Farmer carry | timed move | Tali: Strength & Balance A, Tali: Full body C | `8fd6dda5…` |
| Goblet squat | reps | Tali: Strength & Balance B, Tali: Full body A | `97700dd2…` |
| Hip thrust | reps | Tali: Full body C | `b3c11705…` |
| Incline push-up | reps | Tali: Strength & Balance A, Tali: Strength & Balance B, Warm-up | `0f94c2e0…` |
| Knee to wall | reps | Tali: Balance & Mobility, Warm-up | `e7138db7…` |
| Leg press | reps | Tali: Full body B | `7d511341…` |
| Side plank (knees) | hold | Tali: Strength & Balance B, Tali: Full body B | `8dde7844…` |
| Sit to stand | reps | Tali: Strength & Balance A | `5b34fdf0…` |
| Split squat | reps | Tali: Strength & Balance B, Tali: Balance & Mobility | `31719b54…` |
| Glute bridge | reps | Lighter: mobility, Tali: Strength & Balance A, Warm-up | `ffc84847…` |
| Half-kneeling hip flexor stretch | hold | Lighter: mobility, Tali: Balance & Mobility | `13668949…` |
| March on the spot with arm swings | timed move | Lighter: mobility, Tali: Balance & Mobility, Warm-up | `013b8f18…` |
| Shoulder rolls | reps | Lighter: mobility, Tali: Balance & Mobility, Warm-up | `abbffae3…` |

Run the status list again from the app's data whenever a workout changes. The copy-paste prompts
Benn uses (a demonstrator block plus an exercise prompt, women's and men's lists, every library
exercise and warm-up move) are in `docs/video-prompts/`; this file keeps the house rules.


The **barbell squat** and **barbell bench press** replaced the leg press and chest press in Legs and
Push. The leg press is used again in Tali's Full body B (its prompt is under Legs); the chest press
prompt is kept for when it returns.

**New clips can go straight to Bunny Stream.** The app plays each video's MP4 fallback
(`https://vz-36841ffb-54c.b-cdn.net/<video id>/play_720p.mp4`) with its `thumbnail.jpg` as the
poster, so MP4 fallback must stay switched on in the library. The library refuses requests with no
referrer, so the links don't open on their own but do play inside the app.

**How the app uses each kind of clip.** Rep clips (most of the list) get the tempo counter,
timed from the footage. Holds (a plank, a stretch, a yoga pose) and timed moves (a march) play
with no counter: the hold timer runs over the clip (Design canvas row "Holds"), so a hold clip
only needs the person to stay still in the pose. Cardio clips show a steady pace and have no
counter; they are there to show posture and set-up.

## Tips for a clip that works in the app

- **Vertical 9:16.** The player fills a phone screen.
- **Two full reps.** Video models keep an exact rep count and tempo more reliably over two reps
  than over longer sets. Expect to regenerate a few times to get the count right.
- **Start and end in the same position, with a static camera.** The app loops the clip, so it
  should start and end in the same pose and framing. Otherwise the loop visibly jumps (the bench
  clip's camera push-in does this).
- **No audio needed.** The app plays clips muted, and audio is stripped when a clip is added.
- **Every clip gets re-timed and form-checked.** The on-screen counter uses timings measured from
  each clip, not the tempo written in the prompt, and every clip is checked frame by frame for
  form before it goes in. If a clip is much faster or slower than asked, or the form drifts
  (a rounded back, bouncing, swinging), regenerate it rather than accepting it.
- **Match the app's cue.** Each prompt below follows the form cue the app already shows for that
  exercise, so the video and the text agree.
- **Pick the camera angle that shows the move best; don't default to side-on** (Benn, 26 Oct 2026).
  Choose the angle from the movement: side-on when the work goes forwards and back or up and down
  (a squat's depth, a row's elbow path), front-on when it goes out to the side (an abduction, a
  lateral raise), a three-quarter view when both matter, and whatever keeps the whole working limb
  and the equipment in frame. Leave room above the head for moves that rise (a step-up).
- **Clips are expensive: check before spending, not after** (Benn, 26 Oct 2026). Before a prompt
  is generated, and above all before a retake:
  - Say the move in one line (which joint moves, which way, which muscle) and check it against
    the app's cue.
  - If there is any doubt about how the move or the machine works, look it up in a trusted
    reference first (an exercise library such as ACE or ExRx, the NHS, a manufacturer's manual)
    and write the prompt from that.
  - Have the `fitness-workouts` agent review the prompt.
  - For a machine, make and check a still of the start position before animating it.
  - A retake changes the one thing that failed and says so; no retake runs without Benn's OK.
- **Keep the age range and body types broad** (Benn, 26 Oct 2026; tightened 21 Dec 2026, when the clips so far
  read as mostly over 35). In every five clips: at least two women under 30 and one more under 35, at least one
  in their 40s or 50s, no more than two over 40 and no more than one aged 60 or over, and at least three
  different body shapes. A sporty or toned build is fine as one shape among many, so not every demonstrator
  reads "soft". Tali is for every age, so the clips should look it, with no lean towards older or younger people.
  The younger demonstrators W11 to W16 are in `docs/video-prompts/muse-video-2.md`.
- **Balance heritage and body type across the library** (Benn, 27 Dec 2026, when the clips leaned on Black
  women, slim builds and women in a hijab; all stay, none should dominate). In every ten clips: at least six different
  heritages, no more than two Black women, no more than one woman in a hijab, no more than two slim or lean builds,
  at least one larger or plus-size woman, and no demonstrator more than twice. Prefer W1 to W24 who have appeared
  least. W17 to W24 are in `docs/video-prompts/muse-video-2.md`.
- **Prefer rewording the cue over a retake.** If a clip shows a safe, standard version of the
  move that differs from the cue (for example a row braced on one hand instead of hand and knee),
  widen the cue to cover it rather than spend credits on a retake.

## Character and scene block (use in every prompt)

The studio, light, camera and tone stay the same in every clip. The demonstrator varies in age,
heritage, build, hair and clothing so people see bodies like their own (Benn, 29 Sept 2026).
**Framing follows the move:** show the whole body, head to feet, when the legs, hips, knees or
floor position matter (a glute bridge, an incline push-up, a hinge); arm and shoulder moves keep
a medium shot, because a vertical frame zoomed out that far makes the person too small (Benn).
**Same background in every clip:** a low black bench and a small dumbbell rack, soft-focus
against the wall, as in the clips already live (Benn, option 1).

**Every body type, with ordinary bodies as the focus:** prompts ask for ordinary, everyday bodies
and never for a muscular or fitness-model build. A clip of a more muscular person is still welcome
when the move is right, because Tali includes all body types (Benn, 26 Oct 2026).

> Plain minimalist studio, seamless warm off-white walls and floor, soft diffused daylight.
> In the soft-focus background against the wall: a low black bench and a small rack of black
> dumbbells, nothing else.
> A {gender} in {their} {age}, {heritage} heritage, {build}, realistic skin with natural
> texture, {hair}. An ordinary, everyday body with soft, natural muscle tone: not muscular, no
> defined or bulging muscles, no visible abs or veins, not a fitness model. Wearing {outfit},
> in muted tones with no logos or text, and flat training shoes. Calm, focused expression.
> Real-time speed, realistic weight and physics, 35mm lens, shallow depth of field, natural
> colour grade, no text. Vertical 9:16 framing. Static camera: no zoom, push-in or pan.

- **gender / their:** woman / her, man / his. The exercise prompts are written with "she"; for
  a man, use the "he" version of the prompt.
- **age:** 20s, 30s, 40s, 50s, 60s, 70s
- **heritage:** Black African, Black Caribbean, East Asian, South Asian, Southeast Asian,
  Middle Eastern, North African, Latin American, White European, mixed
- **build:** slim build, medium natural build, soft average build, curvy build, pear-shaped build
  (fuller hips and thighs), apple-shaped build (weight carried around the middle), larger build,
  soft stocky build (no athletic or muscular builds)
- **hair:** low ponytail, short cropped hair, braids tied back, natural afro tied back, short
  grey hair, shaved head, hair in a low bun, a fitted sports hijab
- **outfit (workout-appropriate, fitted enough to show the joints).** Pick one that suits the
  gender chosen:
  - women: charcoal leggings, a sage-green sports bra and an open cropped tank; full-length
    leggings and a fitted long-sleeve top; dark joggers and a fitted plain T-shirt; relaxed
    stone-coloured trousers and a zip-up training top
  - men: dark joggers and a fitted plain T-shirt; navy training shorts and a loose vest;
    full-length leggings under training shorts with a fitted long-sleeve top; relaxed
    stone-coloured trousers and a zip-up training top
  - with the sports hijab (women): full-length leggings and a fitted long-sleeve top

Keep one demonstrator for the whole clip, and vary demonstrators across clips.

**For machine and cable exercises, add:**

> The equipment the person uses is a single matte black [machine name], clean and modern,
> with no branding or logos.

**End every rep prompt with:**

> Two slow, controlled repetitions, perfect form, no bouncing or swinging. She starts and ends
> in the same position.

Then add the exercise's **timing text**. All rep timings use the same hypertrophy tempo: a slow
lowering of about 3 seconds, a short pause in the stretch, a smooth lift of about 1.5 seconds
and a brief hold at the top. That gives about 6.5 seconds a rep and about 13 seconds for two.
These are typical coaching tempos (judgement calls), not measurements.

---

## Legs

### Leg press (done: on Bunny, compact plate-loaded machine)

Add the machine line with "45-degree leg press machine".

> Side-on medium-wide shot. She sits in the leg press with her lower back flat against the pad
> and her feet shoulder-width apart in the middle of the platform. She starts with her legs
> almost straight but not locked. She lowers the platform slowly until her knees are bent to
> about 90 degrees, keeping her lower back on the pad, then pushes through the middle of her
> feet to straighten her legs smoothly, stopping just before the knees lock.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 3-second lowering to knees
at 90 degrees, a 1-second pause, a 1.5-second press, and a 1-second pause at the top with the
knees soft."

### 2. Romanian deadlift (done: on Bunny)

> Side-on medium-wide shot. She stands tall holding the barbell at hip height with an overhand
> grip, knees softly bent. She hinges at the hips over three seconds, pushing her hips back and
> keeping her back flat and the bar close to her legs. The bar slides down to just below her
> knees, where her hamstrings are deeply stretched. She pauses, then drives her hips forward to
> stand tall, squeezing her glutes at the top.

Timing text: "Starting standing tall with the bar at her hips, 2 slow repetitions in about 13
seconds. Each rep is a 3-second hip hinge down to just below the knees, a 1-second pause in the
hamstring stretch, a 1.5-second drive up, and a 1-second glute squeeze at the top."

Measured from the clip we used: lower 4.5 s (rep 1) and 3.5 s (rep 2), stretch 1 s, lift 1 s,
squeeze 2.5 s.

### 3. Leg extension (needed)

Add the machine line with "seated leg extension machine".

> Side-on medium shot. She sits upright in the leg extension machine, back against the seat,
> holding the side handles, with the pad resting on her lower shins and her knees bent. She
> straightens her legs smoothly until they are almost straight, squeezes the front of her
> thighs at the top, then lowers the pad slowly under control back to the start. No kicking or
> swinging.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 1.5-second lift, a 1-second
squeeze at the top, a 3-second lowering, and a 1-second pause at the bottom."

### 4. Calf raise (needed)

The app allows seated or standing. The standing version needs no machine.

> Side-on medium shot framed from the knees down to the floor plus her upper body in view. She
> stands with the balls of her feet on the edge of a low, sturdy step, heels hanging off,
> lightly holding the wall for balance and a dumbbell in the other hand. She rises onto the
> balls of her feet as high as she can, pauses at the top, then lowers slowly until her heels
> drop below the step for a full calf stretch. No bouncing.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 1.5-second rise, a 1-second
pause at the top, a 3-second lowering, and a 1-second stretch at the bottom."

### 5. Plank (needed, hold)

> Side-on low shot at floor level. She lies face down on a thin grey mat, then lifts into a
> forearm plank: elbows directly under her shoulders, forearms flat, body in a straight line
> from head to heels, glutes gently squeezed, neck neutral, looking at the floor. She holds the
> position steadily, breathing slowly and calmly. Her hips neither sag nor lift.

Timing text (instead of the rep ending): "She is already in the plank at the start and holds it
without moving for about 20 seconds, breathing slowly. She is still in the same plank at the
end."

---

## Push

### Chest press (for phase 3)

The app allows machine or dumbbell. The dumbbell version uses the studio's flat bench.

> Low side angle. She lies on a flat bench with her feet flat on the floor and her shoulder
> blades pulled back, holding a dumbbell in each hand above her chest, arms almost straight.
> She lowers the dumbbells under control until they are level with her mid-chest, elbows at
> about 45 degrees from her body, then presses them up smoothly, stopping just short of locking
> her elbows.

Timing text: "Starting with the dumbbells pressed up, 2 slow repetitions in about 13 seconds.
Each rep is a 3-second lowering to mid-chest, a 1-second pause, a 1.5-second press, and a
1-second pause at the top."

**Check before use:** the app's cue for this exercise says "Lower under control for ~2
seconds", but the prompt asks for 3 to match the other exercises. Either change the prompt to
2 seconds or update the cue so the video and text agree.

### 7. Incline dumbbell press (done: on Bunny)

> Low front three-quarter angle. She sits back on a bench set to about 30 degrees, feet flat,
> holding a dumbbell in each hand above her upper chest. She lowers the dumbbells under control
> towards her upper chest, then presses them up and slightly together, stopping just short of
> locking her elbows.

Timing text: "Starting with the dumbbells pressed up, 2 slow repetitions in about 13 seconds.
Each rep is a 3-second lowering, a 1-second pause, a 1.5-second press, and a 1-second pause at
the top."

### 8. Seated dumbbell shoulder press (done: on Bunny)

> Front three-quarter medium shot. She sits on a bench with the back upright, feet flat, holding
> a dumbbell in each hand at ear height, palms facing forward. She presses the dumbbells
> overhead without arching her lower back, ribs kept down, stopping just short of locking her
> elbows, then lowers them slowly back to ear height.

Timing text: "Starting with the dumbbells at ear height, 2 slow repetitions in about 13 seconds.
Each rep is a 1.5-second press, a 1-second pause at the top, a 3-second lowering, and a 1-second
pause at ear height."

### 9. Lateral raise (needed)

> Front medium shot. She stands tall with light dumbbells at her sides, a slight bend in her
> elbows. She raises the dumbbells out to the sides, leading with her elbows, until her arms
> reach shoulder height, pauses, then lowers them slowly back to her sides. Light weight, no
> swinging or shrugging.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 1.5-second raise, a 1-second
pause at shoulder height, a 3-second lowering, and a 1-second pause at the bottom."

### 10. Triceps rope pushdown (done: on Bunny, single handle)

Add the machine line with "cable station with a rope attachment at the top".

> Side-on medium shot. She stands facing the cable station, holding the rope with her elbows
> tucked at her sides and bent to about 90 degrees. Keeping her elbows still, she pushes the
> rope down until her arms are straight, spreading the ends slightly apart at the bottom, then
> lets it rise slowly back to the start. Only her forearms move.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 1.5-second push down, a
1-second squeeze with the rope spread, a 3-second return, and a 1-second pause at the top."

---

## Pull

### 11. Lat pulldown (done: on Bunny)

Add the machine line with "lat pulldown machine with a straight bar".

> Side-on three-quarter shot. She sits at the lat pulldown with her thighs under the pad,
> holding the bar overhead with a grip a little wider than her shoulders, arms straight. Leaning
> back slightly, she pulls the bar down to her upper chest, leading with her elbows, squeezes,
> then lets the bar rise slowly until her arms are straight and her back is stretched. No
> yanking or swinging.

Timing text: "Starting with her arms straight overhead, 2 slow repetitions in about 13 seconds.
Each rep is a 1.5-second pull, a 1-second squeeze at the upper chest, a 3-second return, and a
1-second stretch at the top."

### 12. Seated cable row (needed)

Add the machine line with "seated cable row machine with a close-grip handle".

> Side-on medium-wide shot. She sits tall on the seated row with her feet on the platform and a
> slight bend in her knees, holding the handle with her arms straight. She pulls the handle to
> her lower ribs, squeezing her shoulder blades together, then lets her arms extend slowly back
> to the start with her back staying tall. She doesn't rock or heave with her back.

Timing text: "Starting with her arms straight, 2 slow repetitions in about 13 seconds. Each rep
is a 1.5-second pull, a 1-second squeeze, a 3-second return, and a 1-second stretch with arms
straight."

### 13. Chest-supported dumbbell row (needed)

> Side-on medium shot. She lies face down on a bench set to an incline, chest resting on the
> pad, feet on the floor, a dumbbell hanging in each hand with arms straight. She rows the
> dumbbells up towards her hips, squeezing her shoulder blades, then lowers them slowly until
> her arms hang straight. Her chest stays on the pad; no jerking.

Timing text: "Starting with the dumbbells hanging, 2 slow repetitions in about 13 seconds. Each
rep is a 1.5-second row, a 1-second squeeze, a 3-second lowering, and a 1-second hang at the
bottom."

### 14. Face pull (done: on Bunny)

Add the machine line with "cable station with a rope attachment at head height".

> Side-on three-quarter shot. She stands facing the cable station holding the rope at head
> height with her arms straight. She pulls the rope towards her forehead, elbows high and wide,
> squeezing the backs of her shoulders, then lets it return slowly until her arms are straight.
> Light weight, slow and smooth.

Timing text: "Starting with her arms straight, 2 slow repetitions in about 13 seconds. Each rep
is a 1.5-second pull, a 1-second squeeze, a 3-second return, and a 1-second pause with arms
straight."

### 15. Biceps curl (done: on Bunny)

> Medium shot from the side. She stands tall holding the barbell with an underhand,
> shoulder-width grip, elbows pinned to her sides. She curls the bar up without leaning back,
> squeezes her biceps at the top, then lowers it slowly over three seconds until her arms are
> fully straight and her biceps are visibly stretched. She pauses, then curls again.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 1.5-second curl up, a
1-second squeeze at the top, a 3-second lowering to fully straight arms, and a 1-second pause in
the stretch."

Measured from the clip we used: lift 1 s, squeeze 2.5 s, lower 2.5 s, stretch 2.5 s.

### 16a. Cable crunch (needed)

Add the machine line with "cable station with a rope attachment at the top".

> Side-on medium shot. She kneels on a mat facing the cable station, holding the rope beside her
> head. Keeping her hips still, she crunches her ribs down towards her hips, rounding her spine,
> pauses, then uncurls slowly back to upright. The movement comes from her abs, not from sitting
> back on her heels.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 1.5-second crunch, a
1-second hold, a 3-second return, and a 1-second pause upright."

### 16b. Dead bug (needed)

> Side-on low shot at floor level. She lies on her back on a thin grey mat, arms pointing
> straight up, hips and knees bent to 90 degrees, lower back pressed gently into the mat. She
> slowly lowers her right arm overhead and straightens her left leg towards the floor without
> touching it, keeping her lower back pressed down, then returns. She repeats on the other side.

Timing text: "2 slow repetitions, one each side, in about 13 seconds. Each rep is a 3-second
lower of the opposite arm and leg, a 1-second pause, a 1.5-second return, and a 1-second pause
in the start position."

---

## Cardio (steady pace, no rep counter)

For these, replace the rep ending with: "She moves at a steady, easy pace the whole time, relaxed
and breathing comfortably, as if she could hold a conversation. The clip loops, so her pace and
position look the same at the start and end." Aim for about 10 to 12 seconds.

### 17a. Brisk walk (needed)

Add the machine line with "treadmill".

> Side-on medium-wide shot. She walks briskly on a level treadmill with an upright posture,
> natural arm swing and a heel-to-toe stride, without holding the handrails.

### 17b. Incline treadmill (needed)

Add the machine line with "treadmill set to a moderate incline".

> Side-on medium-wide shot. She walks at a steady pace up a treadmill set to a moderate incline,
> leaning very slightly forward from the ankles, arms swinging naturally, without holding the
> handrails.

### 17c. Stationary bike (needed)

Add the machine line with "upright stationary bike".

> Side-on medium-wide shot. She rides an upright stationary bike at a steady, moderate cadence.
> The seat is set so her knee is slightly bent at the bottom of each pedal stroke; her back is
> long, shoulders relaxed and hands resting lightly on the handlebars.

### 17d. Cross-trainer (optional)

Add the machine line with "elliptical cross-trainer".

> Side-on medium-wide shot. She moves smoothly on an elliptical cross-trainer, standing tall,
> pushing and pulling the handles in rhythm with her legs.

### 17e. Rower (optional)

Add the machine line with "indoor rowing machine".

> Side-on medium-wide shot. She rows at an easy, steady rhythm with good technique: on the drive
> she pushes with her legs first, then leans back slightly, then pulls the handle to her lower
> ribs; on the way back her arms extend first, then her body tips forward, then her knees bend.
> Back long throughout.

Timing text: "About 4 relaxed strokes in 10 to 12 seconds, with the drive quicker than the
return." (A relaxed rowing rhythm of roughly 20 to 24 strokes a minute is a common easy pace; a
judgement call, not a measurement.)

---

## Squat, bench press and deadlift variants

### Barbell back squat (done: Bunny, one rep)

> Medium-wide shot from a front three-quarter angle. The bar rests across her upper back, her
> feet are shoulder-width apart and her toes slightly turned out. She sits down slowly over
> three seconds, knees tracking over her toes, chest proud and heels planted, until her hips
> drop below knee height. She pauses briefly at the bottom, then drives up smoothly to
> standing.

Timing text: "2 slow repetitions in about 13 seconds. Each rep is a 3-second descent, a 1-second
pause below parallel, a 1.5-second drive up, and a 1-second breath at the top."

### Flat barbell bench press (done: Bunny)

> Low side angle, static camera. She lies on the flat bench with her shoulder blades
> pulled back and down, a slight natural arch, feet flat on the floor and a grip slightly wider
> than her shoulders. She lowers the bar under control over three seconds to her lower chest,
> elbows at about 45 degrees. She pauses lightly with a deep chest stretch and no bounce, then
> presses up smoothly to lockout over her shoulders.

Timing text: "Starting with the bar locked out over her shoulders, 2 slow repetitions in about
13 seconds. Each rep is a 3-second lowering to her lower chest, a 1-second pause without
bouncing, a 1.5-second press up, and a 1-second lockout."

### Conventional deadlift (alternative to the Romanian deadlift)

A slow lowering with a deep stretch suits the Romanian deadlift (a hip hinge). A conventional
deadlift is normally lowered under control but not slowly, with no stretch at the bottom.

> The barbell rests on the floor over her mid-foot. She hinges down with a flat back, grips
> just outside her shins, braces, and pushes the floor away to stand tall with hips and
> shoulders rising together. She then lowers the bar under control along her legs back to the
> floor, resets and repeats.

As the exercise library grows (calisthenics, yoga, pilates, mobility; workout plan §5.3), each
new exercise gets a prompt here in the same format before its clip is made.
