/* The Food screens' view model (src/screens/food/foodModel.ts, duplicateModel.ts): what the web and
   native Food screens both show. Run from scripts/test-core.ts (npm test); returns the failures. */
import type { Food, LoggedFood } from '@/core/types'
import { FOODS } from '@/core/data/foods'
import { loadStateFrom, type PersistedState } from '@/data/persistence'
import { buildEntry, type Portion } from '@/core/domain/estimate'
import {
  allFoods, asIngredient, browseFoods, draftProblem, draftTotals, editAmount, foodDay, gramsMax, ingredientMatches, isMine, kitchenAdds, mealGroups,
  mealKcal, mealNames, numIn, portionModes, portionPreview, portionStart, quickCheckWords, quickEntry, recipeSteps, searchFoods, swapText,
} from '@/screens/food/foodModel'
import { updatedFood } from '@/core/domain/duplicates'
import { draftForShare } from '@/core/domain/sharedProduct'
import { EDIT_ENTRY } from '@/copy/food'
import { barcodeEnd, barcodeUpdate, duplicateSaveStep, likelySame, originLine, sameFood } from '@/screens/food/duplicateModel'

const DAY = '2026-11-14', YDAY = '2026-11-13'
const food = (n: string): Food => FOODS.find((f) => f.n === n)!
const e = (n: string, k: number, meal: LoggedFood['meal'], x: Partial<LoggedFood> = {}): LoggedFood => ({ n, k, p: 10, c: 10, f: 5, grams: 100, meal, how: 'serv', ...x })
function st(x: Partial<PersistedState> = {}, profile: Record<string, unknown> = {}): PersistedState {
  const s = loadStateFrom(null)
  s.days[DAY] = { foods: [e('Porridge', 300, 'breakfast'), e('Banana', 100, 'breakfast'), e('Apple', 80, undefined)], supps: {}, weight: 70, workout: null }
  s.days[YDAY] = { foods: [e('Soup', 250, 'lunch'), e('Bread', 90, 'lunch')], supps: {}, weight: null, workout: null }
  Object.assign(s.profile, profile)
  return Object.assign(s, x)
}

