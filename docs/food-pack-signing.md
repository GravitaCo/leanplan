# Food pack signing key

The food data pack (`docs/plans/food-data-pack.md`) is signed with an Ed25519 key. The app holds the
**public** key (`src/core/data/packKeys.ts`) and refuses any pack whose manifest it doesn't verify.
The **private** key exists in one place only: the GitHub Actions secret `FOOD_PACK_SIGNING_KEY` of the
`food-pack` environment, which only `main` can use. It is never committed, pasted into a chat, an
issue, an email or a note.

Only deploy.yml's `sign` job sees the secret. That job installs no dependencies and runs no build:
`scripts/food-pack-sign.mjs` uses `node:crypto` only. The unprivileged `build` job (which runs
`npm ci`, the tests and the build) writes the pack and an unsigned manifest and hands them over as an
artifact; the signer checks them against the checked-out `packVersion.ts` and `pack.ts` (version, seq,
revoked list, kill switch, schema) and the pack's size and hash, signs, and fails if the key doesn't
match `packKeys.ts`. With no secret it removes `/packs/` and the site still deploys.

Until the placeholder in `packKeys.ts` is replaced, every app refuses every pack and keeps the foods it
was built with. Until the secret is set, `deploy.yml` publishes no pack (it warns and carries on).
Never set the secret as a repository secret: only in the `food-pack` environment.

## Set it up (once)

1. **Make the key pair on your own computer**, in the repo: `npm run pack:keygen`. Nothing is written to
   disk or sent anywhere; it prints a public key and a private key (64 hex characters each).
2. **Create the environment.** GitHub → GravitaCo/leanplan → Settings → Environments → New environment,
   name `food-pack`. Under *Deployment branches and tags* choose *Selected branches and tags* and add
   `main`. (If a deploy already created `food-pack` with no rules, open it and add the rule.)
3. **Add the secret.** In the `food-pack` environment → *Environment secrets* → *Add environment
   secret*: name `FOOD_PACK_SIGNING_KEY`, value the **private** key from step 1. Save.
4. **Clear the terminal** (`clear`, and close the window) so the private key isn't left on screen or in
   scrollback.
5. **Put the public key in the app.** Replace `'REPLACE_WITH_FOOD_PACK_PUBLIC_KEY'` in
   `src/core/data/packKeys.ts` with the **public** key from step 1. It is public by design; commit it
   like any change (`ship-critic`, then merge). Phones trust packs from the next store build that
   carries it.
6. **Check the first deploy.** The *Sign the food pack manifest* step in the Deploy workflow's `sign`
   job says `signed manifest: pack v…, seq …`, and `https://app.tilo.fit/packs/manifest.json` shows
   the version and seq. If it fails with "doesn't match any public key", the secret and `packKeys.ts` are from
   different key pairs: repeat from step 1.

## Build order for the app

Build the native app (store or TestFlight) **only from `main`, after its deploy has finished.** A build
bundles `PACK_MANIFEST_SEQ` as its replay floor: a phone ignores any manifest with a lower seq. A build
made from a branch whose seq is ahead of what `app.tilo.fit/packs/manifest.json` serves would ignore
every published manifest (revokes and the kill switch included) until main catches up.

## Rotate it

1. `npm run pack:keygen` for a new pair.
2. Add the new public key to `PACK_PUBLIC_KEYS` **next to** the old one and ship a store build.
3. Once most phones have that build, replace the secret's value with the new private key.
4. In a later build, remove the old public key.

If the private key may have leaked: replace the secret at once (steps 1 and 3), remove the old public
key in the next build. A leaked key alone isn't enough to reach phones: the pack must also be served
from app.tilo.fit.

## Kill switch and revoking a version

Both are in `src/core/data/packVersion.ts` and travel in the signed manifest on the next deploy. After
changing either, run `npm run food:record`: it bumps `PACK_MANIFEST_SEQ`, and `check:pack` fails until
it has. Phones ignore any manifest whose seq is below the highest they've seen, so an old signed
manifest can't be replayed to undo a revoke or switch the kill switch off.

- `REVOKED_PACK_VERSIONS`: versions no phone may use; a phone holding one goes back to its previous
  pack or its bundled foods. Phones keep every revoked version they've seen, and an entry is never
  removed. Then fix the data and `npm run food:record` to publish a higher version.
- `PACKS_DISABLED = true`: every phone goes back to its bundled foods and downloads nothing until it's
  `false` again (with a higher seq).

Phones check at most once a day, when the app is opened or comes back to the foreground.

## Known limits

- **A frozen manifest blocks revocations.** Someone who controls the hosting (a Pages or DNS takeover
  of app.tilo.fit) can't forge a manifest without the key, but can keep serving an old signed one, or
  none. Phones then never hear of a later revoke or kill switch; they ignore anything older than what
  they've already seen, but can't tell they're missing something newer. A store build with new
  bundled data (and, if needed, a rotated key) is the fallback.
- **No ETag tracking (removed 30 Nov 2026).** The phone used to send the manifest's ETag back
  (`If-None-Match`), which a host under someone else's control could have used to recognise a phone.
  It no longer keeps or sends one: the manifest is a plain GET (with `Cache-Control: no-store`) at
  most once a day, and the request carries no account, cookie, device ID or anything the server
  handed out earlier. One limit remains outside the app's code: iOS's own HTTP cache could in
  principle revalidate a cached response; the request asks it not to store one.
