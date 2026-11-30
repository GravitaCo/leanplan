/**
 * The food data pack (docs/plans/food-data-pack.md): every built-in food and source, as one signed,
 * versioned JSON file the native app can download instead of waiting for a store release.
 *
 *   npm run check:pack                  re-parse the pack, run the food and logging checks on it, the
 *                                       names ledger, and that the version went up with the content
 *   npm run food:record                 after changing foods: record new names and, if the content
 *                                       changed, bump FOOD_PACK_VERSION (packVersion.ts) and its ledger
 *   npm run build:pack -- --out <dir>   write <dir>/foods-<sha256>.json and <dir>/manifest.json,
 *                                       signed when FOOD_PACK_SIGNING_KEY is set (deploy.yml only)
 *
 * Deterministic: the same data gives the same bytes, so a deploy with no food change republishes an
 * identical pack and phones download nothing. The signing key is never printed.
 */
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify, type KeyObject } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FOODS } from '@/core/data/foods'
import { SOURCES } from '@/core/data/sources'
import { FOOD_PACK_CREATED, FOOD_PACK_VERSION, PACKS_DISABLED, REVOKED_PACK_VERSIONS } from '@/core/data/packVersion'
import { isPackKey, PACK_PUBLIC_KEYS } from '@/core/data/packKeys'
import {
  manifestMessage, PACK_APP_LEVEL, PACK_FOOD_KEYS, PACK_MAX_BYTES, PACK_SCHEMA, packContent, packFileName, packFood, packSources, packText, parseManifest, parsePack,
  type PackManifest,
} from '@/core/data/pack'
import { nameErrors, nameProblems, readNames, readVersions, sortNames, VERSIONS_FILE, writeNames, writeVersions } from './food-ledger'

const sha256 = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
const contentHash = () => sha256(packContent(FOODS, SOURCES))

// ───────── Ed25519 with node:crypto (raw 32-byte keys, as the app holds them) ─────────
const PKCS8_ED25519 = Buffer.from('302e020100300506032b657004220420', 'hex')
const SPKI_ED25519 = Buffer.from('302a300506032b6570032100', 'hex')

/** The private key from FOOD_PACK_SIGNING_KEY: the 64-hex seed `npm run pack:keygen` prints, or a PEM. */
function privateKeyFrom(secret: string): KeyObject {
  const s = secret.trim()
  if (s.startsWith('-----BEGIN')) return createPrivateKey(s)
  if (/^[0-9a-fA-F]{64}$/.test(s)) return createPrivateKey({ key: Buffer.concat([PKCS8_ED25519, Buffer.from(s, 'hex')]), format: 'der', type: 'pkcs8' })
  throw new Error('FOOD_PACK_SIGNING_KEY is not an Ed25519 private key (64 hex characters or a PEM)')
}
const publicHex = (k: KeyObject) => (createPublicKey(k).export({ format: 'der', type: 'spki' }) as Buffer).subarray(SPKI_ED25519.length).toString('hex')
const signHex = (msg: string, k: KeyObject) => sign(null, Buffer.from(msg, 'utf8'), k).toString('hex')
function verifyHex(msg: string, sig: string, pub: string): boolean {
  try {
    const key = createPublicKey({ key: Buffer.concat([SPKI_ED25519, Buffer.from(pub, 'hex')]), format: 'der', type: 'spki' })
    return verify(null, Buffer.from(msg, 'utf8'), key, Buffer.from(sig, 'hex'))
  } catch { return false }
}

function buildManifest(text: string, sigKey: KeyObject | null): PackManifest {
  const sha = sha256(text)
  const base = { schema: PACK_SCHEMA, version: FOOD_PACK_VERSION, url: packFileName(sha), sha256: sha, bytes: Buffer.byteLength(text, 'utf8'), minApp: PACK_APP_LEVEL, revoked: [...REVOKED_PACK_VERSIONS], disable: PACKS_DISABLED }
  return { ...base, sig: sigKey ? signHex(manifestMessage(base), sigKey) : '' }
}

const fail = (errors: string[]) => {
  console.error(`\n${errors.length} error(s):\n  ` + errors.join('\n  '))
  process.exit(1)
}

