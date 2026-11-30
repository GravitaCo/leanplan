/**
 * The food pack's rules on the phone (docs/plans/food-data-pack.md §1), with every platform piece
 * passed in (files, fetch, SHA-256, Ed25519), so scripts/test-food-pack.ts runs them in Node.
 * ./foodPack.ts wires them to expo-file-system, expo-crypto, @noble/ed25519 and the app's lifecycle.
 *
 * Nothing here is ever on a launch, search or save path: the caller runs it after first paint and on
 * return to the foreground, and any failure leaves the data in use as it is.
 *
 * Files (in the pack folder): `current.json` and `previous.json` (verified packs), `incoming.json`
 * (a download being checked) and `meta.json` (what each file should be, the manifest's ETag, when we
 * last checked, the signed revoked list and kill switch).
 *
 * A pack is installed only when all of these hold: the manifest parses, is signed by a key the app
 * trusts, its schema and minApp are ones this app reads, its version is above both the bundled copy
 * and the installed one and isn't revoked; then the pack's size and SHA-256 match the manifest, and
 * parsePack accepts it (shape, validateFoods, no logging drift). Only then does `current` become
 * `previous` and the download become `current`. Loading re-checks the hash and the parse, and falls
 * back from `current` to `previous` to the bundled data.
 */
import { manifestMessage, MANIFEST_MAX_BYTES, PACK_APP_LEVEL, PACK_MAX_BYTES, PACK_SCHEMA, parseManifest, parsePack, type FoodPack, type PackManifest } from '@/core/data/pack'
import { isPackKey } from '@/core/data/packKeys'

export const PACK_BASE = 'https://app.tilo.fit/packs/'
/** At most one manifest check a day (Benn, 30 Nov 2026: foreground checks only). */
export const CHECK_EVERY_MS = 24 * 60 * 60 * 1000
/** After a network failure, wait this long before trying again. */
export const RETRY_AFTER_MS = 60 * 60 * 1000

export interface PackFs {
  /** a file's text, or null if it isn't there */
  read(name: string): Promise<string | null>
  write(name: string, text: string): Promise<void>
  /** renames, replacing any file already at `to` */
  move(from: string, to: string): Promise<void>
  remove(name: string): Promise<void>
}

export interface PackResponse {
  status: number
  headers: { get(name: string): string | null }
  text(): Promise<string>
}

export interface PackDeps {
  fs: PackFs
  fetch(url: string, init: { headers: Record<string, string> }): Promise<PackResponse>
  /** SHA-256 (lower-case hex) of the text's UTF-8 bytes */
  sha256(text: string): Promise<string>
  /** Ed25519: does `sig` (hex) sign `message`'s UTF-8 bytes under `publicKey` (hex)? */
  verify(sig: string, message: string, publicKey: string): Promise<boolean>
  now(): number
  /** the public keys the app trusts (src/core/data/packKeys.ts) */
  keys: readonly string[]
  /** the version of the foods bundled in this build */
  bundledVersion: number
  base?: string
}

interface Installed { version: number; sha256: string; manifest: PackManifest }
export interface PackMeta {
  current?: Installed
  previous?: Installed
  /** the manifest's ETag, and the build it was seen by (a new build or key asks afresh) */
  etag?: string
  etagFor?: string
  checkedAt?: number
  failedAt?: number
  /** from the last signed manifest */
  revoked?: number[]
  disabled?: boolean
}

export type CheckOutcome =
  | 'throttled' | 'offline' | 'unchanged' | 'installed' | 'disabled'
  | 'rejected:manifest' | 'rejected:no-key' | 'rejected:signature' | 'rejected:schema' | 'rejected:app' | 'rejected:revoked'
  | 'rejected:too-big' | 'rejected:size' | 'rejected:hash' | 'rejected:invalid'

export interface CheckResult {
  outcome: CheckOutcome
  /** what the app should use may have changed: load it again (loadInstalled) */
  changed: boolean
  detail?: string
}

const META = 'meta.json'
const CURRENT = 'current.json'
const PREVIOUS = 'previous.json'
const INCOMING = 'incoming.json'

