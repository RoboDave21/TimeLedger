import { toIsoDate } from '../calendar/dates'
import type { AppData, Hc, IsoDate } from '../types'
import { entriesInRange, makeDayContext } from './context'
import { computeDay } from './dayComputation'

/** Vacation account of one calendar year. */

export interface VacationSummary {
  entitlementHc: Hc
  carryOverHc: Hc
  /** Sum of vacation adjustments dated in the year. */
  adjustmentHc: Hc
  /** Vacation hours on days <= today. */
  takenHc: Hc
  /** Vacation hours on days > today. */
  plannedHc: Hc
  /** entitlement + carryOver + adjustment - taken - planned */
  remainingHc: Hc
}

export function vacationSummary(data: AppData, year: number, today: IsoDate): VacationSummary {
  const from = toIsoDate(year, 1, 1)
  const to = toIsoDate(year, 12, 31)
  const entitlementHc = data.settings.vacation.entitlementHcPerYear
  const carryOverHc = data.settings.vacation.carryOverHcByYear[String(year)] ?? 0
  let adjustmentHc = 0
  for (const adj of data.adjustments.vacation) {
    if (adj.date >= from && adj.date <= to) adjustmentHc += adj.hc
  }

  const ctx = makeDayContext(data, today)
  let takenHc = 0
  let plannedHc = 0
  for (const entry of entriesInRange(data, from, to)) {
    if (entry.absence?.type !== 'vacation') continue
    const hc = computeDay(entry.date, entry, ctx).vacationHc
    if (entry.date <= today) takenHc += hc
    else plannedHc += hc
  }

  return {
    entitlementHc,
    carryOverHc,
    adjustmentHc,
    takenHc,
    plannedHc,
    remainingHc: entitlementHc + carryOverHc + adjustmentHc - takenHc - plannedHc
  }
}

/**
 * Remaining vacation at the end of `date`: entitlement + carry-over into that
 * year + vacation adjustments dated from 1 Jan up to `date` - vacation hours of
 * the days from 1 Jan up to `date` (planned days after it do not count). Used to
 * compare with "Resturlaub" of the SAP time statement at the end of a period.
 */
export function vacationRemainingAt(data: AppData, date: IsoDate, today: IsoDate): Hc {
  const year = Number(date.slice(0, 4))
  const from = toIsoDate(year, 1, 1)
  let remaining =
    data.settings.vacation.entitlementHcPerYear +
    (data.settings.vacation.carryOverHcByYear[String(year)] ?? 0)
  for (const adj of data.adjustments.vacation) {
    if (adj.date >= from && adj.date <= date) remaining += adj.hc
  }
  const ctx = makeDayContext(data, today)
  for (const entry of entriesInRange(data, from, date)) {
    if (entry.absence?.type === 'vacation')
      remaining -= computeDay(entry.date, entry, ctx).vacationHc
  }
  return remaining
}
