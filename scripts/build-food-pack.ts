/**
 * The food data pack (docs/plans/food-data-pack.md): every built-in food and source, as one signed,
 * versioned JSON file the native app can download instead of waiting for a store release.
 *
 *   npm run check:pack                  re-parse the pack, run the food and logging checks on it, the
 *                                       names ledger, and that the version and the manifest's seq
 *                                       went up with what they cover
 *   npm run food:record                 after changing foods, REVOKED_PACK_VERSIONS or PACKS_DISABLED:
 *                                       record new names, bump FOOD_PACK_VERSION if the data changed and
 *                                       PACK_MANIFEST_SEQ if the manifest changed (packVersion.ts)
 *   npm run build:pack -- --out <dir>   write <dir>/foods-<sha256>.json and <dir>/manifest.unsigned.json
 *
 * Signing is not here: deploy.yml's separate `sign` job runs scripts/food-pack-sign.mjs, the only
 * code that ever sees FOOD_PACK_SIGNING_KEY. Deterministic: the same data gives the same bytes, so a
 * deploy with no food change republishes an identical pack and phones download nothing.
 */
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FOODS } from '@/core/data/foods'
import { SOURCES } from '@/core/data/sources'
import { FOOD_PACK_CREATED, FOOD_PACK_VERSION, PACK_MANIFEST_SEQ, PACKS_DISABLED, REVOKED_PACK_VERSIONS } from '@/core/data/packVersion'
import { isPackKey, PACK_PUBLIC_KEYS } from '@/core/data/packKeys'
import {
  manifestMessage, PACK_APP_LEVEL, PACK_FOOD_KEYS, PACK_MAX_BYTES, PACK_SCHEMA, packContent, packFileName, packFood, packSources, packText, parseManifest, parsePack,
  type PackManifest,
} from '@/core/data/pack'
import { mainNames, nameErrors, nameProblems, readLedger, readVersions, sortNames, VERSIONS_FILE, writeLedger, writeVersions, type VersionRow } from './food-ledger'
// @ts-expect-error plain JS, no types: the signer runs with node:crypto only (deploy.yml `sign` job)
import { manifestMessage as signerMessage, publicHex, signManifest, verifyHex } from './food-pack-sign.mjs'

const sha256 = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
const contentHash = () => sha256(packContent(FOODS, SOURCES))

/** What the manifest published from this source will say, as a ledger row (without seq). */
const stateNow = (): Omit<VersionRow, 'seq'> => ({
  version: FOOD_PACK_VERSION, created: FOOD_PACK_CREATED, content: contentHash(), schema: PACK_SCHEMA, minApp: PACK_APP_LEVEL, revoked: [...REVOKED_PACK_VERSIONS], disable: PACKS_DISABLED,
})
const STATE_KEYS = ['version', 'created', 'content', 'schema', 'minApp', 'revoked', 'disable'] as const
const sameState = (a: Omit<VersionRow, 'seq'>, b: Omit<VersionRow, 'seq'>) => STATE_KEYS.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]))

function unsignedManifest(text: string): Omit<PackManifest, 'sig'> {
  const sha = sha256(text)
  return { schema: PACK_SCHEMA, seq: PACK_MANIFEST_SEQ, version: FOOD_PACK_VERSION, url: packFileName(sha), sha256: sha, bytes: Buffer.byteLength(text, 'utf8'), minApp: PACK_APP_LEVEL, revoked: [...REVOKED_PACK_VERSIONS], disable: PACKS_DISABLED }
}

const fail = (errors: string[]): never => {
  console.error(`\n${errors.length} error(s):\n  ` + errors.join('\n  '))
  process.exit(1)
}

