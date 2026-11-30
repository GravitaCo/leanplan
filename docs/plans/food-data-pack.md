# Food data pack: food updates without a new app build

**Status:** Phases 1–3 built (30 Nov 2026, branch `claude/workout-calories-food-db-wq53l6`); the app refuses all
packs until Benn sets the signing key (`docs/food-pack-signing.md`). Phase 4 built: `chain-check.yml` fetches only the
chains whose terms were checked and allow it (Nando's for now) and watches four more; per-chain record in `docs/data/chain-check.md`. **Owners:** `nutrition-db` (data), `security-data` (format, signing),
`compliance` (register, policy). Builds on `food-data-offline.md` §3 (packs designed, not built).

**Problem.** The native app (`apps/native`, Expo SDK 58) bundles every food from `src/core/data` at build time and
has no `expo-updates`. A chain's menu change or a missing food therefore waits for an App Store release.
**Answer:** a signed, versioned pack of all built-in food data, hosted on our own domain. The app fetches it in the
background and swaps it in atomically. The copy bundled in the app is always the floor.

## 1. The pack

**Contents.** Every built-in food that `FOODS` concatenates (`foods.ts` BASE, `ingredients.ts`, `chains/*`,
`restaurants/*`, `takeaway/*`) plus `SOURCES` (`sources.ts`), since a new chain brings a new source key. About
3,500 foods, roughly 130 KB gzipped. Exercises are not included.

**Format.** `scripts/build-food-pack.ts` (esbuild, like `check-foods`) imports `FOODS` and `SOURCES` and writes:
- `packs/foods-<sha256>.json`: `{schema: 1, version: <int>, created, count, sources, foods}`. The name includes the
  hash, so a published file never changes.
- `packs/manifest.json`: `{schema, seq, version, url, sha256, bytes, minApp, sig, revoked: [], disable: false}`.

`version` is one integer that only goes up, kept in `src/core/data/packVersion.ts`; the app build records the same
number for its bundled copy. The app accepts a pack only when `schema <= SUPPORTED_SCHEMA` and
`version > max(bundled, cached)`.

**Integrity.** The SHA-256 of the raw bytes, checked with `expo-crypto` (installed), and an Ed25519 signature over
the manifest. The private key lives in a GitHub Actions environment limited to `main`; the app verifies against a
public key built into it, using `@noble/ed25519` (pure JS, no native change). HTTPS protects the download; the
signature also covers a hijacked Pages or DNS setup or a CNAME takeover of `app.tilo.fit`.

**Hosting (recommended: GitHub Pages at `app.tilo.fit/packs/`).** GitHub Pages is already in the compliance register
and already deployed by `deploy.yml` from `main`, so no new processor. Supabase Storage is the same processor but
adds egress and bucket configuration; an Edge Function adds compute and logs for no gain. Pages sets
`max-age=600`, which is harmless because pack names include their hash (the manifest may be up to 10 minutes
stale). The Pages deploy must keep running as the pack publisher after the web app is retired.

**Fetching (`apps/native/lib/platform/foodPack.ts`).** After first paint (`InteractionManager`) and when the app
returns to the foreground, at most every 24 h. A plain GET on the manifest (no ETag kept or sent, so nothing the server hands out is echoed back). Never blocks
launch, search or save; any failure is silent and the current data stays. True OS background fetch would need
`expo-background-task` and a native build (decision 8).

**Storage, swap and rollback.** Files in `expo-file-system` under `Paths.document/food-pack/`. Download to
`incoming.json`; check size, hash, signature and schema, then run `validateFoods` on the device; only then rename
`current` → `previous` and `incoming` → `current`. If `current` fails to load, fall back to `previous`, then to
the bundled copy. Server-side rollback: revert and publish a higher version. The manifest's `revoked` list names a
bad version, and `disable: true` sends every app back to its bundled copy.

**App refactor (shared `src/`).** `FOODS` is a module constant read in `foodModel.ts` (`allFoods`, `isMine` and
`mineIndex` use `FOODS.length`), `insights.ts` (`FOOD_BY_NAME`) and the scanners. Add a registry,
`src/core/data/foodDb.ts` (`getFoods()`, `foodByName()`, `foodsVersion()`), starting from the bundled data. Swap
only when no food sheet is open (index-based APIs shift when the length changes) and bump a store counter so
memoised search indexes rebuild. The web app keeps the bundled data.

**Stable names, usuals and logs.** A committed ledger, `docs/data/food-names.json` (like `exercise-ids.json`),
lists every name that has shipped (reached `main`) or is recorded on its way there; `check:foods` fails if one
disappears. A rename keeps the old name in the food's `alias`, which `foodByName` resolves (`core/data/foodDb.ts`).
A food taken out for good goes in the ledger's `retired` list with the date, the reason and who signed it off
(nutrition-accuracy); a retired name may leave the data and is never a food's name or alias again. A name that never
reached main isn't locked: `npm run food:record` drops it once it leaves the data (it checks origin/main's ledger).
Logs and recipes store absolute values, so past days never change. Usuals match by name and pick up new figures the
next time they're logged. Withdrawn chain items stay in the data and **stay searchable** (decision 4): they may carry
`gone: '<date>'`, which the schema keeps for a later "No longer on the menu" note (that needs a board), but nothing
hides them now.