// ───────────────────────── check:pack ─────────────────────────
function check() {
  const errors: string[] = [], warnings: string[] = []
  const text = packText(FOODS, SOURCES, FOOD_PACK_VERSION, FOOD_PACK_CREATED)
  if (text !== packText(FOODS, SOURCES, FOOD_PACK_VERSION, FOOD_PACK_CREATED)) errors.push('the pack is not deterministic')
  const bytes = Buffer.byteLength(text, 'utf8')
  if (bytes > PACK_MAX_BYTES) errors.push(`the pack is ${bytes} bytes, over the app's ${PACK_MAX_BYTES} cap`)

  // nothing a built-in food carries may be dropped on the way into the pack
  const allowed = new Set<string>(PACK_FOOD_KEYS)
  const extra = new Set<string>()
  for (const f of FOODS) for (const k of Object.keys(f)) if (!allowed.has(k) && (f as unknown as Record<string, unknown>)[k] !== undefined) extra.add(k)
  if (extra.size) errors.push(`built-in foods carry key(s) the pack doesn't write: ${[...extra].join(', ')} (add them to PACK_FOOD_KEYS and the pack's checks in src/core/data/pack.ts)`)

  // the phone's own reading path: re-parse, shape, validateFoods and the logging drift test
  const parsed = parsePack(text, { version: FOOD_PACK_VERSION })
  if ('error' in parsed) errors.push(parsed.error)
  else {
    if (JSON.stringify(parsed.pack.foods) !== JSON.stringify(FOODS.map(packFood))) errors.push('the parsed pack’s foods differ from the bundled foods')
    if (JSON.stringify(parsed.pack.sources) !== JSON.stringify(packSources(SOURCES))) errors.push('the parsed pack’s sources differ from the bundled sources')
  }
  // the checks must also catch a broken pack
  const broken = JSON.parse(text)
  broken.foods[0] = { ...broken.foods[0], k: broken.foods[0].k + 50 }
  if (!('error' in parsePack(JSON.stringify({ ...broken, foods: [...broken.foods, broken.foods[0]], count: broken.count + 1 })))) errors.push('parsePack accepted a pack with a duplicate food')
  if (!('error' in parsePack(text.replace(`"schema":${PACK_SCHEMA}`, `"schema":${PACK_SCHEMA + 1}`)))) errors.push('parsePack accepted a newer schema')

  errors.push(...nameErrors(FOODS))

  // the version goes up whenever the content changes
  const rows = readVersions()
  const content = contentHash()
  for (let i = 1; i < rows.length; i++) if (!(rows[i].version > rows[i - 1].version)) errors.push(`${VERSIONS_FILE}: versions must only go up (${rows[i - 1].version} then ${rows[i].version})`)
  const last = rows[rows.length - 1]
  if (!last) errors.push(`${VERSIONS_FILE} is empty (run npm run food:record)`)
  else if (last.version !== FOOD_PACK_VERSION || last.created !== FOOD_PACK_CREATED) errors.push(`packVersion.ts (${FOOD_PACK_VERSION}, ${FOOD_PACK_CREATED}) doesn't match the last row of ${VERSIONS_FILE} (${last.version}, ${last.created}): run npm run food:record`)
  else if (last.content !== content) errors.push(`the food data changed since version ${FOOD_PACK_VERSION} was recorded: run npm run food:record to bump the version`)
  if (REVOKED_PACK_VERSIONS.includes(FOOD_PACK_VERSION)) errors.push(`version ${FOOD_PACK_VERSION} is revoked: run npm run food:record after a data change to move past it`)

  // the manifest: signed with a throwaway key, it parses and verifies; any change breaks it
  const tmp = generateKeyPairSync('ed25519').privateKey
  const m = buildManifest(text, tmp)
  const pm = parseManifest(JSON.parse(JSON.stringify(m)))
  if ('error' in pm) errors.push(pm.error)
  if (!verifyHex(manifestMessage(m), m.sig, publicHex(tmp))) errors.push('a signed manifest does not verify')
  if (verifyHex(manifestMessage({ ...m, disable: !m.disable }), m.sig, publicHex(tmp))) errors.push('the signature does not cover the kill switch')
  if (verifyHex(manifestMessage({ ...m, version: m.version + 1 }), m.sig, publicHex(tmp))) errors.push('the signature does not cover the version')
  if (m.sha256 !== sha256(text) || m.url !== packFileName(m.sha256)) errors.push('the manifest does not name the pack by its hash')

  const keys = PACK_PUBLIC_KEYS.filter(isPackKey)
  if (!keys.length) warnings.push('src/core/data/packKeys.ts still has the placeholder public key: the app refuses every pack until it is replaced (docs/food-pack-signing.md)')

  console.log(`food pack v${FOOD_PACK_VERSION} (${FOOD_PACK_CREATED}): ${FOODS.length} foods, ${Object.keys(packSources(SOURCES)).length} sources, ${(bytes / 1024).toFixed(0)} KB, sha256 ${m.sha256.slice(0, 12)}…`)
  if (warnings.length) console.log(`\n${warnings.length} warning(s):\n  ` + warnings.join('\n  '))
  if (errors.length) fail(errors)
  console.log('\nOK')
}

