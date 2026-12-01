// Signs the food pack manifest (docs/plans/food-data-pack.md, docs/food-pack-signing.md).
//
//   node scripts/food-pack-sign.mjs <site>/packs
//
// Runs in deploy.yml's `sign` job, the only job that sees FOOD_PACK_SIGNING_KEY. That job installs
// nothing and runs no build: this file uses node:crypto and node:fs only, so no dependency's code
// shares a process with the key. The unprivileged build job wrote `manifest.unsigned.json` and the
// pack; this checks them against the checked-out source before signing:
//   - the pack file is the one the manifest names, with its size and SHA-256;
//   - the pack's foods and sources hash to the content recorded for its version in
//     docs/data/food-pack-versions.json (so the build job can't swap the data);
//   - version, seq, revoked, disable, schema and minApp equal packVersion.ts and pack.ts;
//   - the signature verifies under a public key in packKeys.ts (fails closed on a mismatch).
// It then writes `manifest.json` and removes the unsigned one. With no key set it removes the packs
// folder, so no manifest is published, and the site still deploys.
//
// check:pack imports manifestMessage from here and checks it equals src/core/data/pack.ts's.
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto'
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const PKCS8_ED25519 = Buffer.from('302e020100300506032b657004220420', 'hex')
const SPKI_ED25519 = Buffer.from('302a300506032b6570032100', 'hex')

/** The bytes the signature covers (src/core/data/pack.ts manifestMessage, kept equal by check:pack). */
export function manifestMessage(m) {
  return 'tilo-food-pack-manifest-v2\n' + JSON.stringify([m.schema, m.seq, m.version, m.url, m.sha256, m.bytes, m.minApp, m.revoked, m.disable])
}

/** The private key: the 64-hex seed `npm run pack:keygen` prints, or a PEM. The value is never echoed. */
export function privateKeyFrom(secret) {
  const s = secret.trim()
  if (s.startsWith('-----BEGIN')) return createPrivateKey(s)
  if (/^[0-9a-fA-F]{64}$/.test(s)) return createPrivateKey({ key: Buffer.concat([PKCS8_ED25519, Buffer.from(s, 'hex')]), format: 'der', type: 'pkcs8' })
  throw new Error('FOOD_PACK_SIGNING_KEY is not an Ed25519 private key (64 hex characters or a PEM)')
}
export const publicHex = (k) => createPublicKey(k).export({ format: 'der', type: 'spki' }).subarray(SPKI_ED25519.length).toString('hex')
export function verifyHex(msg, sig, pub) {
  try {
    const key = createPublicKey({ key: Buffer.concat([SPKI_ED25519, Buffer.from(pub, 'hex')]), format: 'der', type: 'spki' })
    return verify(null, Buffer.from(msg, 'utf8'), key, Buffer.from(sig, 'hex'))
  } catch { return false }
}

const num = (src, name) => {
  const m = src.match(new RegExp(`export const ${name}\\s*=\\s*(\\d+)`))
  if (!m) throw new Error(`can't read ${name}`)
  return Number(m[1])
}
/** The values the manifest must carry, read from the checked-out source (not from the build job). */
export function expectedControl(root = '.') {
  const pv = readFileSync(join(root, 'src/core/data/packVersion.ts'), 'utf8')
  const pk = readFileSync(join(root, 'src/core/data/pack.ts'), 'utf8')
  const revoked = pv.match(/export const REVOKED_PACK_VERSIONS: number\[\] = \[([^\]]*)\]/)
  const disable = pv.match(/export const PACKS_DISABLED = (true|false)/)
  if (!revoked || !disable) throw new Error("can't read REVOKED_PACK_VERSIONS or PACKS_DISABLED")
  return {
    version: num(pv, 'FOOD_PACK_VERSION'),
    seq: num(pv, 'PACK_MANIFEST_SEQ'),
    revoked: revoked[1].split(',').map((x) => x.trim()).filter(Boolean).map(Number),
    disable: disable[1] === 'true',
    schema: num(pk, 'PACK_SCHEMA'),
    minApp: num(pk, 'PACK_APP_LEVEL'),
  }
}
export function trustedKeys(root = '.') {
  const src = readFileSync(join(root, 'src/core/data/packKeys.ts'), 'utf8')
  return [...src.matchAll(/'([0-9a-f]{64})'/g)].map((m) => m[1])
}

