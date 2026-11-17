/**
 * A week cut by a month boundary shows the neighbouring month's days too
 * (set apart; they do not count in this month's sums). Each of those days
 * belongs to the other part of the week - the other month's week segment -
 * so "fill the rest" on it is capped by that part's rest, never by this
 * one's: the same amount as in its own month (@shared/stats fillDayAmount).
 */
import { bookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { summarizeSegmentDays } from '@shared/stats'
import type { Allocation, DayEntry, Hc } from '@shared/types'

// The rest does not depend on the booking state.
const NO_BOOKINGS = bookedIndex({ records: [] })

/**
 * Rest of a week segment (worked minus day and week-level project hours),
 * from the 7 computed days and entries of its ISO week.
 */
export function partRestHc(
  part: WeekSegment,
  weekDays: readonly DayComputed[],
  weekEntries: readonly (DayEntry | undefined)[],
  weekAllocations: readonly Allocation[]
): Hc {
  const idx = weekDays.flatMap((d, i) => (part.dates.includes(d.date) ? [i] : []))
  return summarizeSegmentDays({
    segment: part,
    days: idx.map((i) => weekDays[i]),
    entries: idx.map((i) => weekEntries[i]),
    weekAllocations,
    booked: NO_BOOKINGS
  }).restHc
}

/**
 * Per visible day: the rest of the segment the day belongs to - this
 * segment's for its own days, the other part's for the neighbouring month's.
 */
export function restCapsHc(inSegment: readonly boolean[], ownRestHc: Hc, otherRestHc: Hc): Hc[] {
  return inSegment.map((own) => (own ? ownRestHc : otherRestHc))
}
