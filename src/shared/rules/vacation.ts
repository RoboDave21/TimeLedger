import type { AppData, Hc, IsoDate } from '../types'
import { entriesInRange, makeDayContext } from './context'
import { computeDay } from './dayComputation'
import { vacationYearOf, vacationYearRange, vacationYearStart } from './vacationYear'

/**
 * Vacation account of one vacation year (see `vacationYear.ts`; with the
 * default start 1 January it is the calendar year).
 */

/** Largest entitlement or carry-over: 999 hours (the Settings fields and the SAP check fix). */
export const MAX_VACATION_HC = 99900

export interface VacationSummary {
  /** Calendar year the vacation year starts in (the carry-over key). */
  startYear: number
  /** First and last day of the vacation year. */
  from: IsoDate
  to: IsoDate
  entitlementHc: Hc
  carryOverHc: Hc
  /** Sum of vacation adjustments dated in the vacation year. */
  adjustmentHc: Hc
  /** Vacation hours on days <= today. */
  takenHc: Hc
  /** Vacation hours on days > today. */
  plannedHc: Hc
  /** entitlement + carryOver + adjustment - taken - planned */
  remainingHc: Hc
}

/** Sum of vacation adjustments dated from `from` to `to`. */
function adjustmentsBetween(data: AppData, from: IsoDate, to: IsoDate): Hc {
  let sum = 0
  for (const adj of data.adjustments.vacation) {
    if (adj.date >= from && adj.date <= to) sum += adj.hc
  }
  return sum
}

/** The account of the vacation year starting in `startYear`. */
export function vacationSummary(data: AppData, startYear: number, today: IsoDate): VacationSummary {
  const { from, to } = vacationYearRange(startYear, vacationYearStart(data.settings.vacation))
  const entitlementHc = data.settings.vacation.entitlementHcPerYear
  const carryOverHc = data.settings.vacation.carryOverHcByYear[String(startYear)] ?? 0
  const adjustmentHc = adjustmentsBetween(data, from, to)

  const ctx = makeDayContext(data, today)
  let takenHc = 0
  let plannedHc = 0
  for (const entry of entriesInRange(data, from, to)) {
    // A vacation absence or vacation intervals ("12:00-16:15 Vacation").
    const hc = computeDay(entry.date, entry, ctx).vacationHc
    if (hc === 0) continue
    if (entry.date <= today) takenHc += hc
    else plannedHc += hc
  }

  return {
    startYear,
    from,
    to,
    entitlementHc,
    carryOverHc,
    adjustmentHc,
    takenHc,
    plannedHc,
    remainingHc: entitlementHc + carryOverHc + adjustmentHc - takenHc - plannedHc
  }
}

/** The account of the vacation year containing `date`. */
export function vacationSummaryAt(data: AppData, date: IsoDate, today: IsoDate): VacationSummary {
  return vacationSummary(
    data,
    vacationYearOf(date, vacationYearStart(data.settings.vacation)),
    today
  )
}

/**
 * Remaining vacation at the end of `date`: entitlement + carry-over into the
 * vacation year containing `date` + vacation adjustments dated from its start
 * up to `date` - vacation hours of the days from its start up to `date`
 * (planned days after it do not count). Used to compare with "Resturlaub" of
 * the SAP time statement at the end of a period.
 */
export function vacationRemainingAt(data: AppData, date: IsoDate, today: IsoDate): Hc {
  const start = vacationYearStart(data.settings.vacation)
  const startYear = vacationYearOf(date, start)
  const { from } = vacationYearRange(startYear, start)
  let remaining =
    data.settings.vacation.entitlementHcPerYear +
    (data.settings.vacation.carryOverHcByYear[String(startYear)] ?? 0) +
    adjustmentsBetween(data, from, date)
  const ctx = makeDayContext(data, today)
  for (const entry of entriesInRange(data, from, date)) {
    remaining -= computeDay(entry.date, entry, ctx).vacationHc
  }
  return remaining
}
