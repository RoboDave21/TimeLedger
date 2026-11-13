import { bookedIndex, type BookedIndex } from '../booking/booked'
import { addDays } from '../calendar/dates'
import { weekSegmentOf, type WeekSegment } from '../calendar/monthSegments'
import { getDayEntry, getWeekAllocations } from '../rules/context'
import type { DayComputed } from '../rules/dayComputation'
import { computeRange } from '../rules/range'
import type { AppData, DateRange, IsoDate } from '../types'
import { summarizeSegmentDays, type SegmentSummary } from './segmentSummary'

/**
 * The week segments of any date range (a year, a month, a custom range) and
 * their summaries, so a range adds up exactly like the Timesheet's month
 * panel: a calendar month gives the same segments as `weekSegmentsOfMonth`.
 * A segment cut by the range keeps only the range's days. Week-level hours
 * are dated on the segment start, so they count only when that start lies in
 * the range (the same rule as everywhere else).
 */

/** The segments of `range` in order, each cut to the days inside the range. */
export function segmentsInRange(range: DateRange): WeekSegment[] {
  const out: WeekSegment[] = []
  for (let date = range.from; date <= range.to;) {
    const full = weekSegmentOf(date)
    const dates = full.dates.filter((d) => d >= range.from && d <= range.to)
    out.push({
      ...full,
      dates,
      range: { from: dates[0], to: dates[dates.length - 1] },
      partial: full.partial || dates.length < full.dates.length
    })
    date = addDays(full.range.to, 1)
  }
  return out
}

export interface RangeSegments {
  /** Every day of the range computed, in order. */
  days: DayComputed[]
  /** One summary per segment of the range (see segmentsInRange). */
  segments: SegmentSummary[]
}

/** Computes the range once and summarises each of its segments. */
export function summarizeRangeSegments(
  data: AppData,
  range: DateRange,
  today: IsoDate,
  booked: BookedIndex = bookedIndex(data.bookings)
): RangeSegments {
  const days = computeRange(data, range, today)
  const byDate = new Map(days.map((d) => [d.date, d]))
  const segments = segmentsInRange(range).map((segment) => {
    // A segment cut at the range start does not own its week-level hours.
    const ownsWeekHours = weekSegmentOf(segment.dates[0]).range.from === segment.range.from
    return summarizeSegmentDays({
      segment,
      days: segment.dates.map((d) => byDate.get(d) as DayComputed),
      entries: segment.dates.map((d) => getDayEntry(data, d)),
      weekAllocations: ownsWeekHours ? getWeekAllocations(data, segment.range.from) : [],
      booked
    })
  })
  return { days, segments }
}
