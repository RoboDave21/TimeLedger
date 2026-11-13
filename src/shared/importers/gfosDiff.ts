import { getDayEntry } from '../rules/context'
import type { AppData, DayEntry, IsoDate, TimeInterval } from '../types'
import { compareIntervals, type GfosParsedDay, type GfosParseResult } from './gfosPaste'

/** Compares parsed GFOS days with stored data and applies them (intervals only). */

export interface GfosDiffRow {
  date: IsoDate
  status: 'new' | 'changed' | 'same'
  before: TimeInterval[]
  after: TimeInterval[]
}

/** Notes are ignored when comparing: only start, end and kind matter. */
function sameIntervals(a: TimeInterval[], b: TimeInterval[]): boolean {
  if (a.length !== b.length) return false
  const sa = [...a].sort(compareIntervals)
  const sb = [...b].sort(compareIntervals)
  return sa.every((x, i) => {
    const y = sb[i]
    return y !== undefined && x.start === y.start && x.end === y.end && x.kind === y.kind
  })
}

export function diffGfosImport(data: AppData, parsed: GfosParseResult): GfosDiffRow[] {
  return parsed.days.map((day) => {
    const before = getDayEntry(data, day.date)?.intervals ?? []
    const status = before.length === 0 ? 'new' : sameIntervals(before, day.intervals) ? 'same' : 'changed'
    return { date: day.date, status, before, after: day.intervals }
  })
}

/** Replaces the intervals of a day; keeps absence, note, override and allocations. */
export function applyGfosDay(entry: DayEntry | undefined, parsedDay: GfosParsedDay): DayEntry {
  const intervals = parsedDay.intervals.map((iv) => ({ ...iv }))
  if (!entry) return { date: parsedDay.date, intervals, allocations: [] }
  return { ...entry, intervals }
}