/** Checks the unsigned manifest and pack in `dir` and returns the signed manifest. Throws on any problem. */
/** `trusted`: the public keys to check against (default: packKeys.ts); check:pack's self-test passes its throwaway key. */
export function signManifest(dir, secret, root = '.', trusted = undefined) {
  const unsigned = JSON.parse(readFileSync(join(dir, 'manifest.unsigned.json'), 'utf8'))
  const want = expectedControl(root)
  for (const k of Object.keys(want)) {
    if (JSON.stringify(unsigned[k]) !== JSON.stringify(want[k])) throw new Error(`manifest ${k} is ${JSON.stringify(unsigned[k])}, the source says ${JSON.stringify(want[k])}`)
  }
  if (!/^[0-9a-f]{64}$/.test(unsigned.sha256 ?? '') || unsigned.url !== `foods-${unsigned.sha256}.json`) throw new Error('manifest url is not the pack’s hash name')
  const pack = readFileSync(join(dir, unsigned.url))
  if (pack.length !== unsigned.bytes || statSync(join(dir, unsigned.url)).size !== unsigned.bytes) throw new Error('pack size differs from the manifest')
  if (createHash('sha256').update(pack).digest('hex') !== unsigned.sha256) throw new Error('pack hash differs from the manifest')
  const body = JSON.parse(pack.toString('utf8'))
  if (body.version !== unsigned.version) throw new Error('pack version differs from the manifest')
  const rows = JSON.parse(readFileSync(join(root, 'docs/data/food-pack-versions.json'), 'utf8')).filter((r) => r.version === unsigned.version)
  const row = rows[rows.length - 1]
  if (!row) throw new Error(`no row for version ${unsigned.version} in docs/data/food-pack-versions.json`)
  // the same string as src/core/data/pack.ts packContent: {sources, foods} as the pack holds them
  const content = createHash('sha256').update(JSON.stringify({ sources: body.sources, foods: body.foods })).digest('hex')
  if (content !== row.content || body.created !== row.created) throw new Error(`pack content differs from what version ${unsigned.version} recorded`)
  const key = privateKeyFrom(secret)
  const base = { schema: unsigned.schema, seq: unsigned.seq, version: unsigned.version, url: unsigned.url, sha256: unsigned.sha256, bytes: unsigned.bytes, minApp: unsigned.minApp, revoked: unsigned.revoked, disable: unsigned.disable }
  const m = { ...base, sig: sign(null, Buffer.from(manifestMessage(base), 'utf8'), key).toString('hex') }
  const keys = trusted ?? trustedKeys(root)
  if (keys.length && !keys.some((pub) => verifyHex(manifestMessage(base), m.sig, pub))) {
    throw new Error(`FOOD_PACK_SIGNING_KEY doesn't match any public key in src/core/data/packKeys.ts (its public key starts ${publicHex(key).slice(0, 8)}): apps would refuse this pack`)
  }
  return { manifest: m, placeholder: !keys.length }
}

function main() {
  const dir = process.argv[2]
  if (!dir || !existsSync(join(dir, 'manifest.unsigned.json'))) { console.error('usage: node scripts/food-pack-sign.mjs <dir with manifest.unsigned.json>'); process.exit(1) }
  const secret = process.env.FOOD_PACK_SIGNING_KEY?.trim()
  if (!secret) {
    rmSync(dir, { recursive: true, force: true })
    console.log('::warning::FOOD_PACK_SIGNING_KEY is not set, so no food pack is published (docs/food-pack-signing.md)')
    return
  }
  try {
    const { manifest, placeholder } = signManifest(dir, secret)
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
    rmSync(join(dir, 'manifest.unsigned.json'))
    if (placeholder) console.log('::warning::packKeys.ts still has the placeholder public key: apps will refuse this pack until it is replaced')
    console.log(`signed manifest: pack v${manifest.version}, seq ${manifest.seq}${manifest.disable ? ', DISABLED' : ''}`)
  } catch (e) {
    console.error(`::error::${e.message}`)
    process.exit(1)
  }
}

if (process.argv[1]?.endsWith('food-pack-sign.mjs')) main()