## 2. Validation and publishing

- `checks.yml` and `deploy.yml` already run `npm test` (with chain-serving asserts) and `check:foods`. Add
  `check:pack`: build the pack, re-parse the JSON, run `validateFoods` and the logging-path drift test on the parsed
  pack, check the names ledger, and check that the version went up whenever the content hash changed.
- Publish only in `deploy.yml` on `main`, which `ship-critic` and `nutrition-accuracy` already gate. Optional: a
  GitHub environment approval from Benn or Sara per publish (decision 3).
- The pack is deterministic, so a web-only deploy republishes identical bytes and phones download nothing.
- The device rejects a pack that fails schema, hash, signature or `validateFoods`, and keeps the last good copy.

## 3. Weekly chain checks

- `.github/workflows/chain-check.yml`, weekly or by hand. Built: `scripts/import/fetch/` (`fetch_<chain>.py`, `watch.py`,
  `chain_check.py`); which chains it fetches, and why the others are skipped: `docs/data/chain-check.md`.
- The importers read saved files, so each chain needs a small `fetch_<chain>.py`. Stable feeds (auto-fetch):
  Popeyes, Burger King (Sanity), Nando's, Pret, Slim's, Toby, Caffè Nero. Changing PDF links or sites that block us
  (Greggs, Starbucks, Chopstix, KFC, Pizza Hut, PizzaExpress, Costa): hash the nutrition page or its PDF links and
  open an issue when it changes.
- Flow: fetch → importer → `check:foods` + tests in the same job. A non-empty diff opens a PR (label `food-data`,
  body = the importer's added/changed/renamed/dropped report); a failed fetch or assert opens an issue. It never
  merges or publishes.
- A PR opened with `GITHUB_TOKEN` doesn't trigger `checks.yml`, so the job runs the checks itself (or uses a GitHub
  App token). Permissions: `contents`, `pull-requests`, `issues` write. Generic user agent; once a week per chain.

## 4. EAS Update (JS/UI fixes), compared with the pack

**What it needs** (check the SDK 58 docs first, per `apps/native/AGENTS.md`): `npx expo install expo-updates` and
`eas update:configure` (`updates.url`, `runtimeVersion`). Runtime policy `fingerprint`, because the app has custom
native modules (tilo-health, -camera, -auth, the notify extension). Channels in `eas.json` (`production`,
`preview`). `checkAutomatically: ON_LOAD` with `fallbackToCacheTimeout: 0`, so launch never waits and an update
applies at the next cold start. Update code signing on. Publish only from a `main` workflow after `ship-critic`;
roll back with `eas update:rollback`. One store build adds it.

**Compliance impact.** Every launch calls `u.expo.dev`: Expo (650 Industries, US) sees the IP, platform, runtime and
update IDs, and a random per-install `eas-client-id` (a device identifier). Expo becomes a new processor: a register
row with DPA and transfer mechanism, a privacy policy update (`npm run legal:html` → Webflow), a `compliance` review
and an App Store privacy label check, all in the same change.

