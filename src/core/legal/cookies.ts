import { LEGAL_URLS, MIN_AGE, fact, type LegalDoc } from './index'

/**
 * Cookie policy for the app and the website. PECR reg. 6 covers any storage or access on
 * the user's device (cookies, localStorage, caches), not just cookies, so every key the
 * app writes is listed. Adding a key, an embed or any analytics means this changes too,
 * and anything not strictly necessary needs opt-in consent before it is set.
 * The leanplan.v1 line names wellbeing Phase 1's device-only parts (src/data/deviceOnly.ts), which
 * are built but off (WELLBEING_ENABLED): that part is gated on `mind`, and `npm run legal:html`
 * publishes with mind = WELLBEING_ENABLED (check:legal checks both). The reminder log's IndexedDB
 * (`tali-notify`, written by public/sw.js for the Mind reminders only) is listed under the same gate.
 * tali.onboarding, tali.setupCardHidden and tali.pendingDelete are only written by first-run
 * onboarding (ONBOARDING_ENABLED, src/data/onboardingFlag.ts), so they are gated on `onboarding`:
 * `npm run legal:html` publishes with onboarding = ONBOARDING_ENABLED. Each flag gates its own keys.
 * tali.products and tali.productOutbox are written only with the shared product list on
 * (SHARED_PRODUCTS_ENABLED, which follows LABEL_SCAN_ENABLED), so they are gated on `products`.
 */
