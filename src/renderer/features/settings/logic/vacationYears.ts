/**
 * Which vacation years the Vacation section lists for carry-over: every
 * vacation year that has a carry-over, a vacation correction or a vacation
 * day, plus the current and the next one. A vacation year is named by the
 * calendar year it starts in (`vacationYear.ts`). And the "in days" figure of
 * an hours value.
 */
import { vacationYearOf, vacationYearStart } from '@shared/rules'
import type { AppData, Hc } from '@shared/types'

export function vacationYears(data: AppData, currentStartYear: number): number[] {
  const start = vacationYearStart(data.settings.vacation)
  const years = new Set<number>([currentStartYear, currentStartYear + 1])
  for (const [year, hc] of Object.entries(data.settings.vacation.carryOverHcByYear))
    if (hc !== 0) years.add(Number(year))
  for (const adj of data.adjustments.vacation) years.add(vacationYearOf(adj.date, start))
  for (const days of Object.values(data.days)) {
    for (const e of Object.values(days))
      if (e.absence?.type === 'vacation') years.add(vacationYearOf(e.date, start))
  }
  return [...years].filter((y) => Number.isInteger(y)).sort((a, b) => a - b)
}

/**
 * Hours expressed in days of `dayHc` (the Monday target), in tenths of a day
 * from integer maths (format with one decimal); null when a day has no hours.
 */
export function daysTenths(hc: Hc, dayHc: Hc): number | null {
  return dayHc > 0 ? Math.round((hc * 10) / dayHc) : null
}
