/**
 * The two committed food ledgers (docs/plans/food-data-pack.md §1, §2), read by check:foods,
 * check:pack and food:record. Run from the repo root, as npm does.
 *
 * - docs/data/food-names.json: every built-in food name ever shipped, sorted. Usuals, recents and
 *   logs find foods by name, so a name may never disappear: a renamed food keeps its old name in
 *   `alias`. A new name is added with `npm run food:record`.
 * - docs/data/food-pack-versions.json: one row per manifest state (seq): the food data version, the
 *   SHA-256 of its content (packContent), schema, minApp, revoked list and kill switch, so a data
 *   change without a version bump, or a control change without a seq bump, is caught.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import type { Food } from '@/core/types'

export const NAMES_FILE = 'docs/data/food-names.json'
export const VERSIONS_FILE = 'docs/data/food-pack-versions.json'

/** One published manifest's state: `seq` goes up with each row; `content` is packContent's SHA-256. */
export interface VersionRow { seq: number; version: number; created: string; content: string; schema: number; minApp: number; revoked: number[]; disable: boolean }

const readJson = <T>(file: string, empty: T): T => {
  try { return JSON.parse(readFileSync(file, 'utf8')) as T } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return empty; throw e }
}
export const readNames = (): string[] => readJson<string[]>(NAMES_FILE, [])
export const readVersions = (): VersionRow[] => readJson<VersionRow[]>(VERSIONS_FILE, [])
export const sortNames = (names: Iterable<string>): string[] => [...new Set(names)].sort()
export const writeNames = (names: string[]) => writeFileSync(NAMES_FILE, JSON.stringify(sortNames(names), null, 1) + '\n')
export const writeVersions = (rows: VersionRow[]) => writeFileSync(VERSIONS_FILE, JSON.stringify(rows, null, 2) + '\n')

/** The ledger's problems for this data: names that disappeared (errors) and names not yet recorded. */
export function nameProblems(foods: Food[], ledger: string[]): { gone: string[]; unrecorded: string[] } {
  const live = new Set<string>()
  for (const f of foods) { live.add(f.n); for (const a of f.alias ?? []) live.add(a) }
  const known = new Set(ledger)
  return {
    gone: ledger.filter((n) => !live.has(n)),
    unrecorded: foods.map((f) => f.n).filter((n) => !known.has(n)),
  }
}

/** Errors for check:foods / check:pack, with what to do about each. */
export function nameErrors(foods: Food[]): string[] {
  const ledger = readNames()
  const out: string[] = []
  if (JSON.stringify(ledger) !== JSON.stringify(sortNames(ledger))) out.push(`${NAMES_FILE} is not sorted or has duplicates (run npm run food:record)`)
  const { gone, unrecorded } = nameProblems(foods, ledger)
  for (const n of gone) out.push(`${n}: shipped before (${NAMES_FILE}) but no built-in food has this name or alias. Names are IDs: keep it, or put it in the renamed food's alias`)
  if (unrecorded.length) out.push(`${unrecorded.length} food name(s) not in ${NAMES_FILE} (run npm run food:record): ${unrecorded.slice(0, 5).join(', ')}${unrecorded.length > 5 ? '…' : ''}`)
  return out
}
