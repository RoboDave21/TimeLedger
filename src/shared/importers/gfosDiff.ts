import { getDayEntry } from '../rules/context'
import type { AbsenceType, AppData, DayEntry, Hc, IsoDate, TimeInterval } from '../types'
import { compareIntervals, type GfosParsedDay, type GfosParseResult } from './gfosPaste'

/** Compares parsed GFOS days with stored data and applies them. */

/**
 * What the stored day says instead of clock times and what writing the
 * stampings replaces: a whole-day absence, or worked hours taken over (from
 * the old workbook, the time statement) on a day without clock times.
 * Keeping either next to the stampings would count the day twice.
 */
export interface GfosReplaced {
  absence?: AbsenceType
  workedOverrideHc?: Hc
}

export interface GfosDiffRow {
  date: IsoDate
  status: 'new' | 'changed' | 'same'
  before: TimeInterval[]
  after: TimeInterval[]
  /** Set when writing the day also removes a whole-day absence or a taken-over value. */
  replaces?: GfosReplaced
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

/** The whole-day absence / taken-over value of a stored day that stampings replace (see GfosReplaced). */
export function gfosReplaced(entry: DayEntry | undefined): GfosReplaced | undefined {
  if (!entry) return undefined
  const out: GfosReplaced = {}
  if (entry.absence && entry.absence.hc === undefined) out.absence = entry.absence.type
  if (entry.workedOverrideHc !== undefined && entry.intervals.length === 0)
    out.workedOverrideHc = entry.workedOverrideHc
  return out.absence !== undefined || out.workedOverrideHc !== undefined ? out : undefined
}

export function diffGfosImport(data: AppData, parsed: GfosParseResult): GfosDiffRow[] {
  return parsed.days.map((day) => {
    const entry = getDayEntry(data, day.date)
    const before = entry?.intervals ?? []
    const status =
      before.length === 0 ? 'new' : sameIntervals(before, day.intervals) ? 'same' : 'changed'
    const replaces = gfosReplaced(entry)
    const row: GfosDiffRow = { date: day.date, status, before, after: day.intervals }
    return replaces ? { ...row, replaces } : row
  })
}

/**
 * Replaces the intervals of a day; note and allocations stay, and so does a
 * part-day absence. A whole-day absence and a worked value taken over on a
 * day without clock times are removed (`gfosReplaced`): the stampings now
 * say what was worked. The preview asks before such a day is written.
 */
export function applyGfosDay(entry: DayEntry | undefined, parsedDay: GfosParsedDay): DayEntry {
  const intervals = parsedDay.intervals.map((iv) => ({ ...iv }))
  if (!entry) return { date: parsedDay.date, intervals, allocations: [] }
  const replaces = gfosReplaced(entry)
  const next: DayEntry = { ...entry, intervals }
  if (replaces?.absence !== undefined) delete next.absence
  if (replaces?.workedOverrideHc !== undefined) {
    delete next.workedOverrideHc
    delete next.workedOverrideSource
    delete next.workedOverrideCoreTimeHc
  }
  return next
}
