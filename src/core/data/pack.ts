/**
 * The food data pack's format (docs/plans/food-data-pack.md §1): what `scripts/build-food-pack.ts`
 * writes and what the native app (apps/native/lib/platform/foodPack.ts) accepts. Pure TS and
 * platform-free: hashing and signatures are done by the caller (node:crypto in CI, expo-crypto and
 * @noble/ed25519 on the phone), so the same rules run in both.
 *
 * - `packs/foods-<sha256>.json`: {schema, version, created, count, sources, foods}. Hash-named, so a
 *   published file never changes.
 * - `packs/manifest.json`: {schema, seq, version, url, sha256, bytes, minApp, sig, revoked, disable}.
 *   `sig` is an Ed25519 signature (hex) over manifestMessage(): every other field, the kill switch
 *   included. `seq` goes up with every manifest that differs from the last one published
 *   (packVersion.ts, enforced by check:pack), and a phone ignores any manifest below the highest
 *   `seq` it has seen, so an old signed manifest can't be replayed to undo a revoke or the kill switch.
 */
import type { Food, FoodCategory, FoodRef } from '@/core/types'
import { SOURCES, type Source } from './sources'
import { loggingDrift, validateFoods } from './validate'

/** The pack format this code writes and reads. A pack with a higher schema is refused. */
export const PACK_SCHEMA = 1
/** What this app can read beyond the schema: a manifest whose `minApp` is higher is ignored. */
export const PACK_APP_LEVEL = 1
/** No pack (or manifest) bigger than this is downloaded or parsed. */
export const PACK_MAX_BYTES = 5 * 1024 * 1024
/** The manifest is small; anything bigger is refused before parsing. */
export const MANIFEST_MAX_BYTES = 64 * 1024

export interface FoodPack {
  schema: number
  version: number
  /** the day this version was recorded (packVersion.ts), so the bytes are the same on every build */
  created: string
  count: number
  sources: Record<string, Source>
  foods: Food[]
}

export interface PackManifest {
  schema: number
  /** goes up with every published manifest that differs from the last (PACK_MANIFEST_SEQ) */
  seq: number
  version: number
  /** the pack's file name, `foods-<sha256>.json`, next to the manifest (never another host) */
  url: string
  sha256: string
  bytes: number
  minApp: number
  /** Ed25519 signature over manifestMessage(), 128 hex characters ('' when unsigned) */
  sig: string
  /** pack versions no app may use */
  revoked: number[]
  /** kill switch: every app goes back to its bundled copy */
  disable: boolean
}

/** The keys a built-in food may carry in a pack, in the order they're written. Anything else (a
 *  custom food's id, sync flags, doubt…) is never written and is dropped on reading. check:pack fails
 *  if a built-in food carries a key missing from this list, so a new field is added here on purpose. */
export const PACK_FOOD_KEYS = ['n', 'k', 'p', 'c', 'f', 'g', 'ml', 'each', 'src', 'ref', 'cat', 'cook', 'barcode', 'eat', 'aka', 'alias', 'gone'] as const
const REF_KEYS = ['g', 'k', 'p', 'c', 'f'] as const
const SOURCE_KEYS = ['label', 'url', 'err', 'estimate', 'perHundred'] as const
const CATS: FoodCategory[] = ['meat', 'fish', 'eggs', 'dairy', 'grains', 'potato', 'veg', 'fruit', 'fats', 'sauces', 'ready', 'fastfood', 'snacks', 'drinks']

const pick = <K extends string>(o: Record<string, unknown>, keys: readonly K[]): Record<string, unknown> => {
  const out: Record<string, unknown> = {}
  for (const k of keys) if (o[k] !== undefined) out[k] = o[k]
  return out
}

/** A food as the pack stores it: the allowed keys only, in a fixed order. */
export function packFood(f: Food): Food {
  const out = pick(f as unknown as Record<string, unknown>, PACK_FOOD_KEYS) as unknown as Food
  if (f.ref) out.ref = pick(f.ref as unknown as Record<string, unknown>, REF_KEYS) as unknown as FoodRef
  return out
}

/** Source keys a pack never carries or replaces: Tilo's shared-list tiers (`shared-*`) and the
 *  sources of the user's own foods (`off`, `label`) are app logic, so their margins stay the app's. */
