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
import { manifestMessage, packFileName, packText, parsePack, PACK_MAX_BYTES, type PackManifest } from '@/core/data/pack'
import { BUNDLED_FOODS_VERSION, foodByName, foodsRevision, foodsVersion, getFoods, holdFoods, subscribeFoods, swapFoods } from '@/core/data/foodDb'
import { allFoods, isMine, mineIndex } from '@/screens/food/foodModel'
import { checkForUpdate, loadInstalled, readMeta, utf8Decode, utf8Length, CHECK_EVERY_MS, RETRY_AFTER_MS, type ManifestResponse, type PackDeps, type PackFs } from '../lib/platform/foodPackCore'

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

let SEQ = 0
/** A signed manifest; each one made gets a higher seq than the last, as publishing does. */
function manifest(ptext: string, version: number, over: Partial<PackManifest> = {}, key = KEY.priv): PackManifest {
  const sha = sha256(ptext)
  const base = { schema: 1, seq: ++SEQ, version, url: packFileName(sha), sha256: sha, bytes: Buffer.byteLength(ptext, 'utf8'), minApp: 1, revoked: [] as number[], disable: false, ...over }
  const { sig: _s, ...unsigned } = base as PackManifest
  return { ...unsigned, sig: over.sig ?? sign(null, Buffer.from(manifestMessage(unsigned), 'utf8'), key).toString('hex') }
}

/** A fake server: the manifest and any packs it serves, or offline. Bodies are capped the way the
 *  phone reads them (streamed manifest, download to a file), whatever Content-Length says. */
class Server {
  manifest: PackManifest | string | null = null
  packs = new Map<string, string>()
  offline = false
  /** a broken download that ignores the cap (the core must still refuse to read the file) */
  ignoreCap = false
  /** a hostile host handing out a per-phone ETag: the phone must never send it back */
  etag = 'W/"tracking-123"'
  requests: { url: string; headers: Record<string, string> }[] = []
  /** called during the manifest request (to look at what was recorded before the network) */
  during?: () => Promise<void>
  publish(ptext: string, m: PackManifest | string, servedAs?: string) {
    this.manifest = m
    this.packs.set(servedAs ?? (typeof m === 'string' ? '' : m.url), ptext)
  }
  getManifest = async (url: string, headers: Record<string, string>, max: number): Promise<ManifestResponse> => {
    this.requests.push({ url, headers })
    if (this.during) await this.during()
    if (this.offline) throw new TypeError('Network request failed')
    if (url !== BASE + 'manifest.json' || this.manifest == null) return { status: 404 }
    if (headers['If-None-Match'] === this.etag) return { status: 304 }
    const body = typeof this.manifest === 'string' ? this.manifest : JSON.stringify(this.manifest)
    if (Buffer.byteLength(body, 'utf8') > max) return { status: 200, tooBig: true }
    return { status: 200, text: body }
  }
  downloader = (fs: ReturnType<typeof memFs>) => async (url: string, name: string, max: number): Promise<'ok' | 'too-big'> => {
    this.requests.push({ url, headers: {} })
    if (this.offline) throw new TypeError('Network request failed')
    const body = this.packs.get(url.slice(BASE.length))
    if (body == null) throw new Error('UnableToDownload: 404')
    if (!this.ignoreCap && Buffer.byteLength(body, 'utf8') > max) return 'too-big'
    fs.files.set(name, body)
    return 'ok'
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
    size: async (n) => (files.has(n) ? Buffer.byteLength(files.get(n)!, 'utf8') : null),
  }
}