export function foodModelSuite(): number {
  let bad = 0
  const check = (n: string, ok: boolean, detail?: unknown) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', 'food model:', n, !ok && detail !== undefined ? JSON.stringify(detail) : '') }

  // the day: groups keep each entry's index; shortcuts offered only where a meal qualifies
  const s = st()
  const g = mealGroups(s.days[DAY].foods)
  check('groups by meal, with day indexes', g.breakfast.map((x) => x._i).join() === '0,1' && g.other[0]._i === 2 && !g.lunch.length)
  check('meal names: three, then …', mealNames([{ n: 'a' }, { n: 'b' }, { n: 'c' }, { n: 'd' }]) === 'a, b, c…' && mealNames([{ n: 'a' }]) === 'a')
  check('meal kcal', mealKcal(g.breakfast) === 400)
  const fd = foodDay(s, DAY)
  check('numbers card by default', fd.card === 'numbers' && !fd.noKcal && fd.totals.k === 480)
  check('same as yesterday: lunch, empty today', fd.sameAsYesterday.length === 1 && fd.sameAsYesterday[0].m === 'lunch' && fd.sameAsYesterday[0].yd.length === 2)
  check('save as recipe: breakfast, two items', fd.saveable.join() === 'breakfast')
  check('gentle: numbers card, kcal hidden', (() => { const d = foodDay(st({}, { gentle: true }), DAY); return d.card === 'numbers' && d.noKcal && d.gentle })())
  const yes = foodDay(st({}, { outcomes: { readiness: 'clear', wellbeing: 'flagged', baseline: 'ok' }, gentle: true }), DAY)
  check('Yes: words card, no kcal anywhere', yes.card === 'yes' && yes.noKcal, yes.card)
  const some = foodDay(st({}, { outcomes: { readiness: 'clear', wellbeing: 'sometimes', baseline: 'ok' } }), DAY)
  check('Sometimes: range card with a protein range', some.card === 'sometimes' && !!some.proteinRange, { card: some.card, pr: some.proteinRange })

  // search and browse: built-ins first, then the user's own ("Mine")
  const mine: Food = { id: '11111111-1111-4111-8111-111111111111', n: 'Whopper style burger, homemade', k: 200, p: 12, c: 15, f: 10, g: 250 }
  const all = allFoods([mine])
  check('all foods: built-ins then mine', all.length === FOODS.length + 1 && isMine(FOODS.length) && !isMine(0))
  const sr = searchFoods(st(), all, '  Burger King WHOPPER ')
  check('search: the Whopper first, trimmed and any case', sr.foods[0]?.f.n === 'Burger King Whopper', sr.foods.slice(0, 3).map((o) => o.f.n))
  check('search: my food found, with its index', searchFoods(st(), all, 'whopper').foods.some((o) => o.f === mine && isMine(o.i)))
  check('search: at most 50', searchFoods(st(), all, 'chicken').foods.length === 50)
  for (const [q, n] of [['fried egg', 'Egg, fried'], ['scrambled eggs', 'Egg, scrambled with milk and butter'], ['boiled egg', 'Egg, boiled'],
    ['poached egg', 'Egg, poached'], ['oyster sauce', 'Blue Dragon Oyster sauce'],
    // everyday foods batch 1 (docs/data/missing-foods-2026-11.md), and the one-word queries it must not take over
    ['toast', 'Toast, white'], ['crumpet', 'Crumpet, toasted'], ['beer', 'Carling Original Lager'], ['lager', 'Carling Original Lager'], ['alcohol free beer', 'Heineken 0.0 Alcohol-free Lager'], ['0.0', 'Heineken 0.0 Alcohol-free Lager'], ['pint of bitter', 'Bitter (ale)'],
    ['boiled broccoli', 'Broccoli, boiled'], ['satsuma', 'Satsuma / clementine'], ['roast pork', 'Pork, roast'],
    ['stuffing', 'Stuffing, sage and onion (from a mix)'], ['twix', 'Caramel biscuit fingers, chocolate-covered'], ['salad cream', 'Salad cream'],
    ['hot cross bun', 'Hot cross bun, homemade'], ['fried bacon', 'Bacon, back, dry-fried'], ['gammon', 'Gammon joint, boiled'], ['mince pie', 'Mince pie'], ['steak', 'Sirloin steak, grilled'], ['latte', 'Latte or cappuccino'],
    ['cheese', 'Cheddar cheese'], ['rice', 'White rice, cooked'], ['sausage', 'Pork sausage, cooked (1 ~50g)'],
    ['chocolate', 'Milk chocolate (small bar ~45g)'], ['chicken curry', 'Chicken curry, Indian (takeaway)'],
    ['red onion', 'Red onion'], ['red onions', 'Red onion'], ['onion', 'Onion']] as const)
    check(`search: "${q}" finds ${n} first`, searchFoods(st(), all, q).foods[0]?.f.n === n)
  check('search: "bread" finds a slice of white bread first', searchFoods(st(), all, 'bread').foods[0]?.f.n === 'White bread (slice ~36g)')
  check('search: "potato" keeps boiled, jacket and mashed in the top four', ['Potato, boiled', 'Jacket potato, baked', 'Mashed potato'].every((n) => searchFoods(st(), all, 'potato').foods.slice(0, 4).some((o) => o.f.n === n)))
  check('search: "yorkshire pudding" lists the frozen and homemade puddings first', searchFoods(st(), all, 'yorkshire pudding').foods.slice(0, 5)
    .every((o) => /^Aunt Bessie's|^Yorkshire pudding, homemade$/.test(o.f.n)))
  const withRecipe = st({ recipes: [{ id: 'r1', name: 'Chicken curry', servings: 4, items: [asIngredient(food('Chicken breast, raw, skinless'))] }] })
  check('search: recipes holding every word', searchFoods(withRecipe, all, 'curry chicken').recipes.length === 1 && searchFoods(withRecipe, all, 'beef curry').recipes.length === 0)
  const br = browseFoods(st({ customFoods: [] }), allFoods([]), DAY, 'lunch')
  check('browse: nothing recent or saved → eight common foods', br.common.length === 8 && br.common[0] === FOODS[0], br.common.length)

  // portion: where it opens, and what it logs
  const roll = food('Greggs Sausage Roll'), whopper = food('Burger King Whopper'), chicken = food('Chicken breast, raw, skinless')
  const fresh = st()
  const p0 = portionStart(fresh, roll)
  check('portion: a new food opens at one serving', p0.mode === 'serv' && p0.serv === 1 && p0.grams === roll.g && p0.learned === null)
  check('portion: precise users open in grams', portionStart(st({}, { accuracy: 'precise' }), chicken).mode === 'g')
  const served = st(); served.days[YDAY].foods.push({ ...buildEntry(roll, { mode: 'serv', serv: 2 }, 'lunch', served.profile, { custom: false, fat: null, askFat: false }).entry })
  const p1 = portionStart(served, roll)
  check('portion: last time two servings → opens at two servings', p1.mode === 'serv' && p1.serv === 2, p1)
  const weighed = st(); weighed.days[YDAY].foods.push({ ...buildEntry(chicken, { mode: 'g', grams: 180, learned: null }, 'dinner', weighed.profile, { custom: false, fat: null, askFat: false }).entry })
  const p2 = portionStart(weighed, chicken)
  check('portion: last time 180 g → opens in grams at 180', p2.mode === 'g' && p2.grams === 180 && p2.learned === 180, p2)
  check('portion modes: hands for meat, none for a per-item food', portionModes(chicken)?.map((m) => m[0]).join() === 'serv,g,hand' && portionModes({ ...roll, each: true }) === null)
  check('portion modes: millilitres for a drink', portionModes(food('Coffee, black'))?.[1][1] === 'Millilitres')
  // Create a food with the Serving left empty (Food.noServing): no Servings, logs by grams or ml from empty
  const bare: Food = { id: 'b1', n: 'Granola', k: 450, p: 10, c: 60, f: 18, g: 100, noServing: true, cat: 'grains' }
  const bareMl: Food = { id: 'b2', n: 'Oat drink', k: 45, p: 1, c: 7, f: 1.5, g: 100, ml: true, noServing: true }
  const bareStart = portionStart(fresh, bare)
  check('no serving: no Servings mode (grams and hands), ml only → no choice at all', portionModes(bare)?.map((m) => m[0]).join() === 'g,hand' && portionModes(bareMl) === null && portionModes({ ...bare, cat: 'drinks' }) === null)
  check('no serving: opens in grams with nothing filled (never 100 g); nothing to log until an amount is given', bareStart.mode === 'g' && bareStart.grams === 0 && portionPreview(bare, { mode: 'g', grams: bareStart.grams, learned: null }, 'lunch', fresh.profile, true, null).toLog === null && portionStart(fresh, bareMl).mode === 'g')
  const bareLogged = st(); bareLogged.days[YDAY].foods.push({ ...buildEntry(bare, { mode: 'g', grams: 45, learned: null }, 'breakfast', bareLogged.profile, { custom: true, fat: null, askFat: false }).entry, src: 'custom' })
  check('no serving: last time 45 g → opens at 45 g; a food with g 100 and no flag still offers Servings at 100 g', portionStart(bareLogged, bare).grams === 45 && portionStart(bareLogged, bare).mode === 'g' && portionModes({ ...bare, noServing: undefined })?.[0][0] === 'serv' && portionStart(fresh, { ...bare, noServing: undefined }).grams === 100)
  // an empty serving never overwrites a saved real one (ship-critic, 30 Nov 2026): dup-1, dup-2, dup-4, the share draft
  {
    const real: Food = { id: 'r1', n: 'Granola', k: 450, p: 10, c: 60, f: 18, g: 250, barcode: '5000000000001' }
    const emptyNext = { n: 'Granola', k: 450, p: 10, c: 60, f: 18, g: 100, noServing: true as const, barcode: '5000000000001' }
    const up = barcodeUpdate([real], real, emptyNext)
    const after = updatedFood(real, emptyNext)
    check('no serving: dup-1 over a saved 250 g serving shows no serving change, and Update keeps 250 g', !up.figures.some((x) => x.field === 'g') && /serving/.test(up.same) && after.g === 250 && !after.noServing && duplicateSaveStep([real], emptyNext).kind === 'open')
    const dup2 = likelySame(real, emptyNext, 'typed').rows.find((r) => r.label === 'Serving')!
    check('no serving: dup-2 Serving row reads a dash, not 100 g', dup2.yours === '250 g' && dup2.theirs === '—')
    const pair = sameFood(st(), DAY, [{ ...bare, barcode: undefined }, { ...real, id: 'r2', n: 'Granola 2' }])
    check('no serving: dup-4 row has no "· 100 g serving"', !pair.rows[0].figures.includes('serving') && pair.rows[1].figures.includes('250 g serving'))
    const sd = { serving: { eat: undefined, cook: undefined }, notes: [], baseName: 'Granola' } as never
    check('no serving: the share draft lends no 100 g serving; a real one is lent', draftForShare(sd, { g: 100, noServing: true }).serving.cook === undefined && draftForShare(sd, { g: 40 }).serving.cook === 40)
    check('no serving: a no-serving food in a recipe starts at 100 g (recipe items are always grams; left as is)', asIngredient(bare).grams === 100)
  }
  // the quick check's words (mental-performance): "sometimes" + a food in doubt → a rough figure
  {
    const x: LoggedFood = { n: 'Old oats', k: 380, p: 10, c: 60, f: 6, grams: 100, src: 'custom', how: 'serv', err: 0.3 }
    const foods: Food[] = [{ id: 'o1', n: 'Old oats', k: 380, p: 10, c: 60, f: 6, g: 100, src: 'off:1', doubt: 'serving' }]
    const some = { customFoods: foods, profile: { ...st().profile, outcomes: { wellbeing: 'sometimes' } } } as never
    const std = { customFoods: foods, profile: st().profile } as never
    check('quick check: "sometimes" and a food in doubt → the rough-figure words; otherwise the usual; never when not flagged', quickCheckWords(some, x, true) === 'roughFigure' && quickCheckWords(std, x, true) === 'flagged' && quickCheckWords(some, { ...x, n: 'Other' }, true) === 'flagged' && quickCheckWords(some, x, false) === null)
    check('quick check: the rough-figure words', EDIT_ENTRY.roughFigure === 'This one’s a rough figure, and that’s fine. The day’s total allows for it.')
  }
  const one: Portion = { mode: 'serv', serv: 1 }
  check('one Whopper = 595 kcal, as Burger King publishes', Math.round(portionPreview(whopper, one, 'lunch', fresh.profile, false, null).kcal) === 595)
  const pv = portionPreview(chicken, one, 'dinner', fresh.profile, false, 'tsp')
  check('cooking fat: asked for raw chicken, added as its own entry', pv.askFat && pv.toLog?.length === 2 && pv.kcal === pv.entry.k + pv.fatEntry!.k)
  check('nothing to log at 0 g', portionPreview(chicken, { mode: 'g', grams: 0, learned: null }, 'dinner', fresh.profile, false, null).toLog === null)
  check('grams slider: four servings, at least 50', gramsMax(roll) === Math.round(roll.g * 4) && gramsMax({ ...roll, g: 5 }) === 50)

  // edit entry: items snap to quarters and the multiplier follows
  const item = e('Egg', 80, 'breakfast', { grams: 2, unit: 'item' })
  const ea = editAmount(item, 1.1)
  check('edit: 2 items × 1.1 snaps to 2.25 items, ×1.125', ea.amount === 2.25 && ea.mult === 1.125, ea)
  check('edit: grams keep the slider multiplier', editAmount(e('Rice', 200, 'lunch', { grams: 150 }), 1.1).mult === 1.1)

  // recipes
  check('draft: unreadable servings count as 1; a comma decimal reads', draftTotals({ name: 'x', servings: '', items: [] }).servings === 1 && draftTotals({ name: 'x', servings: '1,5', items: [] }).servings === 1.5 && draftTotals({ name: 'x', servings: '1.500', items: [] }).servings === 1.5)
  const rs = [{ id: 'a', name: 'Curry', servings: 2, items: [] }]
  check('draft problems: name, items, a taken name', draftProblem({ name: ' ', servings: '1', items: [] }, rs) === 'name'
    && draftProblem({ name: 'Soup', servings: '1', items: [] }, rs) === 'items'
    && draftProblem({ id: 'b', name: 'curry ', servings: '1', items: [asIngredient(roll)] }, rs) === 'taken'
    && draftProblem({ id: 'b', name: 'Stew', servings: '1', items: [asIngredient(roll)] }, rs) === null)
  check('ingredient search: nothing typed, nothing shown; at most 30', ingredientMatches(all, ' ').length === 0 && ingredientMatches(all, 'chicken').length === 30)
  check('serving steps: an odd count slots in', recipeSteps(1).join() === '0.5,1,1.5,2,3' && recipeSteps(2.5).join() === '0.5,1,1.5,2,2.5')

  // What can I make?
  check('kitchen adds: up to six, never a chip already there', (() => { const a = kitchenAdds(all, ['Onion'], 'onion'); return a.length <= 6 && !a.some((f) => f.n === 'Onion') })())
  check('swap text: per serving, gentle hides kcal',
    swapText({ from: 'Beef mince', to: { n: 'Quorn mince' } as Food, delta: { k: -128, p: -18 }, reason: 'meat' } as never, false, 2) === 'Swap Beef mince → Quorn mince (−64 kcal, −9 g protein per serving)'
    && swapText({ from: 'Beef mince', to: { n: 'Quorn mince' } as Food, delta: { k: -128, p: -18 }, reason: 'meat' } as never, true, 2) === 'Swap Beef mince → Quorn mince (−9 g protein per serving)')

  // quick estimate
  check('quick estimate: needs calories', quickEntry({ n: '', k: '0', p: '', c: '', fat: '' }, 'lunch', 0.3) === null)
  const q = quickEntry({ n: ' ', k: '650', p: '30', c: 'x', fat: '' }, 'lunch', 0.3)
  check('quick estimate: named "Quick estimate", unreadable fields 0', q?.n === 'Quick estimate' && q.k === 650 && q.p === 30 && q.c === 0 && q.how === 'quick' && q.err === 0.3)

  check('typed numbers: comma decimals, thousands, junk', numIn('12,5') === 12.5 && numIn('1,200') === 1200 && numIn('1,200.5') === 1200.5 && numIn('0,125') === 0.125 && numIn('1.234,5') === 1234.5 && numIn('1.5') === 1.5 && numIn('1.250') === 1.25 && numIn('12.500') === 12.5 && numIn('2.125') === 2.125 && numIn(' 7 ') === 7 && numIn('') === 0 && numIn('x') === 0 && numIn('150') === 150)

  // duplicates
  const saved: Food = { id: '22222222-2222-4222-8222-222222222222', n: 'Tesco Greek Style Yogurt', k: 93, p: 5.6, c: 4.9, f: 5.7, g: 150, barcode: '5000000000017' }
  check('save: same barcode, same figures → open it', duplicateSaveStep([saved], { ...saved }).kind === 'open')
  check('save: same barcode, new figures → ask to update', duplicateSaveStep([saved], { ...saved, k: 99 }).kind === 'barcode')
  check('save: looks like a saved one → show both', duplicateSaveStep([saved], { n: 'Greek Style Yogurt Tesco', k: 93, p: 5.6, c: 4.9, f: 5.7, g: 150 }).kind === 'like')
  check('save: something new → save', duplicateSaveStep([saved], { n: 'Flapjack', k: 450, p: 5, c: 60, f: 20, g: 80 }).kind === 'save')
  const bu = barcodeUpdate([saved], saved, { ...saved, k: 99, g: 125 })
  check('dup-1: what changes, old → new', bu.figures.map((x) => `${x.label} ${x.was}→${x.now}`).join('; ') === 'Energy (kcal) 93→99; Serving 150 g→125 g' && bu.title === 'Update your saved Tesco Greek Style Yogurt?', bu)
  const ls = likelySame(saved, { n: 'Greek yogurt', k: 93, p: 5.6, c: 4.9, f: 5.7, g: 150 }, 'typed')
  check('dup-2: typed reads "New", barcode row while either has one', ls.theirs === 'New' && ls.rows.map((r) => r.label).join() === 'Energy (kcal),Protein,Serving,Barcode ends' && ls.rows[3].theirs === '—')
  check('barcode end and origin', barcodeEnd('5000000000017') === '…0017' && originLine({ ...saved, src: 'off:1' }) === 'From Open Food Facts · barcode …0017')
  const other: Food = { ...saved, id: '33333333-3333-4333-8333-333333333333', n: 'Greek Style Yogurt Tesco', barcode: undefined }
  const sd = st(); sd.days[YDAY].foods.push(e(other.n, 140, 'snack'), e(other.n, 140, 'snack'))
  const sf = sameFood(sd, DAY, [saved, other])
  check('dup-4: keeps the one with more logs', sf.defaultKeep === 1 && sf.logs.join() === '0,2')
  check('dup-4: what keeping does', sf.outcome(1).what === 'Tesco Greek Style Yogurt has no logs to move.' && sf.outcome(0).what.startsWith('The 2 logs of Greek Style Yogurt Tesco move to Tesco Greek Style Yogurt.'), sf.outcome(0).what)
  check('dup-4: barcode switch only when the dropped one has a different barcode', sf.outcome(1).switchable && !sf.outcome(0).switchable)
  return bad
}
