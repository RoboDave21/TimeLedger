/**
 * Editing the core time windows of one weekday (Settings > Time rules):
 * replace, add or remove a window. The result is sorted by start; whether it
 * is valid (each window ends after it starts, no overlaps, at most
 * MAX_CORE_WINDOWS) is checked by checkTimeRules before anything is saved.
 */
import type { ClockMinutes, ClockRange, PerWeekday } from '@shared/types'

/** At most this many core time windows per day. */
export const MAX_CORE_WINDOWS = 3

/** Last clock time a window can end (23:59). */
const DAY_END: ClockMinutes = 24 * 60 - 1
/** A new window on an empty day. */
const FIRST_WINDOW: ClockRange = { start: 8 * 60 + 30, end: 11 * 60 + 30 }
/** A further window starts this long after the last one ends and lasts as long. */
const NEXT_GAP = 60

function sorted(windows: readonly ClockRange[]): ClockRange[] {
  return [...windows].sort((a, b) => a.start - b.start || a.end - b.end)
}

function withDay(
  all: PerWeekday<ClockRange[]>,
  weekday: number,
  windows: ClockRange[]
): PerWeekday<ClockRange[]> {
  const next = all.map((w) => [...w]) as PerWeekday<ClockRange[]>
  next[weekday] = sorted(windows)
  return next
}

/** Window `index` of `weekday` with a new start or end. */
export function setCoreWindow(
  all: PerWeekday<ClockRange[]>,
  weekday: number,
  index: number,
  patch: Partial<ClockRange>
): PerWeekday<ClockRange[]> {
  const windows = all[weekday].map((w, i) => (i === index ? { ...w, ...patch } : w))
  return withDay(all, weekday, windows)
}

export function removeCoreWindow(
  all: PerWeekday<ClockRange[]>,
  weekday: number,
  index: number
): PerWeekday<ClockRange[]> {
  return withDay(
    all,
    weekday,
    all[weekday].filter((_, i) => i !== index)
  )
}

/**
 * The window "Add" would create: 08:30-11:30 on an empty day, otherwise one
 * hour starting an hour after the last window. null when the day is full or
 * no hour is left before midnight.
 */
export function nextCoreWindow(windows: readonly ClockRange[]): ClockRange | null {
  if (windows.length >= MAX_CORE_WINDOWS) return null
  if (windows.length === 0) return { ...FIRST_WINDOW }
  const lastEnd = Math.max(...windows.map((w) => w.end))
  const start = lastEnd + NEXT_GAP
  const end = start + NEXT_GAP
  return end <= DAY_END ? { start, end } : null
}

export function addCoreWindow(
  all: PerWeekday<ClockRange[]>,
  weekday: number
): PerWeekday<ClockRange[]> | null {
  const next = nextCoreWindow(all[weekday])
  return next ? withDay(all, weekday, [...all[weekday], next]) : null
}

/** Problems of the core time windows, checked per day. */
export function coreTimeProblem(
  all: readonly (readonly ClockRange[])[]
): 'coreOrder' | 'coreOverlap' | 'coreCount' | null {
  for (const day of all) {
    if (day.length > MAX_CORE_WINDOWS) return 'coreCount'
    if (day.some((w) => !(w.start < w.end) || w.start < 0 || w.end > DAY_END + 1))
      return 'coreOrder'
    const s = sorted(day)
    for (let i = 1; i < s.length; i++) if (s[i].start < s[i - 1].end) return 'coreOverlap'
  }
  return null
}
