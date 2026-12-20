# Muse Video 2 prompts

Muse Video 2 (on OpenArt's website; not available through the OpenArt MCP, so Benn generates
these in the web app) is being tested as a cheaper alternative to Seedance 2.5: about 975 credits
for 15 s at 720p, against 1,955 (Dec 2026).

Prompts follow Meta's early-access framework: **Scene** (people, place, action, camera), then
**Sound** ("no music" and so on). Leave out references and a first frame unless one is needed:
MAGI-2 copied the person in a reference still as the demonstrator.

Settings: 9:16, 15 s, 720p, no references, audio off where offered. Strip any audio track before
uploading to Bunny.

## Results so far

- **Reverse lunge** (W10, 20 Dec 2026): picture quality, camera and form passed, and it is live.
  It ignored the body brief (asked for an apple-shaped build, got a slim, toned woman).
- **Wall push-up** (W2 and M2, 20 Dec 2026): Muse followed the body brief both times (fuller,
  ordinary builds), so it can do ordinary bodies when the prompt spells them out. Both failed on
  form (`fitness-workouts`): at the bottom of each rep the head drops and the forehead rests on the
  wall ahead of the chest, the fault the cue warns against; hands sat at shoulder height; the man's
  hips also sagged. The prompts below are the retake versions, with the head, hand height, stopping
  point, pause and (for the man) hips spelled out.
- Cost: 975 credits a clip (15 s, 720p).

## Wall push-up, woman (W2, larger build)

```text
Scene

People: a woman in her 50s of Black Caribbean heritage with a larger, fuller build: a soft rounded belly, wide hips, full thighs and soft upper arms. She is an ordinary middle-aged woman, not athletic: not muscular, no defined or toned muscles, no visible abs or veins, not slim, not a fitness model. Realistic skin with natural texture, natural afro tied back. She wears full-length charcoal leggings and a fitted plain plum long-sleeve top that shows the shape of her body, no logos or text, and flat grey training shoes. Calm, focused expression.

Place: a plain minimalist studio with seamless warm off-white walls and floor and soft diffused daylight. In soft focus in the background, against the far wall, a low black bench and a small rack of black dumbbells, nothing else. Natural colour grade, 35mm lens, shallow depth of field, no text.

Action: a wall push-up. She stands an arm's length from the plain studio wall, which is at the left side of the frame, with her hands flat on it at chest height, just below her shoulders, a little wider than shoulder-width. Her body is one straight line from the top of her head to her heels, and her head stays in line with her spine the whole time: her neck long, chin gently tucked, eyes looking at the wall just above her hands. She bends her elbows to bring her chest towards the wall, leading with her chest, not her face, and stops when her chest is about a fist's width from the wall. Her face and forehead never touch the wall, and her head never drops, bows or pokes forward ahead of her chest. She pauses briefly, under a second, without resting against the wall, then pushes back to straight arms. Her hips do not bend or sag, and her heels stay on the floor. Two slow, controlled repetitions: each is a 3-second lowering towards the wall, a brief pause, a 1.5-second push back, and a 1-second pause with arms straight. She starts and ends in the same position, arms straight. Real-time speed, realistic weight and physics.

Camera: side-on wide shot at chest height, vertical 9:16 framing. Her whole body is in frame from head to feet, with clear space above her head. Static camera: no zoom, push-in or pan.

Sound

No music, no dialogue, no sound effects. Silent.
```

## Wall push-up, man (M2, soft stocky build): for later

Kept for when men are added to the demonstrator set (Benn, 20 Dec 2026). The first take failed on
form (head to the wall, hips sagging); this is the retake version, not yet generated.

```text
Scene

People: a man in his 50s of South Asian heritage with a soft, stocky, heavier-set build: a rounded belly, broad soft waist, thick upper arms and fuller face. He is an ordinary middle-aged man, not athletic: not muscular, no defined or toned muscles, no visible abs or veins, not slim, not a fitness model. Realistic skin with natural texture, short greying hair. He wears relaxed stone-coloured trousers and a fitted plain charcoal T-shirt that shows the shape of his belly, no logos or text, and flat grey training shoes. Calm, focused expression.

Place: a plain minimalist studio with seamless warm off-white walls and floor and soft diffused daylight. In soft focus in the background, against the far wall, a low black bench and a small rack of black dumbbells, nothing else. Natural colour grade, 35mm lens, shallow depth of field, no text.

Action: a wall push-up. He stands an arm's length from the plain studio wall, which is at the left side of the frame, with his hands flat on it at chest height, just below his shoulders, a little wider than shoulder-width. His body is one straight line from the top of his head to his heels, and his head stays in line with his spine the whole time: his neck long, chin gently tucked, eyes looking at the wall just above his hands. He bends his elbows to bring his chest towards the wall, leading with his chest, not his face, and stops when his chest is about a fist's width from the wall. His face and forehead never touch the wall, and his head never drops, bows or pokes forward ahead of his chest. He pauses briefly, under a second, without resting against the wall, then pushes back to straight arms. His hips stay in line with his body: they do not sag forward or bend, his belly does not lead and his lower back does not arch, and his heels stay on the floor. Two slow, controlled repetitions: each is a 3-second lowering towards the wall, a brief pause, a 1.5-second push back, and a 1-second pause with arms straight. He starts and ends in the same position, arms straight. Real-time speed, realistic weight and physics.

Camera: side-on wide shot at chest height, vertical 9:16 framing. His whole body is in frame from head to feet, with clear space above his head. Static camera: no zoom, push-in or pan.

Sound

No music, no dialogue, no sound effects. Silent.
```
