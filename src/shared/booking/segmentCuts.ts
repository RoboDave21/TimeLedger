import { addDays } from '../calendar/dates'
import { weekSegmentOf, type WeekSegment } from '../calendar/monthSegments'
import { getWeekAllocations } from '../rules/context'
import type { AppData, DateRange, Hc } from '../types'

/**
 * Week segments with week-level ("whole week") hours that a booking period
 * cuts through. Week-level hours are dated on the segment start, so they
 * belong entirely to the period containing that date (`countedHere`) and to
 * no other - a day or custom period that covers only part of the segment
 * would otherwise look like it lost or gained hours.
 */

export interface CutSegment {
  segment: WeekSegment
  /** Sum of the segment's week-level hours. */
  weekHc: Hc
  /** True when the segment start lies in the period, so the hours are in its table. */
  countedHere: boolean
}

export function cutSegmentsWithWeekHours(data: AppData, range: DateRange): CutSegment[] {
  const out: CutSegment[] = []
  for (let date = range.from; date <= range.to;) {
    const segment = weekSegmentOf(date)
    const { from, to } = segment.range
    if (from < range.from || to > range.to) {
      const weekHc = getWeekAllocations(data, from).reduce((s, a) => s + a.hc, 0)
      if (weekHc > 0) out.push({ segment, weekHc, countedHere: from >= range.from })
    }
    date = addDays(to, 1)
  }
  return out
}
