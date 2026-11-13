import { bookedIndex } from '../booking/booked'
import { isSegmentStart, weekSegmentOf } from '../calendar/monthSegments'
import { getDayEntry, makeDayContext } from '../rules/context'
import { computeDay } from '../rules/dayComputation'
import type { AppData, Hc, IsoDate } from '../types'
import { summarizeSegment } from './segmentSummary'

/**
 * How much "fill the rest" adds. A day cell gets the day's own rest (worked
 * minus the day's allocations), but never more than its week segment's rest,
 * because week-level hours already cover part of the segment. The week-level
 * fill adds the segment's whole rest.
 */

// The booking state is not needed here; an empty index saves building the real one.
const EMPTY_INDEX = bookedIndex({ records: [] })

/** Hours "fill the rest" adds to a day cell: min(day rest, segment rest). */
export function fillDayAmount(data: AppData, date: IsoDate, today: IsoDate): Hc {
  const dayRest = computeDay(
    date,
    getDayEntry(data, date),
    makeDayContext(data, today)
  ).unassignedHc
  if (dayRest <= 0) return 0
  const segment = summarizeSegment(data, weekSegmentOf(date), today, EMPTY_INDEX)
  return Math.max(0, Math.min(dayRest, segment.restHc))
}

/** Hours the week-level "fill the rest" adds for the segment starting at `segmentStart`. */
export function fillWeekAmount(data: AppData, segmentStart: IsoDate, today: IsoDate): Hc {
  if (!isSegmentStart(segmentStart)) return 0
  return summarizeSegment(data, weekSegmentOf(segmentStart), today, EMPTY_INDEX).restHc
}
