import { endOfMonth } from '../calendar/dates'
import { vacationRemainingAt } from '../rules/vacation'
import { vacationYearOf, vacationYearRange, vacationYearStart } from '../rules/vacationYear'
import type { AppData, IsoDate } from '../types'
import { CHAIN_TOLERANCE_HC, type VacationChainYear } from './chainTypes'

/**
 * Remaining vacation per vacation year (Settings > Vacation: its start day),
 * TimeLedger next to SAP's "Resturlaub" (`sapBalances.json`). A year is
 * compared at the end of its last month SAP has - the year's end for a
 * complete year, the latest statement for the running one - so "taken"
 * counts the vacation days up to that date. TimeLedger's rest is
 * `vacationRemainingAt` (the SAP check's figure); taken is what makes
 * carry-over + entitlement + corrections - taken = rest. Each year's
 * carry-over is stored on its own, so a difference never runs into the
 * next year.
 */

/** Months SAP has a remaining vacation for, sorted. */
function sapVacationMonths(data: AppData): string[] {
  return Object.values(data.sapBalances)
    .filter((b) => b.vacationRemainingHc !== null)
    .map((b) => b.month)
    .sort()
}

/** One vacation year, compared at the end of `sapMonth`. */
function chainYear(
  data: AppData,
  startYear: number,
  months: readonly string[],
  today: IsoDate
): VacationChainYear {
  const { vacation } = data.settings
  const start = vacationYearStart(vacation)
  const { from, to } = vacationYearRange(startYear, start)
  // A month belongs to the vacation year its last day lies in.
  const inYear = months.filter((m) => vacationYearOf(endOfMonth(`${m}-01`), start) === startYear)
  const sapMonth = inYear.at(-1) ?? null
  const compareDate = sapMonth ? endOfMonth(`${sapMonth}-01`) : to
  const adjustments = data.adjustments.vacation
    .filter((a) => a.date >= from && a.date <= compareDate)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  const carryOverHc = vacation.carryOverHcByYear[String(startYear)] ?? 0
  const entitlementHc = vacation.entitlementHcPerYear
  const adjustmentHc = adjustments.reduce((s, a) => s + a.hc, 0)
  const restHc = vacationRemainingAt(data, compareDate, today)
  const sapRestHc = sapMonth ? (data.sapBalances[sapMonth]?.vacationRemainingHc ?? null) : null
  const raw = sapRestHc === null ? null : sapRestHc - restHc
  const firstMonth = from.slice(0, 7)
  return {
    startYear,
    from,
    to,
    sapFrom: inYear[0] && inYear[0] > firstMonth ? inYear[0] : null,
    sapMonth,
    compareDate,
    running: today <= to,
    carryOverHc,
    entitlementHc,
    adjustmentHc,
    adjustments,
    takenHc: carryOverHc + entitlementHc + adjustmentHc - restHc,
    restHc,
    sapRestHc,
    diffHc: raw === null ? null : Math.abs(raw) <= CHAIN_TOLERANCE_HC ? 0 : raw
  }
}

/** Every vacation year SAP has a remaining vacation in, oldest first ([] = none stored). */
export function vacationChain(data: AppData, today: IsoDate): VacationChainYear[] {
  const months = sapVacationMonths(data)
  if (months.length === 0) return []
  const start = vacationYearStart(data.settings.vacation)
  const years = new Set(months.map((m) => vacationYearOf(endOfMonth(`${m}-01`), start)))
  return [...years].sort((a, b) => a - b).map((y) => chainYear(data, y, months, today))
}