// ───────────────────────── food:record ─────────────────────────
function record() {
  const before = readNames()
  const { gone, unrecorded } = nameProblems(FOODS, before)
  if (gone.length) fail(gone.map((n) => `${n}: shipped before but no built-in food has this name or alias (names are IDs: keep it, or put it in the renamed food's alias)`))
  writeNames(sortNames([...before, ...unrecorded]))
  if (unrecorded.length) console.log(`${unrecorded.length} new name(s) recorded`)

  const rows = readVersions()
  const content = contentHash()
  const last = rows[rows.length - 1]
  if (last && last.content === content) {
    if (last.version !== FOOD_PACK_VERSION || last.created !== FOOD_PACK_CREATED) setVersion(last.version, last.created)
    console.log(`food data unchanged: version ${last.version}`)
    return
  }
  const version = Math.max(FOOD_PACK_VERSION, last?.version ?? 0, ...REVOKED_PACK_VERSIONS) + (last ? 1 : 0)
  const created = new Date().toISOString().slice(0, 10)
  rows.push({ version, created, content })
  writeVersions(rows)
  setVersion(version, created)
  console.log(`food data version ${version} recorded (${created}); commit packVersion.ts and ${VERSIONS_FILE}`)
}

function setVersion(version: number, created: string) {
  const file = 'src/core/data/packVersion.ts'
  const src = readFileSync(file, 'utf8')
  const next = src
    .replace(/export const FOOD_PACK_VERSION = \d+/, `export const FOOD_PACK_VERSION = ${version}`)
    .replace(/export const FOOD_PACK_CREATED = '[^']*'/, `export const FOOD_PACK_CREATED = '${created}'`)
  if (!next.includes(`FOOD_PACK_VERSION = ${version}`) || !next.includes(`FOOD_PACK_CREATED = '${created}'`)) fail([`couldn't update ${file}`])
  writeFileSync(file, next)
}

// ───────────────────────── build:pack ─────────────────────────
function build(out: string) {
  const text = packText(FOODS, SOURCES, FOOD_PACK_VERSION, FOOD_PACK_CREATED)
  const parsed = parsePack(text, { version: FOOD_PACK_VERSION })
  if ('error' in parsed) fail([parsed.error])
  const secret = process.env.FOOD_PACK_SIGNING_KEY?.trim()
  let key: KeyObject | null = null
  if (secret) {
    try { key = privateKeyFrom(secret) } catch (e) { fail([(e as Error).message]) }
  } else console.log('::warning::FOOD_PACK_SIGNING_KEY is not set: the manifest is unsigned and every app will refuse it')
  const m = buildManifest(text, key)
  if (key) {
    const trusted = PACK_PUBLIC_KEYS.filter(isPackKey)
    const ok = trusted.some((pub) => verifyHex(manifestMessage(m), m.sig, pub))
    if (!trusted.length) console.log('::warning::packKeys.ts still has the placeholder public key: apps will refuse this pack until it is replaced')
    else if (!ok) fail([`FOOD_PACK_SIGNING_KEY doesn't match any public key in src/core/data/packKeys.ts (its public key starts ${publicHex(key).slice(0, 8)}): apps would refuse this pack`])
  }
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, m.url), text)
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(m, null, 1) + '\n')
  console.log(`wrote ${join(out, m.url)} (${(m.bytes / 1024).toFixed(0)} KB, v${m.version}${m.disable ? ', DISABLED' : ''}) and manifest.json${key ? ' (signed)' : ''}`)
}

const args = process.argv.slice(2)
if (args.includes('--record')) record()
else if (args.includes('--out')) {
  const out = args[args.indexOf('--out') + 1]
  if (!out) fail(['--out needs a directory'])
  build(out)
} else check()
