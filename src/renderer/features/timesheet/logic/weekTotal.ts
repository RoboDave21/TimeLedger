/**
 * Turning a project's week total (typed into the last column) into hours per
 * day. Only days with worked hours take part; each day can take at most its
 * free hours (worked minus what the other projects have on that day); the
 * spreading itself is distributeTotal (@shared/stats).
 */
import { distributeTotal } from '@shared/stats'
import type { Hc, IsoDate } from '@shared/types'

export interface WeekTotalDay {
  date: IsoDate
  workedHc: Hc
  /** Hours of all other projects on this day. */
  othersHc: Hc
}

export interface WeekTotalPlan {
  /** New hours of the project per day (0 = remove), same order as the input. */
  values: { date: IsoDate; hc: Hc }[]
  /** Part of the total that did not fit into the free hours. */
  shortHc: Hc
  /** Free hours of the week for this project (what would fit). */
  freeHc: Hc
}

export function planWeekTotal(days: readonly WeekTotalDay[], totalHc: Hc): WeekTotalPlan {
  const free = days.map((d) => (d.workedHc > 0 ? Math.max(0, d.workedHc - d.othersHc) : 0))
  const result = distributeTotal(free, totalHc)
  return {
    values: days.map((d, i) => ({ date: d.date, hc: result.values[i] })),
    shortHc: result.shortHc,
    freeHc: free.reduce((a, b) => a + b, 0)
  }
}
