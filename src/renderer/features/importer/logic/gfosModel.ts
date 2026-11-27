/**
 * What the GFOS preview shows and what "Write" writes: rows per day with
 * their status, the counts of the summary line and the selected days. Pure;
 * parsing and comparing are in @shared/importers (docs/features/gfos-import.md).
 */
import {
  applyGfosDay,
  type GfosDiffRow,
  type GfosParseResult,
  type GfosReplaced
} from '@shared/importers'
import { getDayEntry } from '@shared/rules'
import type { AppData, DayEntry, IsoDate, TimeInterval } from '@shared/types'

/**
 * 'invalid': an interval ends before it starts; such a day cannot be written.
 * 'conflict': the day holds a whole-day absence or a taken-over worked value
 * that writing removes (`row.replaces`); it starts unticked.
 */
export type GfosRowStatus = 'new' | 'changed' | 'same' | 'invalid' | 'conflict'

export interface GfosRowView {
  date: IsoDate
  status: GfosRowStatus
  before: TimeInterval[]
  after: TimeInterval[]
  /** The whole-day absence / taken-over value that writing this day removes. */
  replaces?: GfosReplaced
  /** New, changed and conflict days can be ticked; unchanged and invalid ones cannot. */
  selectable: boolean
  selected: boolean
}

export interface GfosModel {
  /** New, changed and invalid days in date order (the table). */
  rows: GfosRowView[]
  /** Unchanged days (only counted, listed on request). */
  sameRows: GfosRowView[]
  counts: {
    days: number
    new: number
    changed: number
    same: number
    invalid: number
    conflict: number
    skipped: number
  }
  selectedDates: IsoDate[]
}

export function hasBrokenInterval(intervals: TimeInterval[]): boolean {
  return intervals.some((iv) => iv.end !== null && iv.end < iv.start)
}

function rowStatus(row: GfosDiffRow): GfosRowStatus {
  if (row.status !== 'same' && hasBrokenInterval(row.after)) return 'invalid'
  if (row.replaces) return 'conflict'
  return row.status
}

/** Ticked when nothing was clicked: new and changed days; a conflict waits for the user. */
export function tickedByDefault(status: GfosRowStatus): boolean {
  return status === 'new' || status === 'changed'
}

/**
 * `toggled`: dates whose tick the user changed (new and changed days start
 * ticked, conflicts unticked).
 */
export function gfosModel(
  diff: GfosDiffRow[],
  skipped: number,
  toggled: ReadonlySet<IsoDate>
): GfosModel {
  const all = diff.map((row): GfosRowView => {
    const status = rowStatus(row)
    const selectable = status === 'new' || status === 'changed' || status === 'conflict'
    const selected = selectable && tickedByDefault(status) !== toggled.has(row.date)
    return { ...row, status, selectable, selected }
  })
  const count = (s: GfosRowStatus): number => all.filter((r) => r.status === s).length
  return {
    rows: all.filter((r) => r.status !== 'same'),
    sameRows: all.filter((r) => r.status === 'same'),
    counts: {
      days: all.length,
      new: count('new'),
      changed: count('changed'),
      same: count('same'),
      invalid: count('invalid'),
      conflict: count('conflict'),
      skipped
    },
    selectedDates: all.filter((r) => r.selected).map((r) => r.date)
  }
}

/**
 * The day entries to write for the selected dates: intervals replaced, a
 * whole-day absence or taken-over value of a ticked conflict removed, the
 * rest kept (`applyGfosDay`).
 */
export function gfosEntries(data: AppData, parsed: GfosParseResult, dates: IsoDate[]): DayEntry[] {
  const wanted = new Set(dates)
  return parsed.days
    .filter((day) => wanted.has(day.date))
    .map((day) => applyGfosDay(getDayEntry(data, day.date), day))
}

/** "Select all" checkbox: all, none or some of the selectable rows ticked. */
export function selectionState(rows: GfosRowView[]): 'all' | 'none' | 'some' {
  const selectable = rows.filter((r) => r.selectable)
  const selected = selectable.filter((r) => r.selected).length
  if (selected === 0) return 'none'
  return selected === selectable.length ? 'all' : 'some'
}
