import { getDayEntry } from '@shared/rules'
import type { AppData, DayEntry, IsoDate, TimeInterval } from '@shared/types'
import { sameJson } from './validate'

/**
 * Pure helpers for changing day entries with structural sharing: only the
 * changed day, its year object and `days` get new identities.
 */

export function emptyDay(date: IsoDate): DayEntry {
  return { date, intervals: [], allocations: [] }
}

/**
 * A day without intervals, absence, override, note or allocations is not
 * stored (a credit by hand alone means nothing without clock times).
 */
export function isEmptyDay(entry: DayEntry): boolean {
  return (
    entry.intervals.length === 0 &&
    entry.allocations.length === 0 &&
    entry.absence === undefined &&
    entry.workedOverrideHc === undefined &&
    (entry.note === undefined || entry.note === '')
  )
}

export function sortIntervals(intervals: TimeInterval[]): TimeInterval[] {
  return [...intervals].sort((a, b) => a.start - b.start)
}

/**
 * Removes undefined optional fields so stored JSON stays clean and comparisons
 * work; a taken-over value's source (and core-time hint) goes with the value.
 * A credit by hand without any rule left is dropped.
 */
export function cleanDay(entry: DayEntry): DayEntry {
  const out: DayEntry = {
    date: entry.date,
    intervals: entry.intervals,
    allocations: entry.allocations
  }
  if (entry.absence !== undefined) out.absence = entry.absence
  if (entry.workedOverrideHc !== undefined) {
    out.workedOverrideHc = entry.workedOverrideHc
    // The source only means something next to a value.
    if (entry.workedOverrideSource !== undefined)
      out.workedOverrideSource = entry.workedOverrideSource
    if (entry.workedOverrideCoreTimeHc !== undefined)
      out.workedOverrideCoreTimeHc = entry.workedOverrideCoreTimeHc
  }
  if (entry.manualCredit !== undefined && Object.keys(entry.manualCredit).length > 0)
    out.manualCredit = entry.manualCredit
  if (entry.note !== undefined && entry.note !== '') out.note = entry.note
  return out
}

/**
 * Stores `entry` for `date`, or removes the date when `entry` is undefined or
 * empty. Returns `data` unchanged when nothing would change.
 */
export function withDayEntry(data: AppData, date: IsoDate, entry: DayEntry | undefined): AppData {
  const year = date.slice(0, 4)
  const yearDays = data.days[year]
  const current = yearDays?.[date]
  const next = entry && !isEmptyDay(entry) ? entry : undefined
  if (next === current) return data
  if (!next) {
    if (!current) return data
    const { [date]: _removed, ...rest } = yearDays
    const days = { ...data.days }
    if (Object.keys(rest).length === 0) delete days[year]
    else days[year] = rest
    return { ...data, days }
  }
  return { ...data, days: { ...data.days, [year]: { ...yearDays, [date]: next } } }
}

/**
 * Applies `updater` to the entry of `date` (an empty entry when there is none)
 * and stores the cleaned result. Returns `data` unchanged when the result is
 * equal to what is stored.
 */
export function applyDayUpdate(
  data: AppData,
  date: IsoDate,
  updater: (entry: DayEntry) => DayEntry
): AppData {
  const current = getDayEntry(data, date)
  const base = current ?? emptyDay(date)
  const next = updater(base)
  if (next === base) return data
  const cleaned = cleanDay({ ...next, date })
  if (current && sameJson(cleaned, current)) return data
  return withDayEntry(data, date, cleaned)
}
