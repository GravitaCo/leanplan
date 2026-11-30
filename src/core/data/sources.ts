import type { Food } from '@/core/types'

/**
 * Where food values come from. A food's `src` is `"<key>"` or `"<key>:<code>"` (e.g.
 * `"cofid:19-539"`), so each row stays small and the full citation lives here once.
 * Add a source here before adding foods from it, and check its licence.
 *
 * Licences: CoFID contains public sector information licensed under the Open Government
 * Licence v3.0. Open Food Facts data is © Open Food Facts contributors, ODbL (we use an
 * insubstantial extract, attributed). Chain values are the chains' own published figures.
 */
export interface Source {
  label: string
  url: string
  /** minimum typical relative error for values from this source, when it's known to be wide */
  err?: number
  /** a named dish estimated from the closest CoFID dish: no published figure (ref) exists */
  estimate?: true
  /** lab values per 100 g with a wide margin: there is no per-portion published figure (ref) */
  perHundred?: true
}

/** UK menu calorie labels: 21% mean absolute error per item (bomb calorimetry of 295 items,
 *  Br J Nutr 2025, PMC12722009). See docs/plans/nutrition-accuracy-research.md §1.1. */
const MENU_ERR = 0.2

export const SOURCES: Record<string, Source> = {
  cofid: { label: 'UK CoFID 2021', url: 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid' },
  // the same CoFID rows, for dishes CoFID sampled from UK takeaways: ±30% for how much takeaway
  // recipes and portions vary (nutrition-accuracy, Oct 2026). Audited like `cofid`.
  'cofid-takeaway': { label: 'UK CoFID 2021 (takeaway samples)', url: 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid', err: 0.3, perHundred: true },
  usda: { label: 'USDA FoodData Central (US data; carbs include fibre)', url: 'https://fdc.nal.usda.gov/' },
  label: { label: 'Pack label', url: '' },
  off: { label: 'Pack label via Open Food Facts', url: 'https://world.openfoodfacts.org/' },
  'subway-uk': { label: 'Subway UK, Sep 2026', url: 'https://www.subway.com/en-GB/MenuNutrition/Nutrition', err: MENU_ERR },
  'bk-gb': { label: 'Burger King UK, Sep 2026', url: 'https://www.burgerking.co.uk/', err: MENU_ERR },
  'nandos-uk': { label: 'Nando’s UK, Sep 2026', url: 'https://www.nandos.co.uk/food/menu', err: MENU_ERR },
  'greggs-uk': { label: 'Greggs UK, Sep 2026', url: 'https://www.greggs.com/nutrition', err: MENU_ERR },
  // the figures popeyesuk.com/nutrition shows, from the feed the page loads (fetched 15 Nov 2026;
  // scripts/import/popeyes.py). Items no longer listed keep the figures last published (Sep 2026)
  // and cite those, from the 25 Sep 2026 import.
  'popeyes-uk': { label: 'Popeyes UK, Nov 2026', url: 'https://popeyesuk.com/nutrition', err: MENU_ERR },
  'popeyes-uk-2026-09': { label: 'Popeyes UK, Sep 2026 (no longer listed)', url: 'https://popeyesuk.com/nutrition', err: MENU_ERR },
  'pizzahut-uk': { label: 'Pizza Hut Restaurants UK (dine-in), Jul 2026', url: '', err: MENU_ERR },
  'pizzaexpress-uk': { label: 'PizzaExpress UK (England, Wales & Scotland), Sep 2026', url: 'https://www.pizzaexpress.com/allergens-and-nutritionals', err: MENU_ERR },
  'toby-uk': { label: 'Toby Carvery UK, Oct 2026', url: 'https://allergens.mbplc.io/AllergenGuideTobyEstate.html', err: MENU_ERR },
  // Restaurants that publish no nutrition (Benn, Oct 2026): each dish carries the closest UK
  // CoFID dish's values (lab-tested or recipe-calculated) (`est-cofid:<CoFID code>`) and a typical portion from published
  // takeaway surveys. Never the restaurant's own figures; ±40% (nutrition-accuracy, Oct 2026).
  'est-cofid': { label: 'Estimated from the closest UK dish in CoFID 2021, not the restaurant’s own figures', url: 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid', err: 0.4, estimate: true },
  // Whole takeaway meals bought from independent UK takeaways and lab-analysed (energy, protein,
  // carbohydrate, fat per 100 g, medians): Jaworowska et al. 2014, Nutr Food Sci 44(5):414-430,
  // doi:10.1108/NFS-08-2013-0093, with full tables in Blackham T (2022) PhD thesis, LJMU; and
  // Jaworowska & Force 2025 (PMC11764605). Each dish cites its paper. Per-100 values with a wide
  // margin, like `cofid-takeaway` (±30%): no per-portion figure (ref) applies. Audited in docs/data.
  'takeaway-lab': { label: 'UK lab analysis of takeaway meals (Jaworowska et al., Liverpool John Moores University)', url: 'https://researchonline.ljmu.ac.uk/id/eprint/20540/', err: 0.3, perHundred: true },
  'slims-uk': { label: 'Slim Chickens UK, Oct 2026', url: 'https://menus.tenkites.com/brg/slimscore', err: MENU_ERR },
  'kfc-uk': { label: 'KFC UK, Aug 2026', url: 'https://brand-uk.assets.kfc.co.uk/nutrition-allergens.pdf', err: MENU_ERR },
  // Autumn 2026 booklets (food v17/08/26, beverages v18/09/26); the PDF links change each season
  'starbucks-uk': { label: 'Starbucks UK, Sep 2026', url: 'https://www.starbucks.co.uk/nutrition', err: MENU_ERR },
  'nero-uk': { label: 'Caffè Nero UK, Sep 2026', url: 'https://caffenerowebsite.blob.core.windows.net/production/data/menus/caffenero_nutrition_allergens-en_GB.pdf', err: MENU_ERR },
  'pret-uk': { label: 'Pret A Manger UK, Oct 2026', url: 'https://www.pret.co.uk/en-GB/products', err: MENU_ERR },
  'chopstix-uk': { label: 'Chopstix UK, Sep 2026', url: 'https://chopstixnoodles.co.uk/wp-content/uploads/2026/09/NUTRITIONAL-TABLE-V22-SEPT-26.pdf', err: MENU_ERR },
  'costa-uk': { label: 'Costa Coffee UK in-store allergen & nutrition guide, Autumn 2026', url: 'https://www.costa.co.uk/nutrition', err: MENU_ERR },
  // Packaged foods CoFID has no row for: the brand's own UK product page (the pack's figures),
  // fetched 30 Nov 2026. Pack labels, so no menu margin.
  'bluedragon-uk': { label: 'Blue Dragon UK, Nov 2026', url: 'https://www.bluedragon.co.uk/products/oyster-sauce' },
  'auntbessies-uk': { label: 'Aunt Bessie’s UK product pages, Nov 2026', url: 'https://www.auntbessies.co.uk/ranges/yorkshire-puddings' },
  // Beer: CoFID's lager rows leave out the dextrin carbohydrate (about 25% low against UK labels;
  // nutrition-accuracy, Nov 2026), so lager comes from the brands' UK product specifications.
  'carling-uk': { label: 'Carling Original 4% product specification, Sep 2022 (via One Stop)', url: 'https://www.onestop.co.uk/wp-content/uploads/Carling-Original-Lager-Beer-4-x-568ml-376364.pdf' },
  'stella-uk': { label: 'Stella Artois 4.6% product specification, Sep 2022 (via One Stop)', url: 'https://www.onestop.co.uk/wp-content/uploads/Stella-Artois-Belgium-Premium-Lager-4-x-568ml-400989.pdf' },
  'heineken-uk': { label: 'Heineken 0.0 product specification, Sep 2022 (via One Stop)', url: 'https://www.onestop.co.uk/wp-content/uploads/Heineken-0.0-Lager-Beer-6-x-330ml-Cans-393632.pdf' },
  // Tilo's shared product list (docs/migrations/2026-10-10-shared-products.sql): a pack label read
  // by another Tilo user's label photo, saved as `<key>:<barcode>` with the tier it had when saved.
  // Here `err` is the tier's EXTRA margin, added on top of the capture margin and the label margin
  // (estimate.ts buildEntry: CAPTURE_ERR[how] + OWN_LABEL_ERR + err; margins add, nutrition-accuracy
  // Oct 2026). Unchecked +9% (weighed ±20%, a serving ±24%, by hand ±32%); read from the pack
  // COUNTED_READS times +4% (±15%, ±19%, ±27%); checked by Tilo's own audit +0, the same as a food
  // you add yourself (±11%, ±15%, ±23%). Never cited by a built-in food.
  'shared-unchecked': { label: 'Tilo’s shared list: added by a Tilo user, not yet checked', url: '', err: 0.09, perHundred: true },
  'shared-counted': { label: 'Tilo’s shared list: read from the pack by several Tilo users', url: '', err: 0.04 },
  'shared-verified': { label: 'Tilo’s shared list: checked by Tilo', url: '', err: 0 },
}

/** A food saved from Tilo's shared product list. Its tier's extra margin (sourceErr) is added to
 *  the capture and label margins, although it's the user's own saved food. */
export const isSharedSource = (src: string | undefined): boolean => !!src && src.startsWith('shared-') && !!SOURCES[src.split(':')[0]]

/** Chain menus: sources whose values are a restaurant's published per-item figures. */
export function isMenuSource(src: string | undefined): boolean {
  return !!src && SOURCES[src.split(':')[0]]?.err === MENU_ERR
}

/** A saved scanned food left in doubt (Food.doubt): new wording (30 Nov 2026), after shared-unchecked's
 *  "not yet checked" */
export const OFF_UNCHECKED = 'Open Food Facts, not yet checked against your pack'

/** A custom food saved from a barcode scan (values read from Open Food Facts, then confirmed). */
const isScanned = (f: Pick<Food, 'src' | 'id'>) => !!f.id && !!f.src && f.src.split(':')[0] === 'off'

/**
 * The margin floor for a saved scanned food whose figures are still in doubt (Food.doubt: saved with
 * figures that still look prepared, or a serving the app filled itself and the user left untouched).
 * Set by nutrition-accuracy, PROVISIONALLY (30 Nov 2026, audit docs/audits/2026-11-30-barcode-serving-audit.md
 * fix 6, approved by Benn): ±30%, the class of the other per-100 sources with no checked per-portion
 * figure (cofid-takeaway, takeaway-lab) and a quick estimate with a label margin (0.25 + 0.03,
 * rounded). A floor (estimate.ts buildEntry): with figures in doubt ('prepared', 'figures') every log is
 * ±30% (a serving, not ±15%; grams, not ±11%); with only the serving in doubt ('serving'), only logs
 * by the serving (a serving, or a usual given as servings) are, since grams don't use it.
 * It is about honesty, not a fix: Crown Field's pot logs 112 ± 34 kcal against a true 188 (−40%), and
 * no margin covers a 3.4× basis error. Under ±50% (the cap Benn set), and at ≥ 0.2 the entry shows ≈
 * and can be raised for a quick check (estimate.ts isEstimate, isFlagged). Revisit with real logs.
 */
export const DOUBT_ERR = 0.3

/** A saved custom food in doubt (see DOUBT_ERR): its figures, or only its serving ('serving'). */
export const inDoubt = (f: Pick<Food, 'id' | 'doubt'>): boolean => !!f.id && !!f.doubt
/** A saved custom food whose figures (not only its serving) are in doubt: not credited as a checked pack. */
const figuresInDoubt = (f: Pick<Food, 'id' | 'doubt'>): boolean => inDoubt(f) && f.doubt !== 'serving'

/** The source's minimum error for a food, or 0. A scanned food is the user's own pack, checked
 *  line by line before saving, so it gets the same margin as a label typed in (Benn, Sept 2026:
 *  the pack is the most accurate information we have). A doubt (Food.doubt) is floored in buildEntry. */
export function sourceErr(f: Pick<Food, 'src' | 'id'>): number {
  if (isScanned(f)) return 0
  // the tier's extra margin (added, not compared: buildEntry)
  if (isSharedSource(f.src)) return SOURCES[f.src!.split(':')[0]].err ?? 0
  return (!f.id && f.src && SOURCES[f.src.split(':')[0]]?.err) || 0
}

/** Human line for a food's source: "UK CoFID 2021 · 19-539", "Your label", or null if unchecked.
 *  A scanned food keeps its Open Food Facts line (with the barcode), like built-in OFF foods. */
export function sourceOf(f: Pick<Food, 'src' | 'id' | 'doubt'>): { text: string; url: string } | null {
  if (isSharedSource(f.src)) { const [key, code] = f.src!.split(':'); return { text: code ? `${SOURCES[key].label} · ${code}` : SOURCES[key].label, url: '' } }
  // figures left in doubt at Save: not credited as the user's checked pack. Open Food Facts stays
  // attributed (ODbL); a label photo's figures read as not yet checked (PORTION.sourceUnchecked).
  // Only the serving in doubt: the figures were checked, so the credit stays
  if (figuresInDoubt(f) && isScanned(f)) return { text: `${OFF_UNCHECKED} · ${f.src!.split(':')[1] ?? ''}`.replace(/ · $/, ''), url: SOURCES.off.url }
  if (figuresInDoubt(f)) return null
  if (f.id && !isScanned(f)) return { text: 'Your label', url: '' }
  // checked line by line against the user's own pack: credit that, not the crowdsourced record
  if (isScanned(f)) return { text: `Your pack label (found via Open Food Facts) · ${f.src!.split(':')[1] ?? ''}`.replace(/ · $/, ''), url: SOURCES.off.url }
  if (!f.src) return null
  const [key, code] = f.src.split(':')
  const s = SOURCES[key]
  if (!s) return null
  return { text: code ? `${s.label} · ${code}` : s.label, url: s.url }
}
