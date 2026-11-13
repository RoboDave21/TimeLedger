import { addDays, eachDay } from '../calendar/dates'
import type { WeekSegment } from '../calendar/monthSegments'
import { getDayEntry, makeDayContext, weekAllocationsInRange } from '../rules/context'
import { computeDay } from '../rules/dayComputation'
import type { AppData, Hc, IsoDate } from '../types'

/**
 * "Like last week": every project gets the same share of this segment's
 * worked hours as it had in the previous ISO week (taken as a whole: day
 * allocations plus the week-level allocations of its segments). The result
 * is a set of week-level allocations - nothing is spread over the days.
 * Each project's hours = share x this segment's worked hours, rounded to
 * 0.25 h; biggest project first, the total never exceeds `capHc` (the last
 * project may get an odd remainder).
 */

/** Step for "Like last week": 0.25 h. */
export const STEP_HC: Hc = 25

/** Rounds to the nearest 0.25 h (half up). */
export function roundToStep(hc: Hc): Hc {
  return Math.round(hc / STEP_HC) * STEP_HC
}

export interface LikeLastWeekInput {
  /** Hours per project in the previous week (only projects that may be used). */
  previousByProject: ReadonlyMap<string, Hc>
  /** Worked hours of the previous week (0 = use the allocated sum as the base). */
  previousWorkedHc: Hc
  /** Worked hours of this segment. */
  thisWorkedHc: Hc
  /** Most hours the plan may assign in total (worked minus the segment's day allocations). */
  capHc: Hc
}

/** Week-level hours per project, biggest first (Map keeps the order). */
export function planLikeLastWeek(input: LikeLastWeekInput): Map<string, Hc> {
  const { previousByProject, previousWorkedHc, thisWorkedHc } = input
  let allocated = 0
  for (const hc of previousByProject.values()) allocated += hc
  const base = previousWorkedHc > 0 ? previousWorkedHc : allocated
  const out = new Map<string, Hc>()
  if (base <= 0 || thisWorkedHc <= 0) return out
  let left = Math.max(0, input.capHc)
  const sorted = [...previousByProject.entries()]
    .filter(([, hc]) => hc > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
  for (const [id, hc] of sorted) {
    const total = Math.min(left, roundToStep((hc * thisWorkedHc) / base))
    if (total <= 0) continue
    out.set(id, total)
    left -= total
  }
  return out
}

export interface LikeLastWeekSource {
  /** Hours per active project in the previous ISO week (day + week-level). */
  previousByProject: Map<string, Hc>
  /** Worked hours (without doctor's visits) of the previous ISO week. */
  previousWorkedHc: Hc
}

/** What "Like last week" copies for `segment`: the ISO week before the segment's week. */
export function likeLastWeekSource(
  data: AppData,
  segment: WeekSegment,
  today: IsoDate
): LikeLastWeekSource {
  const from = addDays(segment.monday, -7)
  const to = addDays(segment.monday, -1)
  const active = new Set(
    data.projects.projects.filter((p) => p.status === 'active').map((p) => p.id)
  )
  const previousByProject = new Map<string, Hc>()
  const add = (projectId: string, hc: Hc): void => {
    if (hc <= 0 || !active.has(projectId)) return
    previousByProject.set(projectId, (previousByProject.get(projectId) ?? 0) + hc)
  }
  const ctx = makeDayContext(data, today)
  let previousWorkedHc = 0
  for (const date of eachDay({ from, to })) {
    const entry = getDayEntry(data, date)
    previousWorkedHc += computeDay(date, entry, ctx).workOnlyHc
    for (const a of entry?.allocations ?? []) add(a.projectId, a.hc)
  }
  for (const w of weekAllocationsInRange(data, from, to)) {
    for (const a of w.allocations) add(a.projectId, a.hc)
  }
  return { previousByProject, previousWorkedHc }
}
