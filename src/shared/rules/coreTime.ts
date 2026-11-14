import type { ClockRange, DayEntry, Hc, TimeInterval } from '../types'
import { uncoveredParts } from './clockRanges'

/**
 * Core time ("Kernzeit"): the parts of the day's core windows that no clocked
 * interval covers. Information only - it never changes credited hours,
 * flextime or overtime. See docs/features/time-rules.md ("Core time").
 */

export interface CoreGapInput {
  entry: DayEntry | undefined
  /** The day's core windows (settings.timeRules.coreTimeByWeekday[weekday]). */
  windows: readonly ClockRange[]
  /** The day's target hours (0 on public holidays and days without a schedule). */
  targetHc: Hc
}

function closedIntervals(intervals: readonly TimeInterval[]): ClockRange[] {
  return intervals.flatMap((iv) =>
    iv.end !== null && iv.end > iv.start ? [{ start: iv.start, end: iv.end }] : []
  )
}

/**
 * Uncovered pieces of the core time, or [] when the day gets no hint: no
 * core windows, no target hours (holiday, weekend), an absence of any kind
 * (whole or part of the day), no clocked times, or an interval without an end
 * yet (the day is still running). Every kind of interval covers - office,
 * home office, doctor's visit and a recorded flextime interval alike.
 */
export function coreTimeGaps({ entry, windows, targetHc }: CoreGapInput): ClockRange[] {
  if (windows.length === 0 || targetHc <= 0 || !entry || entry.absence) return []
  if (entry.intervals.some((iv) => iv.end === null)) return []
  const cover = closedIntervals(entry.intervals)
  if (cover.length === 0) return []
  return windows.flatMap((w) => uncoveredParts(w, cover))
}
