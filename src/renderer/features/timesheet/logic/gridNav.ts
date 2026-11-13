/**
 * Keyboard movement between hour cells, across week cards. Pure: works on the
 * layout of every loaded week (its project rows and visible columns) and
 * returns the cell to focus, or null when there is nowhere to go. A week's
 * columns are its day dates followed by the "Whole week" column, whose key is
 * `weekColumnKey(segment start)` and which counts as the weekday after Sunday.
 */
import { weekdayIndex } from '@shared/calendar'
import type { IsoDate } from '@shared/types'

export interface GridWeek {
  monday: IsoDate
  /** Project ids of the rows that contain hour cells, top to bottom. */
  rows: readonly string[]
  /** Column keys left to right: dates of the visible days, then the week column key. */
  days: readonly string[]
}

export interface CellPos {
  /** A date, or the key of a "Whole week" column (`weekColumnKey`). */
  date: string
  projectId: string
}

const WEEK_PREFIX = 'week:'

/** Column key of the "Whole week" column of a segment ("week:2026-10-01"). */
export function weekColumnKey(segmentStart: IsoDate): string {
  return WEEK_PREFIX + segmentStart
}

/** Weekday of a column (0 = Monday); the week column comes after Sunday (7). */
function columnWeekday(key: string): number {
  return key.startsWith(WEEK_PREFIX) ? 7 : weekdayIndex(key)
}

/** up/down: rows; left/right: days; next/prev: reading order (Tab / Shift+Tab). */
export type GridMove = 'up' | 'down' | 'left' | 'right' | 'next' | 'prev'

/** Column whose weekday is closest to `weekday` (exact match preferred, then the earlier one). */
export function columnForWeekday(days: readonly string[], weekday: number): number {
  let best = -1
  let bestDist = Infinity
  days.forEach((d, i) => {
    const dist = Math.abs(columnWeekday(d) - weekday)
    if (dist < bestDist) {
      best = i
      bestDist = dist
    }
  })
  return best
}

function cell(week: GridWeek, row: number, col: number): CellPos {
  return { projectId: week.rows[row], date: week.days[col] }
}

/** Index of the nearest week in direction `step` that has rows, or -1. */
function neighbourWeek(weeks: readonly GridWeek[], from: number, step: 1 | -1): number {
  for (let i = from + step; i >= 0 && i < weeks.length; i += step) {
    if (weeks[i].rows.length > 0 && weeks[i].days.length > 0) return i
  }
  return -1
}

export function gridTarget(
  weeks: readonly GridWeek[],
  from: CellPos,
  move: GridMove
): CellPos | null {
  const w = weeks.findIndex((wk) => wk.days.includes(from.date))
  if (w < 0) return null
  const week = weeks[w]
  const r = week.rows.indexOf(from.projectId)
  const c = week.days.indexOf(from.date)
  if (r < 0 || c < 0) return null
  const lastRow = week.rows.length - 1
  const lastCol = week.days.length - 1

  switch (move) {
    case 'up':
    case 'down': {
      const step = move === 'down' ? 1 : -1
      if (r + step >= 0 && r + step <= lastRow) return cell(week, r + step, c)
      const n = neighbourWeek(weeks, w, step)
      if (n < 0) return null
      const target = weeks[n]
      const row = step === 1 ? 0 : target.rows.length - 1
      return cell(target, row, columnForWeekday(target.days, columnWeekday(from.date)))
    }
    case 'left':
    case 'right': {
      const step = move === 'right' ? 1 : -1
      if (c + step >= 0 && c + step <= lastCol) return cell(week, r, c + step)
      const n = neighbourWeek(weeks, w, step)
      if (n < 0) return null
      const target = weeks[n]
      // Stay on the same project when the neighbouring week has it.
      const same = target.rows.indexOf(from.projectId)
      const row = same >= 0 ? same : Math.min(r, target.rows.length - 1)
      return cell(target, row, step === 1 ? 0 : target.days.length - 1)
    }
    case 'next':
      if (c < lastCol) return cell(week, r, c + 1)
      if (r < lastRow) return cell(week, r + 1, 0)
      {
        const n = neighbourWeek(weeks, w, 1)
        return n < 0 ? null : cell(weeks[n], 0, 0)
      }
    case 'prev':
      if (c > 0) return cell(week, r, c - 1)
      if (r > 0) return cell(week, r - 1, lastCol)
      {
        const n = neighbourWeek(weeks, w, -1)
        if (n < 0) return null
        const target = weeks[n]
        return cell(target, target.rows.length - 1, target.days.length - 1)
      }
  }
}

/** Value of the data attribute that identifies a cell in the DOM. */
export function cellKey(pos: CellPos): string {
  return `${pos.date}|${pos.projectId}`
}

/**
 * Day to focus after a project row was added to a week: today when it is
 * shown in this week, else the first day with hours still to assign, else
 * the first shown day.
 */
export function focusDateForNewRow(
  days: readonly { date: IsoDate; unassignedHc: number }[],
  today: IsoDate
): IsoDate | undefined {
  if (days.some((d) => d.date === today)) return today
  return (days.find((d) => d.unassignedHc > 0) ?? days[0])?.date
}
