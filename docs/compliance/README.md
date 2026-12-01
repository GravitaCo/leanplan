# Tilo compliance register

Owned by the `compliance` agent (`.claude/agents/compliance.md`). This is the working
record of how Tilo meets UK GDPR / EU GDPR, PECR and related rules, and what is still open.
It is not legal advice. Before launch to the public, have a UK solicitor or privacy
professional review the legal texts and this register.

Last reviewed: 2026-10-10. Controller: Gravita Creative Ltd (company 08348225), trading as Tilo.

Name: the product was called Tali (app.tali.fit, www.tali.fit) until the rename to Tilo (item 48).
The rename replaced the old name in this register and `dpia.md` mechanically, including in dated
entries: anything recorded before 2026-11-05 as checked "live on www.tilo.fit" or "at
app.tilo.fit" was checked on www.tali.fit or app.tali.fit under the name Tali.

## What's in the app

| Requirement | Where |
|---|---|
| Privacy policy (Art. 13), app and website | `src/core/legal/privacy.ts` → https://www.tilo.fit/legals/privacy (interim website-only text until the consent release: item 16) |
| Terms and conditions | `src/core/legal/terms.ts` → https://www.tilo.fit/legals/terms |
| Cookie policy (PECR reg. 6) | `src/core/legal/cookies.ts` → https://www.tilo.fit/legals/cookie-policy |
| Explicit consent for health data (Art. 9(2)(a)), terms, age | `screens/legal/ConsentScreen.tsx`, shown after sign-in until `healthConsentAnswered` (`src/data/consent.ts`): three unticked boxes; Continue records a `health` consent at `CONSENT_VERSIONS.health`. The screen can't be submitted without the terms and age boxes, so the account's first health grant at a version is also the record of those two (no separate `terms`/`age` consent types yet: adding them needs a migration of the `consents` type check). Records are append-only in the `consents` table (owner-only RLS, applied). |
| "Not now" (existing users, decided 2026-09-27) | The live consent screen offers "Not now, keep it on this phone" to someone who already has data on the device (`hasExistingData`). It sets a device-only pause (`consents.healthPause`); `consentLetsSync` stays false, so the whole log stays on the phone (food and workouts are treated as health data here: Art. 4(15), CJEU C-184/20 and C-21/23). The screen comes back once after 2 weeks (`liveConsentDue`); a second "Not now" isn't asked again. New users' "Not now" signs out. What was already in the account is deleted on `UNCONSENTED_DELETION` (28 Oct 2026) if there's still no yes (row below) |
| Server-side enforcement (2026-09-28) | `docs/migrations/2026-09-28-health-consent-server.sql`: a trigger on every log table refuses a signed-in person's insert or update unless their latest health consent is a yes (so a phone that hasn't heard of a withdrawal, or an old app version, can't upload); `clear_log_after_withdrawal()` deletes the account's copy in one transaction, only while the latest answer is a no, serialised with uploads by a per-person lock. `send-supplement-reminders` skips anyone without a current yes. Migration applied and function v4 deployed 2026-09-28 |
| Unconsented cloud copy (decided 2026-09-28) | `docs/migrations/2026-09-28-unconsented-purge.sql`: a daily pg_cron job (`tali-purge-unconsented`, 03:17 UTC) deletes day_logs, custom_foods, recipes, routines, training_plans, push_subscriptions and settings (never consents) for an account with no health answer 30 days after PURGE_FROM or its creation, whichever is later, and for a no over a day old (backstop). Service role only. The app and texts name the date (`UNCONSENTED_DELETION` in `src/core/legal/index.ts`; `npm test` checks it matches). A later first yes re-uploads the log from every phone that has one (`needsReupload`). Applied 2026-09-28 (cron job and ACLs checked) |
| Withdrawal (Art. 7(3); decided 2026-09-27) | Profile → Privacy → Withdraw consent for health data (offers a backup first). A health "no" stops all log sync (`consentLetsSync` needs a current yes) and deletes the account's copy of the log through `clear_log_after_withdrawal()` (day_logs, custom_foods, recipes, routines, training_plans, push_subscriptions, settings), once per withdrawal record on every device (`pendingCloudClear`); consent records stay. On every phone it clears what `HEALTH_FIELDS` in `src/data/consent.ts` lists: weigh-ins, check-ins, weight, body fat, height, `sexAnswer`, daily movement and `activityMult`, the onboarding outcomes, pregnancy flag, motivations, `deficitChosen`, all of `profile.training`, and health-derived reasons (`healthWhy`) in `routines` and `training_plans`. Kept: name, age, legacy `sex`, units, goal, `gentle`, `onboardedAt`. "Give consent again" there afterwards; a later yes re-uploads the phone's log. |
| Resuming after a pause or withdrawal | A day or settings row another device changed since then keeps that device's version; this phone's version is kept (`consents.resumeCopy`) and offered for download in Back up and restore. A later health withdrawal strips the kept copy as it does the live log (`stripResumeCopy`: weigh-ins and check-ins, the profile through `withoutHealth` with `activityLevel` back to 'light', and `healthWhy` reasons from its workouts, their slots and plans); `npm test` asserts no `HEALTH_FIELDS` key survives (fixed 2026-10-08) |
| Lighter-session offer (automatic calculation; disclosed 2026-10-08) | On Train, when two or more check-in signals (sleep, stress, energy, soreness on lifting days) are low against the person's own recent answers (`offerLighter` in `src/core/domain/dayOptions.ts`), the day's workout shows lighter options (shorter, 10-min mobility, easy walk) beside the planned one. Profiling of health data (Art. 4(4)), on the phone; nothing is applied automatically, no legal or similarly significant effect (Art. 22 not triggered). Privacy policy, Automatic calculations: compliance ruled 2026-10-08 that this line is owed now (`offerLighter` is live) and goes to main on its own |
| Nothing reaches the cloud before consent | `runSync` in `src/store/store.ts`: until answered, it only reads the account's consent records (so consent given on another device counts) |
| Onboarding wizard (built, off: `ONBOARDING_ENABLED` false in `data/onboardingFlag.ts`, re-exported by `screens/onboarding/Consent.tsx`; reviewed 2026-09-28; the published texts describe it only when the flag is on, item 43) | Health steps (`HEALTH_STEPS` in `core/domain/wizard.ts`) only show, and answers only save, with a local health yes (`canSaveHealthAnswers`); `finishOnboarding` strips health fields without it. Stores outcomes only for readiness, medical and lately (`profile.outcomes`: readiness clear/flagged, medical clear/flagged/no-deficit (item 47), baseline ok/low); the raw items live in component state and are never saved or synced (`scripts/e2e-onboarding.cjs` asserts no raw screener answer in any upload). Kept as answered: wellbeing (flagged for Yes, sometimes, clear or undisclosed, plus `gentle` on when flagged; `sometimes` added by Onboarding 9, see item 34) and, from Onboarding 9, the food-range answers tied to it (`profile.foodOptIn`, own merge stamp `answeredAt.foodOptIn`: `today` 'today' | 'food' for the day-14 "Would you like your food range on Today?" after Sometimes, no date kept; `range` 'shown' | 'not-now' with `rangeAt`, a local date, for the week-4 "Would a calorie range help?" after Yes, so "Not now" rests 12 weeks; no separate "asked" flag, closing the sheet saves the second answer; checked in code 2026-10-01, item 34) and the pregnancy flag (`profile.pregnancy`, pregnant and breastfeeding not told apart, with `askedAt`). Also `motivations`, `height`, `sexAnswer`, `movement`, `activityMult`, `deficitChosen`, `training.*`, per-field `answeredAt`. Plan reasons sync in `training_plans.why` (`PLAN_WHY_SYNC` on; column live, checked 2026-09-28). Profile › Health data › Health check answers (`screens/profile/HealthAnswers.tsx`, rows from `healthAnswerRows.ts`, behind the flag) shows what's stored and lets people change or clear pregnancy and conditions, clear the gentler start and change food and weight; the lately baseline has no row (a GAP on the boards; the privacy policy points to export and email for it). A clear or change re-runs routing and targets at once and the plan when the engine loads (`_meta.rerunAnswers`, device-only marker inside `leanplan.v1`). The 12-week re-ask opens once on Today when due (`pregnancyReaskDue`; closing or "Ask me later" sets `snoozedAt`, back in 14 days). The draft (`tali.onboarding`, device only) holds outcomes, never raw items, and is only written with a local yes when it holds health answers. Texts updated 2026-09-28 to cover all of this; items 32 to 38 re-checked 2026-09-28 |
| Under-age stop (behind the wizard; `MIN_AGE` 18) | Age under 18 → kind stop (`NOTES.under16`), draft reset to the age alone, then `deleteUnderAge` records `tali.pendingDelete`, wipes the device only when it's that account's or nobody's (`underAgeWipesDevice`; uid from the live session, else the owner, else the saved session: `underAgeUid`; no uid, nothing recorded or wiped), and calls `delete-account` with `reason: 'under-age'`. That account's sync stays blocked; failures back off (1, 2, 4 min … at most an hour) and stop after 6 tries, and a 403 re-auth stops at once (`underAgeNext`): the device is then signed out and wiped, keeping `tali.pendingDelete`, and the sign-in screen says "Please sign in again to finish removing your account."; the next sign-in of that account finishes it. The function skips re-auth for that reason only when Auth's `created_at` is under 24 hours old (`newAccount`, `UNDER_AGE_WINDOW_S`). `delete-account` v2 deployed 2026-09-28 with this path; security-data reviewed it SAFE (repo comments record both) |
| Wellbeing Phase 1 (on for everyone from 10 Oct 2026, Benn: `WELLBEING_ENABLED` in `src/data/wellbeingFlag.ts`; the `MIND_REVIEWED` sub-flag (the skill screens Reset, Unload, Wind down and Get outside, and the low-mood signpost) on by default too from 10 Oct 2026 (Benn: for testing while the app isn't public; the clinician review is now a gate before public launch; `VITE_MIND_REVIEWED=0` builds it off), so the published texts' Mind skills, wind-down routine, Unload notes and low-mood signpost passages now describe the build, see item 44; plan `docs/plans/wellbeing-plan.md` §10b) | Data shapes ship with the code whatever the flag says, so sync, merge and withdrawal stay safe across app versions (WP1, 2026-10-08). Synced: the check-in's `night` (`{ source: 'self', band, wakeAt, t }`; device fields `asleepMin`, `bedAt`, `ext` reserved for a later wearable build, which needs its own consent type), `skills` (`{ id, at }`, ids only) and `thing` (`{ key, done? }`, a key from a fixed list, never text), all inside `supps._checkin` on `day_logs` (no migration); `profile.mind` (`off` pillars, `asks`, `wakeAt`, `windDownAt`, `notify`, `halved`, `tz`, each with an `answeredAt` stamp, merged field by field, `notify` and `halved` as whole objects); `IfThenPlan.kind` ('mind', "Mind plans"). Validated by shape on load and on every pull from the server (`validCheckin`, `validMindPrefs`, `validPlanKind`, `cleanProfileMind` in `core/domain/checkin.ts`, run by `loadStateFrom` and `sync.ts`): times that aren't HH:MM, a source, band, skill id or thing key that isn't a short lower-case key (so no free text) and malformed values are dropped; a key-shaped value or setting a later version added is kept unchanged, so an older install never deletes it (security-data R1), and screens filter against the lists they know. Wearable night sources (`healthkit`, `health-connect`) and their device fields are kept by shape on load like any other: nothing in this build writes them, and the wearable consent gate belongs to the version that writes them. Health data (cleared on withdrawal by `clearHealthData`, stripped by `withoutHealth`, counted by `healthDataSummary`): the whole check-in with its nested fields, `mind.wakeAt`, `mind.windDownAt` and Mind plans (health by inference, security-data M5). Kept on withdrawal as preferences: `mind.off`, `asks`, `notify`, `halved`, `tz`. Two phones logging skills on the same day: the day row is last write wins (accepted, security-data M6). Privacy policy updated 2026-10-08 (What we collect, Health data, Automatic calculations). Privacy policy, cookie policy and terms: the Mind sentences are gated on `mind` (privacyPolicy, cookiePolicy, termsOfUse), published with mind = WELLBEING_ENABLED; the lighter-session line went to main on its own (a9ce6f1). DPIA addendum (section 8) signed off by Benn 2026-10-10. Device only (WP2, 2026-10-08; `src/data/deviceOnly.ts`, security-data H1): `PersistedState.deviceOnly` inside `leanplan.v1` holds the Unload notes, the low-mood marker (`lowMoodShown`), the reminder delivery log (`notify`) and the "More about sleep" open state (`ui.sleepMore`); see the "Unload notes (device only)" row. Never in `profile` or `days`, so no sync path carries it (unit test with a sentinel note over every upload payload; only `persistence.ts`, `backup.ts`, `deviceOnly.ts` and `src/screens/mind/unloadNotes.ts` may import the notes accessors, and only the Unload screens, web and native, may use its read, add and delete functions; the import check covers `src` and `apps/native`, 2026-11-13). Privacy policy (What we collect, Health data) and cookie policy (`leanplan.v1` line, updated 2026-10-08 in the Mind version) updated in the same change, gated in code: privacyPolicy({ mind }) and cookiePolicy({ mind }), published with mind = WELLBEING_ENABLED (`npm run legal:html`; `check:legal` checks both versions). The reminder log's IndexedDB (`tali-notify`) is deleted by the account-deletion wipe and on sign-out-and-remove, start fresh and keep (WP4). WP17 (2026-10-09): `public/sw.js` writes it for the three Mind reminder types only (never supplement or review reminders), as `{ kind, at, ev }` (shown, opened, closed; no text), the app reads and empties it on launch and when it comes back to the front (`src/data/notifyLog.ts`) into `deviceOnly.notify`; cookie policy lists it (Mind version, updated 2026-10-09). Profile › Notifications (B11): check-in, wind-down and plan check-in reminders, off by default, each turned on by the person and only with a current health yes; `profile.mind.tz` (IANA, from `Intl`) saved when reminder settings are saved while one is on; a closed back-off notice is remembered on the device (`deviceOnly.ui.backoffSeen`: type and back-off start time, not health data). The lock-screen names setting (B11b): built since 2026-10-10 and hidden behind `SUPP_NAMES_ENABLED` (item 45); reminders stay generic. Server side: see the `notify_sent` row (applied in full 2026-10-10, item 42). Support and signposts (WP6, WP15): the Mind Support sheet lists Samaritans, Shout (text SHOUT to 85258, checked against Shout's FAQ 2026-10-07, free from the main UK networks), NHS 111 (option 2 in England and Wales; NHS 24 in Scotland; GP in Northern Ireland), Beat and 999 (`src/core/data/signposts.ts`). No data goes to any service: rows are `tel:` and `sms:` links the phone opens. Opening Support is never stored, counted or synced (`scripts/wellbeing/mind-page.ts`); the nation is sheet state only, forgotten on close. Since 10 Oct 2026 (item 44) the sheet opens with no nation, "Showing services for the whole UK": Samaritans, Shout, your GP in NHS 111's place, Beat's UK-wide number and 999; picking a nation brings NHS 111 and option 2 (England, Wales), NHS 24 (Scotland), or the GP and GP out-of-hours service (Northern Ireland). |
| Cycle (built, off: `CYCLE_ENABLED` in `src/data/cycleFlag.ts`, on only in `VITE_CYCLE=1` builds for Benn's and Sara's alpha; plan `docs/plans/cycle.md` §3, §6; item 49) | Period and symptom log, device-only in v1. The proactive offer in Profile shows only when `profile.sexAnswer === 'female'`, a current health yes and age ≥ `MIN_AGE` (`cycleOffered`, `src/core/domain/cycle.ts`); seeing it collects nothing. Anyone with a current health yes and age ≥ `MIN_AGE` can also turn Cycle on from its unadvertised row under Profile › Privacy, whatever their sex answer (`cycleSwitchable`; Sara, 22 Nov 2026, on the Equality Act point). Its own Art. 9(2)(a) consent: `cycle` `ConsentType`, `CONSENT_VERSIONS.cycle` `2026-11-v1`, refused without a current health yes (`grantCycle`, `src/data/consent.ts`); the `consents_type_check` migration (`docs/migrations/2026-11-16-cycle-consent.sql`) is written, not applied, and until it is a cycle row stays unsynced on the device. Turning Cycle off records a cycle withdrawal and deletes the log (`withdraw(…, 'cycle')`); a cycle no pulled from another device deletes this device's log (`applyCycleWithdrawal`, in progress on this branch); a health withdrawal deletes it (`device.cycle` in `HEALTH_FIELDS`) and records a cycle withdrawal. Backup import needs a current cycle yes (`mergeCycleForImport`). Privacy policy text gated on `cycle` (`privacyPolicy({ cycle })`, published with `CYCLE_ENABLED`; check:legal checks it off and on). **Intended purpose** (draft, compliance 16 Nov 2026, for the terms and Cycle settings too): "Tilo's Cycle feature lets adults record their periods and how they feel (menstrual flow, pain and everyday symptoms) as a personal diary. Tilo uses what they record to offer general wellness choices, such as a lighter training session, and shows general NHS-based information on when to speak to a GP or call NHS 111. For someone who says their periods are usually regular, it uses the start dates they have logged, on the phone, only to time when the period question returns to the check-in; it never shows a predicted date. It is not intended to diagnose, prevent, monitor or treat any disease or condition, to predict periods, ovulation or fertile days, or to help anyone get pregnant or avoid pregnancy. It is not a medical device." DPIA §10. |
| Access and portability (Art. 15, 20) | Profile → Back up and restore → Export |
| Erasure (Art. 17) | Profile → Privacy → Delete account → `delete-account` Edge Function (deployed; recent sign-in required; `USER_TABLES` in `supabase/functions/_shared/account.ts`), then the device is wiped |
| Rectification (Art. 16) | Most fields are editable in the app; the setup health answers in Profile › Health data › Health check answers (with the flag on). The lately baseline, motivations and daily movement change through Profile › Health data › Redo setup (the wizard again, prefilled; skipping a question deletes that answer). Not editable in the app: going back to "prefer not to say" for sex: by email |
| Links from the app | Sign-up line, consent screen and Profile → Privacy open the website pages (`screens/legal/LegalDoc.tsx`); old `app.tilo.fit/?doc=…` links redirect there |
| Storage and PECR | Only strictly necessary local storage (see `cookies.ts`). No cookies, analytics, ads or trackers in the app |
| Release gate | `npm run check:legal` (in the deploy workflow) fails on any placeholder the texts print; a missing ICO number only warns |

## Record of processing (Art. 30)

| Data | Purpose | Lawful basis | Where | Kept |
|---|---|---|---|---|
| Email, password hash, Google identity (email, name, avatar URL), Apple identity (iPhone app: email or a Hide My Email relay address, Apple user ID; no name) | Account and sign-in | 6(1)(b) contract | Supabase Auth, eu-west-1 | Until account deletion |
| Profile: name, sex and `sexAnswer`, age, height, weight, body fat, daily movement and `activityMult`, activity, goal, pace, motivations, training prefs (confidence, moving now, days, weekdays, minutes, place, kit, enjoy, cardio, emphasis, liked/disliked), injuries/limitations and note, supplements, targets, prefs, hand sizes, if-then plans and their `kind` (Mind plans: health data by inference, cleared on withdrawal), Mind settings (`profile.mind`: pillars switched off, how often Tilo asks, usual wake and wind-down times (health data, cleared on withdrawal), reminder types, reminder back-off start times, IANA time zone from the device (saved when reminder settings are saved while a Mind reminder is on), the wind-down routine (`routine`: keys from a fixed list, never text; health data by inference, it reveals sleep behaviour: cleared on withdrawal through `HEALTH_FIELDS`; board B12, built behind the flag, item 45), and whether supplement reminders show names (`lockNames`, off unless turned on; a preference, kept on withdrawal; board B11b, item 45)), `answeredAt` stamps, weekly review settings (`reviewDay`, `reviewWeight`, `lastReviewAt`, `reviewHidden`, `targetSetAt`, `maintainFrom`, `loopChoice`), `steadyRef` and `patternShown` (health data by inference, with `loopChoice`: cleared on withdrawal through `HEALTH_FIELDS`; compliance 2026-10-08) | Run the service, calculate targets | 6(1)(b) + 9(2)(a) explicit consent | `settings` table (profile jsonb) | Until health consent is withdrawn (account copy cleared) or the account is deleted |
| Onboarding outcomes: readiness, medical (clear, flagged or no-deficit; 'flagged' can suggest kidney disease by inference, item 47) and lately results (outcomes only), wellbeing (flagged for Yes, sometimes, clear, undisclosed), the food-range answers that follow a Yes or Sometimes (`profile.foodOptIn`: `today`, `range`, `rangeAt` for the week-4 answer only; Onboarding 9; health data by inference, since only people who answered Yes or Sometimes are asked), pregnancy flag with `askedAt` and, after an "Ask me later" on the 12-week re-ask, `snoozedAt`, `deficitChosen` | Safety routing: gentler start, no deficit, no calorie number, Gentle mode (wellbeing Yes only; Sometimes gets a maintenance range instead), signposting (`routeSafety`); the 12-week re-ask; the day-14 and week-4 range asks, a range shown only if the person opts in | 6(1)(b) + 9(2)(a) explicit consent (per-question notice on each screen; every question skippable) | `settings` (profile jsonb) | Until changed or cleared in Profile › Health data › Health check answers, health consent is withdrawn (cleared on phones and account, `snoozedAt` with the pregnancy object, `foodOptIn` and its stamp with the profile health fields: checked 2026-10-01, item 34), or the account is deleted |
| Day logs: foods, weight, workout, supplements taken, the check-in (mood, hunger, sleep, stress, energy, soreness, note, and the Mind fields nested in it: `night` sleep band and wake time, `skills` used as id and time, `thing` as a key and when done) | Run the service | 6(1)(b) + 9(2)(a) | `day_logs` (check-in rides in `supps._checkin`) | Until health consent is withdrawn (account copy cleared) or the account is deleted |
| Custom foods, recipes, workouts you create (`routines`, with slot reasons in `blocks`), weekly plans (`training_plans`, with plan reasons in `why`) | Run the service | 6(1)(b) + 9(2)(a) (treated as health data) | `custom_foods`, `recipes`, `routines`, `training_plans` | Until health consent is withdrawn (account copy cleared) or the account is deleted |
| Push subscription (web: endpoint, keys; iPhone app, N12: the APNs device token in `endpoint`, `platform` 'apns' or 'apns-sandbox', no keys, one account per token (`push_token_one_account`), `docs/migrations/2026-11-13-native-push.sql`, not applied as of 2026-11-13) + supplement names/times (names stay in the profile; from 2026-10-09 the push payload carries no supplement name, only "Time for your supplements", item 41; with the generalised function, the name goes in the payload only when the person turned on "Show supplement names in reminders" (`profile.mind.lockNames === true`, B11b, item 45), and otherwise is left out of the payload entirely) + weekly review reminder (`reviewPush`, `reviewPushTime`, `reviewPushFrom`, `reviewPushSkip` (health data by inference: cleared on withdrawal through `HEALTH_FIELDS`; compliance 2026-10-08), read with `reviewDay` and `lastReviewAt` from the profile; no new columns, the back-off is computed from them; times are read in Europe/London (UK time) for every user) + Mind reminders (WP16/WP17, in the app from 10 Oct 2026: `profile.mind.notify` check-in, wind-down, plan check-in, with `wakeAt`, `windDownAt`, `halved`, `tz` and `plans` read from the profile; fixed payloads with their own tags, never a mood or sleep word or anything from the log; at most one check-in or plan check-in reminder a day, the wind-down reminder outside that cap but at most once a day (Benn, 2026-10-10), never in quiet hours, half as often after two unopened; the reminder function `send-supplement-reminders/index.ts` (deployed 2026-10-10) evaluates them and supplement times in `mind.tz`, else UK time, and keeps the review reminder on UK time. Deploys with the Mind release (item 42); until then the live function sends supplement and review reminders only) | Reminders the user turned on, each separately (the review reminder is a service message the person switched on, not marketing: PECR reg. 22 doesn't apply; compliance 2026-10-08) | 6(1)(b) + 9(2)(a) | `push_subscriptions`; read by edge function `send-supplement-reminders` with the service role | Until turned off, health consent is withdrawn, or account deletion; dead endpoints (Web Push 404/410; APNs 410) are removed by the function |
| `notify_sent` (applied in full 2026-10-10: `docs/migrations/2026-10-09-notify-sent.sql`): per person, `last_on` (the local day the last check-in or plan check-in reminder went; null until one has) and `by_kind` (the last day per type) | Keep check-in and plan check-in reminders to at most one a day, the wind-down reminder (outside that cap, Benn 2026-10-10) to once a day, and a halved type to every other day (security-data H4) | 6(1)(b) + 9(2)(a) (which Mind reminders someone gets is health data by inference) | `notify_sent`, RLS on, owner SELECT and DELETE (DELETE only so `clear_log_after_withdrawal()`, SECURITY INVOKER, can clear it); inserted and updated only by `notify_claim()` (service role, called by the reminder function), which takes the per-person log lock and claims nothing without a current health yes (security-data M1, 2026-10-09); `require_health_consent` trigger; in `clear_log_after_withdrawal()`, `purge_unconsented_logs()` and `USER_TABLES` | Until health consent is withdrawn (cleared with the log) or account deletion (cascade and the delete-account function) |
| Consent records (type, version, yes or no, time) | Show what was agreed and when (Art. 7(1), 5(2)) | 6(1)(c); 9(2)(f) if treated as special category | `consents` (append-only) and the device | Until account deletion |
| Pre-consent log already in the account, with no answer yet ("Not now", or not opened since) | None active: kept unused, not read or updated | No Art. 9(2) condition identified. Held unread and unchanged for a fixed 30-day transition so the person can agree or have it deleted (Art. 5(1)(e)); a time-limited risk Benn accepted on 2026-09-28; solicitor's view pending (item 26) | Account tables | Until 30 days after PURGE_FROM (28 Oct 2026) or account creation, whichever is later; then deleted by `purge_unconsented_logs()` (daily pg_cron job `tali-purge-unconsented`, 03:17 UTC). Backups expire on Supabase's cycle (window unknown, item 30) |
| Unload notes (device only): "On my mind" and "Next step" pairs and an optional "went OK" line, with an id and time (`deviceOnly.unload`, stamped with the device's owner account); the day the low-mood signpost last showed (`deviceOnly.lowMoodShown`, health by inference); reminder delivery events (`deviceOnly.notify (on iPhone, also the extension's app-group list)`: kind, time, shown, opened or closed) and whether "More about sleep" was left open (`deviceOnly.ui`), neither health data | Unload: let the person write down what's on their mind; the marker: show the signpost at most once per 30 days; the log: send a reminder less often when it's ignored | 6(1)(b) for all of it; + 9(2)(a) for the notes and the marker; PECR reg. 6(4)(b) strictly necessary | Device only, inside `leanplan.v1` (never synced, sent to AI, put in a notification or the service worker, or logged); in the JSON export (the whole store, notes, marker and log); a restore merges the backup's notes by id under this device's owner (none while health consent is withdrawn or with no owner recorded, and `unloadImportResult` reports how many it left out and why) and never restores the marker, log or UI state | Notes and marker: until the person deletes a note, health consent is withdrawn (here or pulled from another device), the device's log is removed (sign out and remove, start fresh, keep for another account, account deletion) or browser data is cleared. Notes stamped with another account, or with no owner recorded, are dropped on load; while a "whose data is this?" question is pending they are hidden, not deleted. Caps: 2,000 characters a note, 20 pairs a note, 200 notes; refused past any of them (never pruned). Log and UI state: until the device's log is removed |
| Cycle log (device only, `deviceOnly.cycle` in `leanplan.v1`, stamped with the owner account): the setup answer (`regular`, `irregular`, `perimenopause`, `stop-skip`, `none`, `unsaid`) and its dated history (`setupLog`, alpha review), per day flow, pain (1 to 3) and symptom chips from a fixed list (no free text), which safety prompts showed and when (`shown`), "usual for me" marks (`usual`), `rearmedAt` | Run Cycle: Day N of a period, when the check-in row shows, the pain signal to the lighter-session offer, the weigh-in note, the signpost prompts and the no-period deficit hold (`holdsDeficit`); all worked out on the phone, nothing forecast or shown as a date | 6(1)(b) + 9(2)(a) explicit consent (`cycle`, separate from and conditional on `health`). Health data, and possibly sex-life data (ICO: a period tracker sign-up is an example); reproductive by nature | Device only. Never synced, never in `profile`, `settings`, `day_logs`, `weekPicture`, push payloads, AI prompts or logs (tests: `scripts/test-cycle.ts` sentinel). In the JSON export (unencrypted) | Until the person deletes it: Delete all cycle data (Profile › Privacy, this phone, works offline), turning Cycle off (records a cycle withdrawal; other phones delete on their next pull), a health withdrawal (this phone at once, others on next connect), "remove from this device" at sign-out, delete account (device wipe), clearing browser data. A plain sign-out keeps it behind the owner check; never moved into another account or from the old guest log |
| Cycle consent records (`consents`, type `cycle`, version, yes or no, time) | Show the Cycle consent was given and withdrawn (Art. 7(1), 5(2)) | 6(1)(c); 9(2)(f) if special category (D10). Treated as special category: it shows the person chose a period log | `consents` (append-only, owner-only RLS; once the migration is applied) and the device | Until account deletion |
| Onboarding draft (`tali.onboarding`), setup card hidden (`tali.setupCardHidden`), pending under-age deletion (`tali.pendingDelete`: uid, time, tries, next try, stage) | Resume the wizard; remember a choice; finish an under-age deletion offline or after a fresh sign-in | 6(1)(b) (+ 9(2)(a) for the draft's health answers); PECR strictly necessary | Device only (`cookies.ts` lists them) | Draft: until setup finishes, a health withdrawal (here or pulled from another device), remove-this-device, or account deletion. Pending: until the deletion succeeds (or the device's data is cleared) |
| IP address, user agent, request logs | Deliver the site and food updates to the app (from the iPhone app's phase 3 build: a plain GET of `app.tilo.fit/packs/manifest.json` and the hash-named pack, before sign-in and whatever the health answer, with no auth header, cookie, query string or user or device ID; item 50), security | 6(1)(f) legitimate interests | GitHub Pages, Supabase logs | Provider's log retention |
| Label photos (pack nutrition table, optional front), with the pack's barcode if one was scanned (items 24, 46) | Read the numbers and name the person asks Tilo to read | 6(1)(b) contract (the person asks for the read). The `label-photo` record (`LabelCaptureView` "OK, take a photo") is the notice and the server's gate, not the lawful basis: a pack photo is not health data, and nothing about the person goes with it | Phone → `ai-read-label` (Supabase, eu-west-1) → Anthropic (US). The barcode stops at the function (used only to sign a shareable read, never sent to the model or logged) | Tilo: not stored (memory only; function logs hold counts, sizes and timings). Anthropic: deleted within 30 days of receipt unless kept longer to enforce its usage policy or by law (privacy.claude.com, "How long do you store my organization's data", checked 2026-10-10); no training on Customer Content (Commercial Terms §B). iOS: short-lived files in the app's Caches/TiloCamera (excluded from backups), re-encoded with no metadata before sending, deleted once the read answers, when the screen closes, or at the next launch. A barcode photo is deleted as soon as it's decoded. |
| `ai_usage` (user id, day, count of label reads) | Daily cap on label reads | 6(1)(b) | `ai_usage` (owner SELECT only; in `USER_TABLES`) | 60 days, then deleted daily by pg_cron (`tali-ai-usage-cleanup`, `docs/migrations/2026-10-10-shared-products.sql` §10), or sooner on account deletion (item 24) |
| Barcode lookups on the shared list (`lookup_product`, POST body) | Find a product another user added | 6(1)(b) | Supabase, as the signed-in caller | Not stored by Tilo. Platform request logs (no body) on Supabase's retention |
| Shared product submission: barcode (GTIN-14), name read from the pack, per-100 figures, serving, sent with the caller's JWT (item 46) | Add a new product to the shared list | 6(1)(a) consent (`shared-products`, `CONSENT_VERSIONS` 2026-10-v1, its own opt-in sp-1, withdrawn with the Profile › Privacy toggle sp-5) + 9(2)(a) health consent (the server needs both: `shared_products_allowed()`) | `submit-product` (Supabase) → `submit_product()` (service role). The caller's `sub` is held in function memory for at most an hour for the rate limit, never logged or stored | Personal data only in transit. What's stored is not linked to anyone (next row) |
| Shared product list (`products`, `product_sigs_seen`, `product_quota`): barcode, version, name, figures, counters, month dates; SHA-256 of each accepted signature (month only, purged after 2 months); global daily counters | Shown to every signed-in user who scans the barcode | Not personal data once stored (UK GDPR Recital 26; reasoning in `dpia.md` §9). Moderation: 6(1)(f) for anything that turns out to be personal (a person's details in a product name) | `products` and the two helper tables, RLS on, no policies, no table grants; writes only by `submit_product()` | As long as the list exists, or until removed after a report or audit (`shared-products-moderation.md`). Not in `USER_TABLES`, `clear_log_after_withdrawal()` or `purge_unconsented_logs()`, by design |
| Product reports: barcode, version, reason | Hide and review wrong or abusive entries | 6(1)(f) (no reporter kept) | `report_product()` counts on `products`; global daily cap in `product_quota` | Until the version is reviewed |
| `tali.products` (device cache of up to 200 looked-up products, with the account that filled it), `tali.productOutbox` (signed reads waiting to be shared, with the queuing account's id) | Open looked-up products offline; send shared reads later, off the save path | Cache 6(1)(b); outbox 6(1)(a). PECR reg. 6(4)(b) strictly necessary | Device only (`cookies.ts`, `products` gate) | Cache: until another account signs in, or wipe (remove this device's log, delete account, clear browser data). Outbox: until sent, sharing or health consent withdrawn, another account sends, or wipe |
| Early access email (website form) | Invite people to try Tilo | 6(1)(a) consent | Webflow form submissions | Until invited after launch, or unsubscribed |
| Turnstile signals | Stop bots on the form | 6(1)(f) | Cloudflare | Cloudflare's retention |

## Processors and transfers

| Provider | Role | Location | Action needed |
|---|---|---|---|
| Supabase Inc. | Processor: database, auth, edge functions, scheduled jobs (pg_cron) | Project `exvblofwiwbvycomxvmj`, region eu-west-1 (Ireland) | Accept Supabase's DPA (dashboard or supabase.com/legal/dpa); note Supabase is US-based, so check its transfer terms and record them |
| GitHub Inc. (Pages) | Processor for hosting and request logs: the web app and, once the food data pack ships (item 50), the pack the iPhone app downloads from `app.tilo.fit/packs/`. GitHub Actions also runs the weekly chain check, which fetches public chain nutrition pages and holds no user data | US | Confirm GitHub's DPA covers Pages for your account type; record the transfer mechanism. Also check Pages' terms (item 50(c)) |
| Webflow Inc. | Processor: website hosting, form submissions | US | Accept Webflow's DPA; record transfer mechanism |
| Cloudflare Inc. | Processor: delivers the website (as Webflow's CDN), Turnstile | US / global | Covered through Webflow for delivery; Turnstile has its own terms: confirm and record |
| Bunny.net (BunnyWay d.o.o.) | Processor: exercise demo video CDN (`src/core/data/media.ts`): the videos and their preview images, which load when the app shows an exercise row or entry, not only when a video plays; sees IP addresses. In use (confirmed by Benn, 28 Sept 2026) | BunnyWay d.o.o., Slovenia (EU); global edge network, storage may be outside the EU: confirm in Bunny's DPA and sub-processor list | Accept Bunny's DPA |
| Google (Workspace) | Processor: gravita.co email (rights requests, early-access invites) | US / global | Accept Google Workspace's data processing terms; record |
| Amazon CloudFront | Webflow's sub-processor for page code | US / global | Covered through Webflow |
| Open Food Facts (openfoodfacts.org, non-profit) | Independent controller, not a processor: the phone asks it for a scanned barcode, so it sees the barcode and IP address (privacy policy discloses this; item 23). `submit-product` also asks it, from the server, whether it has a barcode before a product is shared: the barcode only, no user data (disclosed, `products` gate) | France (EU) | None beyond disclosure; proxying would stop the IP reaching it (item 23) |
| Anthropic (Anthropic Ireland, Limited contracts with UK/EEA customers under the Commercial Terms; Anthropic, PBC is US-based) | Processor: reads label photos (`ai-read-label`). Receives the photos only: no user id, email or barcode. The Commercial Terms incorporate the Anthropic DPA by reference and bar training on Customer Content (checked 2026-10-10) | US | Benn: confirm Tilo's API key sits in an Anthropic Console organisation on the Commercial Terms (so the DPA applies), record the transfer mechanism the DPA uses (not confirmed: the DPA itself wasn't read), and decide whether to ask for zero data retention. TIA in `dpia.md` §9.4 (item 24) |
| Google | Independent controller for Google sign-in | Global | Add the privacy policy and terms URLs to the Google OAuth consent screen |
| Apple (Sign in with Apple, iPhone app; not live as of 2026-11-13) | Independent controller for Sign in with Apple | Global (Apple Inc., US) | Email scope only, no name. Register our sending domains (Supabase auth emails, gravita.co) with Apple's Private Email Relay, or reset and confirmation emails and replies to rights requests to relay addresses bounce. Revoke Apple tokens when an account is deleted (App Store guideline 5.1.1(v); docs/plans/native-sign-in-with-apple.md, increment (a): built 15 Nov in `delete-account` with `_shared/apple.ts`, not deployed; deploys through `main`): the deletion goes ahead whatever Apple answers; a failure is logged as a step name only (no code, token or Apple id), and the person is told on the sign-in screen that they can remove Tilo in their Apple Account settings. Before deploying: the four APPLE_* secrets (including the private key) must be set, or every Apple account's deletion reports a failure. Known gap: a retry that finds the account already gone (`already: true`) carries no Apple result, so a lost first reply can hide a failed revocation (rare). A rights request from a personal address may not match a relay account: confirm identity another way. Privacy policy text gated on `native`. Open: whether Supabase keeps `is_private_email`; Apple's data terms for sign-in data. |
| Apple / Google / Mozilla push services | Deliver encrypted push payloads | Global | None beyond disclosure (payload is end-to-end encrypted and carries no supplement name: the fixed text "Time for your supplements" for a supplement reminder (from 2026-10-09, item 41; once the generalised function is deployed, the supplement names only for someone who turned on "Show supplement names in reminders", item 45), or the fixed text "Your week is ready" / "Take a look whenever suits you." for the review reminder; the Mind reminders, once deployed (item 42), carry fixed text too: "How are you today? A quick check-in, if you have a moment.", "Your wind-down starts now, if you'd like it.", "How are your plans going?") |
| Apple Push Notification service (iPhone app, N12; not live as of 2026-11-13) | Deliver reminders to the iPhone app | Global (Apple Inc., US) | The alert is NOT end-to-end encrypted (TLS only; Apple can read it), and Apple receives the device token and the reminder's timing. Fixed copy identical to sw.js (`shownCopy`, npm test); supplement names never sent to APNs unless `APNS_SUPP_NAMES` is on, which waits for the DPIA 8.8 APNs addendum (R30; numbered R19 until 2026-11-24); `apns-expiration` one hour. Privacy policy and cookie policy text gated on `native`, to be turned on before any build reaches anyone outside Gravita's core team. Open: Apple's role and data terms for APNs under the Apple Developer Program License Agreement, and the transfer mechanism. Device-only on the phone: `tali-push` (token, account id, gateway, pending row deletions) and the `tali-notify` seen list, 6(1)(b), PECR reg. 6(4)(b) strictly necessary, in the cookie policy (native); and the Notification Service Extension's list in the app group group.fit.tilo.app shared defaults (key tali.notify.delivered: {id, kind, at} per Mind reminder delivered, at most 60, no text), emptied into the tali-notify log when the app next opens and cleared with it. The per-send id in the payload is random, never stored or logged on the server, and not reused (compliance 2026-11-13: if that changes, review again). |

## Publishing the legal pages

The text is written in `src/core/legal/` and rendered with `npm run legal:html`
(output `node_modules/.cache/legal-html.json`), then written to the Webflow site "Tilo",
collection "Legals" (`content` rich text, `last-updated` date), as drafts via the Webflow MCP.
Publishing is a separate, explicit step. When the full texts get published is still undecided
(Benn, 28 Sept 2026; see item 16). Don't edit the pages in Webflow: the next push from
the repo would overwrite the edit. Webflow item ids: privacy `6ab56fd7d03958d70ceaf976`,
terms `6ab56fd7d03958d70ceaf978`, cookie-policy `6ab56fd7d03958d70ceaf97a`.

## DPIA

**Draft written 2026-09-30: [`dpia.md`](./dpia.md), awaiting Benn's review and sign-off** (and a
solicitor's, if he wants one). It opens with the decisions for Benn. Until it is signed this item
stays open. Wellbeing Phase 1 (Mind) is drafted as `dpia.md` §8 (2026-10-09), signed off by Benn on 2026-10-10 (8.8, the supplement names setting, is not signed; that setting stays hidden). Sections 1 to 7 are still unsigned. **Refreshed 2026-11-24 for Benn's signature** (compliance): a one-page summary, D13 to D15 (open sign-up, iPhone backups, no lawyer for now), §2.5 the iPhone app in TestFlight, §10 Cycle (folded in from `claude/native-build`), §11 a placeholder for the Apple Health addendum. Scope it had to cover, kept for reference:

A DPIA is very likely required (UK GDPR Art. 35; ICO lists large-scale special-category
data and health apps among the triggers). The consent, minimisation, RLS and deletion work
above feeds it. The onboarding wizard adds
to it and should be covered before `ONBOARDING_ENABLED` goes on: pregnancy status, a medical
flag (diabetes with hypos risk, kidney disease, GLP-1), a disordered-eating proxy (wellbeing; from Onboarding 9 `flagged` for Yes and
`sometimes` stored apart, with the food-range answers after them: `dpia.md` §4.2 updated 2026-10-01, item 34),
automated safety routing from them (Art. 22 not triggered, but record why), the outcomes-only
design, the under-age stop and automatic deletion, and plan reasons now syncing. Also record
on-phone processing (item 27), the purge and the accepted 30-day gap (item 30(d)), and the
Anthropic processing (item 24): drafted with the shared product list as `dpia.md` §9 (2026-10-10,
for Benn to sign). From 2026-10-08 the maintenance loop adds pattern lines from the person's own check-ins and the hard-week predicate that withholds eat-less suggestions (profiling of health data, Art. 4(4); no legal or similarly significant effect, Art. 22 not triggered): `docs/plans/maintenance-loop.md`. The weekly review reminder (a new push type) is added with it when built.

## Status

Build and test phase. Gravita Creative Ltd is the controller for now (decided 2026-09-24);
a separate company will be formed before public launch (see item 15). Closed-group testing
with the consent screen from 2026-09-27 (which texts are live: item 16).

While testing: anyone other than Benn using Tilo with real data is still covered by GDPR.
Keep testers few, tell them it's a test build, and delete their data when testing ends.

## Open items (Benn)

Owed now (processing is happening whether or not the texts are live):

1. Pay the ICO data protection fee for Gravita Creative Ltd and add the number to `LEGAL`
   (the only fact still missing; the new company will need its own later).
2. Early access: every invite email needs a working unsubscribe, and the list must be deleted
   once people are invited (the privacy policy promises both). Webflow forms have no
   unsubscribe of their own. The site says the email is used only for the invite; removal is by
   email request. If an email service is used to send invites, add it as a processor first
   (merged from item 18).
3. Done: account deletion is the `delete-account` Edge Function (deployed); the old
   `delete_my_account()` SQL was never applied and is removed.
4. Accept the Supabase, Webflow and Bunny.net DPAs, confirm GitHub's and Cloudflare Turnstile's
   terms, and record them here.
5. Add https://www.tilo.fit/legals/privacy and /legals/terms to the Google OAuth consent screen.
6. Have a solicitor review the privacy policy, terms and this register.

Should fix:

7. Write the DPIA (scope: the DPIA section above). Draft done 2026-09-30 (`dpia.md`), refreshed
   2026-11-24; Benn to review, decide D1 to D15 and sign §§1 to 7.
8. If EU users are targeted, appoint an EU representative (Art. 27) and name them in the policy.
9. Confirm the Beat helpline number in the terms (0808 801 0677) against beateatingdisorders.org.uk.
10. Done, see item 29: `send-supplement-reminders` returned supplement names in its response
    body (possible exposure in function logs); it now returns counts only.
11. Breach response: decide who checks for incidents and how the 72-hour ICO notice (Art. 33)
    would be made.
12. (Superseded 2026-09-27: consents are in the `consents` table; see "What's in the app".)
13. (Superseded 2026-09-27: "keep" now drops the consent log, so a new account answers the
    consent screen itself.)
14. (Superseded 2026-09-27: a missing ICO number now warns, it no longer blocks deploys.)
15. Moving Tilo to its own company later changes the controller: update `LEGAL`, the three
    texts, bump `CONSENT_VERSIONS` (`src/data/consent.ts`) so everyone consents to the new company, and tell the
    early-access list.

Added 2026-09-27 (consent release):

16. Interim website-only texts (`src/core/legal/website.ts`, `npm run legal:html -- --site`)
    were live from 2026-09-24. The full texts replace them with the consent release, which
    has the consent screen and account deletion on main.
17. Turnstile loads for every visitor to a page with the early-access form, not only people
    who submit it. Moving the form to its own page (or loading Turnstile only when someone
    starts typing) keeps it strictly necessary under PECR.
    DECIDED (Benn, 2026-10-01): Turnstile is built into Webflow forms and can't be deferred or
    loaded on demand, and a banner choice can't stop it loading. So it is classed as strictly
    necessary (as `cookies.ts` already lists it), not as an optional category, in any cookie
    banner. Residual: it loads for every visitor to a page with the form, which weakens the
    strictly-necessary case; keeping the form on its own page (above) is the mitigation.
18. Merged into item 2 (early-access invites).
19. Push payload verified 2026-09-24 against the deployed `send-supplement-reminders` source
    (Supabase MCP): title, supplement name, tag, icon. The function's source is now in the repo
    (item 29).
20. People who decline consent can ask by email for their account to be deleted (the consent
    screen says so); do it with the `delete-account` flow or the Supabase dashboard.
    Existing testers' data (9 accounts) was synced before consent existed. They see the consent
    screen on their next launch and nothing more syncs until they answer; if anyone declines,
    delete their account on request. Now see item 29 (6 accounts with cloud data, 0 consent
    records, 2026-09-28) and item 30(a) (no notice emails for now, Benn's decision).
21. DECIDED (Benn, 28 Sept 2026): Tilo is strictly 18+ (`MIN_AGE` in `src/core/legal/index.ts`,
    one rule: `isUnderAge` in `src/core/domain/age.ts`). Enforced by self-declaration at the consent
    screen ("I'm 18 or over"), the wizard (its age stop), Profile save (an under-18 age saves
    nothing), backup import (a backup with an under-18 age isn't loaded), cloud sync (a pulled
    profile under 18) and launch (a stored age under 18, checked on local data only). Any of the
    last four shows the app's stop screen (`screens/onboarding/AgeStop.tsx`, board "Age 18+ · 1";
    store `underAge`, never persisted): nothing syncs and label reading can't be reached while it
    shows; "Close and delete" opens the usual account deletion (with its re-sign-in); "I typed my
    age wrong" goes back (a stored under-18 age is cleared). The engine keeps an under-18 band as
    a backstop (no AI, words only). The ICO Children's Code is treated as out of scope on the basis
    of a "likely to be accessed by children" assessment that is still to be written into the DPIA
    (OPEN).
    - Supplement reminders stop while the stop shows: this device's push subscription ends through
      the existing unsubscribe path (best-effort, in the background; retried on a later launch or
      connection; device-only marker `_meta.pushHeld` inside `leanplan.v1`). "I typed my age wrong"
      re-registers them without asking, or turns the setting off when it can't. Redo setup (an
      existing account) uses the app's stop, not the first run's automatic deletion.
    - The app stop's Close needs a connection and doesn't retry by itself (only setup's under-age
      deletion retries).
    - OPEN, walk-away: someone who closes the app without choosing keeps their account on the
      server. Benn approved automatic deletion after 30 days unresolved as the next change (not
      built). For the Profile and backup paths the under-18 age isn't saved, so a relaunch returns
      to the normal app; the 30-day design therefore needs a marker, which is new processing
      needing its own privacy text, register line and, if it's a phone key, a `cookies.ts` entry.
    - OPEN: the likely-to-be-accessed assessment in the DPIA.
22. Resolved 2026-09-27 (as built: the Withdrawal row above). Withdrawal used to clear
    weigh-ins, check-ins and body details but keep food and workout logs, which the policy also
    calls health data; it now keeps the whole log on the phone and deletes the account's copy.
23. Open Food Facts: barcode lookups go from the phone, so OFF sees users' IP addresses
    (disclosed). Proxying them through an Edge Function would stop that, but Tilo's server would
    then see every barcode a signed-in user scans (a new flow needing privacy text). Deferred
    (Benn, 2026-10-01): revisit before public launch.
24. Label photo scanning (Anthropic) goes on with the shared product list (commit e8ac601,
    `LABEL_SCAN_ENABLED` true). Status 2026-10-10 (compliance, branch `shared-products-legal`):
    - Done: privacy policy (what we collect, basis, Anthropic as a processor, transfer line,
      retention), terms (AI reads can be wrong), DPIA §9 with a short TIA (§9.4). All gated on
      `products` and published by `npm run legal:html` from `LABEL_SCAN_ENABLED`.
    - Done: retention known. Anthropic deletes API inputs within 30 days unless kept for usage
      policy enforcement or by law; no training on Customer Content (checked 2026-10-10).
    - Basis decided: contract (the person asks for the read), not consent. So no Art. 7(3)
      withdrawal toggle is owed: not taking a photo is the opt-out, and "Type it in instead" is
      always there. The `label-photo` record stays as the notice and the server gate.
    - Closed 2026-10-11: Benn confirmed the `ANTHROPIC_API_KEY` was created in the Anthropic
      Console (workspace "Tilo", an API organisation, not a consumer Claude.ai account), so the
      Commercial Terms (effective 2025-06-17) apply: they govern API keys, the contracting
      entity is Anthropic Ireland, Limited for UK/EEA/Swiss customers, and they incorporate the
      DPA. Transfer mechanism, from the DPA (effective 2025-02-24, read 2026-10-11 at
      https://www.anthropic.com/legal/data-processing-addendum): EU SCCs Module Two/Three
      (s. I.1, Irish law) with the ICO UK Addendum B.1.0 for UK GDPR data (s. I.2, Sch. 3 Part
      B). No reliance on the DPF or the UK-US data bridge (not mentioned). Privacy policy now
      names that safeguard. DPIA 9.4 and 9.7 updated. Small check, not a gate: the Console
      organisation's billing country should be the UK.
    - Done 2026-10-11: Benn (Gravita Creative Ltd) approved DPIA §9, label photo scanning and the
      shared product list.
    - Done 2026-10-10 (Benn: wording changes need no board): the on-screen notice now reads
      "Tilo doesn't keep your photo. It's sent to Anthropic, the AI service we use, only to read
      the numbers, and isn't used to train its AI. You can check the numbers before anything is
      saved." (it said "under their data policy"; Anthropic acts on our instructions under the
      DPA). `CONSENT_VERSIONS['label-photo']` is now `2026-10-v1`: an older yes sees the new
      notice before the next photo.
    - Done 2026-10-10: the `ai_usage` 60-day clean-up is scheduled with pg_cron
      (`tali-ai-usage-cleanup`, daily 03:41 UTC, in the shared-products migration, applied with
      it), and the policy now says the daily count is deleted after 60 days.
    - Done 2026-10-10: the sp-1 opt-in links to the terms (where the sharing licence lives),
      under the unchanged copy.
25. Done 2026-10-01: the headers of `docs/migrations/2026-09-consents.sql` and
    `2026-09-owner-fks.sql` now say applied (re-checked on the live DB: the table and all four
    validated constraints exist). The `delete-account` function's comments are
    now right (v2 deployed, item 36). `docs/migrations/2026-09-ai-usage.sql` was applied
    on 2026-09-28 (owner postgres, verified) and its header now says so.

Added 2026-09-28 (server-side enforcement):

26. DECIDED (Benn, 28 Sept 2026): a pre-consent log with no yes is deleted from the account 30
    days after PURGE_FROM (the release) or account creation, whichever is later (the server
    can't see when someone was actually asked). They're offered consent again when they return.
    As built, with the withdrawal backstop and re-upload: the "Unconsented cloud copy" row above.
    Still worth a solicitor's view on whether the 30-day hold itself needs a basis.
27. On-phone processing while phone-only is still processing by Tilo's code (CJEU C-25/17,
    C-210/16; Recital 18), so "phone-only" lowers risk but may not take it outside GDPR. Record
    this in the DPIA; it's also why withdrawal still clears weigh-ins, check-ins and body details.
28. Done 2026-09-28: `ai-read-label` is deployed with a server-side consent check. `ai_usage_take`
    refuses (the function answers 403 `consent`) unless the caller's latest `label-photo` consent is a
    yes; the app sends a new yes just before a read. Health consent is checked in the app only
    (`consentLetsSync`): a label read sends a pack photo and uses the caller's own allowance, nothing
    about their health (security-data, 2026-09-28). When the `ai` switch ships, decide whether it also
    governs label reading. When an AI feature ships and the AI features row comes back (item 31),
    bump `CONSENT_VERSIONS.ai`. Label scanning itself stays off in the app until item 24 is done.
29. Item 10 is done: the deployed reminder function returns counts only. Its source is now in the
    repo (`supabase/functions/send-supplement-reminders`). Item 20: 6 accounts have cloud data, 0
    consent records (checked 2026-09-28).

30. Open from the 30-day deletion (compliance, 2026-09-28):
    (a) DECIDED (Benn, 2026-09-28): no notice emails for now. Accepted risk: someone who doesn't
        open the app before 28 Oct, and no longer has the phone that holds their log, loses it.
        Revisited 2026-10-01 (Benn): the date stays 28 Oct; 2 of the 6 accounts with cloud data
        had no health yes on that day. If emails are sent later: each account with cloud data and no
        consent (6 on 2026-09-28), before the first purge, one by one from Google Workspace, no health details: "We've changed how Tilo
        handles health data: we now ask before keeping it in your account. Open Tilo and choose
        whether it's OK. If you haven't agreed by 28 October 2026, we'll delete the copy in your
        account. What's on your phone stays there. To have your account deleted instead, reply to
        this email." If they go out after release day, move PURGE_FROM (and
        `UNCONSENTED_DELETION`) to the email date.
    (b) Find Supabase's backup retention window for this plan and record it.
    (c) Dormant accounts: after a purge the account and email stay with no end date. DECIDED
        (Benn, 2026-10-01): 12 months of inactivity, then deletion with notice. Not built: needs
        the way notices are sent (an email service is a new processor, item 2), a scheduled job,
        privacy text and a register row.
    (d) The DPIA should record the purge and the accepted 30-day gap.

31. Benn approved (2026-09-28, in the build session) two changes shipped with the consent release:
    the AI features row in Profile is hidden until an AI feature ships (`AI_FEATURES_LIVE`), and
    "Start fresh" on the sign-in owner choice needs a second tap, with "Export a copy" beside it.
    Also approved: the wording for Not now, the 28 October deletion date and the withdrawal prompt.

Added 2026-09-28 (onboarding wizard review, before `ONBOARDING_ENABLED` goes on):

32. Mostly done (re-checked 2026-09-28): Health check answers as built in the "Onboarding
    wizard" row above (the lately baseline has no row there: it changes through Redo setup).
    `NOTES.pregnancy` and `NOTES.medical` are now true. Privacy policy updated to name the screen
    and the exception. Done 2026-09-28 (Benn's wording): the copy now says "You can redo setup any time from
    Profile." and "You can update this by redoing setup.", the answers screen's lead is "Answers
    from your health check, and what each one changes.", and Profile › Redo setup (behind the
    flag) changes the lately baseline, motivations and daily movement. Privacy policy updated.
33. Done (re-checked 2026-09-28): the 12-week re-ask as in the "Onboarding wizard" row
    (`TodayScreen.tsx`, only for a yes); "Still pregnant" or "Breastfeeding now" re-dates
    `askedAt`, "No longer" clears the flag and re-runs the plan. `snoozedAt` syncs with the profile
    and goes with the pregnancy object on withdrawal (`PROFILE_HEALTH`). The privacy policy
    describes the re-ask and the date. Tests in `scripts/test-wizard.ts`.
34. Re-opened 2026-10-01 for Onboarding 9 ("Food: less emphasis to start, never hidden"). Code
    checked 2026-10-01 on `claude/onboarding-release` at 6430472 (behind `ONBOARDING_ENABLED`, off).
    `COPY.ready.note` still matches `outcomes.readiness` plus `profile.pregnancy`.
    - Stored values (as built): `outcomes.wellbeing` is 'flagged' (Yes, name kept) | 'sometimes' |
      'clear' | 'undisclosed' (`core/types.ts:283`, `wellbeingOutcome`). New `profile.foodOptIn`
      (`core/types.ts:292`): `today?: 'today' | 'food'` (Sometimes, day-14 ask, no date of its own),
      `range?: 'shown' | 'not-now'` with `rangeAt` (Yes, week-4 ask; a local date, for the 12-week
      rest after "Not now" or a Profile "Turn off"). There is no separate "asked" flag: closing the
      sheet saves the second answer (`FoodAskSheet.tsx`). Its merge stamp is `answeredAt.foodOptIn`
      (an ISO time, set on every answer: `answerFoodOptInIn`, `foodMode.ts:137`; in `MERGED_FIELDS`,
      `profileMerge.ts:14`), covered by the policy's "when each answer was last changed". These are
      **health data by inference** (Art. 9; only Yes or Sometimes are asked), under the same 6(1)(b)
      + 9(2)(a) basis and purpose. Privacy policy reworded 2026-10-01 to match (no "when" for the
      day-14 answer; closing counts as the second answer).
    - Routing as built (`routeSafety`, `onboarding.ts:334` to `339`; `foodView`, `foodMode.ts:68`):
      Yes: `gentle` on, no calorie or protein target, no deficit ever, Today and Food in words, a
      maintenance range on Food only after "Show a range" (never on Today). Sometimes: `gentle` NOT
      turned on, a ±15% maintenance range on Food from day one, no deficit whatever the goal, protein
      as a range, Today in words until the person says "Show it" at day 14. Both: the weight tile on
      Today shows "Logged"/"Add", not the number (`TodayScreen.tsx:321`); the same signposts; the
      training engine treats both as gentle (no automatic volume increase, trends in words:
      `engine/generate.ts:962` to `970`). Privacy and DPIA now say Gentle mode is for Yes only.
    - Requirements (a) to (f), checked 2026-10-01: (a) met: `foodOptIn` is in `HEALTH_FIELDS` and
      `PROFILE_HEALTH` (`consent.ts:305`, `320`), not in `KEPT_ON_WITHDRAWAL` (`:322`), so its stamp
      and `outcomes.wellbeing`'s are re-stamped on clear; the server copy goes with the `settings`
      row (`clear_log_after_withdrawal()` deletes the row). (b) met: `withoutHealth()` drops it
      (`consent.ts:326`); `answerFoodOptIn` saves only with `canSaveHealthAnswers` (`store.ts:1581`).
      (c) met: `foodAskDue(..., healthYes)` returns null without it (`foodMode.ts:123`; Today passes
      `canSaveHealthAnswers`). (d) met: Health check answers shows Yes and Sometimes as separate
      values with Change, and a "Turn off" row for each range yes (`healthAnswerRows.ts:45`, `:69`).
      (e) met: `scripts/test-wizard.ts:312` to `327` (withdrawal, stamps, `withoutHealth`, export,
      asks only with a yes) and `scripts/test-onboarding.ts` "onboarding 9". (f) met: export carries
      `foodOptIn` (test above).
    - Still open on the build (before the flag goes on):
      - Should fix (policy and safety): a Yes who is also pregnant or breastfeeding and says "Show a
        range" sees calorie numbers on Food: the Yes branch of `FoodScreen.tsx:77` to `85` ignores
        `quietNumbers` and `rangeAskDue` doesn't check pregnancy. The policy, the pregnancy note and
        `HEALTH_ANSWERS.does.pregnancy` all say "no calorie number". Fix in code (don't ask, or keep
        it in words, while `pregnancy.flagged`), not in the texts.
      - Should fix (copy untrue, Art. 5(1)(a), 13): weight is only off Today. Tapping the Today tile
        opens `WeightSheet` with a 30-entry trend, "kg vs last week" and a list of weights
        (`WeightSheet.tsx:35`, `50` to `76`), and Profile › Body and goal shows "NN kg"
        (`ProfileScreen.tsx:190`). So "Tilo hides your weight" (`COPY.wellbeing.why`), "no weight on
        screen" (`NOTES.wellbeing.lead`), "no weight" (`FOOD9`/`ob9-1` `yesS`, `sometimesS`,
        `HEALTH_ANSWERS.does.wellbeing`) and "weight is hidden" (`does.wellbeingSometimes`) are
        untrue as built. Either hide weight in those places for Yes and Sometimes (with
        `mental-performance`) or reword to "your weight is off Today"; Benn approves the wording.
      - Note: "protein is shown in words" holds for the day's totals only; food rows and sheets still
        show grams of protein in Gentle mode. "No calorie number" for Yes holds only while Gentle mode
        stays on: Profile › Display lets a Yes turn it off (`ProfileScreen.tsx:305`), and then food
        rows show kcal (there's still no target). Consider "no calorie target" in the copy.
    - "Why we ask" link (judgement 2026-10-01, not legal advice): moving the "what we keep" lines
      one tap behind a "Why we ask" link is acceptable as a layered, just-in-time notice (UK GDPR
      Art. 12(1) and 13; ICO guidance on the right to be informed, layered and just-in-time
      approaches; EDPB transparency guidelines WP260 rev.01 on layering), because the consent
      itself was already given on `ConsentScreen` with the full policy, and each question stays
      optional. Conditions: the link is on the same screen as the question, visible without
      scrolling or a gesture, labelled plainly ("Why we ask" is fine), styled as a link or button
      with an accessible name; it opens the full lines (what we keep, what it changes, that it is
      optional, where to change or clear it) in one tap, without leaving the flow or needing a
      connection; the screen itself still says the question is optional (a skip is visible); the
      wellbeing result note (`NOTES.wellbeing.note`) stays on screen, not behind a link; and the
      same pattern does not move the consent wording or the age line. If testers miss the link,
      put the one-line "what we keep" back on screen.
      Checked 2026-10-01 (`Wizard.tsx:148` to `176`): a `<button>` named "Why we ask" in the lead
      line under the title, Skip in the top bar, a local sheet (no network); `Note` keeps
      `NOTES.wellbeing.note` on screen (`Wizard.tsx:619`); the age line stays on screen (`line`).
      One gap: the wellbeing sheet says what we keep and what it changes but not where to change it
      (only the Yes/Sometimes note screen says "change this in Profile"); a No or Rather not say
      never sees it. Should fix: add "You can change it in Profile any time." to
      `COPY.wellbeing.why` (Benn's wording). Whether the link is visible without scrolling on a
      small phone was not tested here.
35. Done (re-checked 2026-09-28): `withdraw()` and `applyHealthWithdrawal()` (a withdrawal
    pulled from another device) both call `clearDraft()`. Privacy and cookie texts say so.
36. Done (re-checked 2026-09-28): the comments in `supabase/functions/_shared/account.ts` and
    `delete-account/index.ts` record the security-data SAFE review and the v2 deploy (28 Sept).
37. Done, with residual risks (re-checked 2026-09-28): the stop path is as built in the
    "Under-age stop" row above; `runSync` checks the pending record before the consent gate.
    Texts updated (privacy "Age", cookie `tali.pendingDelete`).
    Residual, should fix: (a) if the person never signs in again, the account (email, consent
    records, anything synced) stays on the server with nothing there knowing it's under-age:
    consider having `delete-account` record a refused under-age request so a job or Benn can
    delete it (Art. 5(1)(c), (e)); (b) with no uid, the draft is kept too, though `NOTES.under16`
    says "We haven't kept any of your answers" (near-unreachable: the wizard runs after sign-in);
    (c) "remove this device's log" or clearing site data drops the pending record. The client
    stop path (sign-out and wipe) has no recorded `security-data` review.
    Update 2026-09-28: `tali.pendingDelete` now survives the in-app wipes (Delete account, and
    sign out and remove this device's log) so an under-age deletion can finish; it goes once that
    under-age deletion finishes (`clearPendingDeletion` when `underAgeNext` is done) or when
    browser data is cleared; the cookie policy says only that. Fixed on main a9fc1bd (checked
    2026-09-28): the record is also cleared when an ordinary Delete account removes that account,
    when the function answers already:true, when a token refresh answers user_not_found (the
    account is gone), and after 30 days (`PENDING_MAX_DAYS`, removed the next time it's read). Any other refresh failure keeps it,
    signs the device out, and the next sign-in finishes the deletion. The cookie policy says so.
38. Note, re-checked 2026-09-28: still no `CONSENT_VERSIONS.health` bump. The Profile controls,
    the re-ask and `snoozedAt` serve the same purpose, add no new category and no recipient, and
    the consent wording is unchanged. The solicitor question (item 6) stands. Publish the texts
    to Webflow with the release that turns the wizard on, not before.

39. Done (2026-09-28): Supabase leaked password protection is on (HaveIBeenPwned check on new
    passwords). The organisation moved to the Pro plan for it; Supabase stays the same processor,
    so no policy change. The security advisor no longer flags it. Open, low: `pg_net` sits in the
    public schema (advisor 0014); move it when convenient.

40. Noted (2026-10-07): the website home page has an HTML embed that plays a muted looping MP4 of
    the app (hosted on Webflow's asset CDN, `cdn.prod.website-files.com`) under a phone frame. Its
    inline script only plays or pauses the video when it scrolls into view and skips playback
    under `prefers-reduced-motion`. No cookies, storage, third-party requests or data collection,
    so no policy change: `src/core/legal/website.ts` and `privacy.ts` already cover Webflow
    delivery and request data. The footer says the app screens show a sample account; any future
    image with a falling weight trend needs that caption directly under it (CAP 13).
41. Done in code (2026-10-09; security-data, confirmed by Benn): supplement reminders showed the
    supplement name on the lock screen, which can reveal medication. `send-supplement-reminders`
    now sends one generic notification per subscription when any supplement is due (title and
    body "Time for your supplements", tag `tali-supp`, so they don't stack); the payload never
    carries a name. `public/sw.js` also forces that text for any supplement push, so an older
    deployed function can't show a name once the app updates. Logs and the response stay
    counts-only; auth, the `health_consent_current` gate and the schedule are unchanged. Privacy
    policy (Who else, push service) updated. Supersedes the payload in item 19. Open: deploy the
    edge function (Supabase) and republish the privacy page to Webflow (`npm run legal:html`).
    An opt-in to show names ships later with the wellbeing work.

42. Open (2026-10-09, wellbeing WP16/WP17): the Mind reminders' server side is written, and
    only partly applied: from `docs/migrations/2026-10-09-notify-sent.sql`, the `notify_sent`
    table with RLS, its grants, the `require_health_consent` trigger and `notify_claim()` went
    live on 2026-10-10 (Benn's go-ahead); `clear_log_after_withdrawal()` and
    `purge_unconsented_logs()` re-created with notify_sent were run by Benn in the SQL editor the
    same day (`docs/migrations/2026-10-10-notify-sent-remaining.sql`; verified: both clear
    notify_sent, grants unchanged, no new advisor warnings). Deployed 2026-10-10 with Mind turned
    on, after ship-critic: `send-supplement-reminders` v8 (the generalised code, now `index.ts` with
    `_shared/reminders.ts`, verify_jwt off as in `supabase/config.toml`; the next cron runs returned
    200) and `delete-account` v4 (`USER_TABLES` includes `notify_sent`). Checked first: no live
    profile had `lockNames` on. Supplement reminders stay generic (item 41) unless the person
    turns on the names setting (B11b, approved 2026-10-10, built behind the flag: item 45). Privacy and cookie policy text for the Mind reminders is in
    the Mind version only (published when WELLBEING_ENABLED goes on). Judgement calls to confirm
    (build plan C16): the 1-a-day cap, halving, the check-in at 90 minutes after the usual wake
    time, the plan check-in sharing that morning slot (it goes first), defaults of 07:00 and 22:30
    when the times aren't set, and each phone keeping its own back-off log.
    Deploy before or with the flag: the Mind policy text says these reminders run, that
    supplement reminders follow the saved time zone, and that the reminder service's record
    (`notify_sent`) is deleted when health consent is withdrawn, which is only true once the
    remaining migration has run (Art. 5(1)(a), 13). Nothing writes to `notify_sent` until the
    function is deployed, so running the migration first keeps that sentence true.

43. Owed now (2026-10-09, compliance close-out): the live Webflow privacy page
    (www.tilo.fit/legals/privacy) is several versions behind `main`. It lacks the "Weekly review"
    bullet, the review reminder in "Reminders" and its push text, the lighter-session and
    pattern-line sentences and the current withdrawal paragraph, and it still says "A reminder
    carries only the supplement name", which is no longer true (item 41). The live app already
    does this processing (UK GDPR Art. 13(1)(c), Art. 12(1)).
    Update 2026-10-10 (ship-critic): `main` described the first-run setup questions as live, but
    `ONBOARDING_ENABLED` is false and every entry point to the wizard, Redo setup, Health check
    answers, the "Finish your setup" card and the wizard's under-18 deletion is closed, so
    publishing `main` as it stood would have been inaccurate (Art. 5(1)(a)). The published text is
    now gated on the flag: `privacyPolicy`, `termsOfUse` and `cookiePolicy` take
    `{ onboarding }`, `npm run legal:html` publishes with `onboarding: ONBOARDING_ENABLED`
    (`src/data/onboardingFlag.ts`), and `check:legal` checks both versions and fails if the gate
    changes nothing. With it off: privacy drops the setup-questions bullet, the setup draft, the
    onboarding-only Profile fields (the setup sex answer, body fat, daily movement, pace, "worth
    it", training preferences), plan reasons, the setup safety settings, the setup answers in the
    withdrawal paragraph, the Health data route in "correct it" and setup in "Age" (the
    Profile, backup, saved-data stop and its Close and delete stay; deletion there needs a
    connection); terms drop the setup paragraph; cookies drop `tali.onboarding`,
    `tali.setupCardHidden` and `tali.pendingDelete` (only the wizard writes them). Off, terms and
    cookies equal the live pages (checked 2026-10-10), so they keep 2026-09-28 and needn't be
    republished; privacy keeps 2026-10-09. With it on, the text is `main`'s as of 2026-10-09
    (`npm test` compares it with `scripts/fixtures-legal-onboarding.json`); item 38's "publish with
    the release that turns the wizard on" now applies to that version only. Fix: from `main`
    run `npm run legal:html` (it publishes with both flags as built, both off today), push the
    privacy page to the Webflow "Legals" item as a draft with `last-updated`, run `ship-critic`,
    then Benn publishes.
    Update 2026-10-10 (both gates merged): the three texts take one options object,
    `{ onboarding, mind }`, and each flag gates only its own passages: `onboarding`
    (`ONBOARDING_ENABLED`) the setup passages above, `mind` (`WELLBEING_ENABLED`) the Mind ones
    (item 42 and the Wellbeing Phase 1 row). Where a passage names both, as the Mind withdrawal
    paragraph does, its setup answers, body fat and setup sex answer, training preferences and
    plan reasons follow `onboarding` and its Mind items follow `mind`. `npm run legal:html`
    passes `{ onboarding: ONBOARDING_ENABLED, mind: WELLBEING_ENABLED }`; `check:legal` checks
    placeholders in all four combinations and fails if either flag changes nothing in a document
    it gates; `npm test` checks onboarding on with Mind off against main (both fixtures),
    onboarding off for leaks with Mind off and on, and that onboarding off with Mind on keeps
    the Mind passages. Dates follow `mind` only: privacy 2026-10-10 with Mind on, else
    2026-10-09; terms 2026-10-10 and cookies 2026-10-09 with Mind on, else 2026-09-28.

44. Open (2026-10-09, wellbeing, for Benn with mental-performance): the nation for the low-mood
    signpost. Today a person in Northern Ireland would be told to call NHS 111, which doesn't run
    there (Art. 5(1)(a) accuracy and fairness), so it can't ship like that with `MIND_REVIEWED`
    on. Compliance's preference (no new data): show the nation-neutral line to everyone until a
    nation is known ("Things seem to have been hard for a while. Talking to your GP can help, and
    Samaritans are there any time on 116 123."), with the NHS 111 route one tap away in the
    Support sheet's nation picker; mental-performance to confirm the wording. If Benn wants a
    stored nation instead, it is lawful under 6(1)(b) (not special category, kept on withdrawal)
    on these conditions: chosen in Profile only, never saved from the Support sheet or the banner
    (that would record that the person opened Support and make B6.8 false); never inferred from
    `tz`; added to the privacy "Profile" bullet ("the UK nation you live in, if you choose one,
    so Tilo shows the right helplines"); a register row; and a design board for Benn.
    Compliance 2026-10-10 (Mind on, `MIND_REVIEWED` off): the published Mind texts still describe
    things only the reviewed build does: privacy names the Mind skills used, the wind-down routine,
    the Unload notes, the low-mood signpost (Automatic calculations) and its device marker, and the
    cookie policy's `leanplan.v1` line names the notes and the marker. With the sub-flag off none of
    these can be written (the routine is set only on the Wind down screen, skills are logged only by
    the skill screens, the signpost needs `MIND_REVIEWED` in `selectAskCtx`). Accepted for now: it
    over-describes, never under-describes, the wording is conditional ("the Mind skills you use",
    "may show you"), and it means the policy is already true on the day the clinician review turns
    the sub-flag on (Art. 13 at the time of collection). Revisit before public launch: if
    `MIND_REVIEWED` is still off then, gate those passages on it as `mind` and `onboarding` are.
    The terms' Mind paragraph was reworded the same day so it holds either way: it no longer lists
    Reset, Unload and Wind down or promises the low-mood signpost, and points to "Need support
    now?", which the Mind page shows whatever the sub-flag says (terms date 2026-10-10).
    Update 2026-10-10 (Benn: `MIND_REVIEWED` on by default, the skills and the low-mood signpost on
    for testing while the app isn't public; the clinician review is now a gate before public
    launch): implemented compliance's preference, no new data. The low-mood banner shows the
    nation-neutral line to everyone (unchanged). The Mind Support sheet no longer starts on England:
    it opens on "Showing services for the whole UK" with Samaritans, Shout, "Your GP" in NHS 111's
    place, Beat (0808 801 0677, the number nhs.uk gives as "the Beat helpline", page reviewed 23 Jan
    2024) and 999, and nothing that names 111; "Change" picks a nation (sheet state only, never
    stored): England and Wales NHS 111 and option 2, Scotland NHS 24 (111), Northern Ireland "Your
    GP" with "Out of hours, call the GP out-of-hours service for your area." (nidirect "GP out of
    hours service" and "Mental health emergency", checked 10 Oct 2026: no NHS 111 in Northern
    Ireland, local out-of-hours numbers per area, so no number is shown). The over-description
    noted above is resolved: with the sub-flag on, the privacy and cookie passages describe the
    build. Still open: mental-performance to confirm the wording, the clinician review before
    public launch, and Profile's own Support sheet (board ob9-7, live on main), which still opens
    on England and names NHS 111 until a nation is picked.
    Compliance review 2026-10-10 (skills on): the Mind sheet's lists are accurate (checked against
    nidirect "Mental health emergency" and NHS inform "Mental health services at NHS 24", 10 Oct
    2026) but incomplete in two nations, a decision for Benn with mental-performance and a design
    change, so not made here. Northern Ireland: nidirect's crisis page leads with Lifeline (0808
    808 8000, 24 hours, free), Northern Ireland's equivalent of NHS 111 option 2; recommended as a
    row in the Mind sheet and in Profile's when Northern Ireland is picked, before testing widens.
    Scotland: NHS 24 has a mental health option on 111 (the Mental Health Hub), but
    `nhs111-mental-health` covers England and Wales only, so Scotland shows no mental health line;
    recommended the same way. Profile's sheet opening on England is labelled ("Showing services for
    England") with Change beside it, so it isn't inaccurate; recommended to open on the whole UK like
    the Mind sheet before public launch, for one rule in both places. Texts: the terms' Mind
    paragraph names the skills (Reset, Wind down, Unload) and "sometimes after a run of low moods"
    again, so the not-therapy and not-a-crisis-service lines cover what is now live; the privacy
    policy's Unload sentence adds the optional "one thing that went OK" the notes hold. DPIA note
    8.9 rewritten for skills on, for Benn to initial (the clinician gate moved; R15 medium only
    while testing is closed).
    Update (mental-performance and Benn, 2026-10-10): Lifeline joins Northern Ireland; the whole-UK
    view says choosing a nation adds local NHS services; the GP row lost its untappable 'Contact';
    Profile's sheet opens on the whole UK too, Beat first. Lifeline is 0808 808 8000, free, 24 hours
    (nidirect "Mental health emergency - if you're in crisis or despair", checked 10 Oct 2026; no web
    link, its site didn't answer our check). Northern Ireland's GP row now reads "Evenings and
    weekends, call your area's GP out-of-hours service." Scotland gains NHS 24's mental health line
    ("NHS 24 (111), mental health option": 111, the Mental Health Hub, free, 24 hours; NHS inform
    "Mental health services at NHS 24", checked 10 Oct 2026, which names the option, not a number).
    No new data: the nation is still sheet state only, never stored.

45. Open (2026-10-10, wellbeing, boards B12 and B11b approved by Benn on 10 Oct 2026; built
    behind WELLBEING_ENABLED, not shipped). Two new Mind settings on `profile.mind`, both synced
    in the `settings` row and merged field by field (`mind.routine`, `mind.lockNames`):
    - `routine`, Wind down's "Your routine": keys from the fixed list in `core/data/skills.ts`
      (`WIND_DOWN_ITEMS`), never free text, validated by shape (`validRoutine`). Health data by
      inference (it reveals sleep behaviour), so it is treated like `windDownAt`: in
      `HEALTH_FIELDS`, not saved without a current health yes, cleared on withdrawal (here and,
      through the merge stamp, on other phones), stripped by `withoutHealth`, and counted in the
      withdrawal summary (`mindRoutine`). Same basis as the other Mind settings: 6(1)(b) + 9(2)(a).
    - `lockNames`, "Show supplement names in reminders" (Profile, Notifications, under
      Supplement reminders), off unless the person turns it on. Re-adds the setting security-data
      L1 took out (2026-10-09). A preference, kept on withdrawal. The reminder service
      (`send-supplement-reminders/index.ts` with `_shared/reminders.ts` `suppPayload`) reads
      supplement names only when it is `true`: then the payload's title is "Supplement reminder"
      and its body the names due (tag `tali-supp-named`); otherwise the generic "Time for your
      supplements" with no name anywhere in the payload. `public/sw.js` shows a name only for that
      tag; any other supplement push still shows the generic text. The footer under the setting
      says that with it on anyone who can see the screen may read the name, even when it's locked.
    Privacy policy: the Mind version only (Mind settings: the routine; Reminders: the names
    choice; push service: "or names the supplement if you turned on ..."; withdrawal: the routine
    cleared, the names choice kept). With Mind off the text stays main's: nobody can turn names on
    while the flag is off, so "A supplement reminder says "Time for your supplements"" stays true.
    Before it ships: security-data and compliance review, then the same deploy as item 42 (the
    generalised function); nothing applied or deployed with this change.
    Compliance review 2026-10-10: basis and transparency fine (6(1)(b) + 9(2)(a); the consent
    wording already names sleep; no `CONSENT_VERSION` bump). The names sentence in the Reminders
    bullet moved after the Mind reminder limits, so "None of them" no longer reads as covering
    supplement reminders, and now says the names show on a locked screen. DPIA: section 8 says
    push text is fixed, which names-on qualifies; addendum 8.8 (new risk R18) proposed for Benn to
    sign before the flag goes on. Open copy question for Benn: should the toggle's footer also say
    a name can reveal something about your health.
    Security-data fixes 2026-10-10: `suppPayload` names supplements only when `mind.lockNames` is
    `true` and carries its own `answeredAt['mind.lockNames']` stamp, so a profile re-uploaded by a
    pre-B11b app (which drops Mind stamps) falls back to the generic text (L1), and this must merge
    and ship at least one release before WELLBEING_ENABLED goes on or `index.ts` (the generalised function) deploys; and
    turning the setting from on to off syncs the settings straight away instead of after the
    debounce, while still saving locally first and offline (L2).
    2026-10-10 (Benn): Mind and the new navigation turned on for everyone (WELLBEING_ENABLED on);
    the names setting is built but hidden until DPIA 8.8 is signed. A separate flag,
    `SUPP_NAMES_ENABLED` (off; `src/data/wellbeingFlag.ts`), gates the Profile row and its footer
    and the privacy policy's sentences about it (`privacyPolicy`'s `suppNames`, published by
    `npm run legal:html` from the flag). With it off the Mind version of the policy doesn't mention
    the setting and says supplement reminders never name the supplement. The routine (B12) is
    built but only reachable once `MIND_REVIEWED` is on (the Wind down screen sits behind it). Server logic is unchanged: `suppPayload` already needs a stamped `lockNames: true`,
    which nobody can set while the row is hidden, so every supplement reminder stays generic. To
    show it: sign DPIA 8.8, set `SUPP_NAMES_ENABLED` on, and republish the privacy policy.

46. Shared product list (2026-10-10, compliance; branch `shared-products-legal`, built on
    e8ac601). Anonymous by design (Benn, 10 Oct 2026). Checked in code: only reads
    `ai-read-label` signed (HMAC over GTIN-14, parsed values and time, no user id) and saved
    unchanged are shared; typed values and names can't pass `submit-product`'s signature check;
    OFF products never join; no user id, hash or per-user row in the three tables; dates
    first-of-month; the share token isn't stored in the saved food. Consent: its own type
    (`shared-products`), checked on the server with health; withdrawal (Profile › Privacy toggle)
    stops future sharing and drops the outbox (`withdrawConsent` in `store.ts`). Contributions
    can't be withdrawn once shared: Art. 7(3) doesn't reach data that is no longer personal, and
    Art. 11(2) applies to rights requests; the opt-in copy says so. Texts updated (privacy, terms
    licence and fair use, cookies) behind `products`. DPIA §9.
    - Done 2026-10-10: `products.id` is a random UUID (`gen_random_uuid()`), not a sequence, so
      it no longer orders versions and the per-day `product_quota` counts can't be matched to a
      row: "month only" holds. Lookups and reports now go through the `lookup-product` and
      `report-product` Edge Functions (Auth check and an in-memory per-caller limit; the RPCs are
      service-role only), and a name report needs 2 reports to hide a version.
    - Done 2026-10-10: the opt-in sheet (sp-1) links to the terms (a "Terms and conditions"
      link under the unchanged copy), where the licence for shared products is.
    - Note: "we can't remove one you added later" holds for a person's own contribution; a
      version can still be taken down after a report, and the privacy policy says so.
    - Done 2026-10-10: `tali.products` notes (on the device only) which account filled it, and is
      cleared when a different account signs in, with the outbox's owner check.
    - Rule: never join `products` with `custom_foods` (or any user table) by barcode, name or
      figures, in SQL, analytics or support work. That join is the only route to "who probably
      added this". Recorded in DPIA §9.3.
47. Built behind `ONBOARDING_ENABLED` (2026-10-24, compliance with nutrition-accuracy; boards
    Protein split 1 to 3 approved by Benn on 24 Oct 2026): the conditions and medicines question
    is asked for every goal and its outcome splits in two. `medicalOutcome` (core/domain/onboarding.ts)
    takes the ticked items and keeps only the result: kidney disease, alone or with others, and
    every answer from before the split stay `'flagged'` (food at maintenance, protein at the
    everyday amount for adults, 0.75 g/kg, shown as "about"); diabetes or a weight-loss injection
    with no kidney tick is `'no-deficit'` (food at maintenance, protein 1.2 to 1.6 g/kg on a weight
    capped at a BMI of 25, as Tilo's ordinary range). The ticks stay in component state. Because
    only kidney disease always gives `'flagged'`, that value can suggest it: lawful under the same
    Art. 6(1)(b) + 9(2)(a) consent and purpose, and the minimum that still computes the target
    (data minimisation met); the per-question notice ("Why we ask") and the privacy policy now say
    so, and the terms say the setup answers decide how much protein Tilo shows. No consent version
    bump (the tick wording and purpose are unchanged). Earlier `'flagged'` answers are not rewritten
    (that would infer kidney disease where there may be none, Art. 5(1)(d)); the question is asked
    once more on each phone (`medicalReaskDue`; the "asked" marker is device only,
    `deviceOnly.ui.medicalReasked` inside `leanplan.v1`), and closing it leaves the answer as it
    is. On screen nothing names a condition or a medicine next to a protein figure, and KDIGO is
    cited only in code and docs (medical-device line, DPIA 4.8). Marketing must never target or
    claim results for people on prescription weight-loss medicines (ASA/CAP 12, 12.12). Texts
    dated 2026-10-24 in their onboarding-on versions; the published (onboarding-off) texts are
    unchanged.

48. Rename to Tilo (2026-11-05, compliance; branch `rename/tilo`, `docs/plans/rename-tilo.md`).
    Same controller, purposes, data, processors and transfers; only the product name and the
    addresses change (www.tilo.fit, app.tilo.fit). Decided: no `CONSENT_VERSIONS` bump. Consent
    must be informed about who the controller is and what for (Art. 4(11), 7; EDPB Guidelines
    05/2020 on consent, para. 64), and neither changes, so a yes recorded as `2026-09-v1` (or
    `2026-10-v1`) to the Tali wording is a yes to the same thing. A change of company (item 15)
    still needs a bump. Owed before or with the switch:
    (a) Privacy and cookie policies: while app.tali.fit still serves the app (the hand-over), the
        policy must cover it (Art. 13): add a line to the privacy intro and the cookie intro, e.g.
        "Tilo was called Tali until [month year]. Until [date], the app also runs at app.tali.fit,
        and www.tali.fit sends you here." Bump `updated` on every variant of all three texts to the
        publish date and regenerate the fixtures; the device-data retention line should say data
        left at the old address stays in that browser until it is removed there or browser data is
        cleared.
    (b) Hand-over at app.tali.fit (security-data, ship-critic): sync first; offer the existing
        export to anyone with device-only data (declined or paused health consent, unsynced
        entries), and let them import it at app.tilo.fit; never move device-only health data
        through the server, a URL or query string (that would be processing without the
        Art. 9(2)(a) consent they declined); offer "remove this device's log" at the old address
        before it becomes a redirect; remove the old origin's push subscriptions
        (`push_subscriptions`) and reminders (Art. 5(1)(c), (e)). Delete account must keep working
        from both addresses until the end (Art. 17; both origins are allowed in `delete-account`).
    (c) Tell the testers (a service message about their account, not direct marketing: PECR
        reg. 22 doesn't apply; ICO direct marketing guidance) in the app at app.tali.fit and by
        email: the new address, sign in again, switch reminders back on, export device-only data.
    (d) Early-access list: put the new name in the invite itself (the purpose they agreed to). A
        separate "we're now Tilo" email should be factual only, with no promotion, and carry the
        unsubscribe (item 2); anything promotional is marketing under PECR reg. 22 and goes beyond
        "we use your email for nothing else".
    (e) Republish all three Legals items (`npm run legal:html`) on the Webflow site under
        www.tilo.fit as drafts, ship-critic, then Benn publishes; keep 301s from
        www.tali.fit/legals/* so links in cached apps still reach the policies.
    (f) ICO fee (item 1): register Gravita Creative Ltd with Tilo as a trading name.
    (g) Turnstile and Webflow form: allow www.tilo.fit; the cookie list (`_cfuvid`) is unchanged.
        Supabase Auth emails and the Google OAuth consent screen (item 5) carry the new name and
        links.
    (h) Not compliance, but before the name goes public: a trade mark clearance search and filing
        for Tilo (not legal advice; a trade mark attorney should confirm).

49. Open (2026-11-04, Cycle v1 design, not built; boards approved by Sara on 4 Nov 2026,
    reviewed by compliance and mental-performance): the setup question no longer asks about
    contraception ("My periods often stop or skip, for example with some contraception" does
    the job). The answer is still Art. 9 health data and may hint at contraception ("sex life",
    Art. 9(1)), so the cycle consent now names "your answer about your periods", it stays
    device-only, and the DPIA addendum keeps its contraception line. The check-in row comes back
    7 days before a regular user's usual start: an on-device estimate that is never shown, never
    used for notifications or fertility features, and the offer screen says so honestly ("won't
    show you a date for your next period"); the intended-purpose statement must mention it. Alpha
    runs without a clinician (Benn; Sara, 4 Nov): the §5.1 thresholds in
    `docs/plans/cycle.md` are provisional, lean towards signposting, and need clinician sign-off
    before beta. Before alpha testers use Cycle: the separate cycle consent and `consents`
    migration, deletion on withdrawal, a privacy-policy Cycle section and the DPIA addendum.
    16 Nov 2026 update (compliance; branch `native/n14-cycle`, plan `docs/plans/cycle.md` §3, §6,
    regulatory check `docs/plans/cycle-checks.md`). Built behind `CYCLE_ENABLED`, off; on only in
    Benn's and Sara's `VITE_CYCLE=1` builds. Written in this change: the privacy policy's Cycle
    section, the sex-answer purpose ("also decides whether Cycle is offered"; Art. 5(1)(b), 6(4), 13)
    and the retention, purpose and withdrawal lines, all gated on `cycle` (the published text, date
    included, is unchanged while the flag is off; the Cycle version is dated 2026-11-16: set it to the
    publish date when the flag goes on); the two rows above; DPIA §10. Open gates:
    (a) Benn and Sara alpha: Benn applies `docs/migrations/2026-11-16-cycle-consent.sql` after
        `security-data`; "Delete all cycle data" and turning Cycle off working offline; the
        cycle.md §6 leakage tests; onboarding switched on through its own `ship-critic` (the gate
        reads `sexAnswer`). The two of them are informed users, so the policy text may wait.
    (b) The Cycle consent wording (not yet written): explicit and specific; names "can reveal things
        about your sexual and reproductive health"; device-only; the unencrypted export; unticked;
        withdrawal as easy as giving it. Bump `CONSENT_VERSIONS.cycle` for any material change.
    (c) Before any tester beyond Benn and Sara: publish the gated policy text (`npm run legal:html`,
        Webflow drafts, `ship-critic`, Benn's go-ahead); the intended-purpose statement in the terms
        and in Cycle settings; DPIA §10 signed, with §7.3 re-confirmed; DPIA D1 and a clinician's
        sign-off of `CYCLE_THRESHOLDS` (testers told they are provisional until then); the
        Equality Act settings route (cycle-checks.md item 2) decided by Benn or Sara; the ICO fee
        (item 1); processor DPAs (D4).
    22 Nov: Sara decided (c)'s settings route (anyone 18+ with a health yes may switch Cycle on
        from its settings, unadvertised; the offer stays women-only; policy text updated) and (d)
        (the example is dropped: the option is "My periods often stop or skip").
    (d) Done (22 Nov build): the option reads "My periods often stop or skip". Never add free
        text to the Cycle log.
    (e) Open, should fix: the cookie policy's `leanplan.v1` line doesn't mention Cycle; add a `cycle`-gated
        clause ("and, if you turn Cycle on, your Cycle log") when the cookie policy is next touched.
    (f) If a synced "offer hidden" flag is ever added (cycle.md §3), it must carry no reason, and the
        policy and this register change first. Optional sync of the log (cycle.md §8) is a new
        table, grants, RLS, `require_health_consent`, a server cycle check, lines in
        `clear_log_after_withdrawal()` and `purge_unconsented_logs()`, `USER_TABLES`, and a DPIA update.
    (g) Note: an MHRA borderline enquiry before public launch would settle whether the no-period
        deficit hold and the prompts stay general wellness (unknown; cycle-checks.md item 1).
    22 Nov review of the built native screens (compliance; `git diff 108bace 40bfdf9`, boards
        approved by Benn 22 Nov): the B1 wording meets (b) (explicit, specific, unticked, names
        sexual and reproductive health, withdrawal path, policy link); the cycle yes is now
        recorded at B3's "Turn on Your cycle", so leaving setup part way leaves no yes. The three
        wellness conditions hold (G5's deficit line pauses Tilo's own suggestion, sets no target,
        leaves control with the person; no condition names; no forecast surfaced or exported).
        Gated policy text updated the same day: "Export my cycle log" (share sheet, unencrypted);
        `gapAnswered` and the `paused` flag; the device-only, reason-free hidden-offer flag
        (`ui.cycleHidden`, treated as possibly special category, DPIA §10.3); the two-week hold on
        "eat less" after a logged bleed; and the intended-purpose line on start dates timing the
        check-in question. Still open for (c): the intended-purpose statement in the terms and in
        the Cycle screens. `NHS.pain` should move to https://www.nhs.uk/symptoms/period-pain/ (the
        old URL redirects there). Beat's number and hours matched its site on 22 Nov. Whether the
        cycle-consent migration is applied is unknown to compliance; until it is, a cycle
        withdrawal doesn't reach other phones, which the policy says it does.

50. Food data pack (2026-11-30, compliance; `docs/plans/food-data-pack.md`, phase 0, approved by
    Benn the same day). The iPhone app fetches a signed pack of Tilo's built-in food data from
    GitHub Pages at `app.tilo.fit/packs/`, about once a day, before sign-in and whatever the health
    answer. Verdict: no new processor, no consent needed, a disclosure line only.
    (a) Personal data: the pack is the same file for everyone and the request carries no auth
        header, cookie, query string or user or device ID, so GitHub sees only what any request
        carries (IP address, user agent with app and OS version, time): row 55, purpose widened to
        "deliver the site and food updates to the app", basis 6(1)(f). It reveals nothing about what
        the person eats, so it isn't health data and needs no Art. 9(2)(a) consent. No `ETag` is kept or
        sent back (item (f)), so nothing the server hands out is echoed. Conditions that keep it this way (a change to any of them comes back here): no
        per-user, per-chain or per-diet pack choice or query parameter (that would reveal diet and
        so health data by inference); no fetch triggered by what the person opens or logs; no
        analytics or error reporting on the fetch; the host stays our own domain on Pages.
    (b) Texts: privacy policy, "Who else handles your data", GitHub Pages line (says the iPhone app
        downloads food updates from our site about once a day, signed in or not, with only what any
        web request carries); cookie policy, a `food-pack` line for the files kept on the phone (PECR
        reg. 6 covers any storage on the device, not only cookies; this is strictly necessary for
        the food search the person uses, reg. 6(4)(b), so no consent). Both are gated on `native`,
        like every iPhone-app line, so the published texts don't change now; they go live when
        `native` is turned on, which must happen before any build reaches anyone outside Gravita's
        core team. If `native` goes on before the phase 3 fetch ships, the line runs ahead of the
        code: harmless (it only names GitHub, already disclosed), but say so in that change.
        `updated` is bumped when `native` goes on. No `CONSENT_VERSIONS` bump: nothing consented to
        changes. The first fetch may happen before the person has opened the policy; the App Store
        listing links it, which is the usual layered notice (Art. 13, ICO right to be informed
        guidance). App Store privacy label: data not collected for this request (not linked, not
        kept by us); confirm with the label check before release.
    (c) Note, GitHub's terms: Pages' usage limits say Pages "is not intended for or allowed to be
        used as a free web-hosting service to run your online business ... or providing commercial
        software as a service (SaaS)" (docs.github.com, GitHub Pages limits, checked 2026-11-30).
        This already applies to the web app; serving a free app's static data is low-volume
        (~130 KB, a small manifest GET once a day, soft limit 100 GB a month), but if Tilo becomes paid, or the
        traffic grows, move the packs to Supabase Storage or a CDN under a DPA. Not legal advice.
    (d) Weekly chain check (GitHub Actions): fetches public nutrition pages; no user data, so not
        GDPR processing of Tilo users, and PECR doesn't apply (it protects the user's device, not a
        site we read). What does apply: each site's terms (a clause against automated access binds
        if the terms are accepted; enforceability of browse-wrap terms is uncertain in English
        law) and the database right (Copyright and Rights in Databases Regulations 1997, reg. 16,
        repeated extraction of a substantial part). Facts such as kcal figures aren't protected by
        copyright, but a chain's nutrition table may be a protected database. The same question
        already applies to the chain data Tilo imports by hand; automating it doesn't create it,
        but makes it more visible. Conditions: `nutrition-db` checks each chain's terms and
        robots.txt before automating it and records the result in the fetcher; skip any chain whose
        terms forbid automated access or whose robots.txt disallows the path; never get around a
        block, challenge or rate limit (no browser-spoofing user agent: use an honest one naming
        the Tilo check, which "generic" in the plan should mean); at most once a week per chain;
        fetch only the nutrition figures, never reviews or personal data. Ask the solicitor (item 6)
        about the database right for chain menus as a whole.
    (e) EAS Update is deferred, so Expo isn't a processor. If it's adopted, it needs its own row
        (a per-install `eas-client-id` is a device identifier), DPA, transfer mechanism, policy
        text and label check first (plan §4).
    (f) Residual risk REMOVED (2026-11-30, security-data recommendation): the phone no longer
        keeps or sends an ETag; the manifest is a plain GET with `Cache-Control: no-store`, at most
        once a day (`apps/native/lib/platform/foodPackCore.ts`, tested). Record of the risk as it
        was: the phone stored the manifest's ETag and sent it back in `If-None-Match`
        (`apps/native/lib/platform/foodPackCore.ts`). GitHub Pages' ETags are content-based, the
        same for every phone, so in normal running it identifies no one and (a) holds. After a
        takeover of `app.tilo.fit` (Pages, DNS or CNAME), a hostile host could hand each phone its
        own ETag and recognise it on later checks, following one install across IP addresses (an
        online identifier, Recital 30; the PECR reg. 6 "access to stored information" point
        too). The signature doesn't stop this: the host can serve an old signed manifest with any
        ETag. It was accepted as residual, then closed by dropping the conditional GET before any
        build shipped. Condition now: the phone echoes back nothing the server hands out (no ETag,
        cookie or other stored server value); a change to that comes back here. iOS's own HTTP
        cache is asked not to store the response (`no-store`). A takeover of `app.tilo.fit` is
        still a personal data breach to assess under Art. 33 (item 11). The privacy and cookie
        policy lines don't change: "a note of which update it is" stays true (the phone keeps the
        version and manifest of each stored update), and "no device number" stays true.

Future changes that need the compliance agent first: any AI feature
(`docs/plans/ai-platform-plan.md`), analytics or error tracking, email marketing (PECR
opt-in), paid plans (consumer and subscription law), native app store release (Apple and
Google privacy labels), or any feature that could look like diagnosis or treatment
(MHRA medical device rules).
