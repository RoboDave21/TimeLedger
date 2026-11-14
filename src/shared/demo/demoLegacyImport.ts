import { addDays, isWeekend, toIsoDate, yearOf } from '../calendar/dates'
import type { AppData, IsoDate, LegacyImportDay, LegacyImportResult } from '../types'

/**
 * A small fictitious "old Excel workbook" result for the browser preview, so the
 * whole import flow can be tried without the Electron file dialog. Built against
 * the current data: some projects and days already exist, others are new.
 */

const at = (h: number, m: number): number => h * 60 + m

/** The earliest stored date (or `fallback` when there are no days). */
function earliestDate(data: AppData, fallback: IsoDate): IsoDate {
  let min: IsoDate | null = null
  for (const year of Object.values(data.days)) {
    for (const date of Object.keys(year)) if (min === null || date < min) min = date
  }
  return min ?? fallback
}

/** `count` working days (Mon-Fri) before `date`, oldest first. */
function workDaysBefore(date: IsoDate, count: number): IsoDate[] {
  const out: IsoDate[] = []
  let d = addDays(date, -1)
  while (out.length < count) {
    if (!isWeekend(d)) out.unshift(d)
    d = addDays(d, -1)
  }
  return out
}

function workDay(date: IsoDate, allocations: LegacyImportDay['allocations']): LegacyImportDay {
  return {
    date,
    intervals: [
      { start: at(7, 30), end: at(12, 0), kind: 'office' },
      { start: at(12, 30), end: at(16, 15), kind: 'office' }
    ],
    allocations
  }
}

export function demoLegacyImport(data: AppData, today: IsoDate): LegacyImportResult {
  const first = earliestDate(data, today)
  const existing = Object.keys(data.days[first.slice(0, 4)] ?? {})
    .filter((d) => d >= first)
    .sort()
    .slice(0, 3)
  const [d0, d1, d2, d3, d4, d5] = workDaysBefore(first, 6)
  const days: LegacyImportDay[] = [
    workDay(d1!, [
      { projectKey: 'col-25', hc: 100 },
      { projectKey: 'col-108', hc: 500 }
    ]),
    workDay(d2!, [{ projectKey: 'col-107', hc: 775 }]),
    { date: d3!, intervals: [], absence: { type: 'vacation' }, allocations: [] },
    { ...workDay(d4!, [{ projectKey: 'col-227', hc: 300 }]), note: 'Demo workshop' },
    { date: d5!, intervals: [], absence: { type: 'flextime' }, allocations: [] },
    ...existing.map((date) => workDay(date, [{ projectKey: 'col-109', hc: 400 }]))
  ]
  const year = yearOf(d1!)
  return {
    fileName: 'Demo hours workbook.xlsx',
    year,
    profile: { firstName: 'Jane', lastName: 'Doe', personnelNo: '1235', costCenter: '4711' },
    flextimeStartBalanceHc: 1250,
    flextimeStartDate: d1!,
    projects: [
      { key: 'col-25', name: 'Meetings', code: '4711', categoryKey: 'costCenter', archived: false },
      {
        key: 'col-107',
        name: 'Plant Alpha',
        code: 'AB100200.010',
        categoryKey: 'execution',
        archived: false
      },
      {
        key: 'col-108',
        name: 'Demo Pilot Line',
        code: 'AB100900.010',
        categoryKey: 'execution',
        archived: false
      },
      {
        key: 'col-109',
        name: 'Old Retrofit',
        code: 'AB100100.010',
        categoryKey: 'execution',
        archived: true
      },
      { key: 'col-227', name: 'Concept Study', code: '', categoryKey: 'offer', archived: false }
    ],
    days,
    holidays: [
      { date: toIsoDate(year, 1, 1), name: 'Neujahr' },
      { date: d0!, name: 'Demo company day' }
    ],
    warnings: [
      { code: 'unknownMarker', date: d3!, marker: 'XYZ' },
      { code: 'hoursWithoutProject', column: 'AB', days: 2 }
    ]
  }
}
