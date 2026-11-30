/**
 * The built-in food data's version (docs/plans/food-data-pack.md §1). One integer that only goes up:
 * the app records it for the copy it bundles, and a downloaded pack is used only when its version is
 * higher. `npm run food:record` bumps it (and the date) whenever the foods or sources change, and
 * appends the new content hash to docs/data/food-pack-versions.json; `npm run check:pack` fails
 * until it has been run. Don't edit the first two numbers by hand.
 */
export const FOOD_PACK_VERSION = 2
export const FOOD_PACK_CREATED = '2026-11-30'

/** Pack versions no app may use (a bad publish). Published in the signed manifest; an app holding
 *  one of these drops it and goes back to its previous or bundled copy. Never remove an entry. */
export const REVOKED_PACK_VERSIONS: number[] = []

/** Kill switch: true publishes a manifest that sends every app back to the food data it was built
 *  with (and stops downloads) until it is false again. */
export const PACKS_DISABLED = false
