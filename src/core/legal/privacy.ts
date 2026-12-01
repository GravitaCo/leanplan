import { LEGAL_URLS, MIN_AGE, UNCONSENTED_DELETION, fact, type LegalDoc } from './index'

const who = () => fact('controller', 'legal name')
const email = () => fact('contactEmail', 'privacy email')

/**
 * Privacy policy for the app (app.tilo.fit) and the website (www.tilo.fit). Must describe
 * what the code and the site actually do: any new data field, recipient, SDK, embed or
 * purpose means this changes in the same commit. Label photo reading (Anthropic) and Tilo's shared
 * product list are gated on `products` (LABEL_SCAN_ENABLED in src/data/labelReader.ts, which also
 * switches SHARED_PRODUCTS_ENABLED): `npm run legal:html` publishes with products = LABEL_SCAN_ENABLED,
 * and check:legal checks both versions. With it off the text is as before (compliance, 2026-10-10).
 * Wellbeing Phase 1 (Mind: sleep band, skills, the one thing, Mind plans and settings, and the
 * device-only Unload notes, low-mood marker, reminder log and sleep disclosure) is on for everyone
 * from 10 Oct 2026 (WELLBEING_ENABLED in src/data/wellbeingFlag.ts). Its sentences are gated on
 * `mind`: `npm run legal:html` publishes with mind = WELLBEING_ENABLED, and check:legal checks both
 * versions. The supplement names setting (B11b) is gated on `suppNames` as well
 * (SUPP_NAMES_ENABLED, hidden until DPIA 8.8 is signed); with it off the text says supplement
 * reminders stay generic. The lighter-session line in Automatic calculations is live and not gated.
 * First-run onboarding (the setup questions, Redo setup, Health check answers and the wizard's
 * under-18 deletion) is built but off (ONBOARDING_ENABLED in src/data/onboardingFlag.ts). Its
 * passages are gated on `onboarding`: `npm run legal:html` publishes with
 * onboarding = ONBOARDING_ENABLED, and check:legal checks every combination. Each flag gates only
 * its own passages. With onboarding on and Mind off, the text is main's as of 2026-10-09 (npm test
 * compares it with scripts/fixtures-legal-onboarding.json).
 * Cycle (docs/plans/cycle.md §6, the period and symptom log: offered to women, open to any adult from settings; device-only in v1) is built
 * but off (CYCLE_ENABLED in src/data/cycleFlag.ts). Its passages, and the line that the sex answer
 * also decides whether Cycle is offered, are gated on `cycle`: `npm run legal:html` publishes with
 * cycle = CYCLE_ENABLED, and check:legal checks it off and on with every other combination. With it
 * off the text, including `updated`, is exactly as before (compliance, 16 Nov 2026).
 */