/** The UTF-8 bytes of a string (Hermes has no TextDecoder to go the other way, so we only count). */
export function utf8Length(s: string): number {
  let n = 0
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    if (c < 0x80) n += 1
    else if (c < 0x800) n += 2
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) { n += 4; i++ }
    else n += 3
  }
  return n
}

export async function readMeta(fs: PackFs): Promise<PackMeta> {
  try {
    const t = await fs.read(META)
    const m = t ? JSON.parse(t) : {}
    return m && typeof m === 'object' && !Array.isArray(m) ? (m as PackMeta) : {}
  } catch { return {} }
}
const writeMeta = (fs: PackFs, m: PackMeta) => fs.write(META, JSON.stringify(m))

/** Is the manifest signed by a trusted key? A placeholder key trusts nothing. */
export async function manifestTrusted(m: PackManifest, keys: readonly string[], verify: PackDeps['verify']): Promise<boolean> {
  const msg = manifestMessage(m)
  for (const k of keys.filter(isPackKey)) {
    try { if (await verify(m.sig, msg, k)) return true } catch { /* not this key */ }
  }
  return false
}

/** The installed version the app should be using per meta (no file read), or null for the bundled. */
export function wantedVersion(meta: PackMeta, bundledVersion: number): number | null {
  if (meta.disabled) return null
  const ok = (x?: Installed) => !!x && x.version > bundledVersion && !(meta.revoked ?? []).includes(x.version)
  return ok(meta.current) ? meta.current!.version : ok(meta.previous) ? meta.previous!.version : null
}

/**
 * The pack the app should use, re-checked from disk: `current`, else `previous`, else null (the
 * bundled foods). Skipped while the kill switch is on, and for a revoked or not-newer version.
 */
export async function loadInstalled(deps: PackDeps): Promise<FoodPack | null> {
  const meta = await readMeta(deps.fs)
  if (meta.disabled) return null
  for (const [file, rec] of [[CURRENT, meta.current], [PREVIOUS, meta.previous]] as const) {
    if (!rec || rec.version <= deps.bundledVersion || (meta.revoked ?? []).includes(rec.version)) continue
    try {
      const text = await deps.fs.read(file)
      if (text == null || (await deps.sha256(text)) !== rec.sha256) continue
      if (!(await manifestTrusted(rec.manifest, deps.keys, deps.verify)) || rec.manifest.sha256 !== rec.sha256) continue
      const parsed = parsePack(text, { version: rec.version })
      if ('pack' in parsed) return parsed.pack
    } catch { /* try the next one */ }
  }
  return null
}

/**
 * One check for a newer pack: the manifest (conditional GET), then, if it's newer and trusted, the
 * pack, verified before it's installed. Never throws.
 */
