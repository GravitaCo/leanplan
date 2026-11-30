/**
 * React glue for the built-in food registry (src/core/data/foodDb.ts), which a food pack can swap
 * (lib/platform/foodPack.ts).
 *
 * - useFoodsRevision(): a number that changes on every swap; add it to the deps of anything memoised
 *   over the built-in foods (allFoods, search indexes), so it rebuilds.
 * - useHoldFoods(): call at the top of a food sheet. While any sheet is mounted no swap happens, so
 *   `allFoods` indexes (isMine, mineIndex) stay right while it's open.
 */
import { useLayoutEffect, useSyncExternalStore } from 'react'
import { foodsRevision, holdFoods, subscribeFoods } from '@/core/data/foodDb'

export const useFoodsRevision = (): number => useSyncExternalStore(subscribeFoods, foodsRevision, foodsRevision)

export function useHoldFoods(): void {
  // a layout effect, so the hold is in place before anything async can run after this render
  useLayoutEffect(() => holdFoods(), [])
}
