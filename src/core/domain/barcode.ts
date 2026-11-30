/**
 * Barcode scanning, the pure part: check digits, turning an Open Food Facts product into a food
 * draft, the accuracy checks for crowdsourced label values, and "ingredient or ready meal?".
 * No DOM, no network (that's data/products.ts), so a native build can reuse it unchanged.
 *
 * Open Food Facts is crowdsourced and has known errors (kJ typed as kcal, per-serving values in
 * the per-100 g column, misread digits), so nothing from it is saved without the user checking
 * it against their pack: checkLabel() says which fields to look at, never blocks.
 */
import type { Food, FoodCategory, FoodDoubt, FoodRef } from '@/core/types'
import { checkPer100 } from './checks'
import type { LabelInfo } from './label'
import type { ShareToken } from '../../../supabase/functions/_shared/shared-product'
import type { SharedInfo } from './sharedProduct'

/* ---------------- barcodes ---------------- */

/** The retail formats a food pack carries. Names as the Barcode Detection API spells them. */
export const SCAN_FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const
export type ScanFormat = (typeof SCAN_FORMATS)[number]

/** GS1 mod-10 check digit for EAN-8, UPC-A (12), EAN-13 and GTIN-14. */
export function checkDigitOk(code: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false
  const d = code.split('').map(Number)
  const check = d.pop()!
  // weights run 3, 1, 3, … from the digit next to the check digit
  const sum = d.reverse().reduce((a, x, i) => a + x * (i % 2 === 0 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === check
}

/** UPC-E (8 digits: number system 0/1, six data digits, check) to its 12-digit UPC-A. */
export function expandUpcE(code: string): string | null {
  if (!/^[01]\d{7}$/.test(code)) return null
  const ns = code[0], x = code.slice(1, 7), check = code[7]
  const last = x[5]
  let body: string
  if (last <= '2') body = x.slice(0, 2) + last + '0000' + x.slice(2, 5)
  else if (last === '3') body = x.slice(0, 3) + '00000' + x.slice(3, 5)
  else if (last === '4') body = x.slice(0, 4) + '00000' + x[4]
  else body = x.slice(0, 5) + '0000' + last
  const upcA = ns + body + check
  return checkDigitOk(upcA) ? upcA : null
}

/**
 * A scanned or typed code, validated and in the form Open Food Facts stores: EAN-13 (a UPC-A
 * gets its leading 0), or EAN-8. `alt` is a second spelling worth looking up when the first
 * isn't found (the 8-digit UPC-E itself, or a UPC-A without the leading 0). Null when the check
 * digit is wrong: a misread, so don't look it up.
 */
export function normalizeBarcode(raw: string, format?: string): { code: string; alt?: string } | null {
  const s = raw.replace(/[\s-]/g, '')
  if (!/^\d+$/.test(s)) return null
  if (s.length === 8) {
    // a typed 8-digit code could be either: EAN-8 first (the UK's short code), then UPC-E
    const a = format === 'ean_8' ? null : expandUpcE(s)
    if (format !== 'upc_e' && checkDigitOk(s)) return { code: s, alt: a ? '0' + a : undefined }
    return a ? { code: '0' + a, alt: s } : null
  }
  if (s.length === 12) return checkDigitOk(s) ? { code: '0' + s, alt: s } : null
  if (s.length === 13) return checkDigitOk(s) ? { code: s, alt: s[0] === '0' ? s.slice(1) : undefined } : null
  if (s.length === 14) return checkDigitOk(s) ? (s[0] === '0' ? { code: s.slice(1) } : { code: s }) : null
  return null
}

/**
 * Live camera reads: a code counts only once the same number has been read in `need` frames in a
 * row. One frame can catch part of an EAN-13 and decode it as a different code whose check digit
 * happens to pass (often an EAN-8), which then looks up the wrong product or none. A still photo
 * is decoded whole, so it doesn't need this.
 */
export function confirmLiveRead(prev: { code: string; n: number } | null, code: string | null, need = 2): { state: { code: string; n: number } | null; confirmed: string | null } {
  if (!code) return { state: prev, confirmed: null }
  const n = prev && prev.code === code ? prev.n + 1 : 1
  return { state: { code, n }, confirmed: n >= need ? code : null }
}

/** A food the user already has for this barcode: a saved scan, or a built-in food cited to OFF. */
export function findByBarcode(foods: Food[], code: string): Food | undefined {
  return foods.find((f) => f.barcode === code) ?? foods.find((f) => f.src === 'off:' + code)
}

/* ---------------- Open Food Facts → draft ---------------- */

/** The fields we ask Open Food Facts for (keep in step with data/products.ts). */
export const OFF_FIELDS = [
  'product_name', 'brands', 'quantity', 'product_quantity', 'product_quantity_unit', 'serving_size', 'serving_quantity',
  // top-level fields only: naming a nutrient here (e.g. energy-kcal_serving) makes the API
  // return an empty nutriments. nutriments already carries the _100g and _serving lines.
  'nutriments', 'categories_tags', 'countries_tags', 'nutrition_data_per', 'last_modified_t',
  // the prepared ("prepared with water") lines arrive inside nutriments as *_prepared_100g; asking for
  // them by name would empty nutriments like any nutrient name (checked 30 Nov 2026), so only the
  // top-level flags are named: whether OFF holds prepared data, and OFF's own quality warnings
  'nutrition_data_prepared', 'data_quality_warnings_tags',
].join(',')

/** The subset of an OFF v2 product we read. Everything is optional: products are crowdsourced. */
export interface OffProduct {
  product_name?: string
  brands?: string
  quantity?: string
  product_quantity?: number | string
  /** 'g' or 'ml': the unit of product_quantity */
  product_quantity_unit?: string
  serving_size?: string
  serving_quantity?: number | string
  nutriments?: Record<string, number | string | undefined>
  categories_tags?: string[]
  countries_tags?: string[]
  nutrition_data_per?: string
  /** 'on' when OFF holds figures for the food prepared */
  nutrition_data_prepared?: string
  /** OFF's own checks, e.g. 'en:nutrition-value-very-low-for-category-energy' */
  data_quality_warnings_tags?: string[]
  /** unix seconds */
  last_modified_t?: number
}

/** Per-100 label values. Undefined = not on the label (or not in OFF), which is not zero. */
export interface LabelValues {
  k?: number
  p?: number
  c?: number
  f?: number
  kj?: number
  sugars?: number
  sat?: number
  fibre?: number
  /** alcohol as OFF stores it: % vol (ABV), not grams */
  alcohol?: number
  salt?: number
}
export type LabelField = keyof LabelValues
export const REQUIRED_FIELDS: LabelField[] = ['k', 'p', 'c', 'f']

/** "For cooking" (an ingredient) or "Eat as it is" (ready meals, snacks, drinks, desserts). */
export type FoodKind = 'cook' | 'eat'

/** What the confirm view starts from. */
export interface ScanDraft {
  /** '' for a label photo taken without a barcode */
  barcode: string
  name: string
  values: LabelValues
  /** kcal worked out from kJ (OFF had no kcal) */
  kcalFromKj: boolean
  ml: boolean
  kind: FoodKind
  /** OFF files it as a meal (ready meal, sandwich, soup …): saved with cat 'ready' when eaten as is */
  meal: boolean
  /** best-guess category otherwise */
  cat?: FoodCategory
  /** default serving for each reading, in g or ml; undefined = the user has to type it */
  serving: Record<FoodKind, number | undefined>
  /** the whole pack, in g or ml, when OFF knows it */
  pack?: number
  /** OFF lists the whole pack as one serving, and the pack is bigger than one (a 150 g bag of
   *  crisps, a 2 L bottle): don't trust it */
  wholePack: boolean
  /** a liquid, so per 100 ml is offered up front */
  liquid: boolean
  /** product name too vague to tell varieties apart ("Sensations"): ask for the flavour */
  vague: boolean
  /** the name before de-duplication, to link an existing food of the same name */
  baseName: string
  /** problems with the product as OFF holds it (per-serving values in the per-100 fields) */
  notes: LabelProblem[]
  /** a US label: carbs include fibre, so fibre isn't counted on top */
  usLabel: boolean
  /** the year OFF last saw an edit, when that's more than three years ago */
  staleYear?: number
  /** where the numbers came from: Open Food Facts (the default), the user's photo of the label,
   *  or Tilo's shared product list */
  source?: 'off' | 'label' | 'shared'
  /** a label photo's read: the texts, the suggested fix and what to highlight (core/domain/label.ts) */
  label?: LabelInfo
  /** a label read signed for the shared list (ai-read-label): shared only if saved unchanged */
  share?: ShareToken
  /** Open Food Facts answered "not found" for this barcode (or it's on Tilo's shared list, which
   *  never holds OFF products): only then may a label read join the shared list */
  offMissing?: boolean
  /** found on Tilo's shared list: its tier and counts (core/domain/sharedProduct.ts) */
  shared?: SharedInfo
  /** the figures look like (or the label says they are) the food prepared, not as sold
   *  (docs/audits/2026-11-30-barcode-serving-audit.md): not "consistent" while the calories still look
   *  prepared (preparedNow), and the pack's dry weight is never offered as servings of these figures */
  prepared?: boolean
  /** why it was flagged ('serving': only an oversized serving, which isn't `prepared`) */
  preparedWhy?: PreparedWhy | 'label'
  /** calories under this still look prepared once edited (the low-energy rule's limit, where it applies) */
  preparedBelow?: number
  /** sauces, stock, gravy, condiments, seasonings: high salt is usual, not questioned */
  salty?: boolean
  /** with `prepared`: the default name while the figures still look prepared (preparedName) */
  preparedName?: string
}

const KJ_PER_KCAL = 4.184

const num = (v: unknown): number | undefined => {
  if (v === undefined || v === null || v === '') return undefined
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}
const r1 = (n: number) => Math.round(n * 10) / 10

/** OFF per-100 g (per 100 ml for liquids) values. kcal from kJ when OFF has only kJ. */
export function offValues(n: OffProduct['nutriments']): { values: LabelValues; kcalFromKj: boolean } {
  const x = n || {}
  const v: LabelValues = {
    k: num(x['energy-kcal_100g']),
    p: num(x['proteins_100g']),
    c: num(x['carbohydrates_100g']),
    f: num(x['fat_100g']),
    kj: num(x['energy-kj_100g']),
    sugars: num(x['sugars_100g']),
    sat: num(x['saturated-fat_100g']),
    fibre: num(x['fiber_100g']),
    alcohol: num(x['alcohol_100g']),
    salt: num(x['salt_100g']),
  }
  let kcalFromKj = false
  if (v.k === undefined && v.kj !== undefined) { v.k = r1(v.kj / KJ_PER_KCAL); kcalFromKj = true }
  for (const key of Object.keys(v) as LabelField[]) if (v[key] === undefined) delete v[key]
  return { values: v, kcalFromKj }
}

/** Ice cream is sold by volume but labelled per 100 g. */
const FROZEN_DESSERTS = ['ice-creams', 'ice-cream-tubs', 'ice-cream-bars', 'ice-creams-and-sorbets', 'sorbets', 'frozen-desserts']

/** Liquids are labelled per 100 ml: OFF's pack unit says ml, or (without one) OFF says per 100 ml,
 *  or the pack size is in ml, cl or litres. Never ice cream and other frozen desserts. */
export function isPer100ml(p: Pick<OffProduct, 'nutrition_data_per' | 'quantity' | 'product_quantity_unit' | 'categories_tags'>): boolean {
  const s = slugs(p.categories_tags)
  if (FROZEN_DESSERTS.some((t) => s.has(t))) return false
  const unit = (p.product_quantity_unit || '').trim().toLowerCase()
  if (unit === 'ml') return true
  if (unit === 'g') return false
  if (/100\s*ml/i.test(p.nutrition_data_per || '')) return true
  return /\d\s*(ml|cl|dl|l|litres?|liters?|pints?)\b/i.test(p.quantity || '')
}

/** "4 x 250g" / "250 g x 4": a multipack. The weight of one unit (g or ml), when it says. */
export function multipackUnit(quantity: string | undefined): { multi: boolean; unit?: number } {
  const q = quantity || ''
  const toBase = (n: string, u: string) => { const x = parseFloat(n.replace(',', '.')); const m = /^k|^l/i.test(u) ? 1000 : /^cl/i.test(u) ? 10 : 1; return Math.round(x * m) }
  const a = q.match(/\b\d+\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i)
  if (a) return { multi: true, unit: toBase(a[1], a[2]) }
  const b = q.match(/\b(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\s*[x×]\s*\d+\b/i)
  if (b) return { multi: true, unit: toBase(b[1], b[2]) }
  return { multi: /\b\d+\s*[x×](?=\s|\d)/i.test(q) }
}

/** Sold only in the US (not the UK): US labels count fibre inside carbs. */
export function isUsLabel(countries: string[] | undefined): boolean {
  const s = slugs(countries)
  return s.has('united-states') && !s.has('united-kingdom')
}

/** The year OFF last saw an edit, when it's more than three years ago (recipes change). */
export function staleYear(lastModified: unknown, now = Date.now()): number | undefined {
  if (typeof lastModified !== 'number' || !Number.isFinite(lastModified) || lastModified <= 0) return undefined
  const ms = lastModified * 1000
  return now - ms > 3 * 365.25 * 86400e3 ? new Date(ms).getUTCFullYear() : undefined
}

/**
 * Signs OFF's per-100 values are really per serving: OFF says it worked them out from a
 * per-serving label, or the per-100 and per-serving lines are the same for a serving that isn't
 * about 100 g.
 */
export function servingNotes(p: Pick<OffProduct, 'nutrition_data_per' | 'serving_quantity' | 'nutriments'>, ml = false): LabelProblem[] {
  const u = ml ? 'ml' : 'g'
  if ((p.nutrition_data_per || '').trim().toLowerCase() === 'serving') {
    return [{ field: 'k', kind: 'odd', msg: `Open Food Facts worked these per 100 ${u} numbers out from a per-serving label. Check them against the per 100 ${u} column on your pack.` }]
  }
  const sq = num(p.serving_quantity)
  const n = p.nutriments || {}
  const per100 = num(n['energy-kcal_100g']), perServ = num(n['energy-kcal_serving'])
  // about 100 g: equal lines are expected, so they say nothing here; draftFromOff treats that
  // serving as OFF's placeholder (isPlaceholderServing) and asks for the pack's own
  if (sq === undefined || (sq >= 90 && sq <= 110) || per100 === undefined || perServ === undefined || per100 <= 0) return []
  const same = (a: number | undefined, b: number | undefined) => a === undefined || b === undefined || Math.abs(a - b) <= Math.max(0.5, 0.02 * Math.max(a, b))
  if (same(per100, perServ) && (['proteins', 'carbohydrates', 'fat'] as const).every((k) => same(num(n[k + '_100g']), num(n[k + '_serving'])))) {
    return [{ field: 'k', kind: 'odd', msg: `The per 100 ${u} numbers match the per-serving ones (a ${Math.round(sq)} ${u} serving), so they may be per serving. Check the per 100 ${u} column on your pack.` }]
  }
  return []
}

/**
 * Meals, eaten as they come (saved with cat 'ready'). OFF category slugs (language prefix
 * dropped), matched exactly so "pizza-sauces" or "soup-mixes" don't count.
 */
export const MEAL_CATEGORIES: ReadonlySet<string> = new Set([
  'meals', 'prepared-meals', 'ready-meals', 'microwave-meals', 'frozen-ready-meals', 'frozen-meals', 'refrigerated-meals',
  'meal-kits', 'sandwiches', 'wraps', 'filled-wraps', 'burritos', 'pizzas', 'frozen-pizzas', 'quiches',
  'prepared-salads', 'mixed-salads', 'pasta-salads', 'soups', 'fresh-soups', 'canned-soups',
  'pasta-dishes', 'rice-dishes', 'noodle-dishes', 'lasagnas', 'curries', 'sushi', 'meat-pies',
])

/** Also eaten as they come, but not meals: snacks, sweets, drinks and desserts (they keep their
 *  own category, e.g. 'snacks'). */
export const EAT_AS_IS_CATEGORIES: ReadonlySet<string> = new Set([
  'snacks', 'sweet-snacks', 'salty-snacks', 'appetizers', 'crisps', 'potato-crisps', 'chips', 'popcorn', 'pretzels',
  'biscuits', 'biscuits-and-cakes', 'cakes', 'chocolates', 'chocolate-bars', 'confectioneries', 'candies', 'sweets',
  'cereal-bars', 'bars', 'protein-bars', 'energy-bars',
  'beverages', 'drinks', 'sodas', 'carbonated-drinks', 'soft-drinks', 'energy-drinks', 'fruit-juices', 'juices', 'smoothies',
  'waters', 'alcoholic-beverages', 'beers', 'wines', 'spirits',
  'desserts', 'dairy-desserts', 'frozen-desserts', 'ice-creams', 'puddings', 'sorbets',
])

/** Bought to cook or mix with even when OFF also files them as drinks or snacks (milk, cream,
 *  baking chocolate, nuts): these win over the eat-as-is list. */
const FOR_COOKING_CATEGORIES = ['milks', 'plant-based-milks', 'dairy-substitutes', 'creams', 'cooking-chocolates', 'baking-chocolate', 'nuts', 'plain-nuts', 'flours', 'sauces', 'cooking-helpers']

/** Ingredient categories, most specific first; the first that matches wins. */
const CATEGORY_TAGS: [FoodCategory, string[]][] = [
  ['fats', ['fats', 'vegetable-oils', 'olive-oils', 'oils', 'butters', 'margarines']],
  ['eggs', ['eggs', 'chicken-eggs']],
  ['fish', ['fishes', 'seafood', 'fish-and-seafood', 'canned-fishes', 'smoked-fishes']],
  ['meat', ['meats', 'poultries', 'chickens', 'beef', 'pork', 'hams', 'sausages', 'bacon', 'prepared-meats']],
  ['dairy', ['dairies', 'milks', 'cheeses', 'yogurts', 'creams', 'fermented-milk-products']],
  ['potato', ['potatoes']],
  ['fruit', ['fruits', 'fresh-fruits', 'dried-fruits', 'canned-fruits', 'frozen-fruits']],
  ['veg', ['vegetables', 'fresh-vegetables', 'canned-vegetables', 'frozen-vegetables', 'legumes', 'pulses', 'beans', 'tomatoes']],
  ['grains', ['cereals-and-their-products', 'breads', 'pastas', 'rices', 'breakfast-cereals', 'flours', 'oats', 'cereal-grains', 'noodles']],
  ['sauces', ['sauces', 'condiments', 'spices', 'herbs', 'stocks', 'broths', 'dressings']],
  ['drinks', ['beverages', 'drinks', 'waters', 'sodas', 'fruit-juices', 'teas', 'coffees']],
  ['snacks', ['snacks', 'sweet-snacks', 'salty-snacks', 'biscuits', 'chocolates', 'confectioneries', 'crisps', 'cereal-bars', 'nuts']],
]

const slugs = (tags: string[] | undefined) => new Set((tags || []).map((t) => t.replace(/^[a-z]{2,3}:/, '').toLowerCase()))

/** OFF files it as a meal (ready meal, sandwich, pizza, soup …). */
export function isMealProduct(tags: string[] | undefined): boolean {
  const s = slugs(tags)
  for (const t of s) if (MEAL_CATEGORIES.has(t)) return true
  return false
}

/** 'eat' for meals, snacks, sweets, drinks and desserts; 'cook' for everything else. */
export function classifyProduct(tags: string[] | undefined): FoodKind {
  if (isMealProduct(tags)) return 'eat'
  const s = slugs(tags)
  if (FOR_COOKING_CATEGORIES.some((t) => s.has(t))) return 'cook'
  for (const t of s) if (EAT_AS_IS_CATEGORIES.has(t)) return 'eat'
  return 'cook'
}

/** A name that can't tell one variety from another: one word, or just a brand or range name
 *  ("Sensations", "Walkers"). */
export function isVagueName(p: Pick<OffProduct, 'product_name' | 'brands'>): boolean {
  const name = (p.product_name || '').replace(/\b\d+(?:[.,]\d+)?\s*(?:g|kg|ml|cl|l)\b/gi, ' ').trim().toLowerCase()
  if (!name) return false
  if (name.split(/\s+/).length <= 1) return true
  return (p.brands || '').split(',').map((b) => b.trim().toLowerCase()).some((b) => b && b === name)
}

/** A single pack size from the quantity text ("150", "150 g", "1.5 kg", "33cl", "2 pints"); not multipacks. */
export function packFromQuantity(q: string | undefined): number | undefined {
  const m = (q || '').trim().match(/^(\d+(?:[.,]\d+)?)\s*(g|kg|ml|cl|l|pints?)?$/i)
  if (!m) return undefined
  const u = (m[2] || '').toLowerCase()
  const x = parseFloat(m[1].replace(',', '.')) * (u === 'kg' || u === 'l' ? 1000 : u === 'cl' ? 10 : u.startsWith('pint') ? 568 : 1)
  return x > 0 && x <= 5000 ? Math.round(x) : undefined
}

export type PackKind = 'meal' | 'drink' | 'other'

/** The biggest pack that's still one serving: a 500 ml bottle, a 600 g ready meal, a 100 g bar.
 *  Anything bigger (a 2 L bottle, a family lasagne, a sharing bag) is never a default serving. */
export const SINGLE_SERVE_MAX: Record<PackKind, number> = { drink: 500, meal: 600, other: 100 }

export const singleServe = (pack: number, kind: PackKind) => pack <= SINGLE_SERVE_MAX[kind]

/** OFF's serving is the whole pack (within 2%) and the pack is bigger than one serving. */
export function servingIsWholePack(serving: number | undefined, pack: number | undefined, kind: PackKind): boolean {
  return !!serving && !!pack && !singleServe(pack, kind) && Math.abs(serving - pack) <= 0.02 * pack
}

/** A best-guess ingredient category from OFF categories, or undefined. */
export function guessCategory(tags: string[] | undefined): FoodCategory | undefined {
  const s = slugs(tags)
  return CATEGORY_TAGS.find(([, ts]) => ts.some((t) => s.has(t)))?.[0]
}

/** "Brand Product name", trimmed, with pack sizes ("415g", "4 x 25 g", "1.5L") taken out. */
export function productName(p: Pick<OffProduct, 'product_name' | 'brands'>): string {
  const size = /\b\d+\s*[x×]\s*\d+(?:[.,]\d+)?\s*(?:g|kg|ml|cl|l)\b|\b\d+(?:[.,]\d+)?\s*(?:g|kg|ml|cl|l)\b/gi
  const tidy = (x: string) => x.replace(size, ' ').replace(/[\s,–-]+$/, '').replace(/^[\s,–-]+/, '').replace(/\s{2,}/g, ' ').trim()
  const name = tidy(p.product_name || '')
  const brand = tidy((p.brands || '').split(',')[0] || '')
  if (!name) return brand
  // "Coca-Cola" + "Coca Cola Zero": the brand is already in the name, ignoring case and punctuation
  const bare = (x: string) => ` ${x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
  if (!brand || bare(name).includes(bare(brand))) return name
  return `${brand} ${name}`
}

/** `name`, or "name (2)", "name (3)" … when another food already has it (names are ids here). */
export function uniqueName(name: string, taken: Iterable<string>): string {
  const set = new Set([...taken].map((n) => n.toLowerCase()))
  if (!set.has(name.toLowerCase())) return name
  for (let i = 2; ; i++) if (!set.has(`${name} (${i})`.toLowerCase())) return `${name} (${i})`
}

/** Ending of a scanned food's default name while its figures still look prepared (Benn, 30 Nov 2026). */
export const PREPARED_SUFFIX = ', prepared'

/**
 * The default name for a scanned food saved with figures that still look prepared (preparedNow):
 * "Crown Field Instant Oats, prepared", so it can be told apart from the food as sold. Unchanged when
 * the name already says prepared or made up. New saves only: a saved food is never renamed (names are IDs).
 */
export function preparedName(base: string, taken: Iterable<string>): string {
  const n = base.trim()
  if (!n || /\b(prepared|made[\s-]?up|reconstituted)\b/i.test(n)) return n
  return uniqueName(n.slice(0, MAX_NAME - PREPARED_SUFFIX.length).trim() + PREPARED_SUFFIX, taken)
}

/** A sensible default serving in g or ml: 0 < x ≤ 5 kg, else undefined. */
const serving = (v: unknown) => { const n = num(v); return n && n > 0 && n <= 5000 ? Math.round(n) : undefined }

/* ---------------- servings and prepared figures (audit 30 Nov 2026) ---------------- */

/** The note when there's no serving Tilo can stand behind: the user gives it from the pack. */
export const NO_SERVING_NOTE = 'No serving size is listed for this pack. Check the pack for one.'
/** The figures look like the food prepared (with water or milk), not as sold. */
export const PREPARED_NOTE = 'These figures look like they’re for the food prepared with water or milk. If your label gives figures as sold, use those with the dry weight. If not, use the prepared weight as the serving.'
/** Open Food Facts holds only the prepared figures; its as-sold fields are empty. */
export const preparedOnlyNote = (u: string) => `Open Food Facts only has figures for this once it’s prepared. If your label has a per 100 ${u} column as sold, copy that in.`
/** Squash and cordial: OFF can't say whether the figures are for it undiluted or diluted. */
export const SQUASH_NOTE = 'These figures could be for the squash undiluted or diluted. Check which your pack gives.'
/** `prepared`: only for food made up with water or milk; a serving copied from a bigger pack is the usual cause otherwise. */
export const servingOverPackNote = (s: number, pack: number, u: string, prepared = false) =>
  `The serving (${s} ${u}) is bigger than the pack (${pack} ${u})${prepared ? ', so it may be the prepared weight' : ''}. Check the serving size on the pack.`
export const servingInMlNote = 'Open Food Facts gives the serving in ml, but these figures are per 100 g. Check the serving size on the pack.'
export const bareServingNote = (s: number) => `Open Food Facts gives the serving as “${s}” with no unit. Check it’s ${s} g on the pack.`
export const wholePackNote = (n: number, u: string) => `Open Food Facts lists no serving, so the serving is set to the whole pack (${n} ${u}). Change it if you had a different amount.`

/**
 * Below this many kcal per 100 g, a product that's sold dry and prepared with water or milk
 * (porridge pots, pot noodles, cup soups, instant mash, gravy granules, drinks powders) is
 * carrying the prepared figures. Provisional: set from 46 UK records (dry 339–436, prepared 36–137;
 * audit §5), to be widened before it's called a rule. Squash and cordial are left out: their
 * energy can't tell undiluted from diluted.
 */
export const PREPARED_KCAL_MAX = 250

/** OFF categories of products sold dry and prepared before eating (slugs, language prefix dropped).
 *  Plain "porridge" isn't one: it holds chilled ready-to-eat pots as well as dry oats. */
const REHYDRATE_CATEGORIES = new Set([
  'dried-products-to-be-rehydrated', 'instant-porridges', 'instant-porridges-with-milk-powder',
  'instant-noodles', 'instant-noodle-soups', 'pot-noodles', 'dehydrated-soups', 'instant-soups', 'cup-soups', 'soup-mixes',
  'instant-mashed-potatoes', 'dehydrated-sauces', 'gravy-granules', 'instant-chocolate-powders', 'cocoa-and-chocolate-powders',
  'chocolate-powders', 'instant-beverages', 'beverage-preparations',
])
/** Drinks categories: squash and cordial count only as drinks ("butternut squash" soup isn't one). */
const DRINK_CATEGORIES = new Set([
  'beverages', 'drinks', 'cordials', 'squashes', 'fruit-squashes', 'syrups', 'flavoured-syrups', 'plant-based-beverages', 'fruit-based-beverages',
  'juices-and-nectars', 'fruit-juices', 'soft-drinks', 'non-alcoholic-beverages', 'sweetened-beverages', 'artificially-sweetened-beverages',
])
/** Names of products sold dry and prepared before eating, where OFF's categories don't say so. */
const REHYDRATE_NAME = [
  // porridge only as a pot, sachet, instant or oats: not a chilled ready-to-eat porridge
  /\binstant\b.*\bporridge\b/i, /\bporridge\b.*\b(?:pots?|sachets?|oats)\b/i, /\binstant\s+oats?\b/i,
  /\b(?:pot|cup|instant)\s+noodles?\b/i, /\bnoodles?\b.*\b(?:pot|cup)\b/i,
  /\bcup[\s-]*a[\s-]*soup\b/i, /\bcup\s+soup\b/i, /\bsoup\s+(?:mix|sachets?)\b/i,
  /\binstant\s+mash/i,
  // granules only for gravy and stock (not coffee)
  /\b(?:gravy|stock|bouillon)\b.*\bgranules\b|\bgranules\b.*\b(?:gravy|stock|bouillon)\b/i,
  /\b(?:hot|drinking)\s+chocolate\b.*\b(?:powder|instant)\b|\b(?:powder|instant)\b.*\b(?:hot|drinking)\s+chocolate\b/i,
]
/** Salty by nature: over 10 g salt per 100 g is usual here, so OFF's figure isn't questioned. */
const SALTY_CATEGORIES = ['sauces', 'stocks', 'broths', 'bouillons', 'stock-cubes', 'gravy', 'gravies', 'gravy-granules', 'dehydrated-sauces',
  'condiments', 'seasonings', 'spices', 'salts', 'yeast-extracts', 'yeast-extract-spreads', 'soy-sauces', 'fish-sauces']
const SALTY_NAME = /\b(?:sauce|stock|broth|bouillon|gravy|seasoning|salt|yeast extract|marmite|bovril|soy|soya|miso)\b/i

/** A product sold dry (or as a powder) and prepared with water or milk before it's eaten or drunk. */
export function isRehydrated(p: Pick<OffProduct, 'product_name' | 'categories_tags'>): boolean {
  const s = slugs(p.categories_tags)
  for (const t of s) if (REHYDRATE_CATEGORIES.has(t)) return true
  return REHYDRATE_NAME.some((re) => re.test(p.product_name || ''))
}

/** Squash or cordial, as a drink: diluted before drinking, but its energy can't say which way it's given. */
export function isSquash(p: Pick<OffProduct, 'product_name' | 'categories_tags'>): boolean {
  const s = slugs(p.categories_tags)
  if (!['cordials', 'squashes', 'fruit-squashes'].some((t) => s.has(t)) && !/\b(?:squash|cordial)\b/i.test(p.product_name || '')) return false
  return [...s].some((t) => DRINK_CATEGORIES.has(t))
}

/** Sauces, stock, gravy, condiments, seasonings, yeast extract, soy sauce. */
export function isSaltyKind(p: Pick<OffProduct, 'product_name' | 'categories_tags'>): boolean {
  const s = slugs(p.categories_tags)
  return SALTY_CATEGORIES.some((t) => s.has(t)) || SALTY_NAME.test(p.product_name || '')
}

const sameLine = (a: number | undefined, b: number | undefined) => a === undefined || b === undefined || Math.abs(a - b) <= Math.max(0.5, 0.02 * Math.max(a, b))

/**
 * OFF's "1 portion (100 g)" placeholder: a serving of about 100 g or ml whose per-serving lines are
 * the per-100 lines (or missing), with no pack of that size behind it. It says nothing about the
 * pack, so it's no serving at all (the audit found 6 of 8 such servings were this).
 */
export function isPlaceholderServing(p: Pick<OffProduct, 'nutriments'>, given: number | undefined, pack: number | undefined): boolean {
  if (given === undefined || given < 90 || given > 110) return false
  if (pack !== undefined && Math.abs(pack - given) <= 0.02 * pack) return false
  const n = p.nutriments || {}
  return (['energy-kcal', 'proteins', 'carbohydrates', 'fat'] as const).every((k) => sameLine(num(n[k + '_100g']), num(n[k + '_serving'])))
}

/** The serving text names ml only ("1 Serving (50 ml)") for a product whose figures are per 100 g. */
export function servingInMl(servingSize: string | undefined, ml: boolean): boolean {
  const t = servingSize || ''
  return !ml && /\d\s*(?:ml|cl)\b/i.test(t) && !/\d\s*(?:g|kg)\b/i.test(t)
}

/** A serving written as a bare number ("36"), which OFF leaves unparsed. */
export function bareServing(servingSize: string | undefined): number | undefined {
  const m = (servingSize || '').trim().match(/^(\d+(?:[.,]\d+)?)$/)
  return m ? serving(m[1]) : undefined
}

/** Why a draft's figures were flagged as prepared: they look prepared ('values'), OFF holds only
 *  prepared figures ('only'), or only the serving is oversized ('serving': the serving note alone). */
export type PreparedWhy = 'values' | 'only' | 'serving'

/**
 * Signs that OFF's figures are for the food prepared, not as sold (audit §4 fix 2), or undefined:
 * - 'only': OFF holds prepared lines and its as-sold energy is empty;
 * - 'values': the as-sold energy equals the prepared energy (within 2%: the prepared column copied
 *   into both), or a product sold dry has under PREPARED_KCAL_MAX kcal per 100 g, or OFF's own check
 *   says its energy is very low for its category;
 * - 'serving': the serving is bigger than the pack, for a rehydrated product or one OFF holds
 *   prepared lines for (any other product just has a wrong serving).
 * A prepared column beside a different as-sold one (Weetabix "with milk") is no sign at all.
 */
export function preparedSignals(p: OffProduct, k: number | undefined, given: number | undefined, pack: number | undefined): PreparedWhy | undefined {
  const n = p.nutriments || {}
  const preparedKeys = Object.keys(n).filter((key) => /_prepared_(?:100g|serving)$/.test(key) && num(n[key]) !== undefined)
  const preparedLines = preparedKeys.length > 0 || (p.nutrition_data_prepared || '').trim().toLowerCase() === 'on'
  const kPrepared = num(n['energy-kcal_prepared_100g']) ?? (num(n['energy-kj_prepared_100g']) !== undefined ? num(n['energy-kj_prepared_100g'])! / KJ_PER_KCAL : undefined)
  if (preparedLines && k === undefined) return 'only'
  if (k !== undefined && kPrepared !== undefined && Math.abs(k - kPrepared) <= 0.02 * Math.max(k, kPrepared)) return 'values'
  const rehydrated = isRehydrated(p)
  if (rehydrated && k !== undefined && k < PREPARED_KCAL_MAX) return 'values'
  if (rehydrated && slugs(p.data_quality_warnings_tags).has('nutrition-value-very-low-for-category-energy')) return 'values'
  const overPack = given !== undefined && pack !== undefined && given > pack * 1.02
  if (overPack && (rehydrated || preparedLines)) return 'serving'
  return undefined
}

/** A draft still carries prepared figures with calories `k` as they stand now: unchanged, still
 *  empty, or (for a product where the low-energy rule applies) still under its limit. Typing the
 *  as-sold figures (Crown Field: 376 kcal) brings the view back to normal. */
export function preparedNow(d: Pick<ScanDraft, 'prepared' | 'preparedBelow' | 'values'>, k: number | undefined): boolean {
  if (!d.prepared) return false
  return k === undefined || k === d.values.k || (d.preparedBelow !== undefined && k < d.preparedBelow)
}

/** Salt is 2.5 × sodium. A note when OFF's two lines disagree by more than 10% (and 0.03 g). It never says
 *  which is right: sodium is as often the wrong line (Heinz Beanz: salt 0.6 g is the pack's, sodium isn't). */
export function saltSodiumNote(nutriments: OffProduct['nutriments'], ml = false): LabelProblem | undefined {
  const n = nutriments || {}
  const salt = num(n['salt_100g']), sodium = num(n['sodium_100g'])
  if (salt === undefined || sodium === undefined || salt <= 0 || sodium < 0) return undefined
  const expected = 2.5 * sodium
  if (Math.abs(salt - expected) <= Math.max(0.1 * Math.max(salt, expected), 0.03)) return undefined
  return { field: 'salt', kind: 'odd', msg: `Salt (${saltText(salt)} g) and sodium (${saltText(sodium)} g) per 100 ${ml ? 'ml' : 'g'} don’t agree. Check the salt on your pack.` }
}

/** A salt figure in plain decimals, never exponent form: 2 decimals, or 2 significant figures when smaller. */
export function saltText(x: number): string {
  if (!Number.isFinite(x)) return ''
  if (x === 0 || Math.abs(x) >= 0.01) return String(Math.round(x * 100) / 100)
  const dp = Math.min(12, 1 - Math.floor(Math.log10(Math.abs(x))))
  return x.toFixed(dp).replace(/0+$/, '').replace(/\.$/, '')
}

export const MAX_NAME = 120

/** An OFF product with every field we read type-checked: anything of the wrong type is dropped. */
export function sanitizeOff(raw: unknown): OffProduct {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' ? v : undefined)
  const numOrStr = (v: unknown) => (typeof v === 'number' || typeof v === 'string' ? v : undefined)
  const tags = (v: unknown) => (Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : undefined)
  const n = p.nutriments && typeof p.nutriments === 'object' && !Array.isArray(p.nutriments) ? (p.nutriments as Record<string, unknown>) : {}
  const nutriments: Record<string, number | string> = {}
  for (const [k, v] of Object.entries(n)) if (typeof v === 'number' || typeof v === 'string') nutriments[k] = v
  return {
    product_name: str(p.product_name), brands: str(p.brands), quantity: str(p.quantity),
    product_quantity: numOrStr(p.product_quantity), product_quantity_unit: str(p.product_quantity_unit),
    serving_size: str(p.serving_size), serving_quantity: numOrStr(p.serving_quantity),
    nutriments, categories_tags: tags(p.categories_tags), countries_tags: tags(p.countries_tags),
    nutrition_data_per: str(p.nutrition_data_per),
    nutrition_data_prepared: str(p.nutrition_data_prepared),
    data_quality_warnings_tags: tags(p.data_quality_warnings_tags),
    last_modified_t: typeof p.last_modified_t === 'number' ? p.last_modified_t : undefined,
  }
}

/** The confirm view's starting point for an OFF product. `taken` = every food name the user can see. */
export function draftFromOff(barcode: string, raw: unknown, takenNames: Iterable<string>, now = Date.now()): ScanDraft {
  const taken = [...takenNames]
  const p = sanitizeOff(raw)
  const { values, kcalFromKj } = offValues(p.nutriments)
  const baseName = productName(p).slice(0, MAX_NAME).trim()
  const multi = multipackUnit(p.quantity)
  const ml = isPer100ml(p)
  const meal = isMealProduct(p.categories_tags)
  const cat = guessCategory(p.categories_tags)
  const liquid = ml || cat === 'drinks' || slugs(p.categories_tags).has('milks')
  const packKind: PackKind = meal ? 'meal' : liquid ? 'drink' : 'other'
  const pack = serving(p.product_quantity) ?? packFromQuantity(p.quantity)
  const u = ml ? 'ml' : 'g'
  const kind = classifyProduct(p.categories_tags)
  const notes = servingNotes(p, ml)
  const servingNote = (msg: string, onlyFor?: FoodKind) => notes.push({ field: 'serving', kind: 'odd', msg, ...(onlyFor ? { onlyFor } : {}) })
  let given = serving(p.serving_quantity)
  // a serving that isn't one (audit fix 1, 4): OFF's 100 g placeholder, or one given in ml for figures per 100 g
  const placeholder = isPlaceholderServing(p, given, pack)
  const inMl = given !== undefined && servingInMl(p.serving_size, ml)
  if (placeholder || inMl) given = undefined
  // "36" with no unit: grams, only when it fits in the pack and isn't a sliver of it ("4" on a 400 g
  // pack), and the user is asked to check it
  const bare = given === undefined && !placeholder && !inMl ? bareServing(p.serving_size) : undefined
  if (bare !== undefined && pack !== undefined && bare <= pack && bare >= Math.max(5, pack / 100)) { given = bare; servingNote(bareServingNote(bare)) }
  const wholePack = servingIsWholePack(given, pack, packKind)
  const overPack = given !== undefined && pack !== undefined && given > pack * 1.02
  // prepared figures (audit fix 2). A prepared serving is kept only beside figures that look prepared;
  // an oversized serving is otherwise dropped, so a dry weight never meets prepared figures (or the reverse)
  const why = preparedSignals(p, values.k, given, pack)
  const prepared = why === 'values' || why === 'only'
  const serv = wholePack ? undefined : why === 'values' ? (overPack ? given : undefined) : why || overPack ? undefined : given
  // no serving from OFF, for something eaten as it is: one unit of a multipack, or a small pack whole
  // (not a soup over 300 g, which is usually two). Never for cooking, never on prepared figures (the
  // pack is a dry weight), never an invented 100 g
  const soup = [...slugs(p.categories_tags)].some((t) => t.includes('soup'))
  const unit = multi.multi ? serving(multi.unit) : undefined
  const whole = !multi.multi && pack !== undefined && singleServe(pack, packKind) && !(soup && pack > 300) ? pack : undefined
  const eatFallback = serv !== undefined || kind !== 'eat' || prepared || wholePack || overPack || inMl ? undefined : unit ?? whole
  const eat = serv ?? eatFallback
  if (wholePack) servingNote('Open Food Facts lists the whole pack as one serving. Check the serving size on the pack.')
  else if (overPack) servingNote(servingOverPackNote(given!, pack!, u, !!why))
  else if (inMl) servingNote(servingInMlNote)
  else if (serv === undefined && !prepared) {
    if (whole !== undefined && eat === whole) servingNote(wholePackNote(whole, u), 'eat')
    // for cooking there's no default at all; eaten as is, only when the pack gave none either
    servingNote(NO_SERVING_NOTE, eat === undefined ? undefined : 'cook')
  }
  if (why === 'values') notes.push({ field: 'k', kind: 'odd', msg: PREPARED_NOTE, keep: true })
  else if (why === 'only') notes.push({ field: 'k', kind: 'odd', msg: preparedOnlyNote(u), keep: true })
  if (isSquash(p)) notes.push({ field: 'k', kind: 'odd', msg: SQUASH_NOTE })
  // salt as OFF holds it: the confirm view shows 2 decimals, so a 0.000225 g slip would read as 0 there.
  // Over 10 g isn't questioned for sauces, stock, gravy, condiments and seasonings
  const salty = isSaltyKind(p)
  notes.push(...checkLabel(values, { ml, salty }).filter((x) => x.field === 'salt' && x.kind === 'odd'))
  const salt = saltSodiumNote(p.nutriments, ml)
  if (salt) notes.push(salt)
  return {
    barcode,
    name: baseName ? uniqueName(baseName, taken) : '',
    baseName,
    values,
    kcalFromKj,
    ml,
    kind,
    meal,
    cat,
    // the pack's serving; eaten as is, else one unit of a multipack or a small pack whole. With no
    // evidence (a sharing bag, no pack size, prepared figures, for cooking) the user types it from the pack
    serving: { eat, cook: serv },
    pack,
    wholePack,
    ...(why ? { preparedWhy: why } : {}),
    ...(prepared ? { prepared: true } : {}),
    ...(prepared && isRehydrated(p) ? { preparedBelow: PREPARED_KCAL_MAX } : {}),
    ...(prepared && baseName ? { preparedName: preparedName(baseName, taken) } : {}),
    ...(salty ? { salty: true } : {}),
    liquid,
    vague: isVagueName(p),
    notes,
    usLabel: isUsLabel(p.countries_tags),
    staleYear: staleYear(p.last_modified_t, now),
  }
}

/** A saved food of the user's with exactly this name and no barcode yet: link the scan to it
 *  instead of saving a "(2)" copy. */
export function linkableFood(foods: Food[], name: string): Food | undefined {
  const key = name.trim().toLowerCase()
  return key ? foods.find((f) => !!f.id && !f.barcode && f.n.trim().toLowerCase() === key) : undefined
}

/** The food to save once the user has confirmed the values (per-100 values kept exactly). */
export function foodFromConfirmed(d: { barcode: string; name: string; values: LabelValues; ml: boolean; kind: FoodKind; meal?: boolean; cat?: FoodCategory; g: number; source?: 'off' | 'label'; ref?: FoodRef; sharedSrc?: string; doubt?: FoodDoubt }): Omit<Food, 'id'> {
  const v = d.values
  // a label photo is the user's own pack: cited like a typed label, with the barcode when there was one.
  // A shared-list product saved unchanged keeps its tier's source (`shared-…:<barcode>`)
  const food: Omit<Food, 'id'> = {
    n: d.name.trim(), k: v.k ?? 0, p: v.p ?? 0, c: v.c ?? 0, f: v.f ?? 0,
    g: d.g > 0 ? d.g : 100, ml: d.ml, src: d.sharedSrc ?? (d.source === 'label' ? 'label' : 'off:' + d.barcode),
  }
  if (d.barcode) food.barcode = d.barcode
  // the pack's own per-serving line: one serving then logs exactly what the pack prints
  if (d.ref && d.ref.g === food.g) food.ref = d.ref
  if (d.kind === 'eat') food.eat = true
  // only a true meal eaten as is becomes 'ready'; crisps stay 'snacks', a drink 'drinks'
  const cat = d.kind === 'eat' && d.meal ? 'ready' : d.cat
  if (cat) food.cat = cat
  // saved with a flag still up (scanDoubt): not a checked pack label, so a wider margin. Not when one
  // serving reproduces the pack's own printed per-serving line (ref: a label photo's prepared pot)
  if (d.doubt && !food.ref) food.doubt = d.doubt
  return food
}

/** The figure fields whose warnings put a saved scan's calories in doubt ('figures'). */
const FIGURE_FIELDS: ReadonlySet<string> = new Set<LabelField>(['k', 'kj', 'p', 'c', 'f', 'alcohol'])

/**
 * What's still in doubt when a scanned food (barcode or label photo) is saved, as the confirm view
 * stands at Save (audit 2026-11-30 fix 6; nutrition-accuracy review, 30 Nov 2026), in this order:
 * - 'prepared' while the calories still look like the food made up (preparedNow: unchanged, or
 *   still under the low-energy limit);
 * - 'figures' while a note on the calories is still up with the calories unchanged ("may be per
 *   serving", "worked out from a per-serving label", the squash note; not the prepared note, which
 *   is the case above), or while a check on the energy or the macros (kJ vs kcal, kcal vs macros,
 *   protein, carbs and fat over 100 g) is still up on figures that are all still Open Food Facts';
 * - 'serving' while a serving note is still up for the picked reading and the serving is still the
 *   app's own fill (a bare "36" read as grams), untouched. Not the whole-pack fallback: its own note
 *   says to change it only if you had a different amount, so keeping it is an answer.
 * Typing the as-sold figures, editing the figures, or typing (or re-typing) the serving resolves it.
 * Salt notes don't count: they don't move the calories.
 */
export function scanDoubt(
  d: Pick<ScanDraft, 'prepared' | 'preparedBelow' | 'values' | 'notes' | 'serving' | 'ml' | 'usLabel' | 'salty' | 'source'>,
  now: { values: LabelValues; kind: FoodKind; g: number; servingTouched: boolean; ml?: boolean },
): FoodDoubt | undefined {
  const { values, kind } = now
  const ml = now.ml ?? d.ml
  if (preparedNow(d, values.k)) return 'prepared'
  const shown = (n: LabelProblem) => n.kind === 'odd' && (!n.onlyFor || n.onlyFor === kind)
  if (values.k === d.values.k && d.notes.some((n) => shown(n) && n.field === 'k' && !n.keep)) return 'figures'
  const asFound = [...FIGURE_FIELDS].every((f) => values[f as LabelField] === d.values[f as LabelField])
  if (asFound && (d.source ?? 'off') === 'off' && checkLabel(values, { ml, usLabel: d.usLabel, salty: d.salty }).some((p) => p.kind === 'odd' && FIGURE_FIELDS.has(p.field))) return 'figures'
  const filled = d.serving[kind]
  if (now.servingTouched || filled === undefined || now.g !== filled) return undefined
  const whole = wholePackNote(filled, ml ? 'ml' : 'g')
  return d.notes.some((n) => shown(n) && n.field === 'serving' && n.msg !== whole) ? 'serving' : undefined
}

/**
 * A saved scanned food last saved before the serving fix (no `servingChecked`, which every save now
 * writes), whose figures or serving may be wrong (nutrition-accuracy, 30 Nov 2026). Only foods from
 * Open Food Facts or a label photo (src 'off:…' or 'label'), never typed ones, and never one whose
 * serving reproduces the pack's printed line (ref). In order:
 * - 'prepared': a rehydrated product by its name (pot, sachet, instant, cup soup …) under
 *   PREPARED_KCAL_MAX kcal per 100 g, at any serving (an old Crown Field at 100 g, a Pot Noodle at 300 g);
 * - 'serving': a serving of exactly 100 g or ml, which may be the old invented one.
 * Per-item foods, foods with no serving and foods already in doubt are left alone.
 */
export function oldScanDoubt(f: Food): FoodDoubt | undefined {
  if (!f.id || f.servingChecked || f.doubt || f.each || f.noServing || f.ref) return undefined
  if (!(f.src === 'label' || /^off:/.test(f.src ?? ''))) return undefined
  if (isRehydrated({ product_name: f.n }) && f.k < PREPARED_KCAL_MAX) return 'prepared'
  return f.g === 100 ? 'serving' : undefined
}

/** Mark saved scanned foods from before the fix (oldScanDoubt), on load and after a pull, with no
 *  network. Not marked dirty: no upload is forced, so an old copy on one device never overwrites a
 *  newer edit on another; the mark travels in `meta` with the food's next upload. A food saved again
 *  carries `servingChecked`, so it's never marked again, on any device. */
export function markOldScans(foods: Food[] | undefined): void {
  for (const f of foods || []) { if (!f) continue; const d = oldScanDoubt(f); if (d) f.doubt = d }
}

/* ---------------- accuracy checks ---------------- */

export interface LabelProblem {
  field: LabelField | 'name' | 'serving'
  /** 'missing' blocks Save (required field empty); 'odd' is a nudge to check the pack */
  kind: 'missing' | 'odd'
  msg: string
  /** a product note that stays up after the field is edited, while the figures still look prepared
   *  (preparedNow): it says what the serving means */
  keep?: boolean
  /** shown only while this reading is picked (the whole-pack default exists only for eat as is) */
  onlyFor?: FoodKind
}

/** Rounding slack for "part ≤ whole" checks (labels round to 0.1 g). */
const SLACK = 0.2
/** More than this in 100 ml is denser than any common liquid (honey and syrups are ~1.4 g/ml). */
const MAX_G_PER_100ML = 140
/** g of alcohol per 100 ml at 1% vol (ethanol density 0.789 g/ml). */
const ALCOHOL_G_PER_ABV = 0.789
/** Salt per 100 g/ml above 0 but below this can't be read off a label (they print 0.01 g steps). */
const SALT_MIN = 0.005
/** Salt per 100 g/ml above this is usual only for seasonings and stock (as label.ts). */
const SALT_MAX = 10

/**
 * Problems with a set of per-100 label values, each naming the field to look at. Empty = the
 * numbers hang together. Never blocks except for missing required fields.
 */
export function checkLabel(v: LabelValues, opts: { ml?: boolean; name?: string; usLabel?: boolean; serving?: number; salty?: boolean } = {}): LabelProblem[] {
  const { ml = false, name, usLabel = false } = opts
  const out: LabelProblem[] = []
  const has = (x: number | undefined): x is number => x !== undefined && Number.isFinite(x)
  if (name !== undefined && !name.trim()) out.push({ field: 'name', kind: 'missing', msg: 'Give it a name.' })
  if ('serving' in opts && !(opts.serving! > 0)) out.push({ field: 'serving', kind: 'missing', msg: 'Add the serving size from the pack.' })
  const labels: Record<LabelField, string> = { k: 'Calories', p: 'Protein', c: 'Carbs', f: 'Fat', kj: 'Energy (kJ)', sugars: 'Sugars', sat: 'Saturates', fibre: 'Fibre', alcohol: 'Alcohol (% vol)', salt: 'Salt' }
  for (const f of REQUIRED_FIELDS) if (!has(v[f])) out.push({ field: f, kind: 'missing', msg: `${labels[f]} is missing. Copy it from the pack.` })
  for (const f of Object.keys(labels) as LabelField[]) if (has(v[f]) && v[f]! < 0) out.push({ field: f, kind: 'odd', msg: `${labels[f]} can’t be negative.` })

  // kJ vs kcal: the two lines on a label always agree (1 kcal = 4.184 kJ)
  if (has(v.k) && has(v.kj) && v.k >= 0 && v.kj >= 0) {
    const fromKj = v.kj / KJ_PER_KCAL
    if (Math.abs(fromKj - v.k) > Math.max(5, 0.05 * Math.max(v.k, fromKj))) {
      const msg = `Calories and kJ don’t match: ${Math.round(v.kj)} kJ is about ${Math.round(fromKj)} kcal.`
      out.push({ field: 'k', kind: 'odd', msg }, { field: 'kj', kind: 'odd', msg })
    }
  }

  // energy vs macros: 4P + 4C + 9F, plus fibre (2 kcal/g; a US label already counts it in carbs)
  // and alcohol (7 kcal/g, from % vol) when the label lists them
  if (REQUIRED_FIELDS.every((f) => has(v[f]))) {
    const extra = (usLabel ? 0 : 2 * Math.max(0, v.fibre ?? 0)) + 7 * ALCOHOL_G_PER_ABV * Math.max(0, v.alcohol ?? 0)
    const macros = { k: v.k!, p: v.p!, c: v.c!, f: v.f! }
    for (const c of checkPer100(macros, { k: true, macros: true }, false, extra)) {
      // the per-serving (>110 g) check is covered by the sum check below, negatives above
      if (/more than 100 g|negative/.test(c.msg)) continue
      out.push({ field: 'k', kind: 'odd', msg: c.msg })
    }
  }

  if (has(v.sugars) && has(v.c) && v.sugars > v.c + SLACK) out.push({ field: 'sugars', kind: 'odd', msg: 'Sugars are part of carbs, so they can’t be more than carbs.' })
  if (has(v.sat) && has(v.f) && v.sat > v.f + SLACK) out.push({ field: 'sat', kind: 'odd', msg: 'Saturates are part of fat, so they can’t be more than fat.' })

  const parts: [LabelField, number][] = (['p', 'c', 'f', 'fibre', 'salt'] as LabelField[]).map((f) => [f, Math.max(0, v[f] ?? 0)])
  const total = parts.reduce((a, [, x]) => a + x, 0)
  if (total > (ml ? MAX_G_PER_100ML : 100) + SLACK) {
    const biggest = parts.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
    out.push({ field: biggest, kind: 'odd', msg: `Protein, carbs, fat, fibre and salt add up to ${Math.round(total)} g in 100 ${ml ? 'ml' : 'g'}. These may be per-serving numbers: use the per 100 ${ml ? 'ml' : 'g'} column.` })
  }

  // salt: labels print it to 0.01 g, so a figure above 0 but under half that, in a food with more
  // than 1 g of protein or carbs, is a unit slip (mg as g, or sodium worked out twice). Waters and
  // other near-zero-calorie drinks are left alone. Over 10 g is usual only for seasonings and stock
  const food = (has(v.p) && v.p > 1) || (has(v.c) && v.c > 1)
  const someKcal = !has(v.k) || v.k >= 5
  if (has(v.salt) && v.salt > 0 && v.salt < SALT_MIN && food && someKcal) {
    out.push({ field: 'salt', kind: 'odd', msg: `Salt reads ${saltText(v.salt)} g per 100 ${ml ? 'ml' : 'g'}, lower than labels usually show. Check the salt on your pack.` })
  } else if (has(v.salt) && v.salt > SALT_MAX && !opts.salty) {
    out.push({ field: 'salt', kind: 'odd', msg: `Salt reads ${saltText(v.salt)} g per 100 ${ml ? 'ml' : 'g'}. That’s usual only for seasonings and stock: check against the pack.` })
  }
  return out
}
