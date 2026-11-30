# Barcode scan audit: servings, prepared vs as-sold, unit errors (30 Nov 2026)

Author: `nutrition-accuracy` agent, for Benn. Research only: no code changed.
Scope: the live native scan path (`apps/native/screens/scan/*`, `food/PortionView.tsx`) and the
shared logic it uses (`src/core/domain/barcode.ts`, `src/data/products.ts`, `src/data/scanLookup.ts`,
`src/core/domain/estimate.ts`, `src/core/data/sources.ts`). The web uses the same core, so it has the same faults.

## 0. The case (reproduced)

**Crown Field Instant Oats pot (Lidl UK), barcode 4335619182639.**

| | Pack (as Benn reported it) | Open Food Facts (fetched 30 Nov 2026) |
|---|---|---|
| Net weight | 50 g (77% oat flakes, plus skimmed milk powder) | no `quantity`, no `product_quantity` |
| Per 100 g | **made up with water**: 112 kcal, F 1.2, C 19.7, P 4.7, salt 0.09 g | 112 kcal, F 1.2, C 19.7, P 4.7, fibre 1.8, **salt 0.000225 g**, all in the *as-sold* `_100g` fields |
| Per pot | 168 g made up = 188 kcal, F 2.0, C 33.1, P 7.9 | `serving_size` "1 portion (100 g)", `serving_quantity` 100, `_serving` lines equal to the per-100 lines |
| Implied as sold | 188 kcal ÷ 50 g ≈ **376 kcal/100 g** | n/a |
| OFF's own warnings | | `nutrition-value-very-low-for-category-energy`, `…-carbohydrates`, `nutrition-value-under-0-001-g-salt`, `serving-quantity-defined-but-quantity-undefined` |

What Tilo does, run through the real code (`draftFromOff`, then `checkLabel`, then `foodFromConfirmed`, then `buildEntry`):

- Draft: kind `cook`, cat `grains`, serving 100 g, no pack, **0 notes**, **0 checks**. The confirm view
  shows "These numbers are consistent with each other."
- Saved food: 112 kcal/100 g, `g` 100. PortionView says "One serving is 100 g."
- "1 serving" logs **112 kcal ± 17** (err 0.15). The truth is 188 kcal: **40% under, 4.5 times the margin shown**.
- Typing the printed net weight, 50 g, logs **56 kcal ± 6**. That is **70% under** (the true figure is 22 margins away).
- Only typing the made-up weight (168 g) logs it right: 188 kcal.

