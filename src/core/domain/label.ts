/**
 * Label photo scanning, the pure part (plan: docs/plans/label-scan-and-shared-products.md §1.3–1.4).
 *
 * The reader (the `ai-read-label` Edge Function) returns the literal text of every cell on a UK
 * nutrition panel. Here, and only here, that text becomes numbers:
 * - parseCell(): "0,64g" → 0.64, "<0.5g" → 0.5 (marked), "trace" → 0 (marked), a unit in the
 *   wrong row or a decimal point missing or doubled → flagged;
 * - labelIssues(): the ways a UK label states the same facts twice (kJ and kcal, per 100 and per
 *   serving, reference intake %, parts within wholes), so one misread digit breaks a relationship;
 * - suggestFix(): the one single-character OCR confusion (1↔7, 5↔6, 6↔8, 3↔8, 0↔8, O↔0, l↔1, a
 *   missing or extra decimal point) that makes every check pass, or nothing when there are none
 *   or several: we never guess;
 * - draftFromLabel(): the ScanDraft the existing confirm view starts from.
 *
 * No DOM, no network, so a native build (on-device text recognition) can reuse it unchanged.
 */
import { checkLabel, NO_SERVING_NOTE, packFromQuantity, preparedName, servingOverPackNote, uniqueName, type FoodKind, type LabelField, type LabelProblem, type LabelValues, type ScanDraft } from './barcode'
import { frontName, parseCell, parseNet, parseServing, type Col, type Parsed } from '../../../supabase/functions/_shared/label-parse'
import { LABEL_ROWS, type LabelRead, type LabelRowKey } from '../../../supabase/functions/_shared/label-read'

export { validateLabelRead, type LabelRead } from '../../../supabase/functions/_shared/label-read'
// the parser lives beside the reader's schema so the Edge Function signs exactly what the app parses
export { frontName, parseCell, parseServing, type Col, type Parsed } from '../../../supabase/functions/_shared/label-parse'

/** The reader's row names → the app's label fields. */
export const ROW_FIELD: Record<LabelRowKey, LabelField> = {
  kj: 'kj', kcal: 'k', fat: 'f', saturates: 'sat', carbohydrate: 'c', sugars: 'sugars', fibre: 'fibre', protein: 'p', salt: 'salt', alcohol: 'alcohol',
}

/** One cell of the panel: "f:per100", "k:serving", "salt:ri". */
export type CellId = `${LabelField}:${Col}`
export const cellId = (f: LabelField, col: Col) => `${f}:${col}` as CellId
const splitCell = (id: CellId) => id.split(':') as [LabelField, Col]

/** What the checks run on: the texts of every cell, as read (or as edited in the confirm view). */
export interface LabelTexts {
  per100: Partial<Record<LabelField, string>>
  serving: Partial<Record<LabelField, string>>
  ri: Partial<Record<LabelField, string>>
  /** the serving the per-serving column is for, as printed */
  servingText: string
  /** the serving in g/ml when the confirm view has one typed; overrides servingText */
  servingG?: number
  ml: boolean
  riBasis: 'per100' | 'serving' | 'none'
}

/* ---------------- parsing ---------------- */

const LABELS: Record<LabelField, string> = {
  kj: 'Energy (kJ)', k: 'Energy (kcal)', f: 'Fat', sat: 'Saturates', c: 'Carbohydrate', sugars: 'Sugars', fibre: 'Fibre', p: 'Protein', salt: 'Salt', alcohol: 'Alcohol',
}

/** The unit a cell's value is shown in. */
export function unitOf(f: LabelField, col: Col): string {
  if (col === 'ri') return '%'
  return f === 'kj' ? 'kJ' : f === 'k' ? 'kcal' : f === 'alcohol' ? '% vol' : 'g'
}

/* ---------------- checks ---------------- */

export interface LabelIssue {
  /** stable per check, so a suggestion can prove it fixes the base read's problems */
  id: string
  /** the cells involved: any of them could hold the misread */
  cells: CellId[]
  msg: string
  /** worth a look, but not a contradiction (salt over 10 g, a hard-to-read cell) */
  soft?: boolean
  kind: 'format' | 'energy' | 'serving' | 'ri' | 'part' | 'sum' | 'macros' | 'salt'
  /** more cells the suggested-fix search should try (the energy row a serving ratio came from) */
  also?: CellId[]
}

