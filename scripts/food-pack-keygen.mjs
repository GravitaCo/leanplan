// `npm run pack:keygen`: makes a new Ed25519 key pair for signing food packs, on this computer only.
// Nothing is written to disk or sent anywhere. Follow docs/food-pack-signing.md:
//   - the PRIVATE key goes only into the GitHub secret FOOD_PACK_SIGNING_KEY (environment food-pack),
//     never into the repo, a chat, an email or a ticket;
//   - the PUBLIC key goes into src/core/data/packKeys.ts (it is public by design).
import { generateKeyPairSync } from 'node:crypto'

const { privateKey, publicKey } = generateKeyPairSync('ed25519')
// raw keys: the last 32 bytes of the PKCS#8 and SPKI encodings
const seed = privateKey.export({ format: 'der', type: 'pkcs8' }).subarray(-32).toString('hex')
const pub = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex')

console.log(`
Food pack signing key pair (Ed25519), made just now on this computer.

PUBLIC key: put this in src/core/data/packKeys.ts in place of the placeholder:

  ${pub}

PRIVATE key: paste this ONLY into GitHub, as the secret FOOD_PACK_SIGNING_KEY of the
"food-pack" environment (Settings > Environments > food-pack > Add environment secret).
Don't save it in the repo, a note, a chat or an email. Clear this terminal afterwards.

  ${seed}
`)
