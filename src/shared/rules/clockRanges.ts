import type { ClockMinutes, ClockRange, Minutes } from '../types'

/**
 * Small helpers for spans of a day (ClockRange): the parts of an interval
 * outside the frame time, joining touching pieces for display, and the parts
 * of a window that no interval covers (core time). Pure, no rules here.
 */

/** Total length of the ranges in minutes (overlaps count twice, like the day rules). */
export function rangesMinutes(ranges: readonly ClockRange[]): Minutes {
  let sum = 0
  for (const r of ranges) sum += r.end - r.start
  return sum
}

/**
 * The parts of [start, end] before `frameStart` and after `frameEnd`
 * (null = no limit on that side). Empty when the interval lies inside.
 */
export function outsideFrame(
  start: ClockMinutes,
  end: ClockMinutes,
  frameStart: ClockMinutes | null,
  frameEnd: ClockMinutes | null
): ClockRange[] {
  const out: ClockRange[] = []
  if (frameStart !== null && start < frameStart) {
    out.push({ start, end: Math.min(end, frameStart) })
  }
  if (frameEnd !== null && end > frameEnd) {
    out.push({ start: Math.max(start, frameEnd), end })
  }
  return out
}

/**
 * Sorted by start, with ranges that touch end-to-start joined ("06:00-06:30"
 * and "06:30-06:45" become "06:00-06:45"). Overlapping ranges (broken clock
 * times) are kept apart so their minutes still add up the same.
 */
export function joinTouching(ranges: readonly ClockRange[]): ClockRange[] {
  const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end)
  const out: ClockRange[] = []
  for (const r of sorted) {
    const last = out[out.length - 1]
    if (last && last.end === r.start) last.end = r.end
    else out.push({ ...r })
  }
  return out
}

/** The parts of `window` that none of `cover` overlaps, in order. */
export function uncoveredParts(window: ClockRange, cover: readonly ClockRange[]): ClockRange[] {
  const sorted = [...cover].sort((a, b) => a.start - b.start)
  const out: ClockRange[] = []
  let from = window.start
  for (const c of sorted) {
    if (c.end <= from) continue
    if (c.start >= window.end) break
    if (c.start > from) out.push({ start: from, end: c.start })
    from = Math.max(from, c.end)
    if (from >= window.end) break
  }
  if (from < window.end) out.push({ start: from, end: window.end })
  return out
}