const KJ_PER_KCAL = 4.184
/** kJ worked out from kcal, for display where a label's kJ isn't stored (a shared product). */
export const kjFromKcal = (kcal: number): number => Math.round(kcal * KJ_PER_KCAL)
/** kJ ↔ kcal must agree this closely (plan §1.3.1, widened to 2.5% by nutrition-accuracy), plus 1 kcal for rounding. */
const KJ_TOL = 0.025
/** UK reference intakes (Regulation (EU) 1169/2011 Annex XIII, retained in UK law). */
export const RI: Partial<Record<LabelField, number>> = { kj: 8400, k: 2000, f: 70, sat: 20, c: 260, sugars: 90, p: 50, salt: 6 }
const MAX_G_PER_100ML = 140
const SALT_MAX = 10

const fmt = (v: number, dp: number) => String(Math.round(v * 10 ** dp) / 10 ** dp)
const show = (v: number, f: LabelField, col: Col, dp = f === 'kj' || f === 'k' ? 0 : f === 'salt' ? 2 : 1) => {
  const u = unitOf(f, col)
  return u === '%' ? `${fmt(v, 0)}%` : `${fmt(v, dp)} ${u}`
}
const COL_NAME: Record<Exclude<Col, 'ri'>, string> = { per100: 'per 100', serving: 'per serving' }

export interface LabelCheckResult {
  issues: LabelIssue[]
  parsed: Record<CellId, Parsed>
  per100: LabelValues
  serving: LabelValues
  /** the serving the checks used, g or ml */
  g?: number
  /** with no serving size, the one the energy row implies (per-serving kcal ÷ per-100 kcal × 100) */
  impliedG?: number
}

