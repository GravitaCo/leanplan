/**
 * The food pack's rules on the phone (docs/plans/food-data-pack.md §1), with every platform piece
 * passed in (files, network, SHA-256, Ed25519), so scripts/test-food-pack.ts runs them in Node.
 * ./foodPack.ts wires them to expo-file-system, expo/fetch, expo-crypto, @noble/ed25519 and the
 * app's lifecycle.
 *
 * Nothing here is ever on a launch, search or save path: the caller runs it after first paint and on
 * return to the foreground, and any failure leaves the data in use as it is.
 *
 * Files (in the pack folder): `current.json` and `previous.json` (verified packs), `incoming.json`
 * (a download being checked) and `meta.json` (what each file should be, when we last tried and
 * checked, the highest manifest `seq` seen, the revoked list and the kill switch). No ETag is kept or
 * sent: the manifest is a plain GET at most once a day, so nothing the server hands out is ever echoed
 * back (compliance register item 50(f)).
 *
 * A manifest counts only when it parses and is signed by a key the app trusts, and its `seq` isn't
 * below the highest seen or the one this build was made with (an old signed manifest replayed can't
 * undo a revoke or the kill switch).
 * The revoked list only grows (the union of every one seen). A pack is installed only when its
 * schema and minApp are ones this app reads, its version is above both the bundled copy and the
 * installed one still allowed, and isn't revoked; then the download stays under the size cap, its
 * size and SHA-256 match the manifest, and parsePack accepts it (shape, validateFoods, no logging
 * drift). Only then does `current` become `previous` and the download become `current`. Loading
 * re-checks the hash and the parse, and falls back from `current` to `previous` to the bundled data.
 */
import { manifestMessage, MANIFEST_MAX_BYTES, PACK_APP_LEVEL, PACK_MAX_BYTES, PACK_SCHEMA, parseManifest, parsePack, type FoodPack, type PackManifest } from '@/core/data/pack'
import { isPackKey } from '@/core/data/packKeys'

export const PACK_BASE = 'https://app.tilo.fit/packs/'
/** At most one manifest check a day (Benn, 30 Nov 2026: foreground checks only). */
export const CHECK_EVERY_MS = 24 * 60 * 60 * 1000
/** After a failed (or interrupted) attempt, wait this long before trying again. */
export const RETRY_AFTER_MS = 60 * 60 * 1000

export interface PackFs {
  /** a file's text, or null if it isn't there */
  read(name: string): Promise<string | null>
  write(name: string, text: string): Promise<void>
  /** renames, replacing any file already at `to` */
  move(from: string, to: string): Promise<void>
  remove(name: string): Promise<void>
  /** a file's size in bytes, or null if it isn't there */
  size(name: string): Promise<number | null>
}

export interface ManifestResponse {
  status: number
  /** the body, read up to the limit (200 only) */
  text?: string
  /** the body went past the limit and was abandoned */
  tooBig?: boolean
}

export interface PackDeps {
  fs: PackFs
  /** GET the manifest, reading at most `maxBytes` of body. Throws when the network fails. */
  getManifest(url: string, headers: Record<string, string>, maxBytes: number): Promise<ManifestResponse>
  /** Downloads `url` into the pack folder as `name`, stopping (and deleting it) past `maxBytes`.
   *  Throws when the network fails or the status isn't 2xx. */
  download(url: string, name: string, maxBytes: number): Promise<'ok' | 'too-big'>
  /** SHA-256 (lower-case hex) of the text's UTF-8 bytes */
  sha256(text: string): Promise<string>
  /** Ed25519: does `sig` (hex) sign `message`'s UTF-8 bytes under `publicKey` (hex)? */
  verify(sig: string, message: string, publicKey: string): Promise<boolean>
  now(): number
  /** the public keys the app trusts (src/core/data/packKeys.ts) */
  keys: readonly string[]
  /** the version of the foods bundled in this build */
  bundledVersion: number
  /** the manifest seq this build was made with (PACK_MANIFEST_SEQ): the floor for any manifest */
  bundledSeq: number
  base?: string
}

interface Installed {
  version: number
  sha256: string
  manifest: PackManifest
  /** the stored pack failed its check on loading (missing or changed file, a key this build no longer
   *  trusts, or a parse failure): never loaded or re-checked again, not counted as installed, so the
   *  same version can be downloaded afresh (e.g. signed with a rotated key) */
  bad?: 'file' | 'key' | 'parse'
}
export interface PackMeta {
  current?: Installed
  previous?: Installed
  checkedAt?: number
  /** set before every network attempt and cleared by a definitive answer, so a crash or a failure
   *  waits RETRY_AFTER_MS instead of trying again at once */
  failedAt?: number
  /** the highest manifest seq seen: anything lower is ignored */
  seq?: number
  /** every revoked version seen (only grows) */
  revoked?: number[]
  disabled?: boolean
}

