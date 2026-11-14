/**
 * Whether the green "written" note of the Import screen still describes the
 * data: it stays only while the import is in effect. The note keeps the days
 * object written by the import; the import is in effect while that object is
 * the current one or one of the undo steps before it (later edits stack on
 * top). Undo moves it to the redo side, replacing all data clears the
 * history: in both cases the note hides; redo brings it back. (Silent changes
 * such as generating holiday years never touch `days`.)
 */
import type { AppData, IsoDate } from '@shared/types'

export type DaysDoc = AppData['days']

export function importInEffect(
  writtenDays: DaysDoc,
  currentDays: DaysDoc,
  past: readonly { data: { days: DaysDoc } }[]
): boolean {
  return writtenDays === currentDays || past.some((step) => step.data.days === writtenDays)
}

/** Up to this many written days are listed one by one in the note; more are counted. */
export const LIST_DAYS_MAX = 3

/** The written days, sorted, without duplicates. */
export function writtenDates(dates: readonly IsoDate[]): IsoDate[] {
  return [...new Set(dates)].sort()
}