/** Every relationship the panel states twice, checked (plan §1.3). Empty issues = it hangs together. */
export function labelIssues(t: LabelTexts): LabelCheckResult {
  const parsed = {} as Record<CellId, Parsed>
  const per100: LabelValues = {}, serving: LabelValues = {}
  const issues: LabelIssue[] = []
  const u = t.ml ? 'ml' : 'g'
  const fields = LABEL_ROWS.map((r) => ROW_FIELD[r])
  for (const f of fields) {
    for (const col of ['per100', 'serving', 'ri'] as Col[]) {
      const p = parseCell(t[col][f], f, col)
      parsed[cellId(f, col)] = p
      if (col !== 'ri' && p.value !== undefined) (col === 'per100' ? per100 : serving)[f] = p.value
      if (p.flag) {
        const msg = p.flag === 'unit'
          ? `${LABELS[f]}: the unit looks out of place (“${t[col][f]}”). Check against the pack.`
          : p.flag === 'format'
            ? `${LABELS[f]}: “${t[col][f]}” looks misread, perhaps a decimal point missing or doubled.`
            : `${LABELS[f]}: “${t[col][f]}” couldn’t be read as a number. Check against the pack.`
        issues.push({ id: `fmt:${f}:${col}`, cells: [cellId(f, col)], msg, kind: 'format' })
      }
    }
  }
  const exact = (f: LabelField, col: Col) => { const p = parsed[cellId(f, col)]; return p.value !== undefined && !p.mark && p.flag !== 'unreadable' ? p : undefined }
  /** a value we can use in a sum: exact, or a "less than" at its midpoint, or trace */
  const usable = (f: LabelField, col: Col) => { const p = parsed[cellId(f, col)]; return p.value !== undefined && p.flag !== 'unreadable' ? p : undefined }
  const g = t.servingG && t.servingG > 0 ? t.servingG : parseServing(t.servingText)
  let impliedG: number | undefined

  // 1. kJ ↔ kcal, in both columns
  for (const col of ['per100', 'serving'] as const) {
    const kj = exact('kj', col), k = exact('k', col)
    if (!kj || !k) continue
    const fromKj = kj.value! / KJ_PER_KCAL
    if (Math.abs(fromKj - k.value!) > Math.max(KJ_TOL * Math.max(fromKj, k.value!), 1)) {
      issues.push({ id: `energy:${col}`, cells: [cellId('kj', col), cellId('k', col)], kind: 'energy',
        msg: `Energy ${COL_NAME[col]}: ${fmt(kj.value!, 0)} kJ is about ${Math.round(fromKj)} kcal, but it reads ${fmt(k.value!, 0)} kcal.` })
    }
  }

  // 2. per 100 ↔ per serving, row by row, within the rounding each column is printed to
  if (g) {
    for (const f of fields) {
      if (f === 'alcohol') continue
      const a = exact(f, 'per100'), b = exact(f, 'serving')
      if (!a || !b) continue
      const expected = (a.value! * g) / 100
      const tol = 0.5 * 10 ** -b.dp + 0.5 * 10 ** -a.dp * (g / 100) + 0.02 * expected + 1e-9
      if (Math.abs(b.value! - expected) > tol) {
        issues.push({ id: `serving:${f}`, cells: [cellId(f, 'per100'), cellId(f, 'serving')], kind: 'serving',
          msg: `${LABELS[f]}: ${show(a.value!, f, 'per100', a.dp)} per 100 ${u} would be about ${show(expected, f, 'serving', Math.max(b.dp, 1))} for ${fmt(g, 1)} ${u}, but the per-serving column reads ${show(b.value!, f, 'serving', b.dp)}.` })
      }
    }
  } else {
    // no serving size: the energy row gives the ratio between the columns, and every other row
    // must agree with it (so one misread row still stands out)
    const ka = exact('k', 'per100'), kb = exact('k', 'serving')
    if (ka && kb && ka.value! > 0 && kb.value! > 0) {
      const r = kb.value! / ka.value!
      impliedG = r * 100
      // the ratio is only as exact as the two rounded kcal figures
      const rErr = 0.5 * 10 ** -kb.dp / kb.value! + 0.5 * 10 ** -ka.dp / ka.value!
      for (const f of fields) {
        if (f === 'alcohol' || f === 'k') continue
        const a = exact(f, 'per100'), b = exact(f, 'serving')
        if (!a || !b) continue
        const expected = a.value! * r
        const tol = 0.5 * 10 ** -b.dp + 0.5 * 10 ** -a.dp * r + (0.02 + rErr) * expected + 1e-9
        if (Math.abs(b.value! - expected) > tol) {
          issues.push({ id: `serving:${f}`, cells: [cellId(f, 'per100'), cellId(f, 'serving')], also: [cellId('k', 'per100'), cellId('k', 'serving')], kind: 'serving',
            msg: `${LABELS[f]}: the energy figures put the serving at about ${fmt(impliedG, 0)} ${u}, which would be about ${show(expected, f, 'serving', Math.max(b.dp, 1))}, but the per-serving column reads ${show(b.value!, f, 'serving', b.dp)}.` })
        }
      }
    }
  }

  // 3. reference intake %, where printed
  if (t.riBasis !== 'none') {
    const col = t.riBasis
    for (const f of fields) {
      const ref = RI[f]
      const v = exact(f, col), ri = exact(f, 'ri')
      if (!ref || !v || !ri) continue
      const expected = (100 * v.value!) / ref
      if (Math.abs(expected - ri.value!) > 1 + (100 * 0.5 * 10 ** -v.dp) / ref) {
        issues.push({ id: `ri:${f}`, cells: [cellId(f, col), cellId(f, 'ri')], kind: 'ri',
          msg: `${LABELS[f]}: ${show(v.value!, f, col, v.dp)} is about ${Math.round(expected)}% of the reference intake, but it reads ${fmt(ri.value!, 0)}%.` })
      }
    }
  }

  // 4. parts within wholes, in both columns; and the per-100 parts can't weigh more than 100
  for (const col of ['per100', 'serving'] as const) {
    const pair = (part: LabelField, whole: LabelField, msg: string) => {
      const a = exact(part, col), b = exact(whole, col)
      if (a && b && a.value! > b.value! + Math.max(0.2, 10 ** -Math.min(a.dp, b.dp))) {
        issues.push({ id: `part:${part}:${col}`, cells: [cellId(part, col), cellId(whole, col)], kind: 'part', msg })
      }
    }
    pair('sugars', 'c', `Sugars are part of carbohydrate, so they can’t be more than it (${COL_NAME[col]}).`)
    pair('sat', 'f', `Saturates are part of fat, so they can’t be more than it (${COL_NAME[col]}).`)
  }
  const parts = (['p', 'c', 'f', 'fibre', 'salt'] as LabelField[]).filter((f) => exact(f, 'per100'))
  const total = parts.reduce((s, f) => s + per100[f]!, 0)
  if (total > (t.ml ? MAX_G_PER_100ML : 100) + 0.2) {
    issues.push({ id: 'sum', cells: parts.map((f) => cellId(f, 'per100')), kind: 'sum',
      msg: `Protein, carbs, fat, fibre and salt add up to ${Math.round(total)} g in 100 ${u}. One of them may be misread, or from the per-serving column.` })
  }

  // 5. energy ↔ macros (the same check typed labels get), per 100
  // ("<0.5g" counts at its midpoint here, so the check still runs)
  const kcalCells = (['k', 'p', 'c', 'f'] as LabelField[]).map((f) => cellId(f, 'per100'))
  if (exact('k', 'per100') && (['p', 'c', 'f'] as LabelField[]).every((f) => usable(f, 'per100'))) {
    const vals: LabelValues = { k: per100.k, p: per100.p, c: per100.c, f: per100.f }
    for (const f of ['fibre', 'alcohol'] as LabelField[]) if (usable(f, 'per100')) vals[f] = per100[f]
    for (const pr of checkLabel(vals, { ml: t.ml })) {
      // kJ, parts and sums are checked above, with the label's own tighter rules
      if (pr.kind !== 'odd' || pr.field !== 'k' || /kJ|add up|negative/.test(pr.msg)) continue
      issues.push({ id: 'macros', cells: [...kcalCells, ...(vals.fibre !== undefined ? [cellId('fibre', 'per100')] : [])], kind: 'macros', msg: pr.msg })
      break
    }
  }

  // 6. salt: over 10 g per 100 g is only normal for seasonings and stock
  const salt = exact('salt', 'per100')
  if (salt && salt.value! > SALT_MAX) {
    issues.push({ id: 'salt', cells: [cellId('salt', 'per100')], kind: 'salt', soft: true,
      msg: `Salt reads ${show(salt.value!, 'salt', 'per100', salt.dp)} per 100 ${u}. That’s usual only for seasonings and stock: check against the pack.` })
  }
  return { issues, parsed, per100, serving, g, impliedG }
}