/** The ledger's own rules: seq strictly up, version never down, one content per version, revoked only grows. */
function ledgerErrors(rows: VersionRow[]): string[] {
  const out: string[] = []
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]
    if (!(b.seq > a.seq)) out.push(`${VERSIONS_FILE}: seq must only go up (${a.seq} then ${b.seq})`)
    if (b.version < a.version) out.push(`${VERSIONS_FILE}: version went down (${a.version} then ${b.version})`)
    if (b.version === a.version && (b.content !== a.content || b.created !== a.created)) out.push(`${VERSIONS_FILE}: version ${b.version} recorded with two different contents`)
    const lost = (a.revoked ?? []).filter((v) => !(b.revoked ?? []).includes(v))
    if (lost.length) out.push(`${VERSIONS_FILE}: revoked version(s) ${lost.join(', ')} un-revoked at seq ${b.seq} (never remove one)`)
  }
  return out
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
  for (const [k, s] of Object.entries(packSources(SOURCES))) if (!(s.url === '' || s.url.startsWith('https://'))) errors.push(`source ${k}: url must be https:// or empty`)

  // the phone's own reading path: re-parse, shape, validateFoods and the logging drift test
  const parsed = parsePack(text, { version: FOOD_PACK_VERSION })
  if ('error' in parsed) errors.push(parsed.error)
  else {
    if (JSON.stringify(parsed.pack.foods) !== JSON.stringify(FOODS.map(packFood))) errors.push('the parsed pack’s foods differ from the bundled foods')
    if (JSON.stringify(parsed.pack.sources) !== JSON.stringify(packSources(SOURCES))) errors.push('the parsed pack’s sources differ from the bundled sources')
  }
  // the checks must also catch a broken pack
  const broken = JSON.parse(text)
  if (!('error' in parsePack(JSON.stringify({ ...broken, foods: [...broken.foods, broken.foods[0]], count: broken.count + 1 })))) errors.push('parsePack accepted a pack with a duplicate food')
  if (!('error' in parsePack(text.replace(`"schema":${PACK_SCHEMA}`, `"schema":${PACK_SCHEMA + 1}`)))) errors.push('parsePack accepted a newer schema')
  if (!('error' in parsePack(text.replace('"sources":{', '"sources":{"__proto__":{"label":"x","url":""},')))) errors.push('parsePack accepted a __proto__ source')

  errors.push(...nameErrors(FOODS))

  // the version goes up with the content, and the manifest's seq with anything it says
  const rows = readVersions()
  errors.push(...ledgerErrors(rows))
  const last = rows[rows.length - 1]
  const now = stateNow()
  if (!last) errors.push(`${VERSIONS_FILE} is empty (run npm run food:record)`)
  else if (!sameState(last, now) || last.seq !== PACK_MANIFEST_SEQ) {
    if (last.version === now.version && last.content !== now.content) errors.push(`the food data changed since version ${FOOD_PACK_VERSION} was recorded: run npm run food:record to bump the version`)
    else if (JSON.stringify(last.revoked) !== JSON.stringify(now.revoked) || last.disable !== now.disable) errors.push(`REVOKED_PACK_VERSIONS or PACKS_DISABLED changed: run npm run food:record to bump PACK_MANIFEST_SEQ, or phones could be sent the old manifest again`)
    else errors.push(`packVersion.ts (version ${FOOD_PACK_VERSION}, seq ${PACK_MANIFEST_SEQ}) doesn't match the last row of ${VERSIONS_FILE} (version ${last.version}, seq ${last.seq}): run npm run food:record`)
  }
  if (REVOKED_PACK_VERSIONS.includes(FOOD_PACK_VERSION) && !PACKS_DISABLED) errors.push(`version ${FOOD_PACK_VERSION} is revoked: run npm run food:record after a data change to move past it`)

  // the manifest: the signer's message equals the app's; signed with a throwaway key it parses,
  // verifies, and any change to a field breaks it
  const um = unsignedManifest(text)
  if (signerMessage(um) !== manifestMessage(um)) errors.push('scripts/food-pack-sign.mjs signs a different message from src/core/data/pack.ts manifestMessage')
  const tmp = generateKeyPairSync('ed25519').privateKey
  const m: PackManifest = { ...um, sig: sign(null, Buffer.from(manifestMessage(um), 'utf8'), tmp).toString('hex') }
  const pm = parseManifest(JSON.parse(JSON.stringify(m)))
  if ('error' in pm) errors.push(pm.error)
  if (!verifyHex(manifestMessage(m), m.sig, publicHex(tmp))) errors.push('a signed manifest does not verify')
  for (const [k, v] of [['disable', !m.disable], ['version', m.version + 1], ['seq', m.seq - 1], ['revoked', [...m.revoked, 99]]] as const) {
    if (verifyHex(manifestMessage({ ...m, [k]: v }), m.sig, publicHex(tmp))) errors.push(`the signature does not cover ${k}`)
  }
  // the signer, end to end on a throwaway copy: it signs what the source says, and refuses anything else
  const dir = mkdtempSync(join(tmpdir(), 'food-pack-'))
  try {
    writeFileSync(join(dir, um.url), text)
    writeFileSync(join(dir, 'manifest.unsigned.json'), JSON.stringify(um))
    const seed = (tmp.export({ format: 'der', type: 'pkcs8' }) as Buffer).subarray(-32).toString('hex')
    const signed = signManifest(dir, seed, '.', [publicHex(tmp)]).manifest as PackManifest
    if (!verifyHex(manifestMessage(signed), signed.sig, publicHex(tmp))) errors.push('the signer’s manifest does not verify')
    for (const [k, v] of [['seq', um.seq + 1], ['disable', !um.disable], ['version', um.version + 1]] as const) {
      writeFileSync(join(dir, 'manifest.unsigned.json'), JSON.stringify({ ...um, [k]: v }))
      let refused = false
      try { signManifest(dir, seed, '.', [publicHex(tmp)]) } catch { refused = true }
      if (!refused) errors.push(`the signer signed a manifest whose ${k} differs from the source`)
    }
    writeFileSync(join(dir, 'manifest.unsigned.json'), JSON.stringify(um))
    writeFileSync(join(dir, um.url), text + ' ')
    let refused = false
    try { signManifest(dir, seed, '.', [publicHex(tmp)]) } catch { refused = true }
    if (!refused) errors.push('the signer signed a pack that differs from the manifest')
    // a pack with other foods, under a manifest that matches it, still isn't signed: its content isn't
    // what this version recorded
    const swapped = JSON.stringify({ ...JSON.parse(text), foods: JSON.parse(text).foods.slice(1), count: FOODS.length - 1 })
    const sm = { ...um, sha256: sha256(swapped), url: packFileName(sha256(swapped)), bytes: Buffer.byteLength(swapped, 'utf8') }
    writeFileSync(join(dir, sm.url), swapped)
    writeFileSync(join(dir, 'manifest.unsigned.json'), JSON.stringify(sm))
    refused = false
    try { signManifest(dir, seed, '.', [publicHex(tmp)]) } catch { refused = true }
    if (!refused) errors.push('the signer signed a pack whose content differs from the recorded version')
    // a key the app doesn't trust is refused
    writeFileSync(join(dir, um.url), text)
    writeFileSync(join(dir, 'manifest.unsigned.json'), JSON.stringify(um))
    refused = false
    try { signManifest(dir, seed, '.', ['0'.repeat(64)]) } catch { refused = true }
    if (!refused) errors.push('the signer signed with a key the app does not trust')
  } finally { rmSync(dir, { recursive: true, force: true }) }

  const keys = PACK_PUBLIC_KEYS.filter(isPackKey)
  if (!keys.length) warnings.push('src/core/data/packKeys.ts still has the placeholder public key: the app refuses every pack until it is replaced (docs/food-pack-signing.md)')

  console.log(`food pack v${FOOD_PACK_VERSION} (${FOOD_PACK_CREATED}), manifest seq ${PACK_MANIFEST_SEQ}: ${FOODS.length} foods, ${Object.keys(packSources(SOURCES)).length} sources, ${(bytes / 1024).toFixed(0)} KB, sha256 ${um.sha256.slice(0, 12)}…`)
  if (warnings.length) console.log(`\n${warnings.length} warning(s):\n  ` + warnings.join('\n  '))
  if (errors.length) fail(errors)
  console.log('\nOK')
}