export type CheckOutcome =
  | 'throttled' | 'offline' | 'unchanged' | 'installed' | 'disabled'
  | 'rejected:manifest' | 'rejected:no-key' | 'rejected:signature' | 'rejected:replay' | 'rejected:schema' | 'rejected:app' | 'rejected:revoked'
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

/** The number of UTF-8 bytes in a string. */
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

/** UTF-8 bytes to a string (Hermes may have no TextDecoder). Invalid sequences become U+FFFD, which
 *  then fails the signature or hash check, never passes it. */
export function utf8Decode(b: Uint8Array): string {
  let out = ''
  for (let i = 0; i < b.length;) {
    const c = b[i]
    let cp = 0xfffd, n = 1
    if (c < 0x80) cp = c
    else if (c >= 0xc2 && c < 0xe0 && (b[i + 1] & 0xc0) === 0x80) { cp = ((c & 0x1f) << 6) | (b[i + 1] & 0x3f); n = 2 }
    else if (c >= 0xe0 && c < 0xf0 && (b[i + 1] & 0xc0) === 0x80 && (b[i + 2] & 0xc0) === 0x80) {
      cp = ((c & 0x0f) << 12) | ((b[i + 1] & 0x3f) << 6) | (b[i + 2] & 0x3f); n = 3
      if (cp < 0x800 || (cp >= 0xd800 && cp <= 0xdfff)) cp = 0xfffd
    } else if (c >= 0xf0 && c < 0xf5 && (b[i + 1] & 0xc0) === 0x80 && (b[i + 2] & 0xc0) === 0x80 && (b[i + 3] & 0xc0) === 0x80) {
      cp = ((c & 0x07) << 18) | ((b[i + 1] & 0x3f) << 12) | ((b[i + 2] & 0x3f) << 6) | (b[i + 3] & 0x3f); n = 4
      if (cp < 0x10000 || cp > 0x10ffff) cp = 0xfffd
    }
    out += String.fromCodePoint(cp)
    i += n
  }
  return out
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

const allowed = (meta: PackMeta, bundledVersion: number, x?: Installed): x is Installed =>
  !!x && !x.bad && x.version > bundledVersion && !(meta.revoked ?? []).includes(x.version)

/** The installed version the app should be using per meta (no file read), or null for the bundled. */
export function wantedVersion(meta: PackMeta, bundledVersion: number): number | null {
  if (meta.disabled) return null
  return allowed(meta, bundledVersion, meta.current) ? meta.current.version : allowed(meta, bundledVersion, meta.previous) ? meta.previous.version : null
}

/**
 * The pack the app should use, re-checked from disk: `current`, else `previous`, else null (the
 * bundled foods). Skipped while the kill switch is on, and for a revoked or not-newer version.
 */
export async function loadInstalled(deps: PackDeps): Promise<FoodPack | null> {
  const meta = await readMeta(deps.fs)
  if (meta.disabled) return null
  /** a definite failure: recorded, so this copy isn't re-checked on every foreground */
  const markBad = async (slot: 'current' | 'previous', why: NonNullable<Installed['bad']>) => {
    meta[slot] = { ...meta[slot]!, bad: why }
    try { await writeMeta(deps.fs, meta) } catch { /* checked again next time */ }
  }
  for (const [slot, file] of [['current', CURRENT], ['previous', PREVIOUS]] as const) {
    const rec = meta[slot]
    if (!allowed(meta, deps.bundledVersion, rec)) continue
    try {
      const size = await deps.fs.size(file)
      if (size == null || size > PACK_MAX_BYTES) { await markBad(slot, 'file'); continue }
      const text = await deps.fs.read(file)
      if (text == null || (await deps.sha256(text)) !== rec.sha256) { await markBad(slot, 'file'); continue }
      if (!(await manifestTrusted(rec.manifest, deps.keys, deps.verify)) || rec.manifest.sha256 !== rec.sha256) { await markBad(slot, 'key'); continue }
      const parsed = parsePack(text, { version: rec.version })
      if ('pack' in parsed) return parsed.pack
      await markBad(slot, 'parse')
    } catch { /* an I/O or crypto error: not marked, tried again next time */ }
  }
  return null
}

/**
 * One check for a newer pack: the manifest (a plain GET), then, if it's newer and trusted, the
 * pack, verified before it's installed. Never throws.
 */
export async function checkForUpdate(deps: PackDeps, opts: { force?: boolean } = {}): Promise<CheckResult> {
  const { fs } = deps
  const base = deps.base ?? PACK_BASE
  const now = deps.now()
  let meta = await readMeta(fs)
  if (!opts.force) {
    if (meta.checkedAt && now - meta.checkedAt >= 0 && now - meta.checkedAt < CHECK_EVERY_MS) return { outcome: 'throttled', changed: false }
    if (meta.failedAt && now - meta.failedAt >= 0 && now - meta.failedAt < RETRY_AFTER_MS) return { outcome: 'throttled', changed: false }
  }
  const save = async (patch: PackMeta) => { meta = { ...meta, ...patch }; await writeMeta(fs, meta) }
  // recorded before any network use: if the app dies mid-check, the next try waits RETRY_AFTER_MS
  try { await save({ failedAt: now }) } catch { return { outcome: 'offline', changed: false, detail: 'meta not writable' } }

  const offline = (detail: string): CheckResult => ({ outcome: 'offline', changed: false, detail })
  /** a definitive answer: clear the failure mark and record the check */
  const settle = async (outcome: CheckOutcome, extra: PackMeta = {}, changed = false, detail?: string): Promise<CheckResult> => {
    try { await save({ ...extra, checkedAt: now, failedAt: undefined }) } catch { /* the failure mark stays */ }
    return { outcome, changed, detail }
  }

  // ── the manifest ──
  let res: ManifestResponse
  try {
    // a plain GET: no conditional request, and no cache that could revalidate with an ETag
    const headers: Record<string, string> = { Accept: 'application/json', 'Cache-Control': 'no-store' }
    res = await deps.getManifest(base + 'manifest.json', headers, MANIFEST_MAX_BYTES)
  } catch (e) { return offline(String(e)) }
  if (res.status !== 200) return offline(`manifest HTTP ${res.status}`)
  if (res.tooBig || res.text == null || utf8Length(res.text) > MANIFEST_MAX_BYTES) return settle('rejected:manifest', {}, false, 'too big')
  let raw: unknown
  try { raw = JSON.parse(res.text) } catch { return settle('rejected:manifest', {}, false, 'not JSON') }
  const pm = parseManifest(raw)
  if ('error' in pm) return settle('rejected:manifest', {}, false, pm.error)
  const m = pm.manifest
  if (!deps.keys.some(isPackKey)) return settle('rejected:no-key')
  if (!(await manifestTrusted(m, deps.keys, deps.verify))) return settle('rejected:signature')
  // an old signed manifest replayed: ignored entirely (no control, no install). The floor is the
  // highest seq seen, and never below the one this build was made with
  const floor = Math.max(meta.seq ?? 0, deps.bundledSeq)
  if (m.seq < floor) return settle('rejected:replay', {}, false, `seq ${m.seq} < ${floor}`)

  // signed and current from here on: the kill switch and the revoked list apply whatever the pack is
  const wantedBefore = wantedVersion(meta, deps.bundledVersion)
  const control: PackMeta = { seq: m.seq, revoked: [...new Set([...(meta.revoked ?? []), ...m.revoked])].sort((a, b) => a - b), disabled: m.disable }
  const after = { ...meta, ...control }
  const controlChanged = wantedVersion(after, deps.bundledVersion) !== wantedBefore
  const done = (outcome: CheckOutcome, detail?: string) => settle(outcome, control, controlChanged, detail)
  if (m.disable) return done('disabled')
  if (m.schema > PACK_SCHEMA) return done('rejected:schema')
  if (m.minApp > PACK_APP_LEVEL) return done('rejected:app')
  if (after.revoked!.includes(m.version)) return done('rejected:revoked')
  // what's in use and still allowed, so a revoked (even huge) version never blocks a real one
  const have = wantedVersion(after, deps.bundledVersion) ?? deps.bundledVersion
  if (m.version <= have) return done('unchanged')
  if (m.bytes > PACK_MAX_BYTES) return done('rejected:too-big')

  // ── the pack: to a file, capped, sized before it's read ──
  const drop = async () => { try { await fs.remove(INCOMING) } catch { /* nothing to clean */ } }
  try {
    if ((await deps.download(base + m.url, INCOMING, PACK_MAX_BYTES)) === 'too-big') { await drop(); return done('rejected:too-big') }
  } catch (e) { await drop(); return offline(String(e)) }
  let ptext: string | null
  try {
    const size = await fs.size(INCOMING)
    if (size == null) return offline('download vanished')
    if (size > PACK_MAX_BYTES) { await drop(); return done('rejected:too-big') }
    if (size !== m.bytes) { await drop(); return done('rejected:size') }
    ptext = await fs.read(INCOMING)
  } catch (e) { await drop(); return offline(String(e)) }
  if (ptext == null) return offline('download vanished')
  if (utf8Length(ptext) !== m.bytes) { await drop(); return done('rejected:size') }
  if ((await deps.sha256(ptext)) !== m.sha256) { await drop(); return done('rejected:hash') }
  const parsed = parsePack(ptext, { version: m.version })
  if ('error' in parsed) { await drop(); return done('rejected:invalid', parsed.error) }

  // ── install: the old current → previous (only if still allowed), incoming → current; meta last ──
  try {
    const keepCurrent = allowed(after, deps.bundledVersion, meta.current) && (await fs.read(CURRENT)) != null
    if (keepCurrent) await fs.move(CURRENT, PREVIOUS)
    else await fs.remove(CURRENT)
    await fs.move(INCOMING, CURRENT)
    const previous = keepCurrent ? meta.current : meta.previous
    return settle('installed', { ...control, current: { version: m.version, sha256: m.sha256, manifest: m }, previous }, true)
  } catch (e) {
    await drop()
    return offline(`install: ${String(e)}`)
  }
}
