import { addDays, eachDay, holidayMap } from '@shared/calendar'
import { computeDay, type DayComputed, type DayContext } from '@shared/rules'
import type {
  AppData,
  Category,
  DateRange,
  DayEntry,
  HolidaysDoc,
  IsoDate,
  Project,
  ProjectsDoc,
  Settings
} from '@shared/types'
import { projectName } from '@shared/projects'

/**
 * Pure versions of what the hooks compute. Hooks wrap these in useMemo; tests
 * and non-React code can call them directly.
 */

/** Stored entry of a date, looked up in the per-year map. */
export function entryOf(days: AppData['days'], date: IsoDate): DayEntry | undefined {
  return days[date.slice(0, 4)]?.[date]
}

export function dayContextOf(
  settings: Settings,
  holidays: HolidaysDoc,
  today: IsoDate
): DayContext {
  return { settings, holidays: holidayMap(holidays, settings.companyDays), today }
}

/** Every day of the range computed with the rules (days without entry included). */
export function rangeComputed(
  days: AppData['days'],
  ctx: DayContext,
  range: DateRange
): DayComputed[] {
  return eachDay(range).map((date) => computeDay(date, entryOf(days, date), ctx))
}

/** Monday..Sunday of the week starting at `monday`. */
export function weekRangeFrom(monday: IsoDate): DateRange {
  return { from: monday, to: addDays(monday, 6) }
}

/** Number of stored day entries over all years. */
export function countDays(days: AppData['days']): number {
  return Object.values(days).reduce((sum, year) => sum + Object.keys(year).length, 0)
}

export function byId<T extends { id: string }>(list: T[]): Map<string, T> {
  return new Map(list.map((item) => [item.id, item]))
}

/** Categories in their display order. */
export function sortedCategories(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => a.sortIndex - b.sortIndex)
}

/** Active projects sorted by category order, then name (case-insensitive). */
export function activeProjectsSorted(doc: ProjectsDoc): Project[] {
  const order = new Map(doc.categories.map((c) => [c.id, c.sortIndex]))
  const missing = Number.MAX_SAFE_INTEGER
  return doc.projects
    .filter((p) => p.status === 'active')
    .sort(
      (a, b) =>
        (order.get(a.categoryId) ?? missing) - (order.get(b.categoryId) ?? missing) ||
        projectName(a).localeCompare(projectName(b), undefined, { sensitivity: 'base' })
    )
}
