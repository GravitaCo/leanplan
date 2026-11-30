/**
 * Food updates without a new app build (docs/plans/food-data-pack.md): checks app.tilo.fit/packs/
 * for a newer signed food pack and swaps it into the food registry (src/core/data/foodDb.ts). The
 * rules are in ./foodPackCore.ts; this file gives them the phone's files, hashing, signature check
 * and timing.
 *
 * When (Benn, 30 Nov 2026): after first paint at launch and on each return to the foreground, at most
 * one network check a day; no background fetch. A pack is swapped in at launch or on return to the
 * foreground, and only while no food sheet is open (foodDb.holdFoods). Never blocks launch, search or
 * save; every failure is silent and the foods in use stay as they are.
 *
 * The request is a plain GET with no account, cookie, query string or device ID: it carries no
 * personal data, so it runs before sign-in and without health consent (plan §5).
 */
import { AppState, Platform } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import { CryptoDigestAlgorithm, digest, digestStringAsync } from 'expo-crypto'
import { fetch as expoFetch } from 'expo/fetch'
import * as ed from '@noble/ed25519'
import { BUNDLED_FOODS_VERSION, foodsVersion, swapFoods } from '@/core/data/foodDb'
import { PACK_MANIFEST_SEQ } from '@/core/data/packVersion'
import { PACK_PUBLIC_KEYS } from '@/core/data/packKeys'
import { checkForUpdate, loadInstalled, readMeta, utf8Decode, wantedVersion, type ManifestResponse, type PackDeps, type PackFs } from './foodPackCore'

// noble's async SHA-512 defaults to crypto.subtle, which the app doesn't have (install.ts offers
// SHA-256 only): use expo-crypto's
ed.hashes.sha512Async = async (m: Uint8Array) => new Uint8Array(await digest(CryptoDigestAlgorithm.SHA512, m as Uint8Array<ArrayBuffer>))

const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s)

function packDir(): Directory {
  const d = new Directory(Paths.document, 'food-pack')
  if (!d.exists) d.create({ intermediates: true, idempotent: true })
  return d
}

const fs: PackFs = {
  async read(name) {
    const f = new File(packDir(), name)
    return f.exists ? f.text() : null
  },
  async write(name, text) {
    const f = new File(packDir(), name)
    f.create({ overwrite: true })
    await f.write(text)
  },
  async move(from, to) {
    const dir = packDir()
    const dest = new File(dir, to)
    if (dest.exists) dest.delete()
    new File(dir, from).moveSync(dest)
  },
  async remove(name) {
    const f = new File(packDir(), name)
    if (f.exists) f.delete()
  },
  async size(name) {
    const f = new File(packDir(), name)
    return f.exists ? f.size : null
  },
}

/** The manifest, its body read from the stream up to `max` bytes whatever Content-Length says. */
async function getManifest(url: string, headers: Record<string, string>, max: number): Promise<ManifestResponse> {
  const ctl = new AbortController()
  const res = await expoFetch(url, { headers, credentials: 'omit', signal: ctl.signal })
  if (res.status !== 200) { ctl.abort(); return { status: res.status } }
  if (Number(res.headers.get('content-length') ?? 0) > max) { ctl.abort(); return { status: 200, tooBig: true } }
  const reader = res.body?.getReader()
  if (!reader) return { status: 200, tooBig: true }
  const chunks: Uint8Array[] = []
  let n = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    n += value.byteLength
    if (n > max) { ctl.abort(); try { await reader.cancel() } catch { /* already stopped */ } return { status: 200, tooBig: true } }
    chunks.push(value)
  }
  const all = new Uint8Array(n)
  let at = 0
  for (const c of chunks) { all.set(c, at); at += c.byteLength }
  return { status: 200, text: utf8Decode(all) }
}

/** The pack, straight to a file in the pack folder; abandoned (and deleted) once it passes `max`. */
async function download(url: string, name: string, max: number): Promise<'ok' | 'too-big'> {
  const ctl = new AbortController()
  let over = false
  const dest = new File(packDir(), name)
  try {
    await File.downloadFileAsync(url, dest, {
      idempotent: true,
      signal: ctl.signal,
      headers: { 'Cache-Control': 'no-store' },
      onProgress: ({ bytesWritten, totalBytes }) => { if (bytesWritten > max || totalBytes > max) { over = true; ctl.abort() } },
    })
  } catch (e) {
    if (dest.exists) { try { dest.delete() } catch { /* gone */ } }
    if (over) return 'too-big'
    throw e
  }
  if (over || dest.size > max) { try { dest.delete() } catch { /* gone */ } return 'too-big' }
  return 'ok'
}

export const packDeps: PackDeps = {
  fs,
  getManifest,
  download,
  sha256: async (text) => (await digestStringAsync(CryptoDigestAlgorithm.SHA256, text)).toLowerCase(),
  verify: (sig, message, key) => ed.verifyAsync(ed.etc.hexToBytes(sig), utf8(message), ed.etc.hexToBytes(key)),
  now: () => Date.now(),
  keys: PACK_PUBLIC_KEYS,
  bundledVersion: BUNDLED_FOODS_VERSION,
  bundledSeq: PACK_MANIFEST_SEQ,
}

/** Puts the pack meta says to use into the registry, unless it's already in use or a sheet is open. */
async function applyInstalled(): Promise<void> {
  const want = wantedVersion(await readMeta(fs), BUNDLED_FOODS_VERSION) ?? BUNDLED_FOODS_VERSION
  if (want === foodsVersion()) return
  const pack = await loadInstalled(packDeps)
  const version = pack ? pack.version : BUNDLED_FOODS_VERSION
  if (version === foodsVersion()) return
  // refused while a food sheet is open: tried again on the next return to the foreground
  swapFoods(pack ? { foods: pack.foods, sources: pack.sources, version: pack.version } : null)
}

let busy = false
async function refresh(): Promise<void> {
  if (busy) return
  busy = true
  try {
    await applyInstalled()
    const r = await checkForUpdate(packDeps)
    if (r.changed) await applyInstalled()
  } catch { /* silent: the foods in use stay */ } finally { busy = false }
}

let started = false
/** Starts the food pack checks (app/_layout.tsx). Safe to call more than once. */
export function startFoodPack(): void {
  if (started || Platform.OS === 'web') return
  started = true
  // after first paint, when the JS thread is idle
  const idle = (globalThis as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  if (idle) idle(() => void refresh(), { timeout: 5000 })
  else setTimeout(() => void refresh(), 2000)
  AppState.addEventListener('change', (s) => { if (s === 'active') void refresh() })
}