export function privacyPolicy({ onboarding = false, mind = false, suppNames = false, products = false, native = false, cycle = false }: { onboarding?: boolean; mind?: boolean; suppNames?: boolean; products?: boolean; native?: boolean; cycle?: boolean } = {}): LegalDoc {
  // The iPhone app's reminders through Apple's push service (native-build-plan N12, compliance
  // 13 Nov 2026): `native` stays off until the iPhone app reaches anyone outside Gravita's core team
  // (an external TestFlight group, or the App Store). With it off the text is unchanged. It also
  // carries Sign in with Apple (N2). Turning `native` on changes the text: bump `updated` below in the
  // same change (compliance, 13 Nov 2026).
  // B11b's "Show supplement names in reminders" is built but hidden until DPIA 8.8 is signed
  // (SUPP_NAMES_ENABLED, register item 45): its sentences need Mind on as well.
  const names = mind && suppNames
  return {
    title: 'Privacy policy',
    // the Mind version changed on 10 Oct (the wind-down reminder outside the one-a-day cap; B12's
    // wind-down routine and B11b's supplement names setting); with
    // Mind off the text is main's
    // label photos and the shared product list (`products`) on 10 Oct 2026; Anthropic's transfer
    // safeguard named on 11 Oct 2026
    // with onboarding on: the conditions and medicines question asked for every goal, and its two
    // settings (protein at the everyday amount, or a capped range), 24 Oct 2026
    // Cycle (`cycle`), 16 Nov 2026: only the Cycle version carries the new date, so the published
    // text with Cycle off is unchanged. Set it to the publish date when CYCLE_ENABLED goes on.
    updated: cycle ? '2026-11-16' : '2026-11-05',
    intro:
      `This explains what Tilo collects, why, who else handles it and the rights you have. It covers the Tilo app ` +
      `(app.tilo.fit) and the Tilo website (www.tilo.fit). Tilo is run by ${who()} ("we", "us"). We are the controller ` +
      `of your personal data under the UK GDPR, the Data Protection Act 2018 and, for people in the EU, the EU GDPR. ` +
      `Tilo was called Tali until November 2026, at app.tali.fit and www.tali.fit; nothing about how we handle your data changed with the name.`,
    sections: [
      {
        h: 'Who we are',
        p: [
          `${who()}, a company registered in England and Wales, company number ${fact('companyNumber', 'company number')}. ` +
            `Registered office: ${fact('address', 'address')}. Privacy questions and requests: ${email()}.`,
        ],
      },
      {
        h: 'The short version',
        ul: [
          `Tilo stores your log on your phone so it works offline. Once you agree, it also syncs to a database in Ireland (EU) that's private to your account.`,
          products
            ? `When you scan a barcode, Tilo looks the product up on its own shared product list and on Open Food Facts, a public food database. If you photograph a label, an AI service reads the numbers and Tilo doesn't keep the photo.`
            : `When you scan a barcode, Tilo looks the product up on Open Food Facts, a public food database.`,
          `No ads, no analytics, no tracking cookies, and we never sell your data or share it for marketing.`,
          `You can export everything or delete your account from the app at any time.`,
        ],
      },
      {
        h: 'What we collect in the app',
        p: [`Only what you enter, or what is needed to run your account:`],
        ul: [
          `Account: your email address and a password (stored as a secure hash, which we can't read). If you sign in with Google, we receive your email address, name and profile picture link from Google.` +
            (native ? ` If you sign in with Apple, we receive your email address (or a private relay address, if you choose Hide My Email) and Apple's identifier for you. We don't receive your name.` : ''),
          onboarding
            ? `Profile: display name, sex (and, if you set Tilo up with its questions, your answer of female, male or prefer not to say, used for your energy estimate${cycle ? ' and to decide whether Tilo offers Cycle, below' : ''}), age, height, weight, body fat (if you add it), how much you move on a normal day (a steps band or the kind of work you do), activity level, goal, pace, what would make Tilo worth it for you, diet pattern (such as vegetarian or vegan), and your training preferences: how confident you feel, how much you move at the moment, days and weekdays, session length, where you train, equipment, what you enjoy, cardio preferences, muscle groups to focus on, and any body areas to go easy on, with a note if you add one.`
            : `Profile: display name, sex${cycle ? ' (also used to decide whether Tilo offers Cycle, below)' : ''}, age, height, weight, activity level, goal and diet pattern (such as vegetarian or vegan).`,
          ...(onboarding
            ? [
                `Setup health questions: when you set Tilo up, it asks a few questions so your plan starts safely. Each one is optional. For the health check (heart, dizziness, pregnancy or recent surgery), the question about some conditions and medicines (diabetes treated with insulin or tablets that can cause lows, kidney disease, a weight-loss injection) and how things have been lately (sleep, stress and how much room you have for change), we keep only the result, such as "start gently" or "don't suggest eating less", never which item you picked (apart from pregnancy, below). For the conditions and medicines question, the result is one of two settings: one keeps protein at the everyday amount for adults, the other allows a higher protein range. We never keep which condition or medicine you picked, but because kidney disease is the only answer that always keeps protein at the everyday amount, that setting can say something about your health, so we treat it as health data and protect it like the rest. We do keep your answer about how food and weight feel for you (as "yes", "sometimes", "no" or "rather not say") and whether it turned Gentle mode on. If you answered sometimes, Tilo asks once, about two weeks in, whether you'd like your food range on Today as well as on Food, and we keep what you chose. If you answered yes, Tilo asks at your week-4 look-back whether a calorie range would help, and we keep what you chose and the date, so that after "Not now" it waits 12 weeks before asking again. Closing either question counts as the second answer ("Keep it on Food" or "Not now"). Because these choices are tied to your answer, we treat them as health data too. We also keep whether you're pregnant or breastfeeding (not which) with the date you told us. If you told us you are, Tilo asks every 12 weeks whether that still applies; if you choose "Ask me later" or close the question, we keep that date too and ask again two weeks later. We also keep when each answer was last changed, so answers given on two phones don't overwrite each other. You can see these answers, and change or clear them, in the app (Profile, then Health data, then Health check answers). How things have been lately isn't listed there: you can change it, or skip it to delete it, by redoing setup (Profile, then Health data, then Redo setup), which also lets you change what would make Tilo worth it and your daily movement.`,
              ]
            : []),
          `Your log: food and drink, portions, recipes and custom foods, including foods you scan with their barcode and where the numbers came from; body weight; workouts, including exercises, sets, time, effort and how you felt (sleep, stress, energy and soreness, if you answer); workouts you create and weekly training plans, ` +
            (onboarding ? `with the reasons Tilo gives for their choices (some come from your answers above, such as going easy on your knees or starting gently) and ` : `and `) +
            `any notes you add when a plan ends; supplements and reminder times; mood and hunger check-ins and their notes; ` +
            (mind
              ? `in the Mind part of the app, a rough band for how long you slept and the time you woke, the Mind skills you use (which one and when, never what you wrote), and the one thing you picked for the day and whether you did it (from a fixed list, never your own words); and your if-then plans, including Mind plans (if-then plans for things like sleep or stress).`
              : `and your if-then plans.`),
          `Settings: calorie and macro targets and ranges, weekly workout schedule, display preferences (including Gentle mode), accuracy preferences and hand-portion sizes.`,
          `Weekly review: the day you picked, whether to include your weight (left out unless you say yes), when you last opened it, when your goal or calorie target last changed, and your choice for next week (keep, ease off or change one thing, and which) with its date. If you choose "Make this my new starting point", we keep that weight and date. We also keep which pattern lines Tilo has shown you, such as hunger on short-sleep days, and when, so one isn't repeated too soon. Because they come from your log, we treat your starting point, the pattern lines, your choice for next week and any week your phone marks for the reminder to skip as health data.`,
          ...(mind ? [`Mind settings: which parts of Tilo you use (Mind, Food, Move), how often Tilo asks you things, your usual wake and wind-down times, the steps you picked for your wind-down routine (from a fixed list, never your own words), which reminders you turned on and whether Tilo is sending one of them less often because the last ones weren't opened, and your time zone (from your device, saved when you change these reminder settings while one of them is on, so reminders follow your own clock; it isn't updated when you travel unless you change them again). We also keep when each of these was last changed, so changes made on two phones don't overwrite each other.`] : []),
          ...(products
            ? [
                `Label photos: if you photograph a pack's nutrition table (and, if you like, its front), the photo is sent to read the numbers and the name, then dropped. Tilo never stores it. With it we send the pack's barcode, if you scanned one, to our own server only, so the read can be offered to the shared product list (below); the barcode isn't sent to the AI service. We keep a count of how many photos you've had read each day, to keep to a daily limit.`,
                `Shared product list: Tilo keeps a list of products people have added, so the next person who scans the same barcode finds it. If you say yes to sharing (you're asked the first time you save a new product read from a label photo, and can turn it off in Profile, then Privacy), each new product you save from a label photo, with the name and numbers unchanged, is added with its barcode, the name read from the pack and the figures per 100 g or 100 ml, and the month it was added. Only products Open Food Facts doesn't have are added. Nothing you type in yourself is added, and nothing about you is: no name, email, account or device number, and no exact date. Until it's sent, a product waiting to be added stays on your phone with a note of which account added it, which never leaves your phone.`,
                `Reports: if you report a product on the shared list, we keep the reason you picked against that product. We don't keep who sent it.`,
              ]
            : []),
          `On your device only: the list of ingredients you have at home, used for meal suggestions. It is never uploaded.`,
          ...(mind
            ? [
                `On your device only, in the Mind part of the app: your Unload notes (what's on your mind, any next step you write down, and one thing that went OK if you add it). They are never synced to your account, never sent to an AI service and never shown in a notification. They are included when you export your data, so keep that file somewhere safe. They are deleted when you delete them, withdraw consent for health data, remove this device's log, delete your account or clear your browser data. If someone else signs in to Tilo on this phone, the app doesn't show them your notes. Like the rest of your log on this phone, they are protected by your phone's lock, not by a separate password.`,
                `Also on your device only: the day Tilo last showed you where to find support after a run of low moods, so it doesn't show it again too soon (deleted when you withdraw consent for health data); a record of when reminders arrived and whether you opened them, so Tilo can send one less often if you don't; and whether you left "More about sleep" open in the check-in. These are deleted when you remove this device's log, delete your account or clear your browser data.`,
              ]
            : []),
          ...(onboarding
            ? [
                `On your device only, while you set Tilo up: your answers so far, so you can pick up where you left off. This draft is never uploaded, and is deleted when you finish setup, withdraw consent for health data, remove this device's log or delete your account.`,
              ]
            : []),
          ...(cycle
            ? [
                `On your device only, if you turn Cycle on: your Cycle log (see Cycle, below). It is never synced to your account.`,
              ]
            : []),
          `Reminders: if you turn them on, ` +
            (native
              ? `an address for this device's reminders (in a browser, a push subscription: an address and keys issued by your browser; in the iPhone app, a device token issued by Apple) `
              : `a push subscription (an address and keys issued by your browser) `) +
            `so we can send the reminders you chose: supplement reminders, and a weekly review reminder on the day you picked, at the time you picked in UK time. For the weekly one we use when you last opened your review, so it pauses after three in a row go unopened, and the date of any week your phone marked to skip.` +
            (mind
              ? ` In the Mind part of the app you can also turn on a check-in reminder (in the morning, after you're usually up), a wind-down reminder and a plan check-in reminder, each one separately, and only once you've agreed to Tilo keeping your health data. Tilo sends at most one check-in or plan check-in reminder a day, and the wind-down reminder at most once a day at the time you set. None of them comes after your wind-down time or before you're usually up, and each is sent half as often if the last two weren't opened. They follow your time zone, as do your supplement reminders once it's saved. To keep to these limits, our reminder service keeps the last day it sent you a check-in or plan check-in reminder, and the last day for each type. That record is deleted when you withdraw consent for health data or delete your account.` +
                (names
                  ? ` You can also choose whether supplement reminders name the supplement ("Show supplement names in reminders", off unless you turn it on). With it on, the names appear on your screen, even when it's locked. We keep that choice with your other reminder settings.` +
                    (native ? ` In the iPhone app, supplement reminders don't name the supplement.` : '')
                  : ` Supplement reminders never name the supplement.`)
              : ''),
          `Your consent choices: each time you give or withdraw consent, we record which one, the version of the wording you saw, and when.`,
          `Feedback: if you send feedback from the app, it goes from your own email app to us, with the app version and your browser and device type. Please leave out health details you'd rather keep private.`,
        ],
      },
      {
        h: 'What we collect on the website',
        ul: [
          `Early access: if you join the list, your email address.`,
          `Technical: like any website, the servers that deliver and run the site and app see your IP address, browser and the time of each request, which our providers keep for a short time under their own retention periods, for security and fault-finding.`,
          `Bot protection: when a website page with the sign-up form opens, it loads Cloudflare Turnstile, which checks technical signals from your browser to tell people from bots, whether or not you use the form.`,
        ],
      },
      {
        h: 'Health data',
        p: [
          (onboarding
            ? `Much of what you log in the app (weight, diet, exercise, injuries, sleep, stress, supplements, mood, and your answers to the setup health questions, including pregnancy) can say something`
            : // injuries stay: the consent screen names them, and notes can carry them (compliance, 2026-10-10)
              `Much of what you log in the app (weight, diet, exercise, any injuries you mention, sleep, stress, supplements and mood) can say something`) +
            ` about your health, a special category of personal data, and your diet pattern may also reveal beliefs. ` +
            `So before anything is synced, the app asks for your explicit consent to all of it, when you first sign in, and records the date and the version of the wording you saw. ` +
            (onboarding ? `The setup questions about your health only appear once you've agreed. ` : '') +
            (cycle ? `Cycle has its own consent, asked separately when you turn it on, and needs this one as well. ` : '') +
            `If you used Tilo before we asked, what you logged then was already synced to your account. ` +
            `If you used Tilo before we asked, you can choose "Not now". Everything you log then stays on your phone, and nothing syncs to your account or is backed up there. What was already in your account is kept there, unused, until ${UNCONSENTED_DELETION.long}, and then deleted unless you've agreed. Your phone keeps its copy, and if you agree later it uploads again from your phone. We ask once more after two weeks. Reminders only run once you've agreed.`,
          `You can withdraw that consent at any time in the app (Profile, then Privacy). Withdrawing stops Tilo syncing anything you log and deletes your log, profile, settings and reminders from your account, so your log stays only on your phones. ` +
            (mind
              ? `It also clears, from this phone straight away and from your other phones the next time each one connects: your weigh-ins; your check-ins, with everything in them (including the sleep band, the Mind skills you used and the one thing you picked); ` +
                (onboarding
                  ? `your body details (weight, body fat, height and the sex answer used for your energy estimate); your setup answers (the health check, medical and lately results, pregnancy, how food and weight feel and what you chose when Tilo asked about a food or calorie range, what would make Tilo worth it, daily movement); your training preferences (including any injuries you've noted); the reasons in your plans and workouts that came from them; `
                  : `your body details (weight and height); `) +
                `your steady starting weight, the pattern lines Tilo has shown you and your choice for next week; your usual wake and wind-down times and your wind-down routine; your Mind plans; and your Unload notes and when Tilo last showed you where to find support. ` +
                `Your name, age, goal, ${onboarding ? 'the sex shown in Profile' : 'sex'} and whether Gentle mode is on stay on your phones, as do your other Mind settings (which parts of Tilo you use, how often it asks, your reminder choices${names ? ', including whether supplement reminders show names,' : ''} and your time zone). `
              : onboarding
                ? `It also clears your weigh-ins, check-ins, body details (weight, body fat, height and the sex answer used for your energy estimate), your setup answers (the health check, medical and lately results, pregnancy, how food and weight feel and what you chose when Tilo asked about a food or calorie range, what would make Tilo worth it, daily movement), your training preferences (including any injuries you've noted), and the reasons in your plans and workouts that came from them, and your steady starting weight, the pattern lines Tilo has shown you and your choice for next week, from this phone straight away, and from your other phones the next time each one connects. ` +
                  `Your name, age, goal, the sex shown in Profile and whether Gentle mode is on stay on your phones. `
                : `It also clears your weigh-ins, check-ins, body details (weight and height), your steady starting weight, the pattern lines Tilo has shown you and your choice for next week, from this phone straight away, and from your other phones the next time each one connects. Your name, age, goal, sex and whether Gentle mode is on stay on your phones. `) +
            (cycle ? `Withdrawing also ends your Cycle consent and deletes your Cycle log, from this phone straight away and from your other phones the next time each one connects. ` : '') +
            `Your account and your consent choices stay, so you can agree again later, and your log then uploads from your phone. To remove everything, delete your account (Profile, then Privacy, then Delete account; this needs a connection). Withdrawing does not affect what happened before.`,
        ],
      },
      ...(cycle
        ? [
            {
              h: 'Cycle',
              p: [
                `Cycle is an optional period and symptom log. Tilo offers it in Profile to people aged ${MIN_AGE} and over who chose female as their sex in Tilo and have agreed to Tilo keeping their health data. Anyone aged ${MIN_AGE} and over who has agreed to that can also turn it on in Profile, under Privacy, whatever sex they chose. Seeing the offer collects nothing, and Cycle stays off unless you turn it on. ` +
                  `It lets you record your periods and how you feel, as a personal diary. Tilo uses what you record to offer general wellness choices, such as a lighter session, and general information on when to speak to a GP. ` +
                  `If you said your periods are usually regular, Tilo uses the start dates you've logged, on your phone, only to decide when to bring the period question back into your check-in. It never shows you a predicted date. ` +
                  `It isn't intended to diagnose, prevent, monitor or treat any disease or condition, to predict periods, ovulation or fertile days, or to help you get pregnant or avoid pregnancy. It isn't a medical device.`,
                `What it keeps: your answer to its one setup question (such as regular periods, irregular periods or periods changing with age), and for each day you log, your flow, your pain and any symptoms you pick from a fixed list (such as cramps or a headache), never your own words. ` +
                  `It also keeps which of its notes on when to get help it has shown you and when, any you marked as usual for you, and your earlier setup answers with their dates. ` +
                  `If Tilo asked whether a period came that isn't logged, it keeps the date you answered, so it doesn't ask again for the same gap. If you told Tilo you're pregnant or breastfeeding, it keeps a flag that Cycle's notes are paused (not which, and not why). ` +
                  `If you choose "I don't have periods" when Tilo offers Cycle, your phone keeps only a flag that hides the offer. It keeps no reason and isn't synced, but because of how it's set we protect it like your health data. ` +
                  `This can reveal things about your sexual and reproductive health, so Cycle asks for its own explicit consent when you turn it on, separate from the one for health data.`,
                `Where it's kept: on your phone only. Your Cycle log is never synced to your account, never sent to an AI service or anyone else, and never mentioned in a notification. ` +
                  `Your account holds only the record of your Cycle consent choices (which one, the version of the wording and when), as for your other consents. Because it shows you chose to use a period log, we protect it like your health data. ` +
                  `Like the rest of your log on this phone, your Cycle log is protected by your phone's lock, not by a separate password. If someone else signs in to Tilo on this phone, the app doesn't show them your Cycle log, and it's never moved into another account. ` +
                  `It's included when you export your data. You can also export it on its own from Your cycle ("Export my cycle log"): Tilo makes a file of your Cycle log and opens your phone's share sheet, and you choose where it goes. Neither file is encrypted, so keep it somewhere private. If you lose or reset your phone, your Cycle log goes with it unless you exported it.`,
                `Deleting it: each phone keeps its own Cycle log. You can delete the one on a phone at any time (Profile, then Privacy, then Delete all cycle data), even with no connection. Turning Cycle off records that you withdrew your Cycle consent and deletes your Cycle log, from that phone straight away (after offering you an export) and from your other phones the next time each one connects. ` +
                  `Withdrawing consent for health data, removing this device's log when you sign out, deleting your account or clearing your browser data also deletes it. A plain sign-out keeps it on the phone for when you sign back in.`,
              ],
            },
          ]
        : []),
      {
        h: 'Why we use it, and our legal basis',
        ul: [
          `To provide the app: store and sync your log (only once you've agreed), calculate your targets, ranges and trends, suggest meals and workouts, and send reminders you asked for. Basis: our contract with you, and your explicit consent for health data.`,
          products
            ? `To look up a product when you scan its barcode, and to read a label photo when you ask Tilo to. Basis: our contract with you.`
            : `To look up a product when you scan its barcode. Basis: our contract with you.`,
          ...(products
            ? [
                `To add new products you save from a label photo to the shared product list. Basis: your consent, given separately when Tilo first asks (and, because it comes from what you log, your explicit consent for health data too). Once a product is added, it isn't linked to you.`,
                `To keep the shared product list accurate and free of abuse (reports, hiding and removing products). Basis: our legitimate interest in a list everyone can rely on.`,
              ]
            : []),
          ...(cycle
            ? [
                `To decide whether to offer Cycle, from the sex you chose in Tilo and your age. Basis: our contract with you.`,
                `To run Cycle, if you turn it on: keep your log on your phone, show which day of your period it is, offer lighter options and show notes on when to get help. Basis: our contract with you, and your explicit consent to Cycle, given separately from the one for health data.`,
              ]
            : []),
          `To read and answer feedback you send us. Basis: our legitimate interest in improving Tilo.`,
          `To invite you to try Tilo early access. Basis: your consent, given when you join the list. We use your email for nothing else, and you can ask to be removed at any time by emailing us.`,
          `To keep accounts, the app and the site secure and working (sign-in, stopping bots and abuse, fixing faults). Basis: our legitimate interest in running a secure service.`,
          `To send account emails you need, such as confirming your address or resetting your password. Basis: our contract with you.`,
          `To keep a record of the consents you give and withdraw, so we can show what you agreed to and when. Basis: legal obligation (the law requires us to be able to show consent). Kept until you delete your account.`,
          `To answer your requests and meet legal duties. Basis: legal obligation.`,
        ],
      },
      {
        h: 'Automatic calculations',
        p: [
          `Tilo suggests calorie and macro targets, meals and workout adjustments from what you enter, using standard formulas. They are suggestions you can change at any time. ` +
            (onboarding
              ? `Some setup answers change what Tilo shows, as safety settings: a yes in the health check starts your plan more gently; a yes to the question about conditions and medicines (asked whatever your goal) means Tilo won't suggest eating less; if you picked kidney disease, Tilo shows protein only as the everyday amount for adults, with no higher target, and otherwise it shows a protein range worked out from a capped weight; if you tell Tilo you're pregnant or breastfeeding, food stays at maintenance with no calorie number; a yes about food and weight turns on Gentle mode: there's no calorie target, your weight isn't shown on Today, and a calorie range appears on Food only if you ask for one when Tilo checks at week 4; and a sometimes leaves Gentle mode off and keeps food to a maintenance range, with your weight not shown on Today and your day on Today in words unless you choose to see the range there. After a yes or sometimes, Tilo never suggests eating less and doesn't step up your workouts by itself. These don't diagnose anything and aren't medical advice. `
              : '') +
            `Your weekly review puts your own log side by side and, once there is enough data, may show one pattern line, such as "hunger was higher on your short-sleep days". It describes your data; it isn't a cause or a diagnosis. After about four weeks Tilo may suggest a small change, to food, sleep, stress or training, from your weight trend and what you logged, only if you chose to include your weight. Nothing changes unless you choose it. After a harder week, Tilo doesn't suggest eating less, and in a week where your check-ins were very low the weekly reminder skips that week. ` +
            `On a day when at least two of your check-in answers are harder for you than usual (the hardest answer, or harder than your own recent ones) for sleep, stress, energy or, on lifting days, soreness, Train offers lighter options next to your planned workout, a shorter version, 10 minutes of mobility or an easy walk, and you choose: nothing changes unless you pick one. ` +
            (mind
              ? `On a hard day, going by your check-in, Tilo also asks for less: fewer prompts and lighter choices. Your calorie and macro targets never change because of it. ` +
                `Tilo works out weekly patterns, such as how your sleep, mood and energy went over the week, from your own answers, on your phone. ` +
                `If most of your mood answers over the last two weeks were Low or Rough, Tilo may show you where to find support, at most once a month on each phone. It works this out on your phone and doesn't tell anyone. `
              : '') +
            (cycle
              ? `If you use Cycle, Tilo works out on your phone, from what you logged: which day of your period it is ("Day 2 of your period"); when to show the period question in your check-in; whether to offer the lighter options on Train on a day you logged a lot of pain; a short note, in a week you logged a period, that weight can read a bit higher around one; and whether to show a short note on when to speak to a GP, for example after a long or very heavy period or when your log shows no period for a long time. While a note about having no period would show, and for two weeks after you log bleeding, Tilo won't suggest eating less (it never changes your target itself). These describe what you logged. They aren't an assessment of your cycle or a forecast: Tilo never shows a predicted date and never says whether your cycle is normal. `
              : '') +
            `They have no legal or similarly significant effect on you, and nobody makes decisions about you from them.`,
        ],
      },
      {
        h: 'Who else handles your data',
        p: [`We use a small number of service providers who process data for us, on our instructions:`],
        ul: [
          `Supabase: the app's database, sign-in, account emails and reminder service. Your account data is stored in the AWS eu-west-1 region (Ireland).`,
          // Food data pack (docs/plans/food-data-pack.md, compliance 30 Nov 2026): the iPhone app GETs a
          // signed pack from app.tilo.fit/packs/ (GitHub Pages) with no auth, cookie, ID or query string,
          // before sign-in and whatever the health answer. Gated on `native` like every iPhone-app line.
          native
            ? `GitHub Pages: hosts the app's files and the food data updates the iPhone app downloads, and sees technical request data. ` +
              `The iPhone app checks our site (app.tilo.fit) for an update to Tilo's food list about once a day, whether or not you're signed in. ` +
              `It's the same file for everyone, and the request carries only what any web request does (your IP address, the app and iPhone software version, and the time): no account, device number or anything you logged.`
            : `GitHub Pages: hosts the app's files and sees technical request data.`,
          `Webflow: hosts the website and stores early access sign-ups. The site is delivered through Cloudflare, which also runs the bot check, and some of Webflow's page code loads from Amazon CloudFront.`,
          `Bunny.net: delivers the exercise demo videos and their preview images, and sees technical request data (such as your IP address and which video or image is requested) when the app shows or plays them.`,
          (native
            ? `Push services: deliver reminders if you turn them on. In a browser, that's your browser's push service (Apple, Google or Mozilla, depending on your device). In the iPhone app, it's Apple's push service, which also receives your phone's device token. `
            : `Your browser's push service (Apple, Google or Mozilla, depending on your device): delivers reminders if you turn them on. `) +
            (names
              ? `A supplement reminder says "Time for your supplements", or names the supplement if you turned on "Show supplement names in reminders". `
              : `A supplement reminder says "Time for your supplements". `) +
            (native
              ? `In a browser, it is encrypted so the push service can't read it. In the iPhone app, it is protected on the way, but Apple can read it. The weekly review reminder carries only a fixed message ("Your week is ready", "Take a look whenever suits you.").`
              : `It is encrypted so the push service can't read it. The weekly review reminder carries only a fixed message ("Your week is ready", "Take a look whenever suits you."), encrypted the same way.`) +
            (mind
              ? ` So do the check-in, wind-down and plan check-in reminders ("How are you today? A quick check-in, if you have a moment.", "Your wind-down starts now, if you'd like it." and "How are your plans going?"): never anything you logged.`
              : ''),
          ...(products
            ? [
                `Anthropic: reads label photos with its AI service (Claude) and sends back the numbers and name it reads. It receives only the photos, with nothing about you. Under our contract it may not use them to train its AI, and it deletes them within 30 days, unless it needs to keep them longer to enforce its usage policy or the law requires it.`,
              ]
            : []),
          `Google Workspace: our email, which receives feedback and requests you send us.`,
          `Google: only if you choose "Continue with Google". Google handles that sign-in under its own privacy policy.`,
          ...(native ? [`Apple: only if you choose "Continue with Apple" in the iPhone app. Apple handles that sign-in under its own privacy policy. When you delete your account, we also ask Apple to remove Tilo from your Sign in with Apple apps. If that doesn't work, Tilo tells you how to remove it yourself in your Apple Account settings.`] : []),
        ],
      },
      {
        h: '',
        p: [
          `Open Food Facts is not our service provider. When you scan a barcode, your phone asks Open Food Facts (openfoodfacts.org, a non-profit in France) for that product, so it sees the barcode and your IP address, under its own privacy policy. Nothing else you log is sent to it.` +
            (products ? ` Before a product joins the shared list, our server asks Open Food Facts once more whether it has that barcode. That request comes from our server, with the barcode only.` : ''),
          ...(products
            ? [
                `The shared product list is shown to everyone who uses Tilo: anyone who scans the same barcode sees the name and figures. It never shows, or holds, who added a product.`,
              ]
            : []),
        ],
      },
      {
        h: 'International transfers',
        p: [
          `Your app account data is stored in the EU. Some of our providers are based in, or may access data from, the United States. ` +
            `Where personal data leaves the UK or EU, we rely on the safeguards the law provides, such as the UK International Data Transfer Addendum, ` +
            `the EU Standard Contractual Clauses or the UK-US and EU-US Data Privacy Framework. Contact us for details of the safeguard for a particular provider.` +
            (products ? ` Label photos are read by Anthropic, which may process them in the United States. For that we rely on the EU Standard Contractual Clauses, with the UK International Data Transfer Addendum, in Anthropic's data processing terms.` : ''),
        ],
      },
      {
        h: 'How long we keep it',
        ul: [
          `App account data is kept while you have an account, except as described below. When you delete your account it is removed from our live database straight away. Copies in our database provider's backups, and our providers' security logs, are deleted as they expire on those providers' regular cycles. Early access emails on the website are separate and aren't affected.`,
          `If you withdraw consent for health data, we delete your log, profile, settings and reminders from your account straight away (or as soon as your phone next connects), and keep your account and your consent choices.`,
          `If you used Tilo before we asked for consent and haven't agreed by ${UNCONSENTED_DELETION.long} (whether you chose "Not now" or haven't opened the app since), we delete your log, profile, settings and reminders from your account on that date, and keep your account. What's on your phone stays there.`,
          `When we delete data from your account for either of these reasons, copies in our database provider's backups are deleted as they expire on its regular cycle.`,
          ...(products
            ? [
                `Label photos: Tilo doesn't keep them. Anthropic deletes them as described above. The daily count of photo reads is deleted after 60 days, or sooner if you delete your account.`,
                `Products on the shared list are kept for as long as the list exists, unless we remove them after a report or a check. Because nothing links them to you, deleting your account doesn't remove them, and we can't find the ones you added. Products still waiting on your phone are removed if you turn sharing off, withdraw consent for health data, or someone else signs in on that phone.`,
              ]
            : []),
          ...(cycle
            ? [
                `Your Cycle log stays on your phone until you delete it, turn Cycle off, withdraw consent for health data, remove this device's log, delete your account or clear your browser data. The record of your Cycle consent choices is kept until you delete your account, like your other consent choices.`,
              ]
            : []),
          `Data on your device stays until you delete it in the app, clear your browser data or remove Tilo. Anything the app saved in your browser at the old address (app.tali.fit) stays in that browser until you remove it there or clear your browser data.`,
          `Early access emails are kept until we've invited you and early access has ended, or until you ask to be removed, whichever is sooner.`,
          `Emails you send us are kept only as long as needed to deal with them.`,
        ],
      },
      {
        h: 'Cookies and storage on your device',
        p: [
          `The app uses your browser's storage only for things it needs to work, and the website sets one security cookie. We use no advertising or analytics cookies. ` +
            `Our cookie policy lists each one: ${LEGAL_URLS.cookies}.`,
        ],
      },
      {
        h: 'Security',
        p: [
          `Data travels over encrypted connections. Each row in the app's database is locked to its owner, so no other user can read it, and passwords are stored as hashes. ` +
            `If a breach is likely to put your rights at high risk, we will tell you, and we will report breaches to the Information Commissioner's Office as the law requires.`,
        ],
      },
      {
        h: 'Your rights',
        p: [`You have the right to:`],
        ul: [
          `access your data and get a copy in a portable format (in the app: Profile, then Back up and restore, then Export);`,
          onboarding
            ? `correct it (you can edit most of it in the app, including your setup health answers in Profile, then Health data, and we'll correct anything else if you email us);`
            : `correct it (you can edit most of it in the app, and we'll correct anything else if you email us);`,
          `have it deleted (in the app: Profile, then Privacy, then Delete account);`,
          `restrict or object to how we use it;`,
          `withdraw consent at any time, including leaving the early access list.`,
        ],
      },
      {
        h: '',
        p: [
          `To use a right the app doesn't cover, email ${email()}. We reply within one month, and it's free.`,
          ...(products
            ? [
                `Products on the shared list can't be linked to you, so we can't show you, correct or delete the ones you added as yours. If a product name contains your personal details, report it in the app or email us and we'll remove it.`,
              ]
            : []),
          `If you're unhappy with how we handle your data, please tell us first so we can put it right. You can also complain to the Information Commissioner's Office (ico.org.uk, 0303 123 1113) or, in the EU, to your local data protection authority.`,
        ],
      },
      {
        h: 'Age',
        p: [
          onboarding
            ? `Tilo is for people aged ${MIN_AGE} and over. We don't knowingly collect data from anyone younger. If Tilo learns that you're under ${MIN_AGE}, whether you tell it during setup, enter it in your profile, restore a backup that says so, or it's already saved on your phone or in your account, it stops there. While it shows, nothing new is saved and nothing syncs to or from your account and reminders stop. A backup that says you're under ${MIN_AGE} isn't loaded. If you entered your age by mistake, you can go back and correct it. If you choose to close, Tilo deletes your account and your data on that phone. During setup, if your phone is offline, it finishes the next time it connects. If deleting your account needs you to sign in again, Tilo asks you to. If you close the app without choosing, your account stays as it is until you delete it or contact us. If you think a child has used Tilo, contact us and we will delete their data.`
            : `Tilo is for people aged ${MIN_AGE} and over. We don't knowingly collect data from anyone younger. If Tilo learns that you're under ${MIN_AGE}, whether you enter it in your profile, restore a backup that says so, or it's already saved on your phone or in your account, it stops there. While it shows, nothing new is saved and nothing syncs to or from your account and reminders stop. A backup that says you're under ${MIN_AGE} isn't loaded. If you entered your age by mistake, you can go back and correct it. If you choose to close, Tilo deletes your account and your data on that phone. This needs a connection, and if deleting your account needs you to sign in again, Tilo asks you to. If you close the app without choosing, your account stays as it is until you delete it or contact us. If you think a child has used Tilo, contact us and we will delete their data.`,
        ],
      },
      {
        h: 'Changes',
        p: [
          `We update this policy when what we do changes, and show the new date at the top. If a change affects what you've consented to, the app will ask you again. ` +
            `The current version is always at ${LEGAL_URLS.privacy}.`,
        ],
      },
    ],
  }
}