| | Data pack | EAS Update |
|---|---|---|
| Fixes | Food data only | Any JS/UI |
| Processor | None new (GitHub Pages) | Expo, new |
| Native build to adopt | Ships with the next store build (JS only) | One build with `expo-updates` |
| Size per change | ~130 KB | Full JS bundle |

## 5. Compliance and security

- The pack request is a plain GET: no auth header, cookies, query string, user ID or device ID. It runs before
  sign-in and without health consent because it carries no personal data. GitHub sees only the IP and user agent,
  already covered by register row 55, whose purpose becomes "deliver the site and food updates to the app". One
  line in the privacy policy; `compliance` sign-off.
- Hash-named pack files never change; the manifest is fetched whole (a few hundred bytes) at most once a day.
- Hash plus signature; 5 MB size cap; the app never runs anything from the pack (JSON only, schema-validated).
- Replay: the manifest carries a signed `seq` (`PACK_MANIFEST_SEQ`) that goes up with every manifest change; phones ignore
  any manifest below the highest seq seen and keep the union of every revoked list (security-data review, 30 Nov 2026).
- Signing runs in its own deploy job, `sign` (environment `food-pack`), with no dependency install or build; the build job
  passes it the pack and an unsigned manifest. See `docs/food-pack-signing.md`.
- Limits: a hosting takeover can't forge a manifest, but can freeze an old one (phones miss later revokes)
  (`docs/food-pack-signing.md`, Known limits). The conditional GET was dropped so per-device ETags can't recognise phones.
- The signer also checks the pack's foods and sources hash to the content recorded for its version, and the phone's
  replay floor is never below the seq it was built with.
- The signing key sits in a GitHub environment limited to `main`, with documented rotation (the app accepts two
  public keys).
- `nutrition-db` checks each chain's terms and robots.txt before automating it.

## 6. Phases

| # | Work | Effort | Review |
|---|---|---|---|
| 0 | Benn's decisions; register and policy lines | 0.5 d | compliance |
| 1 | Pack builder, schema, names ledger, `check:pack`, signing, publish in `deploy.yml` | 2 d | security-data, nutrition-accuracy, ship-critic |
| 2 | `foodDb` registry; `foodModel`, `insights` and scanners onto it; `gone` kept in the schema only (decision 4) | 2 d | nutrition-accuracy, ship-critic (+ design if the withdrawn note is shown) |
| 3 | Native fetch, verify, cache, swap, rollback, kill switch; tests; ships in the next store build | 2.5 d | security-data, compliance, ship-critic |
| 4 | Fetchers + weekly `chain-check.yml` | 2 d | nutrition-db, security-data, ship-critic |
| 5 | (Optional) EAS Update + store build | 1.5 d + review | compliance first, security-data, ship-critic |

About 9 days for phases 0–4, plus 1.5 days for EAS Update.

## Decisions (Benn, 30 Nov 2026: all eight as recommended)

Benn agreed all eight below as recommended. On 7 he added: missing foods and the research behind them must be updated continually, so the data stays accurate and current.


1. Host on GitHub Pages at `app.tilo.fit` (recommended), keeping the Pages deploy running after the web app retires.
2. Ed25519 signature on top of the hash (recommended).
3. Publishing: a merge to `main` (after the usual checks, `ship-critic` and `nutrition-accuracy`) publishes the pack;
   no extra per-publish approval in GitHub.
4. Withdrawn foods stay searchable; no "No longer on the menu" UI yet. The `gone` field stays in the schema for later.
5. A new pack is swapped in at the next launch, or on return to the foreground while no food sheet is open.
6. EAS Update: later, not now (Expo would become a processor first; §4).
7. Weekly job: stable feeds are fetched automatically (Popeyes, Burger King, Nando's, Pret, Slim's, Toby, Caffè Nero)
   where their terms and robots.txt allow it; the others only have their nutrition page or PDF links hashed, opening an
   issue on change. Per-chain results: `docs/data/chain-check.md`. Missing foods and their research are kept up
   continually.
8. Foreground-only checks; no OS background fetch.
