# Food pack signing key

The food data pack (`docs/plans/food-data-pack.md`) is signed with an Ed25519 key. The app holds the
**public** key (`src/core/data/packKeys.ts`) and refuses any pack whose manifest it doesn't verify.
The **private** key exists in one place only: the GitHub Actions secret `FOOD_PACK_SIGNING_KEY` of the
`food-pack` environment, which only `main` can use. It is never committed, pasted into a chat, an
issue, an email or a note.

Until the placeholder in `packKeys.ts` is replaced, every app refuses every pack and keeps the foods it
was built with. Until the secret is set, `deploy.yml` publishes no pack (it warns and carries on).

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
6. **Check the first deploy.** The *Food data pack* step in the Deploy workflow says
   `wrote _site/packs/foods-….json … (signed)`, and `https://app.tilo.fit/packs/manifest.json` shows
   the version. If it fails with "doesn't match any public key", the secret and `packKeys.ts` are from
   different key pairs: repeat from step 1.

## Rotate it

1. `npm run pack:keygen` for a new pair.
2. Add the new public key to `PACK_PUBLIC_KEYS` **next to** the old one and ship a store build.
3. Once most phones have that build, replace the secret's value with the new private key.
4. In a later build, remove the old public key.

If the private key may have leaked: replace the secret at once (steps 1 and 3), remove the old public
key in the next build. A leaked key alone isn't enough to reach phones: the pack must also be served
from app.tilo.fit.

## Kill switch and revoking a version

Both are in `src/core/data/packVersion.ts` and travel in the signed manifest on the next deploy:

- `REVOKED_PACK_VERSIONS`: versions no phone may use; a phone holding one goes back to its previous
  pack or its bundled foods. Then fix the data and `npm run food:record` to publish a higher version.
- `PACKS_DISABLED = true`: every phone goes back to its bundled foods and downloads nothing until it's
  `false` again.

Phones check at most once a day, when the app is opened or comes back to the foreground.
