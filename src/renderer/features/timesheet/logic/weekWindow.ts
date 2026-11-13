/**
 * The range of weeks the timesheet has loaded: a first Monday and a count.
 * Pure; the view keeps one WeekWindow in state and grows it while scrolling.
 */
import { addDays, diffDays, mondayOf } from '@shared/calendar'
import type { IsoDate } from '@shared/types'

export interface WeekWindow {
  /** Monday of the oldest loaded week. */
  first: IsoDate
  /** Number of loaded weeks (>= 1). */
  count: number
}

/** Weeks loaded before / after the focus week when the screen opens. */
export const WEEKS_BEFORE = 8
export const WEEKS_AFTER = 2
/** Weeks added at once when the user scrolls near an end. */
export const LOAD_STEP = 6

/** Window around the week of `date`: 8 weeks before it, that week, 2 after. */
export function windowAround(
  date: IsoDate,
  before = WEEKS_BEFORE,
  after = WEEKS_AFTER
): WeekWindow {
  return { first: addDays(mondayOf(date), -7 * before), count: before + 1 + after }
}

/** Mondays of every loaded week, oldest first. */
export function windowMondays(w: WeekWindow): IsoDate[] {
  return Array.from({ length: w.count }, (_, i) => addDays(w.first, 7 * i))
}

/** Monday of the newest loaded week. */
export function lastMonday(w: WeekWindow): IsoDate {
  return addDays(w.first, 7 * (w.count - 1))
}

/** Sunday of the newest loaded week. */
export function windowEnd(w: WeekWindow): IsoDate {
  return addDays(lastMonday(w), 6)
}

export function windowContains(w: WeekWindow, date: IsoDate): boolean {
  return date >= w.first && date <= windowEnd(w)
}

/** Adds `weeks` older weeks at the top. */
export function extendBefore(w: WeekWindow, weeks = LOAD_STEP): WeekWindow {
  return { first: addDays(w.first, -7 * weeks), count: w.count + weeks }
}

/** Adds `weeks` newer weeks at the bottom. */
export function extendAfter(w: WeekWindow, weeks = LOAD_STEP): WeekWindow {
  return { first: w.first, count: w.count + weeks }
}

/** Largest jump (in weeks) that still extends the window; further jumps start a new window. */
const MAX_GROW_WEEKS = 26

/**
 * Window that shows `date`: the current one if it already contains it, the
 * current one grown up to that week if it is close, otherwise a fresh window
 * around it (so jumping years back does not render hundreds of cards).
 */
export function windowShowing(w: WeekWindow, date: IsoDate): WeekWindow {
  const monday = mondayOf(date)
  if (windowContains(w, date)) {
    // Keep at least one week below the target so it can scroll to the top.
    return monday === lastMonday(w) ? extendAfter(w, 1) : w
  }
  if (monday < w.first) {
    const weeks = diffDays(monday, w.first) / 7
    // Two extra weeks above, so the target is not glued to the top edge.
    return weeks <= MAX_GROW_WEEKS ? extendBefore(w, weeks + 2) : windowAround(date)
  }
  const weeks = diffDays(lastMonday(w), monday) / 7
  return weeks <= MAX_GROW_WEEKS ? extendAfter(w, weeks + WEEKS_AFTER) : windowAround(date)
}
