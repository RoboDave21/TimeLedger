/**
 * What the GFOS preview shows and what "Write" writes: rows per day with
 * their status, the counts of the summary line and the selected days. Pure;
 * parsing and comparing are in @shared/importers (docs/features/gfos-import.md).
 */
import { applyGfosDay, type GfosDiffRow, type GfosParseResult } from '@shared/importers'
import { getDayEntry } from '@shared/rules'
import type { AppData, DayEntry, IsoDate, TimeInterval } from '@shared/types'

/** 'invalid': an interval ends before it starts; such a day cannot be written. */
export type GfosRowStatus = 'new' | 'changed' | 'same' | 'invalid'

export interface GfosRowView {
  date: IsoDate
  status: GfosRowStatus
  before: TimeInterval[]
  after: TimeInterval[]
  /** New and changed days can be ticked; unchanged and invalid ones cannot. */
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
    skipped: number
  }
  selectedDates: IsoDate[]
}

export function hasBrokenInterval(intervals: TimeInterval[]): boolean {
  return intervals.some((iv) => iv.end !== null && iv.end < iv.start)
}

function rowStatus(row: GfosDiffRow): GfosRowStatus {
  if (row.status !== 'same' && hasBrokenInterval(row.after)) return 'invalid'
  return row.status
}

/** `deselected`: dates the user unticked (everything selectable starts ticked). */
export function gfosModel(
  diff: GfosDiffRow[],
  skipped: number,
  deselected: ReadonlySet<IsoDate>
): GfosModel {
  const all = diff.map((row): GfosRowView => {
    const status = rowStatus(row)
    const selectable = status === 'new' || status === 'changed'
    return { ...row, status, selectable, selected: selectable && !deselected.has(row.date) }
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
      skipped
    },
    selectedDates: all.filter((r) => r.selected).map((r) => r.date)
  }
}

/** The day entries to write for the selected dates (intervals replaced, the rest kept). */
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