export async function checkForUpdate(deps: PackDeps, opts: { force?: boolean } = {}): Promise<CheckResult> {
  const { fs } = deps
  const base = deps.base ?? PACK_BASE
  const now = deps.now()
  let meta: PackMeta
  try { meta = await readMeta(fs) } catch { meta = {} }
  if (!opts.force) {
    if (meta.checkedAt && now - meta.checkedAt >= 0 && now - meta.checkedAt < CHECK_EVERY_MS) return { outcome: 'throttled', changed: false }
    if (meta.failedAt && now - meta.failedAt >= 0 && now - meta.failedAt < RETRY_AFTER_MS) return { outcome: 'throttled', changed: false }
  }
  const etagFor = `${deps.bundledVersion}|${deps.keys.join(',')}|${PACK_SCHEMA}|${PACK_APP_LEVEL}`
  const save = async (patch: PackMeta) => { meta = { ...meta, ...patch }; try { await writeMeta(fs, meta) } catch { /* next time */ } }
  const offline = async (detail: string): Promise<CheckResult> => { await save({ failedAt: now }); return { outcome: 'offline', changed: false, detail } }
  /** a definitive answer for this manifest: remember its ETag so it isn't fetched again until it changes */
  const settle = async (outcome: CheckOutcome, etag: string | null, extra: PackMeta = {}, changed = false, detail?: string): Promise<CheckResult> => {
    await save({ ...extra, checkedAt: now, failedAt: undefined, etag: etag ?? undefined, etagFor: etag ? etagFor : undefined })
    return { outcome, changed, detail }
  }

  // ── the manifest ──
  let res: PackResponse
  try {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (meta.etag && meta.etagFor === etagFor) headers['If-None-Match'] = meta.etag
    res = await deps.fetch(base + 'manifest.json', { headers })
  } catch (e) { return offline(String(e)) }
  if (res.status === 304) return settle('unchanged', meta.etag ?? null)
  if (res.status !== 200) return offline(`manifest HTTP ${res.status}`)
  const etag = res.headers.get('etag')
  let mtext: string
  try {
    if (Number(res.headers.get('content-length') ?? 0) > MANIFEST_MAX_BYTES) return settle('rejected:manifest', etag, {}, false, 'too big')
    mtext = await res.text()
  } catch (e) { return offline(String(e)) }
  if (utf8Length(mtext) > MANIFEST_MAX_BYTES) return settle('rejected:manifest', etag, {}, false, 'too big')
  let raw: unknown
  try { raw = JSON.parse(mtext) } catch { return settle('rejected:manifest', etag, {}, false, 'not JSON') }
  const pm = parseManifest(raw)
  if ('error' in pm) return settle('rejected:manifest', etag, {}, false, pm.error)
  const m = pm.manifest
  if (!deps.keys.some(isPackKey)) return settle('rejected:no-key', etag)
  if (!(await manifestTrusted(m, deps.keys, deps.verify))) return settle('rejected:signature', etag)

  // signed from here on: the kill switch and the revoked list apply whatever the pack is
  const wantedBefore = wantedVersion(meta, deps.bundledVersion)
  const control: PackMeta = { revoked: m.revoked, disabled: m.disable }
  const controlChanged = wantedVersion({ ...meta, ...control }, deps.bundledVersion) !== wantedBefore
  if (m.disable) return settle('disabled', etag, control, controlChanged)
  if (m.schema > PACK_SCHEMA) return settle('rejected:schema', etag, control, controlChanged)
  if (m.minApp > PACK_APP_LEVEL) return settle('rejected:app', etag, control, controlChanged)
  if (m.revoked.includes(m.version)) return settle('rejected:revoked', etag, control, controlChanged)
  const have = Math.max(deps.bundledVersion, meta.current?.version ?? 0)
  if (m.version <= have) return settle('unchanged', etag, control, controlChanged)
  if (m.bytes > PACK_MAX_BYTES) return settle('rejected:too-big', etag, control, controlChanged)

  // ── the pack ──
  let ptext: string
  try {
    const pres = await deps.fetch(base + m.url, { headers: {} })
    if (pres.status !== 200) return offline(`pack HTTP ${pres.status}`)
    if (Number(pres.headers.get('content-length') ?? 0) > PACK_MAX_BYTES) return settle('rejected:too-big', etag, control, controlChanged)
    ptext = await pres.text()
  } catch (e) { return offline(String(e)) }
  if (utf8Length(ptext) !== m.bytes) return settle('rejected:size', etag, control, controlChanged)
  if ((await deps.sha256(ptext)) !== m.sha256) return settle('rejected:hash', etag, control, controlChanged)
  const parsed = parsePack(ptext, { version: m.version })
  if ('error' in parsed) return settle('rejected:invalid', etag, control, controlChanged, parsed.error)

  // ── install: incoming → current, the old current → previous; meta last ──
  try {
    await fs.write(INCOMING, ptext)
    const prev = meta.current
    if (prev && (await fs.read(CURRENT)) != null) await fs.move(CURRENT, PREVIOUS)
    await fs.move(INCOMING, CURRENT)
    return settle('installed', etag, { ...control, current: { version: m.version, sha256: m.sha256, manifest: m }, previous: prev ?? meta.previous }, true)
  } catch (e) {
    try { await fs.remove(INCOMING) } catch { /* nothing to clean */ }
    return offline(`install: ${String(e)}`)
  }
}
