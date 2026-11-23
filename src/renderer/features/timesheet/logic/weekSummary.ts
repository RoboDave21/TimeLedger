/**
 * Figures of one week segment (the days of a week inside the shown month):
 * the shared segment summary (@shared/stats summarizeSegment: Worked, Target,
 * Absence, Overtime, day + week-level hours on projects, rest, share, SAP
 * booking state) plus what covers weeks that are entirely vacation / holiday,
 * and small helpers for project hours of a day.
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

export interface WeekSummary extends SegmentSummary {
  /** ['vacation'], ['holiday'], ['vacation', 'holiday'] when the week has no worked hours because of them. */
  offKinds: OffKind[] | null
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
  return { ...base, offKinds: base.workedHc === 0 ? offKinds(days) : null }
}

/** Overtime shown for a week, or null for a week without worked hours and without effect. */
export function weekOvertimeHc(s: SegmentSummary): Hc | null {
  return s.workedHc > 0 || s.overtimeHc !== 0 ? s.overtimeHc : null
}

/**
 * When every working day of the week is covered by a holiday, a whole-day
 * absence or vacation / sick intervals that fill the whole target, the kinds
 * of those (shown as "Vacation, Holiday"); otherwise null.
 */
export function offKinds(days: readonly DayComputed[]): OffKind[] | null {
  const working = days.filter((d) => d.scheduleHc > 0)
  if (working.length === 0) return null
  const kinds: OffKind[] = []
  for (const d of working) {
    const kind = d.absenceType
      ? ABSENCE_KIND[d.absenceType]
      : d.holiday
        ? 'holiday'
        : intervalOffKind(d)
    if (!kind) return null
    if (!kinds.includes(kind)) kinds.push(kind)
  }
  return kinds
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
