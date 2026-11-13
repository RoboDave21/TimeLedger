/**
 * Which weeks start expanded when a month is opened: the week containing
 * today if it belongs to this month, otherwise the earliest week that has
 * worked hours and is not fully booked yet; all other weeks start collapsed.
 */
import { addDays } from '@shared/calendar'
import type { Hc, IsoDate } from '@shared/types'

export interface WeekState {
  monday: IsoDate
  workedHc: Hc
  /** Everything on projects in this week is booked in SAP. */
  fullyBooked: boolean
}

export function defaultExpandedWeeks(weeks: readonly WeekState[], today: IsoDate): IsoDate[] {
  const current = weeks.find((w) => today >= w.monday && today <= addDays(w.monday, 6))
  if (current) return [current.monday]
  const open = weeks.find((w) => w.workedHc > 0 && !w.fullyBooked)
  return open ? [open.monday] : []
}