/* ---------------- the suggested fix ---------------- */

/** Characters a photo reader commonly mistakes for each other (plan §1.4). */
const CONFUSE: Record<string, string[]> = {
  '1': ['7'], '7': ['1'], '5': ['6'], '6': ['5', '8'], '8': ['6', '3', '0'], '3': ['8'], '0': ['8'],
  o: ['0'], O: ['0'], l: ['1'], I: ['1'], i: ['1'],
}

/** Every text one confusion away: one character swapped, or a decimal point added or removed. */
export function variants(text: string): string[] {
  const out = new Set<string>()
  for (let i = 0; i < text.length; i++) {
    for (const alt of CONFUSE[text[i]] || []) out.add(text.slice(0, i) + alt + text.slice(i + 1))
    if (text[i] === '.' || text[i] === ',') out.add(text.slice(0, i) + text.slice(i + 1))
  }
  // a missing decimal point: only in a number that has none
  for (const m of text.matchAll(/\d+(?:[.,]\d+)?/g)) {
    if (/[.,]/.test(m[0])) continue
    for (let j = 1; j < m[0].length; j++) out.add(text.slice(0, m.index! + j) + '.' + text.slice(m.index! + j))
  }
  out.delete(text)
  return [...out]
}

export interface Suggestion {
  cell: CellId
  /** the text as read, and the text it becomes */
  from: string
  to: string
  value: number
  /** "7.1 g" */
  display: string
  /** why: "The per-serving column says 2.1 g for 30 g." */
  because: string
}

const getText = (t: LabelTexts, id: CellId) => { const [f, col] = splitCell(id); return t[col][f] }
export function withCell(t: LabelTexts, id: CellId, text: string): LabelTexts {
  const [f, col] = splitCell(id)
  return { ...t, [col]: { ...t[col], [f]: text } }
}

