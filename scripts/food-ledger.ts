/**
 * The two committed food ledgers (docs/plans/food-data-pack.md §1, §2), read by check:foods,
 * check:pack and food:record. Run from the repo root, as npm does.
 *
 * - docs/data/food-names.json: `names`, every built-in food name that has shipped (reached main), or
 *   is recorded on its way there, sorted; and `retired`, names deliberately withdrawn. Usuals, recents
 *   and logs find foods by name, so a shipped name may never just disappear: a renamed food keeps its
 *   old name in `alias`, and a food taken out for good is listed in `retired` with the date, the
 *   reason and who signed it off (nutrition-accuracy). A retired name may be absent from the data, and
 *   is never a food's name or alias again (an old log must not resolve to a different food).
 *   `npm run food:record` adds new names, and drops a name that left the data only if it never
 *   reached main (it isn't in origin/main's ledger).
 * - docs/data/food-pack-versions.json: one row per manifest state (seq): the food data version, the
 *   SHA-256 of its content (packContent), schema, minApp, revoked list and kill switch, so a data
 *   change without a version bump, or a control change without a seq bump, is caught.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import type { Food } from '@/core/types'

export const NAMES_FILE = 'docs/data/food-names.json'
export const VERSIONS_FILE = 'docs/data/food-pack-versions.json'

/** One published manifest's state: `seq` goes up with each row; `content` is packContent's SHA-256. */
export interface VersionRow { seq: number; version: number; created: string; content: string; schema: number; minApp: number; revoked: number[]; disable: boolean }

/** A name withdrawn on purpose. `signedOff`: who approved it (nutrition-accuracy, and the person). */
export interface Retired { name: string; date: string; reason: string; signedOff: string }
export interface NamesLedger { names: string[]; retired: Retired[] }

const readJson = <T>(file: string, empty: T): T => {
  try { return JSON.parse(readFileSync(file, 'utf8')) as T } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return empty; throw e }
}
const asLedger = (raw: unknown): NamesLedger => {
  if (Array.isArray(raw)) return { names: raw as string[], retired: [] } // the first format: names only
  const o = (raw ?? {}) as Partial<NamesLedger>
  return { names: o.names ?? [], retired: o.retired ?? [] }
}
export const readLedger = (): NamesLedger => asLedger(readJson<unknown>(NAMES_FILE, {}))
export const readVersions = (): VersionRow[] => readJson<VersionRow[]>(VERSIONS_FILE, [])
export const sortNames = (names: Iterable<string>): string[] => [...new Set(names)].sort()
export const writeLedger = (l: NamesLedger) =>
  writeFileSync(NAMES_FILE, JSON.stringify({ retired: [...l.retired].sort((a, b) => (a.name < b.name ? -1 : 1)), names: sortNames(l.names) }, null, 1) + '\n')
export const writeVersions = (rows: VersionRow[]) => writeFileSync(VERSIONS_FILE, JSON.stringify(rows, null, 2) + '\n')

/** origin/main's ledger names, or null when it can't be read (no git, not fetched, or no ledger on main yet). */
export function mainNames(): Set<string> | null {
  try {
    const text = execFileSync('git', ['show', `origin/main:${NAMES_FILE}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    return new Set(asLedger(JSON.parse(text)).names)
  } catch { return null }
}

/** The ledger's problems for this data. */
export function nameProblems(foods: Food[], ledger: NamesLedger) {
  const names = new Set<string>(), aliases = new Set<string>()
  for (const f of foods) { names.add(f.n); for (const a of f.alias ?? []) aliases.add(a) }
  const retired = new Set(ledger.retired.map((r) => r.name))
  const known = new Set(ledger.names)
  return {
    /** shipped names no food has any more, and not retired */
    gone: ledger.names.filter((n) => !names.has(n) && !aliases.has(n) && !retired.has(n)),
    unrecorded: foods.map((f) => f.n).filter((n) => !known.has(n)),
    /** retired names back as a food's name or alias */
    revived: [...retired].filter((n) => names.has(n) || aliases.has(n)),
    badRetired: ledger.retired.filter((r) => !r.name || !/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? '') || !r.reason?.trim() || !r.signedOff?.trim()).map((r) => r.name || '(no name)'),
  }
}

/** Errors for check:foods / check:pack, with what to do about each. */
export function nameErrors(foods: Food[]): string[] {
  const ledger = readLedger()
  const out: string[] = []
  if (JSON.stringify(ledger.names) !== JSON.stringify(sortNames(ledger.names))) out.push(`${NAMES_FILE} names are not sorted or have duplicates (run npm run food:record)`)
  const { gone, unrecorded, revived, badRetired } = nameProblems(foods, ledger)
  for (const n of gone) out.push(`${n}: shipped (${NAMES_FILE}) but no built-in food has this name or alias. Names are IDs: keep it, put it in the renamed food's alias, or retire it (retired list, nutrition-accuracy sign-off). If it never reached main, npm run food:record drops it`)
  for (const n of revived) out.push(`${n}: retired, so it can't be a food's name or alias again (an old log would resolve to a different food)`)
  for (const n of badRetired) out.push(`${n}: a retired entry needs name, date (YYYY-MM-DD), reason and signedOff`)
  if (unrecorded.length) out.push(`${unrecorded.length} food name(s) not in ${NAMES_FILE} (run npm run food:record): ${unrecorded.slice(0, 5).join(', ')}${unrecorded.length > 5 ? '…' : ''}`)
  return out
}
