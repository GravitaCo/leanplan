/**
 * The built-in food database the app reads (docs/plans/food-data-pack.md §1, "App refactor"). It
 * starts as the data bundled at build time (FOODS, SOURCES); the native app may swap in a verified
 * food pack (apps/native/lib/platform/foodPack.ts). The web app never swaps, so it keeps the bundled
 * data.
 *
 * Read the foods through getFoods()/foodByName() at use time, never into a module constant, so a
 * swap reaches every reader. A swap changes the list's length, and `allFoods` indexes (isMine,
 * mineIndex) depend on it, so it only happens while no food sheet holds the data (holdFoods()).
 * subscribeFoods()/foodsRevision() let memoised lists and search indexes rebuild after one.
 */
import type { Food } from '@/core/types'
import { FOODS } from './foods'
import { SOURCES, type Source } from './sources'
import { FOOD_PACK_VERSION } from './packVersion'
import { isProtectedSource } from './pack'

/** The bundled sources, before any pack touched SOURCES. */
const BUNDLED_SOURCES: Record<string, Source> = { ...SOURCES }

/** Names (and the old names a renamed food keeps in `alias`) → food. A current name always wins. */
function index(list: Food[]): Map<string, Food> {
  const m = new Map<string, Food>()
  for (const f of list) m.set(f.n, f)
  for (const f of list) for (const a of f.alias ?? []) if (!m.has(a)) m.set(a, f)
  return m
}

let foods: Food[] = FOODS
let byName = index(foods)
let version = FOOD_PACK_VERSION
let revision = 0
let holds = 0
const listeners = new Set<() => void>()

/** Every built-in food, in the order search and "Common" rely on. */
export const getFoods = (): Food[] => foods
/** A built-in food by its name, or by a name it had before a rename. */
export const foodByName = (name: string): Food | undefined => byName.get(name)
/** The data version in use: the bundled FOOD_PACK_VERSION, or the pack's. */
export const foodsVersion = (): number => version
/** Goes up by one on every swap: a dependency for memoised lists and search indexes. */
export const foodsRevision = (): number => revision
/** The version the app was built with. */
export const BUNDLED_FOODS_VERSION = FOOD_PACK_VERSION

/** Called after every swap. Returns the unsubscribe. */
export function subscribeFoods(fn: () => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

/** A food sheet (or anything holding `allFoods` indexes) is open: no swap until it lets go. Returns
 *  the release, safe to call more than once. */
export function holdFoods(): () => void {
  holds++
  let done = false
  return () => { if (!done) { done = true; holds-- } }
}
export const foodsHeld = (): boolean => holds > 0

/**
 * Swaps the built-in data: a verified pack's foods and sources, or null to go back to the bundled
 * copy. Refused (false) while a food sheet holds the data; the caller tries again later. Pack sources
 * are laid over the bundled ones, so a key the user's own foods cite never disappears, and the
 * protected sources (off, label, shared-*: pack.ts isProtectedSource) are never replaced.
 */
export function swapFoods(next: { foods: Food[]; sources: Record<string, Source>; version: number } | null): boolean {
  if (holds > 0) return false
  const src: Record<string, Source> = { ...BUNDLED_SOURCES }
  if (next) for (const [k, s] of Object.entries(next.sources)) if (!isProtectedSource(k) && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') src[k] = s
  // SOURCES is the one object every source lookup reads (sources.ts), so it's updated in place
  for (const k of Object.keys(SOURCES)) delete SOURCES[k]
  Object.assign(SOURCES, src)
  foods = next ? next.foods : FOODS
  version = next ? next.version : FOOD_PACK_VERSION
  byName = index(foods)
  revision++
  for (const fn of [...listeners]) { try { fn() } catch { /* a listener's problem stays its own */ } }
  return true
}