/** Why the suggestion fits, in the words the pack uses. */
function because(issue: LabelIssue, cell: CellId, t: LabelTexts, r: LabelCheckResult): string {
  const [f, col] = splitCell(cell)
  const u = t.ml ? 'ml' : 'g'
  const other = issue.cells.find((c) => c !== cell)
  const o = other ? r.parsed[other] : undefined
  const [of, oc] = other ? splitCell(other) : [f, col]
  const ov = o?.value !== undefined ? show(o.value, of, oc, o.dp) : ''
  switch (issue.kind) {
    case 'serving': {
      const sg = r.g ?? r.impliedG!
      const about = r.g ? '' : 'about '
      return col === 'per100'
        ? `The per-serving column says ${ov} for ${about}${fmt(sg, r.g ? 1 : 0)} ${u}, which is about ${show((o!.value! * 100) / sg, f, 'per100')} per 100 ${u}.`
        : `The per 100 ${u} column says ${ov}, which is about ${show((o!.value! * sg) / 100, f, 'serving')} for ${about}${fmt(sg, r.g ? 1 : 0)} ${u}.`
    }
    case 'energy':
      return f === 'k' ? `The label says ${ov}, which is about ${Math.round(o!.value! / KJ_PER_KCAL)} kcal.` : `The label says ${ov}, which is about ${Math.round(o!.value! * KJ_PER_KCAL)} kJ.`
    case 'ri':
      return col === 'ri' ? `${ov} is about ${Math.round((100 * o!.value!) / RI[f]!)}% of the reference intake.` : `The label gives it as ${ov} of the reference intake.`
    case 'part':
      return f === 'sugars' || f === 'sat' ? `${LABELS[f]} can’t be more than ${f === 'sugars' ? 'carbohydrate' : 'fat'} (${ov}).` : `${LABELS[f]} can’t be less than ${of === 'sugars' ? 'sugars' : 'saturates'} (${ov}).`
    case 'sum':
      return `Then the parts add up to no more than 100 ${u}.`
    case 'macros':
      return 'Then the calories match the protein, carbs and fat.'
    default:
      return 'That reads as a number with the decimal point in place.'
  }
}

const ISSUE_ORDER: LabelIssue['kind'][] = ['serving', 'energy', 'ri', 'part', 'sum', 'macros', 'format']

/**
 * The one fix that makes every check pass, or null. Searches every single-character confusion in
 * each cell that a failing check (or a low-confidence read) points at. More than one candidate
 * means we can't tell which digit was misread, so we don't guess.
 */
export function suggestFix(t: LabelTexts, lowConf: CellId[] = []): Suggestion | null {
  const base = labelIssues(t)
  const failing = base.issues.filter((i) => !i.soft)
  if (!failing.length) return null
  const softIds = new Set(base.issues.filter((i) => i.soft).map((i) => i.id))
  const cells = [...new Set([...failing.flatMap((i) => [...i.cells, ...(i.also || [])]), ...lowConf])]
  const found = new Map<string, Suggestion>()
  for (const cell of cells) {
    const text = getText(t, cell)
    if (!text) continue
    const [f, col] = splitCell(cell)
    for (const v of variants(text)) {
      const t2 = withCell(t, cell, v)
      const r = labelIssues(t2)
      // every check passes, and nothing new is merely odd
      if (!r.issues.every((i) => i.soft && softIds.has(i.id))) continue
      const p = r.parsed[cell]
      if (p.value === undefined) continue
      const key = cell + '=' + p.value
      if (found.has(key)) continue
      const issue = ISSUE_ORDER.map((k) => failing.find((i) => i.kind === k && i.cells.includes(cell))).find(Boolean) ?? failing[0]
      found.set(key, { cell, from: text, to: v, value: p.value, display: show(p.value, f, col, p.dp), because: because(issue, cell, t, base) })
    }
    if (found.size > 1) return null
  }
  return found.size === 1 ? [...found.values()][0] : null
}

/* ---------------- read → confirm view ---------------- */

export interface LabelInfo {
  /** the panel as read: the confirm view re-runs the checks on it as the user edits */
  texts: LabelTexts
  /** the one suggested fix, when exactly one exists */
  suggestion: Suggestion | null
  /** cells the reader wasn't sure of (low confidence): highlighted even if every check passes */
  lowConf: CellId[]
  /** "Fibre reads “<0.5g”: saved as 0.5 g." */
  marks: string[]
  /** the name came from the front-of-pack photo */
  nameFromFront: boolean
}

/** The read as texts the checks work on. */
export function textsFromRead(read: LabelRead, ml: boolean): LabelTexts {
  const t: LabelTexts = { per100: {}, serving: {}, ri: {}, servingText: read.serving_text, ml, riBasis: read.ri_basis }
  for (const row of LABEL_ROWS) {
    const f = ROW_FIELD[row], r = read.rows[row]
    if (r.per100.text) t.per100[f] = r.per100.text
    if (r.serving.text) t.serving[f] = r.serving.text
    if (r.ri.text) t.ri[f] = r.ri.text
  }
  return t
}

/**
 * The confirm view's starting point for a label read. `base` is the Open Food Facts draft when
 * the photo was taken from its confirm view (it keeps the barcode and OFF's name, kind and
 * category); the label's own numbers always replace OFF's.
 */