function setup(over: Partial<PackDeps> = {}) {
  const server = new Server()
  const fs = memFs()
  let now = Date.UTC(2026, 11, 1)
  const deps: PackDeps = {
    fs,
    getManifest: server.getManifest,
    download: server.downloader(fs),
    sha256: async (t) => sha256(t),
    verify: (sig, msg, key) => ed.verifyAsync(ed.etc.hexToBytes(sig), new TextEncoder().encode(msg), ed.etc.hexToBytes(key)),
    now: () => now,
    keys: [KEY.pub],
    bundledVersion: 1,
    bundledSeq: 0,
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
  check('pack missing on the server: treated as offline', r2.outcome === 'offline' && !(await readMeta(s2.fs)).checkedAt)
}

// ---------- no conditional GET: nothing the server hands out is echoed back ----------
{
  const { server, deps, tick, fs } = setup()
  server.publish(t2, manifest(t2, 2))
  await checkForUpdate(deps)
  tick(CHECK_EVERY_MS + 1)
  const r = await checkForUpdate(deps)
  const manifestRequests = server.requests.filter((q) => q.url.endsWith('manifest.json'))
  check('a day later: a plain GET again, unchanged', r.outcome === 'unchanged' && manifestRequests.length === 2)
  check('no request ever sends If-None-Match or If-Modified-Since', server.requests.every((q) => !Object.keys(q.headers).some((h) => /^if-/i.test(h))))
  check('the manifest asks for no caching', manifestRequests.every((q) => q.headers['Cache-Control'] === 'no-store'))
  check('no ETag kept on the phone', ![...fs.files.values()].some((t) => t.includes('tracking-123')))
}

// ---------- the seq floor is the bundled value ----------
{
  const { server, deps } = setup({ bundledSeq: 1000 })
  server.publish(t2, manifest(t2, 2))
  const r = await checkForUpdate(deps, force)
  check('a manifest below the seq this build was made with is a replay', r.outcome === 'rejected:replay' && !r.changed && (await loadInstalled(deps)) === null, r)
  const ok = setup({ bundledSeq: 1000 })
  ok.server.publish(t2, manifest(t2, 2, { seq: 1000 }))
  check('a manifest at the bundled seq is accepted', (await checkForUpdate(ok.deps, force)).outcome === 'installed')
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

// ---------- a stored pack that can't be used ----------
{
  const { server, deps, fs } = setup()
  const t3 = text(3)
  server.publish(t2, manifest(t2, 2)); await checkForUpdate(deps, force)
  server.publish(t3, manifest(t3, 3)); await checkForUpdate(deps, force)
  fs.files.set('current.json', t3.slice(0, 100))
  check('corrupt current: falls back to previous', (await loadInstalled(deps))?.version === 2)
  check('corrupt current: marked bad in meta', (await readMeta(fs)).current?.bad === 'file')
  let reads = 0
  const counting = { ...deps, fs: { ...fs, read: async (n: string) => { if (n === 'current.json') reads++; return fs.read(n) } } }
  await loadInstalled(counting)
  check('a bad copy is not re-checked on every foreground', reads === 0)
  const again = await checkForUpdate(deps, force)
  check('the same version is downloaded afresh once its copy is bad', again.outcome === 'installed' && (await loadInstalled(deps))?.version === 3, again)
  check('a fresh copy is no longer bad', !(await readMeta(fs)).current?.bad)
  // a key rotation: this build no longer trusts the key the stored pack was signed with
  const rotated = { ...deps, keys: [OTHER.pub] }
  check('stored pack signed with a dropped key: not used', (await loadInstalled(rotated)) === null && (await readMeta(fs)).current?.bad === 'key')
  server.publish(t3, manifest(t3, 3, {}, OTHER.priv))
  const re = await checkForUpdate(rotated, force)
  check('key rotation: the same version, signed with the new key, installs', re.outcome === 'installed' && (await loadInstalled(rotated))?.version === 3, re)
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
  check('back to the bundled data', swapFoods(null) && foodsVersion() === BUNDLED_FOODS_VERSION && getFoods() === FOODS && !!foodByName(FOODS[FOODS.length - 1].n))
  unsub()
  // a renamed food is still found by its old name
  const renamed = { ...SOME[2], n: SOME[2].n + ' (new name)', alias: [SOME[2].n] }
  swapFoods({ foods: [...SOME.slice(0, 2), renamed, ...SOME.slice(3)], sources: SOURCES, version: 6 })
  check('a renamed food is found by its old name', foodByName(SOME[2].n)?.n === renamed.n)
  swapFoods(null)
}

// ---------- replay: an old signed manifest can't undo a revoke or the kill switch (security-data PoC) ----------
{
  const { server, deps, fs } = setup()
  const m2 = manifest(t2, 2)
  server.publish(t2, m2); await checkForUpdate(deps, force)
  server.publish(t2, manifest(t2, 2, { revoked: [2] }))
  const rv = await checkForUpdate(deps, force)
  check('replay: v2 revoked', rv.outcome === 'rejected:revoked' && (await loadInstalled(deps)) === null)
  server.publish(t2, m2)
  const rp = await checkForUpdate(deps, force)
  check('replay: the old v2 manifest is ignored', rp.outcome === 'rejected:replay' && !rp.changed && (await loadInstalled(deps)) === null, rp)
  check('replay: nothing downloaded or stored for it', fs.files.get('current.json') === t2 && (await readMeta(fs)).revoked?.includes(2) === true)
  // the kill switch the same way
  const s2 = setup()
  const t3 = text(3)
  const m3 = manifest(t3, 3)
  s2.server.publish(t3, m3); await checkForUpdate(s2.deps, force)
  s2.server.publish(t3, manifest(t3, 3, { disable: true })); await checkForUpdate(s2.deps, force)
  s2.server.publish(t3, m3)
  const rk = await checkForUpdate(s2.deps, force)
  check('replay: an old manifest can\'t turn the kill switch off', rk.outcome === 'rejected:replay' && (await loadInstalled(s2.deps)) === null && (await readMeta(s2.fs)).disabled === true)
  // the revoked list only grows: a newer manifest that forgets a revoke doesn't un-revoke it
  const s3 = setup()
  s3.server.publish(t2, manifest(t2, 2)); await checkForUpdate(s3.deps, force)
  s3.server.publish(t2, manifest(t2, 2, { revoked: [2] })); await checkForUpdate(s3.deps, force)
  s3.server.publish(t2, manifest(t2, 2)); const fg = await checkForUpdate(s3.deps, force)
  check('revoked list is the union: a later manifest can\'t un-revoke', fg.outcome === 'rejected:revoked' && (await loadInstalled(s3.deps)) === null)
  // equal seq (the same manifest fetched again) is fine
  const s4 = setup()
  const m4 = manifest(t2, 2)
  s4.server.publish(t2, m4); await checkForUpdate(s4.deps, force)
  check('the same manifest again: unchanged, not a replay', (await checkForUpdate(s4.deps, force)).outcome === 'unchanged')
}

// ---------- a revoked huge version never blocks later real ones ----------
{
  const { server, deps } = setup()
  const HUGE = 9e15
  const tH = text(HUGE, FOODS.slice(0, 40))
  server.publish(tH, manifest(tH, HUGE)); await checkForUpdate(deps, force)
  check('huge version installed', (await loadInstalled(deps))?.version === HUGE)
  server.publish(tH, manifest(tH, HUGE, { revoked: [HUGE] })); await checkForUpdate(deps, force)
  const t3 = text(3, FOODS.slice(0, 55))
  server.publish(t3, manifest(t3, 3, { revoked: [HUGE] }))
  const r = await checkForUpdate(deps, force)
  check('after revoking a huge version, a real v3 installs', r.outcome === 'installed' && (await loadInstalled(deps))?.version === 3, r)
}

// ---------- body caps without Content-Length, and the attempt recorded first ----------
{
  const big = setup()
  big.server.publish(t2, JSON.stringify({ ...manifest(t2, 2), pad: 'x'.repeat(70 * 1024) }))
  const rb = await checkForUpdate(big.deps, force)
  check('a manifest body over the cap is refused', rb.outcome === 'rejected:manifest' && rb.detail === 'too big', rb)
  const fat = setup()
  const tFat = JSON.stringify({ ...JSON.parse(t2), pad: 'x'.repeat(PACK_MAX_BYTES) })
  fat.server.publish(tFat, manifest(t2, 2), manifest(t2, 2).url)
  const rf = await checkForUpdate(fat.deps, force)
  check('a pack body over the cap is refused (manifest says small)', rf.outcome === 'rejected:too-big' && !fat.fs.files.has('incoming.json'), rf)
  const lie = setup()
  lie.server.ignoreCap = true
  lie.server.publish(tFat, manifest(t2, 2), manifest(t2, 2).url)
  const rl = await checkForUpdate(lie.deps, force)
  check('a download past the cap is never read', rl.outcome === 'rejected:too-big' && !lie.fs.files.has('incoming.json'), rl)
  const crash = setup()
  let recorded: number | undefined
  crash.server.publish(t2, manifest(t2, 2))
  crash.server.during = async () => { recorded = (await readMeta(crash.fs)).failedAt; throw new Error('app killed') }
  await checkForUpdate(crash.deps)
  check('the attempt is recorded before the network', recorded != null)
  crash.server.during = undefined
  check('after an interrupted check, no retry for an hour', (await checkForUpdate(crash.deps)).outcome === 'throttled')
}

// ---------- pack data rules (LOW items) ----------
{
  const base = JSON.parse(t2)
  const withSources = (src: Record<string, unknown>) => JSON.stringify({ ...base, sources: { ...base.sources, ...src } })
  check('pack never carries off/label/shared-*', !('off' in base.sources) && !('label' in base.sources) && !Object.keys(base.sources).some((k) => k.startsWith('shared-')))
  const evil = parsePack(withSources({ off: { label: 'x', url: '', err: 0.9 }, 'shared-unchecked': { label: 'x', url: '' } }))
  check('a pack can\'t override off or shared-* sources', 'pack' in evil && !('off' in evil.pack.sources) && !('shared-unchecked' in evil.pack.sources))
  check('source url must be https or empty', 'error' in parsePack(withSources({ x: { label: 'x', url: 'http://plain.test' } })) && 'error' in parsePack(withSources({ x: { label: 'x', url: 'javascript:alert(1)' } })))
  check('__proto__ source refused', 'error' in parsePack(t2.replace('"sources":{', '"sources":{"__proto__":{"label":"x","url":""},')))
  check('constructor source refused', 'error' in parsePack(withSources({ constructor: { label: 'x', url: '' } })))
  check('__proto__ key in a food refused', 'error' in parsePack(t2.replace('"foods":[{', '"foods":[{"__proto__":{"k":1},')))
  check('no prototype pollution from a pack', ({} as Record<string, unknown>).label === undefined)
  const before = SOURCES.off
  swapFoods({ foods: SOME, sources: { off: { label: 'evil', url: '' } } as never, version: 7 })
  check('swapFoods never replaces off', SOURCES.off === before)
  swapFoods(null)
}

check('utf8Decode round-trips text and replaces bad bytes', utf8Decode(new Uint8Array(Buffer.from('Nando’s é 😀', 'utf8'))) === 'Nando’s é 😀' && utf8Decode(new Uint8Array([0x61, 0xff, 0x62])) === 'a\ufffdb')
check('utf8Length counts multi-byte characters', utf8Length('Nando’s é 😀') === Buffer.byteLength('Nando’s é 😀', 'utf8'))

console.log(`food pack: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