**The key pattern.** A pack may declare its nutrition "after preparation" (Reg. (EU) 1169/2011, Art. 31(3),
retained in UK law: "the information may relate to the food after preparation, provided that sufficiently
detailed preparation instructions are given"). When that happens, the printed **net weight (dry) and the prepared
weight differ**. Logging the printed net weight against prepared per-100 values undercounts by the ratio of the
two: for this pot, 168 ÷ 50 = **3.4×**. Dried products that are rehydrated (porridge pots and sachets, instant
noodles, cup soups, instant mash, gravy granules, drinks powders, squash) all carry this risk. The direction
reverses when the per-100 values are as sold but the serving is the made-up amount (see Bisto in §3).

## 1. Root cause in the code

### 1.1 How the serving is chosen (`draftFromOff`, barcode.ts lines 421–444)
- `given = serving(p.serving_quantity)`: any value from 1 to 5000 is accepted as is. Tilo never compares it with
  `serving_size` text, never checks it against the pack, and never asks whether the `_serving` lines differ from the `_100g` lines.
- **For the `cook` kind there is an invented fallback:** `cook: serv ?? (wholePack ? undefined : 100)`. Any product that
  OFF classifies as an ingredient (cereals, porridge, powders, noodles that aren't tagged as meals) gets a "serving" of
  100 g whenever OFF has none. The "No serving size is listed" note fires only for `eat` products with a big pack
  (`bigPack && classifyProduct(...) === 'eat'`), so a `cook` product with no serving gets 100 g silently.
- **`servingNotes` exempts servings of 90 to 110 g** (`(sq >= 90 && sq <= 110)` returns `[]`). This is the exact shape of
  OFF's "1 portion (100 g)" records, where the per-serving lines equal the per-100 lines because nobody entered
  a real serving. `scripts/test-core.ts` (line 1671) asserts this exemption as correct behaviour: "a ~100 g serving → no note".
- **Serving larger than the net weight is never checked.** OFF raises `serving-quantity-over-product-quantity`;
  Tilo shows "Pack: 114 g · 0.3 servings" and moves on.
- The saved food's `g` becomes "One serving is N g" in PortionView. Nothing on screen marks it as invented or as a made-up weight.

### 1.2 How the per-100 basis and the prepared state are read
- `offValues` reads only the as-sold keys (`energy-kcal_100g`, `proteins_100g` …). It never looks at
  `*_prepared_100g` or `nutrition_data_prepared`.
- `OFF_FIELDS` doesn't request `nutrition_data_prepared`, `nutrition_data_prepared_per` or
  `data_quality_warnings_tags`. So OFF's own four warnings on this record are thrown away before Tilo sees them.
- `nutrition_data_prepared_per` would not have helped: it is `"100g"` on **45 of 46** sampled records (OFF's
  default), including products with no prepared data. The useful signals are `nutrition_data_prepared: "on"` and
  the presence of `*_prepared_100g` keys.
- `lookupProduct` counts a product as found if any nutriment key ends in `_100g`. `energy-kcal_prepared_100g` matches,
  so a **prepared-only** record is "found", then every required field comes up empty. The user has to type them,
  and gets no hint about which column to use. The serving still defaults to OFF's (prepared) serving, e.g. 225 g for a
  55 g Tesco porridge pot or 600 g for a 100 g ramen pack.
- The `ScanDraft`/`Food` model has **no state field** (as sold, prepared, dry, made up). The only state convention is
  the food name (", raw" or "cooked"), and scanned names come from OFF's product name.

### 1.3 What plausibility checks exist (`checkLabel` + `checkPer100`)
| Check | Exists? | Catches prepared-as-sold? | Catches a wrong serving? |
|---|---|---|---|
| kJ ↔ kcal (±5%, at least 5 kcal) | yes | no: both scale together | no |
| kcal ≈ 4P+4C+9F (+2×fibre, +alcohol), ±15% or 20 kcal | yes | **no: adding water scales P, C, F and kcal by the same factor, so a prepared panel always passes** | no |
| Sugars ≤ carbs, saturates ≤ fat | yes | no | no |
| P+C+F+fibre+salt ≤ 100 g (≤140 per 100 ml) | yes | no (only catches values that are too high) | catches per-serving values typed in the per-100 fields, only when the serving > ~100 g |
| kcal ≤ 900 | yes | no (upper bound only) | no |
| **Category energy range** (dry cereal is not 112 kcal/100 g) | **no** | — | — |
| **Serving sanity** (serving > pack, serving = 100 with identical lines, serving missing for `cook`) | **no** (only "whole pack bigger than single-serve") | — | — |
| **Salt** (range, salt ≈ 2.5 × sodium) | **no**: salt is displayed (as "0" here) and never checked | — | — |
| OFF `data_quality_warnings_tags` | **not requested** | OFF's category check fired on 1 of 11 cases (§3) | OFF flags serving > pack |

**Every check Tilo has is an internal-consistency check or an upper bound.** By construction, none of them can detect
prepared values in as-sold fields, values that are too low, or a wrong serving.

### 1.4 How the margin and the source line make it worse
- `sourceErr` returns 0 for a scanned food (Benn, 26 Sept: "the pack is the truth"), so the margin is capture +
  `OWN_LABEL_ERR`: ±15% for a serving, ±11% for grams. The first barcode commit (`aed64cd7`) shipped a ±20% label
  margin; the decision on 26 Sept removed it.
- PortionView credits the food as "Your pack label (found via Open Food Facts)", even when the user changed nothing.
- That decision rests on the user having "checked line by line". **Here the user's check passes:** OFF's per-100 g
  column equals the pack's per-100 g column, because both are the made-up figures. The confirm view's column
  heading says "Per 100 g", not "per 100 g as sold", so a careful user still sees a match, plus a green "consistent" note.

## 2. Why earlier reviews missed it (candid)

1. **Our failure-mode list came from memory, not from data.** The scan review (`97300919`, 25 Sept, "nutrition-accuracy"
   section) and the `barcode.ts` header list kJ-as-kcal, per-serving in per-100, alcohol % vol, multipacks, US labels and
   stale records. Prepared vs as sold isn't there. The raw-vs-cooked item in my own brief (error source 4) was applied to
   the curated database's names, never to scans, even though it is the same physics.
2. **No real OFF records were ever tested.** Every fixture is hand-made or a clean, famous product: Heinz beans, Walkers
   Sensations, a granola, a lasagne, a 2 L cola (`scripts/test-core.ts` ~1550–1830, `apps/native/screens/scan/test-scan.ts`,
   `previewFixtures.ts`). There is no rehydrated product anywhere in the tests, and nobody sampled the base rate before shipping.
3. **The one test touching this case asserts the wrong behaviour:** "per-serving: … a ~100 g serving → no note".
4. **The checks were judged on what they catch, not on what they can't.** The checks are right as far as they go, but
   none of them is sensitive to dilution or to servings, and no review asked that question.
5. **Trust rested on a user check we never tested.** "The pack is the truth" plus "checked line by line" set the
   margin to 0, but nobody asked whether a line-by-line check could detect a basis error. For prepared-basis packs it can't.
6. **The guardrail "what the user sees must equal the source" was enforced only for built-in foods and chains.**
   `docs/plans/food-data-offline.md` and the `docs/data/food-audit-*.json` files cover built-in foods. Scanned foods get
   a `ref` only from a label photo, so no one compared "one serving as logged" with the pack's per-pot line for any scanned product.
7. **The research gap was known.** `nutrition-accuracy-research.md` §4 lists "Branded data: Open Food Facts" and
   "Cooking: raw-vs-cooked yields" as not researched. Scanning shipped with the tightest margin anyway.
8. **We discarded OFF's own quality flags.** `OFF_FIELDS` was trimmed to top-level fields (correctly, since naming a
   nutrient empties `nutriments`), but `data_quality_warnings_tags` is top-level and was never added.

## 3. Size of the problem: 47 UK records from Open Food Facts

**Method.** Search-a-licious (`search.openfoodfacts.org`), `countries:"en:united-kingdom"` plus a term, sorted by
`-unique_scans_n`, taking the top 1–5 per term: porridge pot, instant oats, porridge sachet, pot noodle, instant
noodles, cup a soup, soup, protein powder, hot chocolate, squash, cornflakes, Weetabix, instant mash and gravy
granules, plus the Crown Field pot. I fetched each record through the same v2 product endpoint the app uses and ran it
through the app's own `draftFromOff` and `checkLabel`. One record (35571286) had no nutrition at all, which the app
treats as not found, so **n = 46**. The sample is deliberately biased towards prone categories: these are rates for
those categories, not for all scans.

To judge "prepared", I compared kcal/100 g with dry products from the same sample (dry porridge, oats and noodles:
339–436 kcal/100 g; protein and cocoa powders: 355–420). I did not photograph labels. Where I estimate a truth without
the pack, I say so.

### 3.1 Servings
| Finding | Count (of 46) | Records |
|---|---|---|
| No `serving_quantity`, so the app shows an **invented 100 g serving** | **8 (17%)** | Aldi porridge pot 4088600025513, Co-op porridge sachets 5000128745574, Waitrose porridge pot 5000169377802, Tesco instant mash 5053947691140, Asda porridge pot 5054781507871, Tesco Free From porridge pot 5057008169739, Asda porridge sachets 5057172484461 (`serving_size` "36" with no unit, unparsed), Kellogg's Cornflakes 5059319033501 |
| `serving_quantity` exactly 100 | 8 (17%) | 6 of them have `_serving` lines identical to `_100g`, the "1 portion (100 g)" pattern: Crown Field, Applied Nutrition Diet Protein, Muscle Moose protein, BOL soup, "MediKills" hot chocolate, Robinsons squash (100 ml). Only Nissin Demae (100 g pack) is plausibly a real serving |
| **App shows "One serving is 100 g/ml"** | **16 (35%)** | the two rows above; at most 2 are real pack servings |
| Serving **larger than the net weight** (a made-up serving on a dry pack) | **9 (20%)** | Pot Noodle Bombay Bad Boy (90 g pack, 300 g serving), King Pot Noodle ×3 (114 g, 385 g), Heinz Cup Soup (4×22 g, 255 g), Batchelors Cup a Soup ×2 (255 g, 261 g), Tesco Instant Oats GS (55 g, 225 g), Nissin sesame (100 g, "600 ml") |
| No usable net weight | 11 (24%) | incl. Crown Field; junk `quantity` text on 4 more ("4", "45p g", "1ltr", "36") |
| App serving notes raised | **0** | |

### 3.2 Prepared vs as sold
| Finding | Count (of 46) | Records |
|---|---|---|
| **Prepared values filed as as-sold** (kcal 36–137 per 100 g on dry products) | **11 (24%)** | Crown Field 112, Asda Golden Syrup pot 108, Asda Apple & Blueberry pot 113, Bombay Bad Boy 134, King Pot Noodle Chicken & Mushroom 136, King Pot Noodle Beef & Tomato 137, Heinz Cup Soup 36, Batchelors Mushroom 43, Batchelors Vegetable 52, Smash 53, Tesco instant mash 80 |
| Ambiguous from the record alone | 5 (11%) | Co-op sachets 224 (neither dry nor made with water), Tesco Free From pot 88 (may be ready to eat), three squashes (undiluted or diluted can't be told) |
| **Prepared-only** (as-sold fields empty; app: every field "Needed") | 7 (15%) | Pot Noodle Beef & Tomato 90 g, King Pot Noodle Curry, Rocks squash, Cadbury hot chocolate 500 g, Tesco Instant Oats GS, Nissin ×2. **3 have impossible prepared energy** (10,468, 607 and 933 kcal/100 g) |
| Mixed basis (prepared per-100 with a dry serving, or the reverse) | ≥ 3 | Asda GS pot: 57 g dry serving × 108 → logs 61 kcal; Smash: 30 g serving × 53 → logs 16 kcal; Bisto: 397 kcal/100 g dry × "50 ml" made-up serving → logs 198 kcal |
| App flags for prepared data | **0** | |
| OFF's own `very-low-for-category-energy` warning | fired on 1 of the 11 (Crown Field) | OFF's category averages are already polluted by prepared values |

Where OFF's serving is the made-up weight (the Pot Noodles, the cup soups: 6 of the 11), logging "1 serving" comes out
about right **by accident**. Weighing the dry contents, or a sachet, then undercounts by the made-up ÷ dry ratio:
3.3–3.4× for Pot Noodles, about 11.6× for a 22 g Heinz Cup Soup sachet made to 255 g.

### 3.3 Unit and data errors
| Finding | Count | Records | Tilo caught it? |
|---|---|---|---|
| Salt implausible | 4 (9%) | Crown Field 0.000225 (pack 0.09), BOL 0.001, Moma porridge **10.9 g/100 g**, NOKA noodles 0.09 (low for instant noodles; unverified) | no (no salt check) |
| Salt ≠ 2.5 × sodium (OFF flag) | 3 | Yorkshire Provender, Muscle Moose, King Pot Noodle B&T | no |
| Energy errors | 3 as-sold, 3 prepared | NOKA 716 kcal/100 g; Applied Nutrition plant protein kcal ≠ macros; Robinsons kcal ≠ kJ (OFF flag); prepared 10,468/607/933 | **2** (NOKA, Applied plant) |

### 3.4 Overall
- On 37 of 46 records the confirm view would say **"These numbers are consistent with each other."** (The 9 others: 7
  prepared-only with fields missing, 2 with a kcal flag.) At least 24 of those 37 carry one of the problems above.
- **"One serving" as Tilo would log it is invented, or on a different basis from the per-100 values, in at least 17 of
  46 (37%)**: 14 servings of 100 g/ml with no evidence the pack says so, plus 3 mixed-basis records. Tilo flagged none of them.
- The errors go **both ways**. Some examples follow; truths marked "est." use typical pack servings or dry values from this sample, not label photos:
  - Crown Field: 112 vs 188 kcal (**−40%**), 50 g typed: 56 (**−70%**).
  - Asda GS pot: 61 kcal logged; a 57 g dry pot at the sample's dry porridge range (339–425) is 190–240 kcal (est. **−70%**).
  - Smash: 16 kcal per "serving" (est. 5–6× under if 30 g is dry).
  - Bisto: 198 kcal per "50 ml serving", about 10× over (est.; 50 ml made-up gravy uses a few grams of granules).
  - Cornflakes / porridge sachets / protein powders with an invented 100 g serving vs typical 30–38 g pack servings
    (Weetabix 38 g, Kallø 30 g, Pulse 30 g, Asda sachets 36 g in this sample): **+160% to +230%**.

## 4. Fixes, ranked by accuracy impact, with user burden and whether a board is needed

| # | Fix | Impact | User burden | Needs a design board? |
|---|---|---|---|---|
| 1 | **Never present an invented serving.** Remove the `cook: … 100` fallback. Treat "serving 90–110 with `_serving` = `_100g`" as *no serving* (delete the exemption in `servingNotes`, invert the test). Leave the serving empty with the existing "Needed" state and the existing "No serving size is listed for this pack. Check the pack for one." note, for both kinds. | Removes the 100 g errors in both directions (−45% to +230%) on ~35% of prone-category scans | One number typed from the pack on ~1 in 3 of these scans | **No**: logic plus an existing state and copy (copy reuse should still go past `mental-performance`) |
| 2 | **Detect prepared data and say so.** Request `nutrition_data_prepared` and `data_quality_warnings_tags` in `OFF_FIELDS` (both top-level). Raise `prepared: 'yes' \| 'maybe'` when: `*_prepared_100g` keys exist; or `serving_quantity` > net weight; or a rehydrate product (OFF tags `dried-products-to-be-rehydrated`, `instant-porridges*`, `instant-noodles`, `dehydrated-soups`, `instant-mashed-potatoes`, `gravy`, cocoa powders, cordials/squash; or name words instant / pot / cup soup / sachet / granules / powder / squash) has kcal < 250/100 g; or OFF tags `very-low-for-category-energy` / `missing-nutrition-data-prepared-with-category-dried-products-to-be-rehydrated`. On this sample the rule flags all 11 prepared-as-sold, the 7 prepared-only and the 5 ambiguous. It has one false positive, BOL Butternut squash soup (the name word "squash"), so match squash only together with a drinks/cordial category. It doesn't flag the Heinz or Yorkshire Provender soups. Add a kcal note: "These look like figures for the made-up product (with water or milk). Check whether your pack's column is as sold or prepared." | The 3.4× class of error (−40% to −90%) | None unless it fires; then one look | **Logic: no. The note: yes**, if it adds more than the existing note row (new copy needs `mental-performance`) |
| 3 | **Record the state, and make the serving match it.** When the basis is prepared, save the food with a state suffix in the name (", made up", like ", raw") and default the serving to the made-up serving when OFF has one that's bigger than the pack ("1 pot made up, 168 g"). Show a foot line in PortionView like the existing ", raw" one: "Weigh it made up, or log the pot." Prepared-only records: offer the as-sold column as the one to copy, and don't default a made-up serving onto values typed from the as-sold column. | Stops the "typed the net weight" error (−70% here) | None | **Yes**: a new PortionView line and confirm-view wording |
| 4 | **Serving sanity notes** (logic): serving > net weight; serving = pack while `_serving` = `_100g`; unparsed `serving_size` ("36") parsed as grams when there's no unit and it's ≤ the pack. | Moderate | None | No (existing note row) |
| 5 | **A whole-pack option for single-serve packs** (the pack-fraction idea): "1 pot" = the net weight on an as-sold basis, or the made-up serving on a prepared basis. It needs the net weight, which 24% of records lack, and for prepared-basis packs OFF never stores the made-up pot except as a serving, so it can't fix Crown Field on its own. | Moderate | Lowest of all (one tap) | **Yes**: new UI |
| 6 | **Widen the ± margin while a flag is unresolved.** If a scanned food is saved with an untouched prepared or serving flag, don't treat it as a checked pack label: use `sourceErr` ≥ 0.3 (the quick-estimate class) and the source line "Open Food Facts, not checked against your pack" until the user edits or confirms. **A margin can't cover a 3.4× error; this is about honesty, not a fix.** It reverses part of Benn's 26 Sept decision, so it's his or Sara's call. | Honesty only | None | Source-line copy: yes (small) |
| 7 | **Label photo as the confirm step for flagged scans.** Add to the `ai-read-label` prompt and schema: `basis_state` ("as sold" / "as prepared" / "unknown", from the column heading) and the per-pot column even when it's "as prepared" (today the prompt says use the as-sold portion column and is silent about whether per100 is as sold). Read correctly, Crown Field's label gives 168 g = 188 kcal and passes the per-100 ↔ per-serving check. | High when used, but the feature is off (`LABEL_SCAN_ENABLED = false`) and needs a connection | A photo | Server + `label.ts`; showing the basis needs a board |
| 8 | **Salt checks** (logic): flag salt < 0.01 g/100 g when protein or carbs are above 1 g, salt > 10 g/100 g outside stocks, condiments, gravy and seasoning, and salt ≠ 2.5 × sodium (±10%). | 0 kcal, but trust (Crown Field shows "Salt 0") | None | No |
| 9 | **Check what's already saved.** Scanned custom foods with `g` 100 and no user-typed serving can't be told apart afterwards. A one-time "Check the serving on your pack" on scanned foods saved before the fix would need a board. Data only shows `src: off:` and `g`. | Existing users' logs | One check per old scan | Yes |
| 10 | **Tests and a regression corpus.** Add the real records from this audit (Crown Field, Asda GS pot, Smash, Bisto, King Pot Noodle, Cornflakes with no serving, Heinz Cup Soup, a prepared-only Pot Noodle) as fixtures in `scripts/test-core.ts`, each asserting "one serving as logged" against the pack's per-pot figure where known. Re-sample OFF each quarter (this method, about 50 records) and record the rates in `docs/data/`. | Prevents a repeat | None | No |
| 11 | **Report the bad OFF records upstream.** Correct the 11 prepared-as-sold, 4 salt and 3 impossible-energy records on OFF by hand from `nutrition-accuracy` (needs photos of the packs). An in-app "report to Open Food Facts" is a new data flow, so it goes past `compliance` first. | Helps everyone, slowly | None | Yes, if in-app |

**Recommended order:** 1 and 4 now (pure logic, existing UI). Then 2's detection logic with the existing note row
(copy past `mental-performance`). Then 3 and 5 through the Design canvas. 6 is Benn's or Sara's decision. 10 lands with 1.

A sketch of fix 1 (barcode.ts), for review, not applied:
```ts
// treat OFF's "1 portion (100 g)" placeholder as no serving
const placeholder = given !== undefined && given >= 90 && given <= 110 && sameLines(p.nutriments)
const serv = wholePack || placeholder ? undefined : given
…
cook: serv ?? undefined,   // was: serv ?? (wholePack ? undefined : 100)
// and raise the "No serving size is listed…" note for both kinds when !serv
```

## 5. What remains uncertain
- **Truths without label photos.** I have the pack figures only for Crown Field (from Benn). The Asda, Smash, Bisto,
  cereal and protein-powder errors are estimates from the sample's own dry ranges and typical pack servings. Label
  photos are needed before quoting them as facts.
- **The base rate across all scans.** The sample is the most-scanned UK records in prone categories, chosen on
  purpose. For the general mix (milk, bread, yoghurt, snacks), the 100 g placeholder and prepared rates are unknown and probably much lower.
- **The 250 kcal threshold** is set from 46 records (dry 339–436, prepared 36–137, with ambiguous cases at 88 and 224).
  Products made up with milk, oils or sauces can sit in the gap. Treat the threshold as provisional, and widen the
  sample before calling it a rule.
- **Squash.** Neither OFF nor the energy value can tell undiluted from diluted for no-added-sugar squash. It needs a question or a label read.
- **How users actually log scanned pots** (tap "1 serving", type the net weight, or weigh the made-up bowl). We have no
  data, so the real error spread across users is unknown.
- **OFF field semantics.** These are as observed in the records, not checked against OFF documentation (the v2 reference page
  defines no fields): `serving_quantity` matches the number in `serving_size`, and `nutrition_data_prepared_per`
  defaults to "100g".
- **Label tolerance** (EU 2012 guidance: ±20% for carbs and protein at 10–40 g/100 g) still applies on top of everything
  here; it is not added to scanned foods' margins (Benn, 26 Sept).

## Sources
- Regulation (EU) No 1169/2011, Art. 31(3) (retained UK law): https://www.legislation.gov.uk/eur/2011/1169/article/31
- Open Food Facts product API v2, records fetched 30 Nov 2026: https://world.openfoodfacts.org/api/v2/product/{barcode}.json (ODbL)
- Open Food Facts search-a-licious: https://search.openfoodfacts.org/search
- Crown Field pack figures: as reported by Benn (Lidl UK pot, photographed label not seen by this audit)