export function draftFromLabel(read: LabelRead, opts: { barcode?: string; base?: ScanDraft; taken: Iterable<string> }): ScanDraft {
  const { base } = opts
  const taken = [...opts.taken]
  const ml = read.basis === '100ml' ? true : read.basis === '100g' ? false : !!base?.ml
  const texts = textsFromRead(read, ml)
  // a portion column on the other basis from the per-100 one (as sold beside prepared): the two can't
  // be paired, so its figures and its serving aren't used (audit 30 Nov 2026)
  const per100State = read.per100_state ?? 'unknown', servState = read.serving_state ?? 'unknown'
  const hasServCol = LABEL_ROWS.some((row) => !!read.rows[row].serving.text)
  const mixed = hasServCol && per100State !== 'unknown' && servState !== 'unknown' && per100State !== servState
  if (mixed) { texts.serving = {}; texts.servingText = ''; if (texts.riBasis === 'serving') texts.riBasis = 'none' }
  const { parsed } = labelIssues(texts)
  const values: LabelValues = {}
  const marks: string[] = []
  for (const row of LABEL_ROWS) {
    const f = ROW_FIELD[row]
    const p = parsed[cellId(f, 'per100')]
    // a flagged unit or format keeps its number (highlighted); unreadable stays empty
    if (p.value !== undefined && p.flag !== 'unreadable') values[f] = p.value
    if (p.mark) marks.push(`${LABELS[f]} reads “${texts.per100[f]}”: saved as ${show(p.value!, f, 'per100', p.dp)}${p.mark === 'lt' ? ', halfway' : ''}.`)
  }
  const lowConf: CellId[] = []
  for (const row of LABEL_ROWS) {
    const f = ROW_FIELD[row], r = read.rows[row]
    for (const col of ['per100', 'serving', 'ri'] as Col[]) if (r[col].text && r[col].confidence === 'low') lowConf.push(cellId(f, col))
  }
  const g = mixed ? undefined : parseServing(read.serving_text)
  // a per-serving column with no readable serving size: the size must be typed (a default of
  // 100 g would pair the column with the wrong amount)
  const servingNeeded = !mixed && g === undefined && hasServCol
  const fromFront = frontName(read.front)
  const baseName = fromFront || base?.baseName || ''
  const kind: FoodKind = base?.kind ?? 'cook'
  const serv = g !== undefined ? Math.round(g * 10) / 10 : undefined
  const pack = packFromNet(read.net_text) ?? packFromQuantity(read.front.pack_size) ?? base?.pack
  // a portion bigger than the pack, on a label that doesn't say it's prepared: the serving isn't used
  const overPack = per100State !== 'prepared' && serv !== undefined && pack !== undefined && serv > pack * 1.02
  const labelServ = overPack ? undefined : serv
  // figures for the food prepared: the label says so, or (when it doesn't say) Open Food Facts'
  // figures looked prepared. Then a dry weight is never the default
  const labelSays = per100State === 'prepared'
  const prepared = labelSays || (per100State === 'unknown' && !!base?.prepared)
  const fallback = (k: FoodKind) => (prepared || overPack ? undefined : base?.serving[k])
  const notes: LabelProblem[] = []
  if (mixed) notes.push({ field: 'serving', kind: 'odd', msg: servingOtherBasis(per100State === 'as_sold') })
  else if (servingNeeded) notes.push({ field: 'serving', kind: 'odd', msg: SERVING_NEEDED })
  else if (overPack) notes.push({ field: 'serving', kind: 'odd', msg: servingOverPackNote(serv!, pack!, ml ? 'ml' : 'g') })
  // the prepared note already asks for the prepared weight: no second note when the label gives no serving
  else if (labelServ === undefined && !labelSays && (prepared || base?.serving[kind] === undefined)) notes.push({ field: 'serving', kind: 'odd', msg: NO_SERVING_NOTE })
  if (labelSays) notes.push({ field: 'k', kind: 'odd', msg: labelServ !== undefined ? LABEL_PREPARED_SERVING_NOTE : LABEL_PREPARED_NOTE, keep: true })
  else if (prepared) notes.push(...base!.notes.filter((n) => n.keep))
  return {
    barcode: opts.barcode ?? base?.barcode ?? '',
    name: baseName ? uniqueName(baseName, taken) : '',
    baseName,
    values,
    kcalFromKj: false,
    ml,
    kind,
    meal: base?.meal ?? false,
    cat: base?.cat,
    // never an invented 100 g: the label's serving, else Open Food Facts' (not with prepared figures), else typed
    serving: servingNeeded ? { eat: undefined, cook: undefined } : { eat: labelServ ?? fallback('eat'), cook: labelServ ?? fallback('cook') },
    pack,
    wholePack: false,
    liquid: ml || !!base?.liquid,
    vague: false,
    notes,
    usLabel: false,
    source: 'label',
    ...(labelSays ? { prepared: true, preparedWhy: 'label' as const } : prepared ? { prepared: true, preparedWhy: base!.preparedWhy, preparedBelow: base!.preparedBelow } : {}),
    ...(prepared && baseName ? { preparedName: preparedName(baseName, taken) } : {}),
    label: { texts, suggestion: suggestFix(texts, lowConf), lowConf, marks, nameFromFront: !!fromFront },
  }
}

