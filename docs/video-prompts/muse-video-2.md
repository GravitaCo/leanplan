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

## Younger demonstrators, W11 to W16 (Benn, 21 Dec 2026)

Added because the clips so far read as mostly over 35. Use them from batch 3 on, with the mix rule in
`docs/exercise-video-prompts.md`. Each is the People line of a Muse prompt; for a floor move, swap the
shoes for bare feet and change the top colour if the same woman appears twice in a batch.

### W11: early 20s, East African heritage, tall and lean

```text
People: a woman in her early 20s of East African heritage, tall and lean with long arms and legs and a slim, narrow frame. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, short natural hair. She wears full-length black leggings and a fitted plain T-shirt in muted sage, no logos or text, and flat grey training shoes. Calm, focused expression.
```

### W12: mid 20s, White British, plus-size

```text
People: a woman in her mid 20s of White British heritage with a plus-size build: larger all over, a full belly, wide hips, full thighs and full upper arms. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, not slim, shoulder-length auburn hair in a low ponytail. She wears full-length charcoal leggings and a loose plain long-sleeve top in muted blue, no logos or text, and flat grey training shoes. Calm, focused expression.
```

### W13: late 20s, Southeast Asian, petite

```text
People: a woman in her late 20s of Southeast Asian heritage with a petite build: short, about 150 cm tall, small-framed with a soft waist. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, straight dark hair in a low bun. She wears dark joggers and a fitted plain T-shirt in muted coral, no logos or text, and flat grey training shoes. Calm, focused expression.
```

### W14: early 20s, Latin American, sporty and strong

```text
People: a woman in her early 20s of Latin American heritage with a sporty, strong build: broad shoulders, strong thighs and some visible natural muscle in her legs and shoulders, like someone who plays team sport, not a bodybuilder and not a fitness model, no visible abs or veins. Realistic skin with natural texture, curly dark hair tied back. She wears dark navy leggings and a fitted plain T-shirt in muted mustard, no logos or text, and flat grey training shoes. Calm, focused expression.
```

### W15: early 30s, South Asian, curvy and fuller, sports hijab

```text
People: a woman in her early 30s of South Asian heritage with a curvy, fuller-figured build: full hips and thighs, a soft rounded belly and full upper arms. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, not slim, wearing a fitted plain sports hijab. She wears full-length loose-fit dark leggings and a fitted plain long-sleeve top in muted plum that covers her hips, no logos or text, and flat grey training shoes. Calm, focused expression.
```

### W16: mid 20s, mixed heritage, average and stocky

```text
People: a woman in her mid 20s of mixed Black and White heritage with an average, stocky build: a broad frame, a thick waist, sturdy legs and solid arms. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, natural curly hair in a puff. She wears dark joggers and a fitted plain T-shirt in muted grey-green, no logos or text, and flat grey training shoes. Calm, focused expression.
```

## More demonstrators, W17 to W24 (Benn, 27 Dec 2026)

Added because the clips leaned on a few groups: Black women, slim builds and women in a hijab. They stay in the roster, but these widen it, with the balance rule in `docs/exercise-video-prompts.md`. Same use as W11 to W16: swap the shoes for bare feet on the floor, and change the top colour if a woman appears twice in a batch.

### W17: early 20s, Chinese, tall and fuller

```text
People: a woman in her early 20s of Chinese heritage, tall with a fuller build: a soft rounded belly, full thighs and soft upper arms. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, straight black hair in a high ponytail. She wears full-length dark leggings and a loose plain T-shirt in muted peach, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```

### W18: late 20s, Eastern European, broad and strong

```text
People: a woman in her late 20s of Polish heritage, tall and broad-shouldered with a strong, solid build: thick legs, strong arms and a wide back, like someone who does physical work, not a bodybuilder and not a fitness model, no visible abs or veins. Realistic skin with natural texture, freckles, light brown hair in a plait. She wears dark joggers and a fitted plain T-shirt in muted forest green, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```

### W19: mid 30s, Filipino, petite and plus-size

```text
People: a woman in her mid 30s of Filipino heritage, short, about 152 cm tall, with a plus-size build: a full belly, round hips and full upper arms. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, not slim, dark hair in a low bun. She wears full-length charcoal leggings and a loose plain long-sleeve top in muted coral, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```

### W20: 40s, Southern European, average with a soft middle

```text
People: a woman in her 40s of Greek heritage with an average build and a soft middle: a rounded belly, average hips and legs. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, thick dark curly hair tied back. She wears dark joggers and a fitted plain T-shirt in muted ochre, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```

### W21: mid 20s, Pacific Islander, tall and large

```text
People: a woman in her mid 20s of Samoan heritage, tall with a large, powerful build: broad shoulders, a full belly, wide hips and big strong thighs. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, not slim, long dark wavy hair in a low bun. She wears full-length black leggings and a loose plain T-shirt in muted teal, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```

### W22: early 30s, Indigenous Latin American, short and stocky

```text
People: a woman in her early 30s of Indigenous Andean heritage, short and stocky: a broad, solid frame, a thick waist and sturdy legs. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, long straight black hair in a single plait. She wears dark joggers and a fitted plain T-shirt in muted rust, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```

### W23: 50s, Japanese, small with a soft belly

```text
People: a woman in her 50s of Japanese heritage, small-framed with a soft, slightly rounded belly and soft upper arms. She is an ordinary woman, not athletic: no defined or toned muscles, no visible abs or veins, not a fitness model. Realistic skin with natural texture, chin-length dark hair with streaks of grey. She wears relaxed charcoal trousers and a plain long-sleeve top in muted sage, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```

### W24: late 20s, North African, hourglass

```text
People: a woman in her late 20s of Moroccan heritage with an hourglass build: full bust and hips, a defined waist and full thighs. She is an ordinary woman, not a fitness model: no defined or bulging muscles, no visible abs or veins. Realistic skin with natural texture, long dark curly hair tied back. She wears full-length dark leggings and a fitted plain T-shirt in muted dusty pink, every garment a single plain solid colour, with no logos, text, badges or marks of any kind, and flat grey training shoes. Calm, focused expression.
```
