/**
 * Which years the Vacation section lists for carry-over: every year that has
 * a carry-over, a vacation correction or a vacation day, plus the current and
 * the next year. And the "in days" figure of an hours value.
 */
import type { AppData, Hc } from '@shared/types'

export function vacationYears(data: AppData, currentYear: number): number[] {
  const years = new Set<number>([currentYear, currentYear + 1])
  for (const [year, hc] of Object.entries(data.settings.vacation.carryOverHcByYear))
    if (hc !== 0) years.add(Number(year))
  for (const adj of data.adjustments.vacation) years.add(Number(adj.date.slice(0, 4)))
  for (const [year, days] of Object.entries(data.days)) {
    if (Object.values(days).some((e) => e.absence?.type === 'vacation')) years.add(Number(year))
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
