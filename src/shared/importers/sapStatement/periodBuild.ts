import { isValidIsoDate, toIsoDate } from '../../calendar/dates'
import type { IsoDate, StatementPeriod } from '../../types'
import { markLateReprint } from './reprints'
import {
  isShortTimeStatus,
  summaryLabelsWithoutValue,
  summaryValues,
  transferLine,
  wageTypeLine
} from './sections'

/**
 * The parts of a period that are not the day table: a new period, the
 * totals, the lists after the day table, and the day number -> date cursor.
 */

export function newPeriod(from: IsoDate, to: IsoDate, printed: IsoDate | null): StatementPeriod {
  return {
    from,
    to,
    days: [],
    flexStartHc: null,
    flexEndHc: null,
    vacationRemainingHc: null,
    transfers: [],
    wageTypes: [],
    ...(printed ? { printed } : {})
  }
}

/**
 * After the whole file: days and periods in date order, and a late reprint's
 * "Resturlaub 0,00" marked as unknown (`markLateReprint`).
 */
export function finishPeriods(periods: StatementPeriod[]): void {
  for (const p of periods) {
    p.days.sort((a, b) => (a.date < b.date ? -1 : 1))
    markLateReprint(p)
  }
  periods.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
}

/** A line of "Summenübersicht"; returns the labels whose value could not be read. */
export function readSummaryLine(p: StatementPeriod, line: string): string[] {
  const { flexStartHc, flexEndHc, vacationRemainingHc, shortTimeHc } = summaryValues(line)
  if (flexStartHc !== undefined) p.flexStartHc = flexStartHc
  if (flexEndHc !== undefined) p.flexEndHc = flexEndHc
  if (vacationRemainingHc !== undefined) p.vacationRemainingHc = vacationRemainingHc
  if (shortTimeHc !== undefined) p.shortTimeHc = shortTimeHc
  return summaryLabelsWithoutValue(line)
}

/** A line of "Zeitumbuchungen" or "Zeitlohnarten"; false = unreadable. */
export function readListLine(
  p: StatementPeriod,
  section: 'transfers' | 'wageTypes',
  line: string
): boolean {
  if (section === 'wageTypes') {
    const w = wageTypeLine(line)
    if (w) p.wageTypes.push(w)
    return w !== null
  }
  const t = transferLine(line)
  if (!t) return false
  // "KUA Kurzarbeit" is a status from that date, not an hours transfer.
  if (isShortTimeStatus(t)) p.shortTimeSince ??= t.from
  else p.transfers.push(t)
  return true
}

/** Day number -> date: the month of the period start, the next one once the numbers restart. */
export class DayCursor {
  private year: number
  private month: number
  private lastDay = 0

  constructor(private readonly period: StatementPeriod) {
    this.year = Number(period.from.slice(0, 4))
    this.month = Number(period.from.slice(5, 7))
  }

  /**
   * The date, or null when it is not a date inside the period. Only a good
   * date moves the cursor: one bad day number ("32") does not push the
   * following days into the next month.
   */
  dateOf(dayNo: number): IsoDate | null {
    let { year, month } = this
    if (dayNo < this.lastDay) {
      month = month === 12 ? 1 : month + 1
      if (month === 1) year++
    }
    const date = toIsoDate(year, month, dayNo)
    const p = this.period
    if (!isValidIsoDate(date) || date < p.from || date > p.to) return null
    this.year = year
    this.month = month
    this.lastDay = dayNo
    return date
  }
}
