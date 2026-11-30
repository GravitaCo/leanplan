/**
 * Food data validation: the gate every food passes before it ships, whether it's in the
 * bundled database or (later) a downloaded food pack. Pure TS, so the same rules run in
 * `npm run check:foods` and on device.
 */
import type { Food } from '@/core/types'
import { checkPer100 } from '@/core/domain/checks'
import { scaleStored } from '@/core/domain/nutrition'
import { buildEntry, scaleEntry } from '@/core/domain/estimate'
import { DEFAULT_PROFILE } from './constants'
import { SOURCES, type Source } from './sources'

/** Published macros are given to 0.1 g, so the app may differ by no more than that. */
const MACRO_TOL = 0.1 + 1e-9

/**
 * The guardrail against "stored values right, screen wrong": when a source publishes its own
 * figure for an amount, scaling the stored values to that amount must reproduce it (kcal to
 * the unit, macros to 0.1 g). Returns the problems, or [] if the food reproduces its source.
 */
export function refMismatches(f: Food): string[] {
  if (!f.ref) return []
  // the stored values themselves, not the published figure scaleFood substitutes at this amount
  const s = scaleStored(f, f.ref.g)
  const out: string[] = []
  // the default serving is what users tap: it must be the published amount itself, unless the
  // name states a pack size ("…500ml") and the serving is that size. A rounded portion
  // (119.5 g stored as 120 g) is exactly the bacon-roll bug.
  // (A per-100 reference, like a pack label's column, doesn't constrain the serving.)
  const pack = f.n.match(/(\d+(?:\.\d+)?)\s*(ml|g)$/)
  const perBasis = f.ref.g === (f.each ? 1 : 100)
  if (!perBasis && f.g !== f.ref.g && !(pack && +pack[1] === f.g)) out.push(`default serving ${f.g} differs from the published amount ${f.ref.g}`)
  if (Math.round(s.k) !== Math.round(f.ref.k)) out.push(`${f.ref.g} ${f.each ? 'item' : f.ml ? 'ml' : 'g'} shows ${Math.round(s.k)} kcal, source says ${f.ref.k}`)
  for (const m of ['p', 'c', 'f'] as const) {
    const want = f.ref[m]
    if (want !== undefined && Math.abs(s[m] - want) > MACRO_TOL) out.push(`${m} ${Math.round(s[m] * 10) / 10} g vs source ${want} g`)
  }
  return out
}

export interface FoodReport {
  errors: string[]
  /** real but explainable issues, e.g. alcohol calories the macros don't cover */
  warnings: string[]
  /** foods with no cited source yet (shown in the app as "Source not yet checked") */
  unsourced: string[]
}

/** `sources`: the bundled SOURCES, or a food pack's own (a new chain brings a new source key). */
export function validateFoods(foods: Food[], sources: Record<string, Source> = SOURCES): FoodReport {
  const errors: string[] = [], warnings: string[] = [], unsourced: string[] = []
  const seen = new Set<string>()
  for (const f of foods) {
    const id = f.n || '(no name)'
    if (!f.n?.trim()) errors.push(`${id}: missing name`)
    const key = f.n?.trim().toLowerCase()
    if (key && seen.has(key)) errors.push(`${id}: duplicate name`)
    if (key) seen.add(key)
    if (![f.k, f.p, f.c, f.f, f.g].every((x) => typeof x === 'number' && Number.isFinite(x))) { errors.push(`${id}: non-numeric value`); continue }
    if (!(f.g > 0)) errors.push(`${id}: serving must be > 0`)
    if (f.each && f.ml) errors.push(`${id}: can't be both per item and per ml`)
    if (f.src) {
      const s = sources[f.src.split(':')[0]]
      if (!s) errors.push(`${id}: unknown source "${f.src}"`)
      // menu-label sources publish per-portion or per-item figures: those must be recorded
      else if (s.err && !s.estimate && !s.perHundred && !f.ref) errors.push(`${id}: ${s.label} food has no published figure (ref) to check against`)
    } else unsourced.push(id)
    for (const m of refMismatches(f)) errors.push(`${id}: doesn't match its source: ${m}`)
    for (const c of checkPer100(f, { k: true, macros: true }, !!f.each)) {
      ;(c.level === 'warn' ? errors : warnings).push(`${id}: ${c.msg}`)
    }
  }
  return { errors, warnings, unsourced }
}

/**
 * No rounding drift anywhere in the logging path: one serving, a fractional amount and an edit (x1.5)
 * must equal the exact maths to the stored precision (0.1 kcal). Returns "<food> <case>" for each
 * miss. `npm test` runs it on the bundled foods, `check:pack` and the phone on a parsed pack.
 */
export function loggingDrift(foods: Food[]): string[] {
  const drift: string[] = []
  const opts = { custom: false, fat: null, askFat: false }
  const exact = (f: Food, amt: number) => (f.k * amt) / (f.each ? 1 : 100)
  // written as "not within", so a NaN anywhere counts as drift
  const off = (a: number, b: number) => !(Math.abs(a - b) <= 0.051)
  for (const f of foods) {
    const one = buildEntry(f, { mode: 'serv', serv: 1 }, 'lunch', DEFAULT_PROFILE, opts).entry
    if (off(one.k, exact(f, f.g))) drift.push(`${f.n} serving`)
    if (!f.each) {
      const frac = buildEntry(f, { mode: 'g', grams: 123.4, learned: null }, 'lunch', DEFAULT_PROFILE, opts).entry
      if (off(frac.k, exact(f, 123.4))) drift.push(`${f.n} 123.4 g`)
    }
    const edited = scaleEntry(one, 1.5)
    if (off(edited.k, one.k * 1.5)) drift.push(`${f.n} edit x1.5`)
  }
  return drift
}