export function cookiePolicy({ onboarding = false, mind = false, products = false, native = false }: { onboarding?: boolean; mind?: boolean; products?: boolean; native?: boolean } = {}): LegalDoc {
  return {
    title: 'Cookie policy',
    updated: '2026-11-05',
    intro:
      `This explains the cookies and other storage the Tilo app (app.tilo.fit) and website (www.tilo.fit) use on your device. ` +
      `The short version: we only use what's needed to make them work. No advertising cookies, no analytics, no tracking. ` +
      `Tilo is run by ${fact('controller', 'legal name')}. Tilo was called Tali until November 2026, at app.tali.fit and www.tali.fit.`,
    sections: [
      {
        h: 'Why there is no cookie banner',
        p: [
          `The law (the Privacy and Electronic Communications Regulations) lets a service use cookies and storage that are strictly necessary for something you've asked for without asking first. ` +
            `Everything below is in that category. If we ever want to add anything that isn't, such as analytics, we will ask for your permission before using it.`,
        ],
      },
      {
        h: 'In the app',
        p: [
          `The app sets no cookies. It uses your browser's local storage, which stays on your device, so that it works offline and keeps you signed in:`,
        ],
        ul: [
          `leanplan.v1: your log, profile, settings and consent choices. Kept until you remove this device's log when signing out, delete your account, or clear your browser data.` +
            (mind
              ? ` It also holds things that are never synced to your account: your Unload notes and the day Tilo last showed you where to find support after a run of low moods (both also deleted if you withdraw consent for health data), a record of when reminders arrived and whether you opened them, and whether you left "More about sleep" open in the check-in.`
              : ''),
          ...(mind
            ? [`tali-notify (the browser's IndexedDB storage, used by the app's background worker): when a check-in, wind-down or plan check-in reminder arrived, and whether you opened it or swiped it away, so Tilo can send one less often if you don't open them. No message text and nothing you logged. The app moves it into leanplan.v1 each time it opens. Never synced. Deleted when you remove this device's log, delete your account or clear your browser data, or when someone else signs in on this device.`]
            : []),
          ...(native
            ? [
                `tali-push (iPhone app only): your phone's reminder address from Apple (its device token), the account it was saved for and which Apple service it uses, so Tilo can update or remove it. If an earlier sign-in on this phone left an address in that account, it also keeps that account's id and address until Tilo has removed it. Only kept while reminders are on, or until Tilo has removed the address. Never contains anything you logged.`,
                // the food data pack (docs/plans/food-data-pack.md): files under the app's documents folder,
                // food-pack/ (current, previous, incoming, and meta.json: which update each file is and when the
                // app last checked; no ETag or anything else the server hands out). PECR reg. 6(4)(b).
                `food-pack (iPhone app only): the latest update to Tilo's food list and the one before it, downloaded from our site so food search stays up to date and works with no connection, with a note of which update it is and when the app last checked for one. The same for everyone: nothing about you or what you logged. Replaced when a newer update arrives, and deleted when you delete the app.`,
                ...(mind
                  ? [`tali-notify (iPhone app only, with a short list the app's notification extension keeps until the app next opens): when a Tilo check-in, wind-down or plan check-in reminder arrived and whether you opened it or swiped it away, so Tilo can send one less often if you don't. No message text and nothing you logged. Never synced. Deleted when you remove this device's log, delete your account or delete the app.`]
                  : []),
              ]
            : []),
          `tali.mode: which kind of account this device's log belongs to. Kept until you sign out.`,
          `tali.kitchen: the ingredients you have at home, for meal suggestions. Never leaves your device.`,
          `tali.sound: whether the workout player plays sounds. Kept until you change it or clear your data.`,
          ...(onboarding
            ? [
                `tali.onboarding: your answers so far while you set Tilo up, so you can pick up where you left off. Removed when you finish setup, withdraw consent for health data, remove this device's log or delete your account. Never leaves your device.`,
                `tali.setupCardHidden: that you hid the "Finish your setup" card on Today. Kept until you remove this device's log, delete your account or clear your browser data.`,
                `tali.pendingDelete: if you tell Tilo during setup that you're under ${MIN_AGE} and the account can't be deleted straight away: which account to delete, and how many tries Tilo has made. Tilo tries again when you connect, or, if it has asked you to, when you sign in again. Kept on this device, even when Tilo clears this device's data, until Tilo sees that account has been deleted, or, once it's 30 days old, the next time Tilo opens; you can also remove it by clearing your browser data.`,
              ]
            : []),
          ...(products
            ? [
                `tali.products: up to 200 products you've looked up on Tilo's shared product list, so they still open with no connection, with a note of which account looked them up. That note never leaves your device. Kept until someone else signs in, you remove this device's log, delete your account or clear your browser data.`,
                `tali.productOutbox: new products you agreed to share that haven't been sent yet, with a note of which account added them. That note never leaves your device. Each is removed once it's sent, or if you turn sharing off, withdraw consent for health data, someone else signs in, you remove this device's log or delete your account.`,
              ]
            : []),
          `tali.labelConsent: an older record of a label-photo choice, moved into leanplan.v1 the next time the app opens, then removed.`,
          `sb-… (keys starting "sb-"): keeps you signed in to your account. Set by our sign-in provider, Supabase. Kept until you sign out.`,
          `tali.reauthForDelete (session storage): set for a few minutes while you confirm it's you to delete your account. Cleared when you come back or close the tab.`,
          `App files: the app saves its own code, icons and font in your browser's cache so it opens with no connection. These contain no personal data.`,
        ],
      },
      {
        h: 'On the website',
        ul: [
          `_cfuvid: set by Cloudflare, which delivers the site, to protect it from abuse and excessive requests. It is deleted when you close your browser.`,
          `Pages with the early access form load Cloudflare Turnstile when they open. It checks technical signals from your browser to tell people from bots, to keep the form free of spam. We use it only for that.`,
        ],
      },
      { h: '', p: [`At the time of writing, the website sets no other cookies.`] },
      {
        h: 'Other sites',
        p: [
          `If you choose "Continue with Google", or follow a link to another site (for example a YouTube search for an exercise), that site may set its own cookies under its own policy. We don't control or receive them.`,
        ],
      },
      {
        h: 'Your choices',
        p: [
          `You can block or delete cookies and site data in your browser settings. Blocking the app's storage stops it working, and clearing it deletes any log that hasn't synced to an account. If you haven't agreed to Tilo keeping your health data, or have withdrawn it, your log is kept only on your phones, so clearing this device's data can delete it for good. ` +
            `In the app, Sign out, then "Sign out and remove this device's log" deletes your log from this device, and Profile, then Privacy, then Delete account deletes everything.`,
          `Questions: ${fact('contactEmail', 'contact email')}. More about how we handle personal data: ${LEGAL_URLS.privacy}.`,
        ],
      },
      {
        h: 'Changes',
        p: [`We update this policy when what we store changes, and show the new date at the top. The current version is always at ${LEGAL_URLS.cookies}.`],
      },
    ],
  }
}