export const SERVING_NEEDED = 'The label has a per-serving column, but its serving size couldn’t be read. Add it from the pack.'
/** The label's per-serving column and its per-100 column aren't on the same basis (as sold, prepared).
 *  `asSold`: the per-100 column is for it as sold, so the serving to add is without the water or milk. */
export const SERVING_OTHER_BASIS = 'The label’s per-serving and per-100 figures don’t match up (one includes added water or milk), so the serving isn’t used. Add the serving size from the pack.'
export const servingOtherBasis = (asSold: boolean) =>
  asSold ? SERVING_OTHER_BASIS.replace(/\.$/, ', without the water or milk.') : SERVING_OTHER_BASIS
/** The label itself says its figures are for the food prepared (the ** column), with no serving read. */
export const LABEL_PREPARED_NOTE = 'Your label gives these figures for the food prepared, not as sold. Enter the prepared weight as the serving, not the dry weight.'
/** The same, when the serving is already filled in from the label's prepared portion. */
export const LABEL_PREPARED_SERVING_NOTE = 'Your label gives these figures for the food prepared, not as sold. The serving is the prepared weight, not the dry weight.'

/** The pack size from a net weight as printed ("℮ 50 g", "Net weight: 1.5kg"); not a multipack's. */
export const packFromNet = parseNet

/**
 * The pack's own per-serving figures, to save with the food as its `ref` so one serving logs
 * exactly what the pack prints (nutrition.ts scaleFood). Only when the per-serving column agrees
 * with the per-100 column and the saved serving is the printed one.
 */
export function servingRef(r: LabelCheckResult, printedG: number | undefined, savedG: number): { g: number; k: number; p?: number; c?: number; f?: number } | undefined {
  if (!printedG || Math.abs(savedG - printedG) > 0.0005) return undefined
  if (r.issues.some((i) => !i.soft && (i.kind === 'serving' || i.kind === 'energy' || i.kind === 'format'))) return undefined
  const cell = (f: LabelField) => { const p = r.parsed[cellId(f, 'serving')]; return p && p.value !== undefined && !p.mark && !p.flag ? p.value : undefined }
  const k = cell('k')
  if (k === undefined) return undefined
  const ref: { g: number; k: number; p?: number; c?: number; f?: number } = { g: printedG, k }
  for (const f of ['p', 'c', 'f'] as const) { const v = cell(f); if (v !== undefined) ref[f] = v }
  return ref
}

/** An empty label draft, for typing it in when the photo couldn't be read. */
export function emptyLabelDraft(opts: { barcode?: string; base?: ScanDraft; taken: Iterable<string> }): ScanDraft {
  const b = opts.base
  const baseName = b?.baseName ?? ''
  return {
    barcode: opts.barcode ?? b?.barcode ?? '', name: baseName ? uniqueName(baseName, opts.taken) : '', baseName,
    values: {}, kcalFromKj: false, ml: b?.ml ?? false, kind: b?.kind ?? 'cook', meal: b?.meal ?? false, cat: b?.cat,
    serving: { eat: b?.serving.eat, cook: b?.serving.cook }, pack: b?.pack, wholePack: false, liquid: b?.liquid ?? false,
    vague: false, notes: [], usLabel: false, source: 'label',
    label: { texts: { per100: {}, serving: {}, ri: {}, servingText: '', ml: b?.ml ?? false, riBasis: 'none' }, suggestion: null, lowConf: [], marks: [], nameFromFront: false },
  }
}
