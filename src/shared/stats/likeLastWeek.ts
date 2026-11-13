import type { Hc } from '../types'
import { distributeTotal, roundToStep } from './distribute'

/**
 * "Like last week": every project gets the same share of this week's worked
 * hours as it had last week. Project week total = share x this week's worked
 * hours, rounded to 0.25 h; each total is then spread over the days with the
 * distribution rule (distributeTotal), biggest project first, each day's free
 * hours shrinking as projects are placed. Existing allocations of this week
 * are replaced, so they are not counted as taken.
 */

export interface LikeLastWeekInput {
  /** Hours per project in the previous week (only projects that may be used). */
  previousByProject: ReadonlyMap<string, Hc>
  /** Worked hours of the previous week (0 = use the allocated sum as the base). */
  previousWorkedHc: Hc
  /** Worked hours per day of this week (the days that can take hours). */
  workedByDay: readonly Hc[]
}

export interface LikeLastWeekPlan {
  /** projectId -> hours per day (same order as workedByDay). */
  byProject: Map<string, Hc[]>
  /** projectId -> week total that was aimed for. */
  totals: Map<string, Hc>
}

/** Week totals per project, biggest first. */
export function likeLastWeekTotals(
  previousByProject: ReadonlyMap<string, Hc>,
  previousWorkedHc: Hc,
  thisWorkedHc: Hc
): Map<string, Hc> {
  let allocated = 0
  for (const hc of previousByProject.values()) allocated += hc
  const base = previousWorkedHc > 0 ? previousWorkedHc : allocated
  const out = new Map<string, Hc>()
  if (base <= 0 || thisWorkedHc <= 0) return out
  const sorted = [...previousByProject.entries()]
    .filter(([, hc]) => hc > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
  for (const [id, hc] of sorted) {
    const total = roundToStep((hc * thisWorkedHc) / base)
    if (total > 0) out.set(id, total)
  }
  return out
}

export function planLikeLastWeek(input: LikeLastWeekInput): LikeLastWeekPlan {
  const thisWorked = input.workedByDay.reduce((a, b) => a + b, 0)
  const totals = likeLastWeekTotals(input.previousByProject, input.previousWorkedHc, thisWorked)
  const free = input.workedByDay.map((w) => Math.max(0, w))
  const byProject = new Map<string, Hc[]>()
  for (const [id, total] of totals) {
    const { values } = distributeTotal(free, total)
    values.forEach((v, i) => (free[i] -= v))
    if (values.some((v) => v > 0)) byProject.set(id, values)
  }
  return { byProject, totals }
}
