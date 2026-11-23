/**
 * Small decisions of the SAP bookings preview: which week parts are over
 * and why, the years offered, the period after switching month / week, and
 * whether the "taken over" note still describes the data.
 * Doc: docs/features/sap-bookings-import.md.
 */
import {
  addDays,
  isoWeekOf,
  mondayOfIsoWeek,
  parseIsoDate,
  toIsoDate,
  weekdayIndex
} from '@shared/calendar'
import type { SapFilePlan, SapPeriod } from '@shared/importers'
import type { AppData } from '@shared/types'

/** Places of the week parts with more on projects than worked. */
export function overParts(file: SapFilePlan): number[] {
  return file.overHc.flatMap((hc, i) => (hc > 0 ? [i] : []))
}

/**
 * Why a week part is over: hours already entered and kept ("keep"), else
 * SAP has more there than the worked hours ("sap"). null when nothing is over.
 */
export function overReason(file: SapFilePlan): 'keep' | 'sap' | null {
  const parts = overParts(file)
  if (parts.length === 0) return null
  if (file.mode !== 'keep') return 'sap'
  const keptHc = (i: number) => file.existing.reduce((s, r) => s + r.perSegmentHc[i], 0)
  return parts.some((i) => keptHc(i) > 0) ? 'keep' : 'sap'
}

/** The years offered: six back from this year, one ahead, and the chosen one. */
export function yearOptions(thisYear: number, chosen: number | undefined): number[] {
  const years = new Set<number>()
  for (let y = thisYear + 1; y >= thisYear - 6; y--) years.add(y)
  if (chosen !== undefined) years.add(chosen)
  return [...years].sort((a, b) => b - a)
}

/**
 * The period after switching between month and calendar week: the week the
 * month starts in (its first Thursday's week), or the month of the week's
 * Thursday; null stays null.
 */
export function switchPeriodKind(
  period: SapPeriod | null,
  kind: SapPeriod['kind']
): SapPeriod | null {
  if (!period || period.kind === kind) return period
  if (period.kind === 'month') {
    const first = toIsoDate(period.year, period.month, 1)
    // Thursday = weekday 3 (Monday 0): the first one of the month names its week.
    const thursday = addDays(first, (3 - weekdayIndex(first) + 7) % 7)
    const { year, week } = isoWeekOf(thursday)
    return { kind: 'week', year, week }
  }
  const { year, month } = parseIsoDate(addDays(mondayOfIsoWeek(period.year, period.week), 3))
  return { kind: 'month', year, month }
}

/**
 * The "taken over" note stays while the import is in effect: the week-level
 * hours it wrote are the current ones or one of the undo steps before them.
 * Undo (or replacing all data) hides it; redo brings it back.
 */
export function sapImportInEffect(
  written: AppData['weekAllocations'],
  current: AppData['weekAllocations'],
  past: readonly { data: { weekAllocations: AppData['weekAllocations'] } }[]
): boolean {
  return written === current || past.some((step) => step.data.weekAllocations === written)
}