export const isProtectedSource = (k: string): boolean => k.startsWith('shared-') || k === 'off' || k === 'label'
/** Keys that would reach an object's prototype; never accepted from a pack. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/** Sources as the pack stores them, in their own key order, without the protected ones. */
export function packSources(sources: Record<string, Source>): Record<string, Source> {
  const out: Record<string, Source> = {}
  for (const [k, s] of Object.entries(sources)) if (!isProtectedSource(k)) out[k] = pick(s as unknown as Record<string, unknown>, SOURCE_KEYS) as unknown as Source
  return out
}

/** The data a version stands for (no version or date), as one string: its hash is what
 *  docs/data/food-pack-versions.json records, so a change without a version bump is caught. */
export function packContent(foods: Food[], sources: Record<string, Source>): string {
  return JSON.stringify({ sources: packSources(sources), foods: foods.map(packFood) })
}

/** The pack file's text. Deterministic: the same data, version and date give the same bytes. */
export function packText(foods: Food[], sources: Record<string, Source>, version: number, created: string): string {
  const pack: FoodPack = { schema: PACK_SCHEMA, version, created, count: foods.length, sources: packSources(sources), foods: foods.map(packFood) }
  return JSON.stringify(pack)
}

export const packFileName = (sha256: string): string => `foods-${sha256}.json`

/** The exact bytes the manifest signature covers: every field but `sig`, in a fixed order. */
export function manifestMessage(m: Omit<PackManifest, 'sig'>): string {
  return 'tilo-food-pack-manifest-v2\n' + JSON.stringify([m.schema, m.seq, m.version, m.url, m.sha256, m.bytes, m.minApp, m.revoked, m.disable])
}

// ───────────────────────── reading (the phone, and check:pack) ─────────────────────────

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x)
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const isHex = (x: unknown, len: number): x is string => typeof x === 'string' && x.length === len && /^[0-9a-f]+$/.test(x)

/** A manifest from its JSON, or why it's refused. Signature and versions are checked by the caller. */
export function parseManifest(raw: unknown): { manifest: PackManifest } | { error: string } {
  if (!isObj(raw)) return { error: 'manifest: not an object' }
  const { schema, seq, version, url, sha256, bytes, minApp, sig, revoked, disable } = raw
  if (!isInt(schema) || schema < 1) return { error: 'manifest: bad schema' }
  if (!isInt(seq) || seq < 1) return { error: 'manifest: bad seq' }
  if (!isInt(version) || version < 1) return { error: 'manifest: bad version' }
  if (!isHex(sha256, 64)) return { error: 'manifest: bad sha256' }
  if (url !== packFileName(sha256)) return { error: 'manifest: url is not the pack’s own hash name' }
  if (!isInt(bytes) || bytes < 1) return { error: 'manifest: bad size' }
  if (!isInt(minApp) || minApp < 1) return { error: 'manifest: bad minApp' }
  if (!isHex(sig, 128)) return { error: 'manifest: unsigned' }
  if (!Array.isArray(revoked) || !revoked.every(isInt)) return { error: 'manifest: bad revoked list' }
  if (typeof disable !== 'boolean') return { error: 'manifest: bad disable flag' }
  return { manifest: { schema, seq, version, url, sha256, bytes, minApp, sig, revoked: [...revoked], disable } }
}

const strArr = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string' && s.length > 0)

/** One food's shape: what the app's code may rely on. Returns the problem, or null. */
function foodShape(x: unknown): string | null {
  if (!isObj(x)) return 'not an object'
  if (typeof x.n !== 'string' || !x.n.trim()) return 'no name'
  for (const m of ['k', 'p', 'c', 'f', 'g'] as const) if (!isNum(x[m]) || (x[m] as number) < 0) return `bad ${m}`
  for (const b of ['ml', 'each', 'cook'] as const) if (x[b] !== undefined && typeof x[b] !== 'boolean') return `bad ${b}`
  if (x.eat !== undefined && x.eat !== true) return 'bad eat'
  if (x.src !== undefined && (typeof x.src !== 'string' || !x.src)) return 'bad src'
  if (x.cat !== undefined && !CATS.includes(x.cat as FoodCategory)) return 'bad cat'
  if (x.barcode !== undefined && !(typeof x.barcode === 'string' && /^\d{8,14}$/.test(x.barcode))) return 'bad barcode'
  if (x.aka !== undefined && !strArr(x.aka)) return 'bad aka'
  if (x.alias !== undefined && !strArr(x.alias)) return 'bad alias'
  if (x.gone !== undefined && !(typeof x.gone === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.gone))) return 'bad gone date'
  if (x.ref !== undefined) {
    const r = x.ref
    if (!isObj(r) || !isNum(r.g) || !(r.g > 0) || !isNum(r.k)) return 'bad ref'
    for (const m of ['p', 'c', 'f'] as const) if (r[m] !== undefined && !isNum(r[m])) return 'bad ref'
  }
  return null
}

