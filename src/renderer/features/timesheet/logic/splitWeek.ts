/**
 * A week cut by a month boundary shows the neighbouring month's days too
 * (set apart; they do not count in this month's sums). Each of those days
 * belongs to the other part of the week - the other month's week segment -
 * so "fill the rest" on it is capped by that part's rest, never by this
 * one's: the same amount as in its own month (@shared/stats fillDayAmount).
 * Likewise its open rest in the rest row comes from its own part's
 * week-level hours (@shared/stats weekCover), so a day shows the same rest
 * in both months' cards.
 */
import { bookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { summarizeSegmentDays, weekCover, weekHcOf, type WeekCover } from '@shared/stats'
import type { Allocation, DayEntry, Hc, IsoDate } from '@shared/types'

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

/** The cover of a week part ("the week covers the days"), from the 7 computed days of its ISO week. */
export function partCover(
  part: WeekSegment,
  weekDays: readonly DayComputed[],
  weekAllocations: readonly Allocation[]
): WeekCover {
  // Same order as part.dates (both Monday first).
  const days = weekDays.filter((d) => part.dates.includes(d.date))
  return weekCover(days, weekHcOf(weekAllocations))
}

export interface ShownCover {
  /** Parallel to the shown days: the rest still open after the week's cover. */
  openHc: Hc[]
  /** Parallel to the shown days: what the week-level hours of the day's part cover. */
  coveredHc: Hc[]
}

/**
 * Per shown day: its open rest and covered hours, each from the cover of the
 * part the day belongs to (`parts`: a part's dates with its cover).
 */
export function shownCover(
  shown: readonly IsoDate[],
  parts: readonly { part: WeekSegment; cover: WeekCover }[]
): ShownCover {
  const of = (date: IsoDate, pick: (c: WeekCover) => Hc[]): Hc => {
    for (const { part, cover } of parts) {
      const i = part.dates.indexOf(date)
      if (i >= 0) return pick(cover)[i] ?? 0
    }
    return 0
  }
  return {
    openHc: shown.map((d) => of(d, (c) => c.openHc)),
    coveredHc: shown.map((d) => of(d, (c) => c.coveredHc))
  }
}
