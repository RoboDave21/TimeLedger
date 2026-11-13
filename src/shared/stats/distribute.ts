import type { Hc } from '../types'

/**
 * Spreads a total of hours over several days (e.g. a project's week total
 * typed in the timesheet). Rules, see docs/features/timesheet.md:
 *  - each day can take at most its free hours (`freeHc`; days with 0 take nothing);
 *  - the total is spread proportionally to the free hours, in steps of
 *    0.25 h (25 Hc); largest remainders get the leftover steps, so the day
 *    values add up exactly to the total (a last odd piece, e.g. 0.1 h, goes
 *    to the day with the largest remainder that still has room);
 *  - when the total is larger than all free hours together, every day gets its
 *    free hours and the rest is reported as `shortHc`.
 */

/** Granularity of a distributed value: a quarter hour. */
export const STEP_HC: Hc = 25

export interface Distribution {
  /** Hours per day, same order as the input. */
  values: Hc[]
  /** Sum of `values`. */
  assignedHc: Hc
  /** Part of the total that did not fit (0 when everything fit). */
  shortHc: Hc
}

export function distributeTotal(
  freeHc: readonly Hc[],
  totalHc: Hc,
  stepHc: Hc = STEP_HC
): Distribution {
  const free = freeHc.map((f) => Math.max(0, f))
  const sumFree = free.reduce((a, b) => a + b, 0)
  if (totalHc <= 0 || sumFree === 0) {
    return { values: free.map(() => 0), assignedHc: 0, shortHc: Math.max(0, totalHc) }
  }
  if (totalHc >= sumFree) {
    return { values: free, assignedHc: sumFree, shortHc: totalHc - sumFree }
  }

  // Floor every exact share to whole steps (never above the day's free hours).
  const exact = free.map((f) => (totalHc * f) / sumFree)
  const values = exact.map((x, i) => Math.min(free[i], Math.floor(x / stepHc) * stepHc))
  let left = totalHc - values.reduce((a, b) => a + b, 0)

  // Hand out the rest in steps, largest remainder first (ties: earlier day).
  const order = free
    .map((_, i) => i)
    .sort((a, b) => exact[b] - values[b] - (exact[a] - values[a]) || a - b)
  while (left > 0) {
    let gave = false
    for (const i of order) {
      if (left === 0) break
      const piece = Math.min(stepHc, left, free[i] - values[i])
      if (piece <= 0) continue
      values[i] += piece
      left -= piece
      gave = true
    }
    if (!gave) break // cannot happen while total < sumFree; guards against a loop
  }
  return { values, assignedHc: totalHc - left, shortHc: left }
}

/** Rounds hours to the nearest step (half up): 2337 -> 2325, 2338 -> 2350. */
export function roundToStep(hc: Hc, stepHc: Hc = STEP_HC): Hc {
  return Math.round(hc / stepHc) * stepHc
}