// ───────────────────────── food:record ─────────────────────────
function record() {
  const ledger = readLedger()
  const { gone, unrecorded, revived } = nameProblems(FOODS, ledger)
  if (revived.length) fail(revived.map((n) => `${n}: retired, so it can't be a food's name or alias again`))
  // a name that left the data may be dropped only if it never reached main
  const onMain = gone.length ? mainNames() : null
  if (gone.length && !onMain) fail([`${gone.length} recorded name(s) left the data (${gone.slice(0, 3).join(', ')}…) and origin/main's ledger can't be read to tell whether they shipped: git fetch origin main, then run this again (or keep them as an alias, or retire them)`])
  const shipped = gone.filter((n) => onMain!.has(n))
  if (shipped.length) fail(shipped.map((n) => `${n}: shipped (on main) but no built-in food has this name or alias: keep it, put it in the renamed food's alias, or retire it (retired list, nutrition-accuracy sign-off)`))
  if (gone.length) console.log(`${gone.length} name(s) that never reached main dropped: ${gone.join(', ')}`)
  writeLedger({ names: sortNames([...ledger.names.filter((n) => !gone.includes(n)), ...unrecorded]), retired: ledger.retired })
  if (unrecorded.length) console.log(`${unrecorded.length} new name(s) recorded`)

  const rows = readVersions()
  const last = rows[rows.length - 1]
  const lost = (last?.revoked ?? []).filter((v) => !REVOKED_PACK_VERSIONS.includes(v))
  if (lost.length) fail([`REVOKED_PACK_VERSIONS lost ${lost.join(', ')}: a revoked version is never un-revoked`])
  const content = contentHash()
  const changed = !last || last.content !== content
  const version = changed ? Math.max(FOOD_PACK_VERSION, last?.version ?? 0, ...REVOKED_PACK_VERSIONS) + (last ? 1 : 0) : last.version
  const created = changed ? new Date().toISOString().slice(0, 10) : last.created
  const state = { ...stateNow(), version, created, content }
  if (last && sameState(last, state)) {
    if (last.version !== FOOD_PACK_VERSION || last.created !== FOOD_PACK_CREATED || last.seq !== PACK_MANIFEST_SEQ) setVersion(last.version, last.created, last.seq)
    console.log(`nothing changed: version ${last.version}, seq ${last.seq}`)
    return
  }
  const seq = Math.max(PACK_MANIFEST_SEQ, last?.seq ?? 0) + (last ? 1 : 0)
  rows.push({ seq, ...state })
  writeVersions(rows)
  setVersion(version, created, seq)
  console.log(`recorded seq ${seq}: food data version ${version} (${created})${changed ? ' (new data)' : ''}; commit packVersion.ts and ${VERSIONS_FILE}`)
}

