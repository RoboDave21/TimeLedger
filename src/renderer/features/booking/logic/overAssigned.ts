/**
 * Week segments of a period with more hours on projects than worked - the
 * one real error before booking (shown with the filled danger style).
 */
import type { BookedIndex } from '@shared/booking'
import { addDays, weekSegmentOf, type WeekSegment } from '@shared/calendar'
import { summarizeSegment } from '@shared/stats'
import type { AppData, DateRange, Hc, IsoDate } from '@shared/types'

export interface OverAssignedWeek {
  segment: WeekSegment
  overHc: Hc
}

/** Every segment touching the range whose assigned hours exceed its worked hours. */
export function overAssignedWeeks(
  data: AppData,
  range: DateRange,
  today: IsoDate,
  index: BookedIndex
): OverAssignedWeek[] {
  const out: OverAssignedWeek[] = []
  for (let date = range.from; date <= range.to;) {
    const segment = weekSegmentOf(date)
    const summary = summarizeSegment(data, segment, today, index)
    if (summary.overAssignedHc > 0) out.push({ segment, overHc: summary.overAssignedHc })
    date = addDays(segment.range.to, 1)
  }
  return out
}