function sourceShape(x: unknown): string | null {
  if (!isObj(x)) return 'not an object'
  if (typeof x.label !== 'string' || !x.label) return 'no label'
  if (typeof x.url !== 'string' || !(x.url === '' || x.url.startsWith('https://'))) return 'bad url'
  if (x.err !== undefined && !(isNum(x.err) && x.err >= 0 && x.err < 1)) return 'bad err'
  if (x.estimate !== undefined && x.estimate !== true) return 'bad estimate'
  if (x.perHundred !== undefined && x.perHundred !== true) return 'bad perHundred'
  return null
}

/**
 * A pack from its text, checked the way the phone checks it before using it: the schema, that it is
 * the version the manifest names, every food's and source's shape, then the same food rules as
 * `check:foods` (validateFoods) and the logging path (no rounding drift). Unknown keys are dropped.
 * Hash and signature are checked before this, by the caller.
 */
export function parsePack(text: string, expect?: { version: number }): { pack: FoodPack } | { error: string } {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { error: 'pack: not JSON' } }
  if (!isObj(raw)) return { error: 'pack: not an object' }
  if (!isInt(raw.schema) || raw.schema < 1) return { error: 'pack: bad schema' }
  if (raw.schema > PACK_SCHEMA) return { error: `pack: schema ${raw.schema} is newer than this app reads (${PACK_SCHEMA})` }
  if (!isInt(raw.version) || raw.version < 1) return { error: 'pack: bad version' }
  if (expect && raw.version !== expect.version) return { error: `pack: version ${raw.version}, manifest says ${expect.version}` }
  if (typeof raw.created !== 'string') return { error: 'pack: bad date' }
  if (!isObj(raw.sources)) return { error: 'pack: no sources' }
  if (!Array.isArray(raw.foods) || !raw.foods.length) return { error: 'pack: no foods' }
  if (raw.count !== raw.foods.length) return { error: 'pack: count does not match' }
  const sources: Record<string, Source> = {}
  for (const [k, s] of Object.entries(raw.sources)) {
    if (UNSAFE_KEYS.has(k)) return { error: `pack: source key ${k}` }
    if (isProtectedSource(k)) continue
    const bad = sourceShape(s)
    if (bad) return { error: `pack: source ${k}: ${bad}` }
    sources[k] = pick(s as Record<string, unknown>, SOURCE_KEYS) as unknown as Source
  }
  const foods: Food[] = []
  for (const f of raw.foods) {
    if (isObj(f) && Object.keys(f).some((k) => UNSAFE_KEYS.has(k))) return { error: 'pack: food with an unsafe key' }
    if (isObj(f) && isObj(f.ref) && Object.keys(f.ref).some((k) => UNSAFE_KEYS.has(k))) return { error: 'pack: food with an unsafe key' }
    const bad = foodShape(f)
    if (bad) return { error: `pack: food ${isObj(f) && typeof f.n === 'string' ? f.n : '?'}: ${bad}` }
    foods.push(packFood(f as unknown as Food))
  }
  const errors = packFoodErrors(foods, sources)
  if (errors.length) return { error: `pack: ${errors.length} food error(s): ${errors.slice(0, 3).join('; ')}` }
  return { pack: { schema: raw.schema, version: raw.version, created: raw.created, count: foods.length, sources, foods } }
}

/** The food rules a pack must pass: validateFoods against the pack's own sources (with the app's
 *  protected ones, which a pack never carries), plus no rounding drift through the logging path. */
export function packFoodErrors(foods: Food[], sources: Record<string, Source>): string[] {
  const all: Record<string, Source> = { ...sources }
  for (const [k, s] of Object.entries(SOURCES)) if (isProtectedSource(k)) all[k] = s
  return [...validateFoods(foods, all).errors, ...loggingDrift(foods).map((d) => `${d}: drifts through the logging path`)]
}
