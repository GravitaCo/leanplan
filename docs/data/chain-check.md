# Weekly chain check

`.github/workflows/chain-check.yml` runs every Monday (and by hand from the Actions tab, on `main` only). It follows
`docs/plans/food-data-pack.md` §3, decision 7 and the conditions in compliance register item 50(d).

- **Stable feeds** (`scripts/import/fetch/fetch_<chain>.py`): fetch the chain's published nutrition and
  run its importer, which rewrites `src/core/data/chains/<chain>.ts`. If the food data changed, the job
  runs `npm run food:record`, `check:foods`, `check:pack` and `npm test`. When they pass it opens a
  PR labelled `food-data` whose body is the importers' report (added, changed, renamed, dropped). When
  they fail it opens an issue instead.
- **Watched sources** (`scripts/import/fetch/watch.py`): for chains with no stable feed, the job only
  compares the nutrition page's PDF links (or the PDF's bytes) with `docs/data/chain-watch.json`. A
  change opens an issue. After re-importing by hand, record the new state with
  `python3 scripts/import/fetch/watch.py --update`.
- It never merges, publishes or retries a block. A food-data PR still needs `nutrition-accuracy` and
  `ship-critic`; merging it publishes the pack through `deploy.yml`.
- Each fetch sends the user agent `TiloChainCheck/1.0 (+https://www.tilo.fit; weekly nutrition check)`
  (never a browser's) and reads robots.txt first. Under RFC 9309, a 5xx, an unreachable host or a
  redirect away counts as disallowed. A 401, 403 or 429 stops that chain for the week and is reported
  as "skipped (blocked)", including when the importer's own fetch meets it. No redirect to another
  host is followed (the importers' curl follows none), and same-host redirects are re-checked against
  robots.txt. It runs once a week per chain and fetches the nutrition figures only.
- **Two jobs.** `check` (read-only) fetches, imports, runs `food:record` and every check, then hands
  over a patch limited to `src/core/data` and `docs/data` plus the PR and issue texts. `publish` (the
  only job that can write) runs no repo code and installs nothing. It refuses a patch touching other
  paths, symlinks or file modes, applies it with `git apply`, commits with hooks off, pushes
  `chain-check/<date>-<run id>` and opens the PR or issues from the prepared files. Fetched text in those
  bodies sits in code spans or blocks, with `@` mentions broken. Only `GITHUB_TOKEN` is used.

## Per chain (checked 30 Nov 2026)

A chain is fetched only when its `TERMS` status (in its `fetch_<chain>.py`, or in `WATCH` in
`watch.py`) is `ok`. `nutrition-db` sets the status after reading the chain's website terms and
robots.txt, and records it here and in the file in the same change.

| Chain | Mode | robots.txt | Terms | Status |
|---|---|---|---|---|
| Nando's | feed (nandos.co.uk menu JSON) | allows `/food/menu/` | nandos.co.uk/nandos-terms-and-conditions: no clause against automated access (the "automated" clauses are about prize-draw entries) | **ok: fetched** |
| Burger King | feed (Sanity dataset) | burgerking.co.uk allows; the Sanity CDN has none | burgerking.co.uk is a JavaScript app: the terms couldn't be read without a browser | unchecked: skipped |
| Popeyes | feed (allergen platform JSON) | popeyesuk.com allows `/nutrition`; the feed host has no rules | popeyesuk.com is a JavaScript app: the terms couldn't be read. The importer also needs its `PREVIOUS_SRC` step before a re-import | unchecked: skipped |
| Slim Chickens | feed (Ten Kites menu) | menus.tenkites.com allows `/brg/` | no website terms found on slimchickens.co.uk; Ten Kites' terms not reviewed | unchecked: skipped |
| Pret | feed (pret.co.uk pages) | allows `/en-GB/` | 7.2: "None of the content may be downloaded, copied, reproduced, transmitted, stored ... without our prior written consent"; personal, non-commercial use only | restricts: skipped (ask the solicitor, register item 6) |
| Caffè Nero | feed (PDF guide) | caffenero.com allows; the blob host has none | caffenero.com/uk/legal/website-terms-of-use (Nov 2026) s.10.1: "You shall not conduct, facilitate, authorise or permit any text or data mining or web scraping in relation to our Site" | **forbids: never fetched**; import by hand |
| Toby Carvery | feed (M&B allergen guide) | tobycarvery.co.uk allows; allergens.mbplc.io returns 404 for robots.txt | the guide and the terms page answered **403** to this check's fetch (curl with the same user agent got 200, so probably bot protection); the terms couldn't be read | **blocked: never fetched** (not worked around); import by hand |
| Greggs | watch (nutrition PDF link) | allows `/nutrition` | greggs.com/legals/terms-and-conditions: no clause against automated access | ok: watched |
| Starbucks | watch (allergen book PDF links) | allows `/nutrition` | starbucks.co.uk/termsandconditions: the "automated" clauses cover prize draws only | ok: watched |
| Costa | watch (guide PDF links) | allows `/nutrition` | costa.co.uk/terms-and-conditions: the "automated" clause covers promotions only | ok: watched |
| PizzaExpress | watch (guide PDF links) | allows | pizzaexpress.com/terms-of-use: no clause against automated access | ok: watched |
| Chopstix | watch (nutrition PDF link) | not yet read | no website terms linked from chopstixnoodles.co.uk | unchecked: skipped |
| KFC | watch (PDF bytes) | not yet read | kfc.co.uk didn't answer on 30 Nov 2026 | unchecked: skipped |
| Pizza Hut | watch (booklet link) | not yet read | the dine-in booklet has no fixed page, and pizzahut.co.uk didn't answer | unchecked: skipped |

These terms readings were done by fetching the pages, not by a lawyer. Treat "ok" as "nothing found
against it", and ask the solicitor (register item 6) about the database right for chain menus.

**Starbucks:** the baseline in `chain-watch.json` is the Autumn 2026 books `starbucks.py` was last run
on. The page now lists Holiday 2026 books, so the first run opens an issue for a re-import.

**Nando's snapshot date:** a weekly fetch rewrites the snapshot's `fetched` date. When nothing else
changed, the job discards that change, so no PR is opened for it.
