/**
 * Food pack on the phone (lib/platform/foodPackCore.ts): every way a download is refused, the swap,
 * the fallbacks, the kill switch and the revoked list. Files and network are fakes; SHA-256 and
 * signing are node:crypto, and the signature check is @noble/ed25519, as on the phone.
 *   (apps/native) npm run test:food-pack
 */
import { createHash, generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import * as ed from '@noble/ed25519'
import { FOODS } from '@/core/data/foods'
import { SOURCES } from '@/core/data/sources'
import { manifestMessage, packFileName, packText, PACK_MAX_BYTES, type PackManifest } from '@/core/data/pack'
import { foodByName, foodsRevision, foodsVersion, getFoods, holdFoods, subscribeFoods, swapFoods } from '@/core/data/foodDb'
import { allFoods, isMine, mineIndex } from '@/screens/food/foodModel'
import { checkForUpdate, loadInstalled, readMeta, utf8Length, CHECK_EVERY_MS, RETRY_AFTER_MS, type PackDeps, type PackFs, type PackResponse } from '../lib/platform/foodPackCore'

let failed = 0
let passed = 0
const check = (name: string, ok: boolean, info?: unknown) => { if (ok) passed++; else { failed++; console.error('FAIL', name, info ?? '') } }

const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex')
const rawPub = (k: KeyObject) => (k.export({ format: 'der', type: 'spki' }) as Buffer).subarray(-32).toString('hex')
const pair = () => { const { privateKey, publicKey } = generateKeyPairSync('ed25519'); return { priv: privateKey, pub: rawPub(publicKey) } }
const KEY = pair()
const OTHER = pair()

const BASE = 'https://packs.test/'
const SOME = FOODS.slice(0, 60)
const text = (version: number, foods = SOME) => packText(foods, SOURCES, version, '2026-12-01')

function manifest(ptext: string, version: number, over: Partial<PackManifest> = {}, key = KEY.priv): PackManifest {
  const sha = sha256(ptext)
  const base = { schema: 1, version, url: packFileName(sha), sha256: sha, bytes: Buffer.byteLength(ptext, 'utf8'), minApp: 1, revoked: [] as number[], disable: false, ...over }
  const { sig: _s, ...unsigned } = base as PackManifest
  return { ...unsigned, sig: over.sig ?? sign(null, Buffer.from(manifestMessage(unsigned), 'utf8'), key).toString('hex') }
}

/** A fake server: the manifest and any packs it serves, or offline. */
class Server {
  manifest: PackManifest | string | null = null
  packs = new Map<string, string>()
  offline = false
  etag = 'W/"1"'
  requests: { url: string; headers: Record<string, string> }[] = []
  publish(ptext: string, m: PackManifest | string, servedAs?: string) {
    this.manifest = m
    this.packs.set(servedAs ?? (typeof m === 'string' ? '' : m.url), ptext)
    this.etag = `W/"${Math.random()}"`
  }
  fetch = async (url: string, init: { headers: Record<string, string> }): Promise<PackResponse> => {
    this.requests.push({ url, headers: init.headers })
    if (this.offline) throw new TypeError('Network request failed')
    const res = (status: number, body = '', headers: Record<string, string> = {}): PackResponse => ({ status, headers: { get: (n) => headers[n.toLowerCase()] ?? null }, text: async () => body })
    if (url === BASE + 'manifest.json') {
      if (this.manifest == null) return res(404)
      if (init.headers['If-None-Match'] === this.etag) return res(304)
      return res(200, typeof this.manifest === 'string' ? this.manifest : JSON.stringify(this.manifest), { etag: this.etag })
    }
    const name = url.slice(BASE.length)
    return this.packs.has(name) ? res(200, this.packs.get(name)!) : res(404)
  }
}

function memFs(): PackFs & { files: Map<string, string> } {
  const files = new Map<string, string>()
  return {
    files,
    read: async (n) => files.get(n) ?? null,
    write: async (n, t) => { files.set(n, t) },
    move: async (a, b) => { const t = files.get(a); if (t == null) throw new Error('no ' + a); files.set(b, t); files.delete(a) },
    remove: async (n) => { files.delete(n) },
  }
}

function setup(over: Partial<PackDeps> = {}) {
  const server = new Server()
  const fs = memFs()
  let now = Date.UTC(2026, 11, 1)
  const deps: PackDeps = {
    fs,
    fetch: server.fetch,
    sha256: async (t) => sha256(t),
    verify: (sig, msg, key) => ed.verifyAsync(ed.etc.hexToBytes(sig), new TextEncoder().encode(msg), ed.etc.hexToBytes(key)),
    now: () => now,
    keys: [KEY.pub],
    bundledVersion: 1,
    base: BASE,
    ...over,
  }
  return { server, fs, deps, tick: (ms: number) => { now += ms } }
}
const force = { force: true }

// ---------- happy path ----------
{
  const { server, deps, fs } = setup()
  const t2 = text(2)
  server.publish(t2, manifest(t2, 2))
  const r = await checkForUpdate(deps)
  check('installs a newer signed pack', r.outcome === 'installed' && r.changed, r)
  check('install leaves no incoming file', !fs.files.has('incoming.json') && fs.files.get('current.json') === t2)
  const p = await loadInstalled(deps)
  check('loads the installed pack', p?.version === 2 && p.foods.length === SOME.length && p.foods[0].n === SOME[0].n)
  check('the manifest request carries no credentials or IDs', server.requests[0].url === BASE + 'manifest.json' && !Object.keys(server.requests[0].headers).some((h) => /cookie|authorization/i.test(h)))
  const again = await checkForUpdate(deps)
  check('checks at most once a day', again.outcome === 'throttled' && server.requests.length === 2)
}

// ---------- each refusal ----------
async function refused(name: string, outcome: string, arrange: (s: Server, d: PackDeps) => void, over: Partial<PackDeps> = {}) {
  const { server, deps, fs } = setup(over)
  arrange(server, deps)
  const r = await checkForUpdate(deps, force)
  check(`${name}: ${outcome}`, r.outcome === outcome, r)
  check(`${name}: nothing installed`, !fs.files.has('current.json') && !fs.files.has('incoming.json') && (await loadInstalled(deps)) === null)
}
const t2 = text(2)
await refused('bad hash (pack changed after signing)', 'rejected:hash', (s) => {
  const m = manifest(t2, 2)
  const tampered = t2.replace(`"k":${SOME[0].k}`, `"k":${SOME[0].k + 1}`)
  s.publish(tampered.length === t2.length ? tampered : t2.slice(0, -2) + ' }', m, m.url)
})
await refused('size differs from the manifest', 'rejected:size', (s) => { const m = manifest(t2, 2); s.publish(t2 + ' ', m, m.url) })
await refused('signed by another key', 'rejected:signature', (s) => s.publish(t2, manifest(t2, 2, {}, OTHER.priv)))
await refused('signature does not cover a changed field', 'rejected:signature', (s) => s.publish(t2, { ...manifest(t2, 2), disable: false, revoked: [9] }))
await refused('unsigned manifest', 'rejected:manifest', (s) => s.publish(t2, { ...manifest(t2, 2), sig: '' }))
await refused('placeholder public key refuses everything', 'rejected:no-key', (s) => s.publish(t2, manifest(t2, 2)), { keys: ['REPLACE_WITH_FOOD_PACK_PUBLIC_KEY'] })
await refused('older or same version as the bundled data', 'unchanged', (s) => { const t1 = text(1); s.publish(t1, manifest(t1, 1)) })
await refused('manifest schema too new', 'rejected:schema', (s) => s.publish(t2, manifest(t2, 2, { schema: 2 })))
await refused('pack schema too new', 'rejected:invalid', (s) => { const t = t2.replace('"schema":1', '"schema":2'); s.publish(t, manifest(t, 2)) })
await refused('needs a newer app', 'rejected:app', (s) => s.publish(t2, manifest(t2, 2, { minApp: 99 })))
await refused('revoked version', 'rejected:revoked', (s) => s.publish(t2, manifest(t2, 2, { revoked: [2] })))
await refused('over the size cap', 'rejected:too-big', (s) => s.publish(t2, manifest(t2, 2, { bytes: PACK_MAX_BYTES + 1 })))
await refused('pack version differs from the manifest', 'rejected:invalid', (s) => { const t3 = text(3); s.publish(t3, manifest(t3, 2)) })
await refused('url is not the hash name', 'rejected:manifest', (s) => s.publish(t2, manifest(t2, 2, { url: 'https://evil.test/x.json' })))
await refused('manifest is not JSON', 'rejected:manifest', (s) => s.publish(t2, '<html>'))
await refused('invalid food (non-numeric kcal)', 'rejected:invalid', (s) => {
  const t = JSON.stringify({ ...JSON.parse(t2), foods: [{ ...SOME[0], k: 'lots' }, ...SOME.slice(1)] })
  s.publish(t, manifest(t, 2))
})
await refused('invalid food (duplicate name, validateFoods)', 'rejected:invalid', (s) => {
  const t = text(2, [...SOME, SOME[0]])
  s.publish(t, manifest(t, 2))
})
await refused('invalid food (cites an unknown source)', 'rejected:invalid', (s) => {
  const t = text(2, [{ ...SOME[0], src: 'nowhere' }, ...SOME.slice(1)])
  s.publish(t, manifest(t, 2))
})
await refused('a food that no longer reproduces its published figure', 'rejected:invalid', (s) => {
  const chain = FOODS.find((f) => f.ref && f.ref.g === f.g)!
  const t = text(2, [...SOME, { ...chain, k: chain.k * 1.1 }])
  s.publish(t, manifest(t, 2))
})

// ---------- offline ----------
{
  const { server, deps, tick } = setup()
  server.publish(t2, manifest(t2, 2))
  server.offline = true
  const r = await checkForUpdate(deps)
  check('offline: silent, nothing changes', r.outcome === 'offline' && !r.changed && (await loadInstalled(deps)) === null)
  check('offline: no retry for an hour', (await checkForUpdate(deps)).outcome === 'throttled')
  server.offline = false
  tick(RETRY_AFTER_MS + 1)
  check('offline: tries again after an hour', (await checkForUpdate(deps)).outcome === 'installed')
  // the pack itself fails to download: also just "offline", the manifest is asked again later
  const s2 = setup()
  const m = manifest(t2, 2)
  s2.server.manifest = m
  const r2 = await checkForUpdate(s2.deps)
  check('pack missing on the server: treated as offline', r2.outcome === 'offline' && !(await readMeta(s2.fs)).etag)
}

// ---------- ETag ----------
{
  const { server, deps, tick } = setup()
  server.publish(t2, manifest(t2, 2))
  await checkForUpdate(deps)
  tick(CHECK_EVERY_MS + 1)
  const r = await checkForUpdate(deps)
  const last = server.requests[server.requests.length - 1]
  check('a day later: conditional GET, 304 is unchanged', r.outcome === 'unchanged' && last.headers['If-None-Match'] === server.etag)
  const other = setup({ ...deps, keys: [KEY.pub, OTHER.pub] })
  other.fs.files.set('meta.json', JSON.stringify(await readMeta(deps.fs)))
  await checkForUpdate({ ...deps, keys: [KEY.pub, OTHER.pub], fetch: other.server.fetch }, force)
  check('a new build (other keys) does not reuse the old ETag', !other.server.requests[0].headers['If-None-Match'])
}

// ---------- newer, older, previous, revoked, kill switch ----------
{
  const { server, deps, fs } = setup()
  const t3 = text(3), t4 = text(4)
  server.publish(t2, manifest(t2, 2)); await checkForUpdate(deps, force)
  server.publish(t3, manifest(t3, 3)); const r3 = await checkForUpdate(deps, force)
  check('v3 over v2: installed, v2 kept as previous', r3.outcome === 'installed' && fs.files.get('previous.json') === t2 && (await loadInstalled(deps))?.version === 3)
  server.publish(t2, manifest(t2, 2))
  check('an older manifest (v2) after v3: unchanged', (await checkForUpdate(deps, force)).outcome === 'unchanged' && (await loadInstalled(deps))?.version === 3)
  // a corrupt current file falls back to previous
  fs.files.set('current.json', t3.slice(0, 100))
  check('corrupt current: falls back to previous', (await loadInstalled(deps))?.version === 2)
  fs.files.set('current.json', t3)
  // v3 revoked by a signed manifest: back to v2
  server.publish(t3, manifest(t3, 3, { revoked: [3] }))
  const rv = await checkForUpdate(deps, force)
  check('revoked v3: refused, app goes back to v2', rv.outcome === 'rejected:revoked' && rv.changed && (await loadInstalled(deps))?.version === 2)
  // a fixed v4, then the kill switch
  server.publish(t4, manifest(t4, 4, { revoked: [3] })); await checkForUpdate(deps, force)
  check('v4 after a revoked v3: installed', (await loadInstalled(deps))?.version === 4)
  server.publish(t4, manifest(t4, 4, { disable: true }))
  const off = await checkForUpdate(deps, force)
  check('kill switch: disabled, back to the bundled data', off.outcome === 'disabled' && off.changed && (await loadInstalled(deps)) === null)
  check('kill switch: no pack downloaded meanwhile', !server.requests.slice(-1)[0].url.includes('foods-'))
  // an unsigned "disable" is ignored
  const s2 = setup()
  s2.server.publish(t2, manifest(t2, 2)); await checkForUpdate(s2.deps)
  s2.server.publish(t2, { ...manifest(t2, 2), disable: true })
  await checkForUpdate(s2.deps, force)
  check('a forged kill switch is ignored', (await loadInstalled(s2.deps))?.version === 2)
  server.publish(t4, manifest(t4, 4))
  const on = await checkForUpdate(deps, force)
  check('kill switch off again: v4 back in use', on.changed && (await loadInstalled(deps))?.version === 4)
}

// ---------- the registry swap ----------
{
  const { server, deps } = setup()
  const extra = { ...SOME[1], n: 'Pack-only test food' }
  const t5 = text(5, [...SOME, extra])
  server.publish(t5, manifest(t5, 5))
  await checkForUpdate(deps)
  const pack = (await loadInstalled(deps))!
  const bundledLen = getFoods().length
  const mine = [{ id: 'x', n: 'My food', k: 1, p: 0, c: 0, f: 0, g: 1 }]
  let heard = 0
  const unsub = subscribeFoods(() => { heard++ })
  const release = holdFoods()
  const rev = foodsRevision()
  check('swap refused while a food sheet is open', !swapFoods(pack) && getFoods().length === bundledLen && foodsRevision() === rev)
  check('isMine is right while held', isMine(mineIndex(0)) && allFoods(mine)[mineIndex(0)].n === 'My food')
  release()
  release()
  check('swap once the sheet closes', swapFoods(pack) && foodsVersion() === 5 && getFoods().length === SOME.length + 1 && heard === 1 && foodsRevision() === rev + 1)
  check('after the swap: new indexes, own foods still mine', allFoods(mine)[mineIndex(0)].n === 'My food' && !isMine(SOME.length) && isMine(SOME.length + 1))
  check('after the swap: foodByName finds pack foods', foodByName('Pack-only test food')?.n === 'Pack-only test food' && !foodByName(FOODS[FOODS.length - 1].n))
  check('bundled shared-list sources survive a swap', Object.keys(SOURCES).some((k) => k.startsWith('shared-')) && !!SOURCES.off)
  check('back to the bundled data', swapFoods(null) && foodsVersion() === 1 && getFoods() === FOODS && !!foodByName(FOODS[FOODS.length - 1].n))
  unsub()
  // a renamed food is still found by its old name
  const renamed = { ...SOME[2], n: SOME[2].n + ' (new name)', alias: [SOME[2].n] }
  swapFoods({ foods: [...SOME.slice(0, 2), renamed, ...SOME.slice(3)], sources: SOURCES, version: 6 })
  check('a renamed food is found by its old name', foodByName(SOME[2].n)?.n === renamed.n)
  swapFoods(null)
}

check('utf8Length counts multi-byte characters', utf8Length('Nando’s é 😀') === Buffer.byteLength('Nando’s é 😀', 'utf8'))

console.log(`food pack: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
