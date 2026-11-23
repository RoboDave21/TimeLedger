import type { WeekSegment } from '../../calendar/monthSegments'
import { getDayEntry, makeDayContext } from '../../rules/context'
import { computeDay } from '../../rules/dayComputation'
import type { AppData, Hc, IsoDate } from '../../types'
import type { SapSpreadBasis } from './types'

/**
 * Spreading an SAP total over week parts without losing a hundredth: each
 * part gets its share by weight, rounded down, and the hundredths left over
 * go to the parts with the largest remainders (ties: the earlier part). So
 * the parts always add up exactly to the total, and the same input always
 * gives the same result.
 */
export function spreadHc(totalHc: Hc, weights: readonly number[]): Hc[] {
  if (!Number.isSafeInteger(totalHc) || totalHc < 0) throw new Error(`Bad total: ${totalHc}`)
  const sum = weights.reduce((s, w) => s + w, 0)
  if (weights.some((w) => !Number.isSafeInteger(w) || w < 0)) throw new Error('Bad weights')
  if (sum === 0) {
    if (totalHc === 0) return weights.map(() => 0)
    throw new Error('Nothing to spread by')
  }
  const parts = weights.map((w) => Math.floor((totalHc * w) / sum))
  let left = totalHc - parts.reduce((s, p) => s + p, 0)
  const order = weights
    .map((w, i) => ({ i, rest: (totalHc * w) % sum }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i)
  for (const { i } of order) {
    if (left === 0) break
    parts[i]++
    left--
  }
  return parts
}

export interface SegmentWeights {
  /** Worked hours ("Ist") per part. */
  istHc: Hc[]
  /** What the parts are weighted by. */
  weights: number[]
  basis: SapSpreadBasis
}

/**
 * The weights of the week parts: their worked hours (Ist). When none of them
 * has any (a month not recorded yet), their target hours; when those are 0
 * too, their number of days.
 */
export function segmentWeights(
  data: AppData,
  segments: readonly WeekSegment[],
  today: IsoDate
): SegmentWeights {
  const ctx = makeDayContext(data, today)
  const istHc: Hc[] = []
  const targetHc: Hc[] = []
  for (const segment of segments) {
    let worked = 0
    let target = 0
    for (const date of segment.dates) {
      const day = computeDay(date, getDayEntry(data, date), ctx)
      worked += day.workOnlyHc
      target += day.effectiveTargetHc
    }
    istHc.push(worked)
    targetHc.push(target)
  }
  const positive = (list: Hc[]) => list.some((v) => v > 0)
  if (positive(istHc)) return { istHc, weights: istHc, basis: 'worked' }
  if (positive(targetHc)) return { istHc, weights: targetHc, basis: 'target' }
  return { istHc, weights: segments.map((s) => s.dates.length), basis: 'days' }
}
