import { weekRange } from '../../calendar/isoWeek'
import type { Hc, IsoDate, StatementDay, StatementPeriod } from '../../types'
import type { DayValues } from './dayLine'

/**
 * The "Wochensumme" self-check of the day table: the sums of target, credited
 * time and flextime of the days read since the last week total must equal the
 * printed totals - otherwise the figures were probably read from the wrong
 * columns. SAP's flextime total also holds transfers dated on a day without a
 * day line (a transfer on a Saturday month end), and the transfers come after
 * the day table, so the check runs once the whole period has been read.
 */

const TOLERANCE_HC = 1

export interface WeekSums {
  target: Hc
  credited: Hc
  flex: Hc
  last: IsoDate | null
}

/** A week total line waiting for the check. */
export interface PendingWeekSum {
  period: StatementPeriod
  lineNo: number
  line: string
  sums: WeekSums
  printed: DayValues
}

export function emptyWeek(): WeekSums {
  return { target: 0, credited: 0, flex: 0, last: null }
}

export function addDayToWeek(week: WeekSums, day: StatementDay): void {
  week.target += day.targetHc ?? 0
  week.credited += day.creditedHc ?? 0
  week.flex += day.flexHc ?? 0
  week.last = day.date
}

/** Transfers of the week (Monday to Sunday of its last day) dated on a day without a day line. */
function transfersWithoutDayLine(period: StatementPeriod, last: IsoDate): Hc {
  const { from, to } = weekRange(last)
  const listed = new Set(period.days.map((d) => d.date))
  return period.transfers
    .filter((t) => t.from >= from && t.from <= to && !listed.has(t.from))
    .reduce((sum, t) => sum + t.hc, 0)
}

/** Does the printed week total disagree with the days read (and the week's extra transfers)? */
export function weekSumMismatch(w: PendingWeekSum): boolean {
  const { sums, printed } = w
  if (sums.last === null) return false
  const off = (sum: Hc, value: Hc | undefined): boolean =>
    value !== undefined && Math.abs(sum - value) > TOLERANCE_HC
  const flex = sums.flex + transfersWithoutDayLine(w.period, sums.last)
  return (
    off(sums.target, printed.target) ||
    off(sums.credited, printed.credited) ||
    off(flex, printed.flex)
  )
}
