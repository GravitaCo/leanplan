/**
 * Fixed products for the scan preview (app/scan-preview.tsx, e2e builds only) and its parity
 * screenshots: the same packs the web's e2e scripts use (e2e-label-scan GRANOLA, e2e-shared-products
 * FLAPJACK), built into drafts by the shared core exactly as the scanner would.
 */
import { draftFromOff, type ScanDraft } from '@/core/domain/barcode'
import { draftFromLabel } from '@/core/domain/label'
import { cleanLookupRow, draftFromShared } from '@/core/domain/sharedProduct'
import { LABEL_ROWS, type LabelRead, type LabelRowKey } from '../../../../supabase/functions/_shared/label-read'

const NOW = Date.parse('2026-11-14T12:00:00Z')

export const OFF_PRODUCT = {
  product_name: 'Sensations Roasted Chicken & Thyme', brands: 'Walkers', quantity: '150 g', product_quantity: 150, serving_size: '30 g', serving_quantity: 30,
  nutriments: { 'energy-kcal_100g': 497, 'energy-kj_100g': 2075, fat_100g: 27, 'saturated-fat_100g': 2.3, carbohydrates_100g: 56, sugars_100g: 3.6, fiber_100g: 4.5, proteins_100g: 6.2, salt_100g: 1.3 },
  categories_tags: ['en:crisps'], countries_tags: ['en:united-kingdom'], last_modified_t: Math.floor(NOW / 1000),
}

/** Crown Field Instant Oats pot (4335619182639) as Open Food Facts holds it (30 Nov 2026): the prepared
 *  column filed as sold, a "1 portion (100 g)" placeholder serving, salt 0.000225 g. The barcode
 *  serving audit's case (docs/audits/2026-11-30-barcode-serving-audit.md). */
export const CROWN_FIELD = {
  product_name: 'Instant Oats', brands: 'Crown Field', serving_size: '1 portion (100 g)', serving_quantity: 100,
  nutriments: { 'energy-kcal_100g': 112, 'energy-kcal_serving': 112, 'energy-kj_100g': 473.6, fat_100g: 1.2, fat_serving: 1.2, 'saturated-fat_100g': 0.5, carbohydrates_100g: 19.7, carbohydrates_serving: 19.7, sugars_100g: 3.5, fiber_100g: 1.8, proteins_100g: 4.7, proteins_serving: 4.7, salt_100g: 0.000225, sodium_100g: 0.00009 },
  categories_tags: ['en:plant-based-foods-and-beverages', 'en:plant-based-foods', 'en:breakfasts', 'en:cereals-and-potatoes', 'en:cereals-and-their-products', 'en:breakfast-cereals'], countries_tags: ['en:united-kingdom'],
  data_quality_warnings_tags: ['en:nutrition-value-under-0-001-g-salt', 'en:nutrition-value-very-low-for-category-energy'], last_modified_t: Math.floor(NOW / 1000),
}
/** The same pot's label as Benn reported it (prepared with water): per 100 g and per pot (168 g); rows
 *  he didn't give are left empty, never filled in. */
const CROWN_LABEL: Partial<Record<LabelRowKey, [string, string]>> = {
  kcal: ['112kcal', '188kcal'], fat: ['1.2g', '2.0g'], carbohydrate: ['19.7g', '33.1g'], protein: ['4.7g', '7.9g'], salt: ['0.09g', ''],
}

const GRANOLA: Partial<Record<LabelRowKey, [string, string]>> = {
  kj: ['1640kJ', '492kJ'], kcal: ['390kcal', '117kcal'], fat: ['7.1g', '2.1g'], saturates: ['1.2g', '0.4g'], carbohydrate: ['66.0g', '19.8g'],
  sugars: ['21.0g', '6.3g'], fibre: ['7.5g', '2.3g'], protein: ['9.0g', '2.7g'], salt: ['0.05g', '0.02g'],
}
const cell = (text = '') => ({ text, confidence: 'high' as const })
const readOf = (cells: Partial<Record<LabelRowKey, [string, string]>>): LabelRead => ({
  readable: true, basis: '100g', serving_text: '30g', ri_basis: 'none',
  rows: Object.fromEntries(LABEL_ROWS.map((k) => [k, { per100: cell(cells[k]?.[0]), serving: cell(cells[k]?.[1]), ri: cell() }])) as LabelRead['rows'],
  front: { brand: 'Tilo Test', product: 'Crunchy Granola', variety: 'Honey', pack_size: '500g' },
})

const flapjack = (reads: number, verified = false) => cleanLookupRow({
  version: 2, name: 'Oat & raisin flapjack', k: 442, p: 5.5, c: 58, f: 20, fibre: 4, sugars: 30, sat: 9, salt: 0.3, ml: false, serving_g: 65,
  status: verified ? 'verified' : 'unverified', label_reads: reads, audited_on: verified ? '2026-10-01' : null,
})

export const CODE = '5012345678900'

/** Every draft the confirm view is checked in. */
export function previewDrafts(): Record<string, ScanDraft> {
  const taken: string[] = []
  const shared = (reads: number, verified?: boolean) => draftFromShared(flapjack(reads, verified)!, CODE, taken)
  return {
    off: draftFromOff('5000157024671', OFF_PRODUCT, taken, NOW),
    // the figures look prepared: no serving, the note, never "consistent"
    prepared: draftFromOff('4335619182639', CROWN_FIELD, taken, NOW),
    // the label says so itself (the ** column): the prepared pot is the serving
    'prepared-label': draftFromLabel({ ...readOf(CROWN_LABEL), serving_text: 'Per prepared pot (168g)', per100_state: 'prepared', serving_state: 'prepared', net_text: '50g', front: { brand: 'Crown Field', product: 'Instant Oats', variety: '', pack_size: '' } }, { barcode: '4335619182639', taken }),
    label: draftFromLabel(readOf(GRANOLA), { barcode: CODE, taken }),
    // a 1/7 misread: fat per 100 read as 1.1 g where the serving column says 2.1 g for 30 g
    misread: draftFromLabel(readOf({ ...GRANOLA, fat: ['1.1g', '2.1g'] }), { barcode: CODE, taken }),
    unchecked: shared(1),
    counted: shared(3),
    verified: shared(7, true),
  }
}
