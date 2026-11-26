import { bookedIndex } from '../booking/booked'
import { isSegmentStart, weekSegmentOf } from '../calendar/monthSegments'
import type { AppData, Hc, IsoDate } from '../types'
import { summarizeSegment } from './segmentSummary'
import { dayCoverOf } from './weekCover'

/**
 * How much "fill the rest" adds. A day cell gets the day's open rest - its
 * own rest after the segment's week-level hours covered what they cover
 * (weekCover.ts), the figure the rest row shows - but never more than the
 * segment's rest, so a fill never pushes the segment over its worked hours
 * (another day of it may be over-assigned). The week-level fill adds the
 * segment's whole rest.
 */

// The booking state is not needed here; an empty index saves building the real one.
const EMPTY_INDEX = bookedIndex({ records: [] })

/** Hours "fill the rest" adds to a day cell: min(day's open rest, segment rest). */
export function fillDayAmount(data: AppData, date: IsoDate, today: IsoDate): Hc {
  const dayRest = dayCoverOf(data, date, today).openHc
  if (dayRest <= 0) return 0
  const segment = summarizeSegment(data, weekSegmentOf(date), today, EMPTY_INDEX)
  return Math.max(0, Math.min(dayRest, segment.restHc))
}

/** Hours the week-level "fill the rest" adds for the segment starting at `segmentStart`. */
export function fillWeekAmount(data: AppData, segmentStart: IsoDate, today: IsoDate): Hc {
  if (!isSegmentStart(segmentStart)) return 0
  return summarizeSegment(data, weekSegmentOf(segmentStart), today, EMPTY_INDEX).restHc
}
