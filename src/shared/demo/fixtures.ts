import { austrianHolidays } from '../calendar/holidaysAT'
import { CATEGORY_IDS, defaultAppData } from '../defaults'
import type { AppData, DayEntry, IntervalKind, IsoDate, Project, TimeInterval } from '../types'
import { parseClockInput } from '../util/clock'

/**
 * Small builders for unit tests (fictitious data only). Not used by the app.
 */

function clock(text: string): number {
  const v = parseClockInput(text)
  if (v === null) throw new Error(`bad clock time ${text}`)
  return v
}

/** iv('07:45', '16:23') -> office interval; end null = open interval. */
export function iv(start: string, end: string | null, kind: IntervalKind = 'office'): TimeInterval {
  return { start: clock(start), end: end === null ? null : clock(end), kind }
}

export function dayEntry(date: IsoDate, intervals: TimeInterval[], extra: Partial<DayEntry> = {}): DayEntry {
  return { date, intervals, allocations: [], ...extra }
}

/** Default data set with Austrian holidays for the given years. */
export function testData(today: IsoDate, holidayYears: number[] = [2026]): AppData {
  const data = defaultAppData(today)
  for (const y of holidayYears) data.holidays[String(y)] = austrianHolidays(y)
  data.settings.profile = {
    firstName: 'Jane',
    lastName: 'Doe',
    personnelNo: '1234',
    costCenter: '4711',
    activityType: '4711'
  }
  return data
}

/** Stores entries into data.days (mutates and returns data). */
export function withDays(data: AppData, entries: DayEntry[]): AppData {
  for (const e of entries) {
    const y = e.date.slice(0, 4)
    data.days[y] = { ...(data.days[y] ?? {}), [e.date]: e }
  }
  return data
}

export function testProject(id: string, over: Partial<Project> = {}): Project {
  return {
    id,
    name: id,
    code: 'AB100200.010',
    categoryId: CATEGORY_IDS.execution,
    status: 'active',
    pinned: false,
    createdAt: '2026-01-01T08:00:00.000Z',
    ...over
  }
}
