/**
 * Which week segments start expanded when a month is opened: the segment
 * containing today if it is in this month, otherwise the earliest segment
 * that has worked hours and is not fully booked yet; all others start
 * collapsed. Weeks are identified by their segment start date.
 */
import type { Hc, IsoDate } from '@shared/types'

export interface WeekState {
  /** Segment start (first date of the week inside the month). */
  start: IsoDate
  /** Last date of the segment. */
  end: IsoDate
  workedHc: Hc
  /** Everything on projects in this segment is booked in SAP. */
  fullyBooked: boolean
}

export function defaultExpandedWeeks(weeks: readonly WeekState[], today: IsoDate): IsoDate[] {
  const current = weeks.find((w) => today >= w.start && today <= w.end)
  if (current) return [current.start]
  const open = weeks.find((w) => w.workedHc > 0 && !w.fullyBooked)
  return open ? [open.start] : []
}
