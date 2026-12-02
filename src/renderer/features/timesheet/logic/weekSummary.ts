/**
 * Figures of one week segment (the days of a week inside the shown month):
 * the shared segment summary (@shared/stats summarizeSegment: Worked, Target,
 * Absence, Overtime, day + week-level hours on projects, rest, share, SAP
 * booking state) plus what covers weeks that are entirely vacation / holiday
 * (the band of a collapsed week), the whole vacation days of a week with
 * work ("2 days vacation"), and small helpers for project hours of a day.
 */
import type { BookedIndex } from '@shared/booking'
import type { WeekSegment } from '@shared/calendar'
import type { DayComputed } from '@shared/rules'
import { targetKey } from '@shared/projects'
import { summarizeSegmentDays, type SegmentSummary } from '@shared/stats'
import type { Allocation, DayEntry, Hc } from '@shared/types'
import { ABSENCE_KIND, type DayKind } from './dayKinds'

/** What covers a day off: an absence kind or a public holiday (dictionary key `days.<kind>`). */
export type OffKind = DayKind | 'holiday'

/** A week without work because every working day is off. */
export interface OffWeek {
  /** ['vacation'], ['holiday'], ['vacation', 'holiday'] in the order of the days. */
  kinds: OffKind[]
  /** The kind of most days (the first one on a tie): the colour of the band. */
  main: OffKind
  /** How many working days are off. */
  days: number
}

export interface WeekSummary extends SegmentSummary {
  /** Set when the week has no worked hours because all its working days are off. */
  off: OffWeek | null
  /** Whole vacation days on working days of the segment (a week with work names them). */
  vacationDays: number
}

/** `days` and `entries`: the segment's days (parallel), `weekAllocations`: its week-level hours. */
export function summarizeWeek(
  segment: WeekSegment,
  days: readonly DayComputed[],
  entries: readonly (DayEntry | undefined)[],
  weekAllocations: readonly Allocation[],
  booked: BookedIndex
): WeekSummary {
  const base = summarizeSegmentDays({ segment, days, entries, weekAllocations, booked })
  return {
    ...base,
    off: base.workedHc === 0 ? offWeek(days) : null,
    vacationDays: wholeVacationDays(days, entries)
  }
}

/** Overtime shown for a week, or null for a week without worked hours and without effect. */
export function weekOvertimeHc(s: Pick<SegmentSummary, 'workedHc' | 'overtimeHc'>): Hc | null {
  return s.workedHc > 0 || s.overtimeHc !== 0 ? s.overtimeHc : null
}

/**
 * When every working day of the week is covered by a holiday, a whole-day
 * absence or vacation / sick intervals that fill the whole target: the kinds
 * of those (shown as "Vacation, Holiday"), the most frequent one and the
 * number of days; otherwise null.
 */
export function offWeek(days: readonly DayComputed[]): OffWeek | null {
  const working = days.filter((d) => d.scheduleHc > 0)
  if (working.length === 0) return null
  const counts = new Map<OffKind, number>()
  for (const d of working) {
    const kind = d.absenceType
      ? ABSENCE_KIND[d.absenceType]
      : d.holiday
        ? 'holiday'
        : intervalOffKind(d)
    if (!kind) return null
    counts.set(kind, (counts.get(kind) ?? 0) + 1)
  }
  const kinds = [...counts.keys()]
  const main = kinds.reduce((a, b) => ((counts.get(b) ?? 0) > (counts.get(a) ?? 0) ? b : a))
  return { kinds, main, days: working.length }
}

/** The kinds of an off week, or null (see offWeek). */
export function offKinds(days: readonly DayComputed[]): OffKind[] | null {
  return offWeek(days)?.kinds ?? null
}

/** Whole-day vacation on working days (not on a weekend or public holiday). */
function wholeVacationDays(
  days: readonly DayComputed[],
  entries: readonly (DayEntry | undefined)[]
): number {
  return days.filter((d, i) => {
    const a = entries[i]?.absence
    return a?.type === 'vacation' && a.hc === undefined && d.scheduleHc > 0 && !d.holiday
  }).length
}

/** A day without work whose target is filled by vacation or sick intervals. */
function intervalOffKind(d: DayComputed): OffKind | null {
  if (d.workOnlyHc > 0 || d.effectiveTargetHc > 0) return null
  if (d.absenceByKind.vacation > 0) return 'vacation'
  if (d.absenceByKind.sick > 0) return 'sick'
  return null
}

/**
 * Hours of one row in a list of allocations (duplicate rows summed). `key` is
 * a target key: a project id, or project id + sub-position id.
 */
export function projectHcIn(list: readonly Allocation[] | undefined, key: string): Hc {
  let hc = 0
  for (const a of list ?? []) if (targetKey(a) === key) hc += a.hc
  return hc
}

/** Hours of one row (target key) on one day (duplicate rows summed). */
export function projectHcOn(entry: DayEntry | undefined, key: string): Hc {
  return projectHcIn(entry?.allocations, key)
}

/** Note of a row's (target key) hours on a day, if any. */
export function projectNoteOn(entry: DayEntry | undefined, key: string): string | undefined {
  return entry?.allocations.find((a) => targetKey(a) === key && a.note)?.note
}

/** Total hours of a row (target key) over the given entries (e.g. the visible days of the week). */
export function projectWeekHc(entries: readonly (DayEntry | undefined)[], key: string): Hc {
  let hc = 0
  for (const e of entries) hc += projectHcOn(e, key)
  return hc
}
