/**
 * The Ed25519 public keys the app trusts for food packs (docs/plans/food-data-pack.md §1, §5): raw
 * 32-byte keys as 64 hex characters. The matching private key is only ever the GitHub Actions secret
 * FOOD_PACK_SIGNING_KEY (docs/food-pack-signing.md); never commit one.
 *
 * Two slots so the key can be rotated: ship an app with the old and the new key, switch the secret,
 * then drop the old key in a later build.
 *
 * PLACEHOLDER: until Benn replaces it with the public key `npm run pack:keygen` printed, no key is
 * valid, so the app refuses every pack and keeps its bundled foods.
 */
export const PACK_PUBLIC_KEYS: readonly string[] = [
  'REPLACE_WITH_FOOD_PACK_PUBLIC_KEY',
]

/** A usable key: 64 hex characters (the placeholder isn't). */
export const isPackKey = (k: string): boolean => /^[0-9a-f]{64}$/.test(k)