function setVersion(version: number, created: string, seq: number) {
  const file = 'src/core/data/packVersion.ts'
  const src = readFileSync(file, 'utf8')
  const next = src
    .replace(/export const FOOD_PACK_VERSION = \d+/, `export const FOOD_PACK_VERSION = ${version}`)
    .replace(/export const FOOD_PACK_CREATED = '[^']*'/, `export const FOOD_PACK_CREATED = '${created}'`)
    .replace(/export const PACK_MANIFEST_SEQ = \d+/, `export const PACK_MANIFEST_SEQ = ${seq}`)
  if (![`FOOD_PACK_VERSION = ${version}`, `FOOD_PACK_CREATED = '${created}'`, `PACK_MANIFEST_SEQ = ${seq}`].every((x) => next.includes(x))) fail([`couldn't update ${file}`])
  writeFileSync(file, next)
}

// ───────────────────────── build:pack (unsigned) ─────────────────────────
function build(out: string) {
  const text = packText(FOODS, SOURCES, FOOD_PACK_VERSION, FOOD_PACK_CREATED)
  const parsed = parsePack(text, { version: FOOD_PACK_VERSION })
  if ('error' in parsed) fail([parsed.error])
  const um = unsignedManifest(text)
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, um.url), text)
  writeFileSync(join(out, 'manifest.unsigned.json'), JSON.stringify(um, null, 1) + '\n')
  console.log(`wrote ${join(out, um.url)} (${(um.bytes / 1024).toFixed(0)} KB, v${um.version}, seq ${um.seq}${um.disable ? ', DISABLED' : ''}) and manifest.unsigned.json (signed in the deploy's sign job)`)
}

const args = process.argv.slice(2)
if (args.includes('--record')) record()
else if (args.includes('--out')) {
  const out = args[args.indexOf('--out') + 1]
  if (!out) fail(['--out needs a directory'])
  build(out)
} else check()
