/**
 * Fictitious data for the SAP bookings import tests: a user with October
 * 2026 recorded (8 h office days, some shorter), offer projects with and
 * without "M", execution projects with sub-positions, and helpers to build
 * the import input. Not used by the app.
 */
import { addDays, isWeekend } from '../../calendar/dates'
import { dayEntry, iv, testData, testProject, withDays } from '../../demo/fixtures'
import { sapBookingsText, type SapBookingsSampleRow } from '../../demo/demoSapBookings'
import { CATEGORY_IDS } from '../../defaults'
import type { AppData, IsoDate } from '../../types'
import { parseSapBookings } from './parse'
import type { SapBookingsFileInput, SapExistingMode, SapPeriod } from './types'

export const TODAY: IsoDate = '2026-11-23'
export const OCTOBER: SapPeriod = { kind: 'month', year: 2026, month: 10 }

/** Office days from..to (weekdays, not on holidays) of `hours` each (one interval). */
export function workDays(data: AppData, from: IsoDate, to: IsoDate, hours = 8): AppData {
  const holidays = new Set(
    Object.values(data.holidays)
      .flat()
      .map((h) => h.date)
  )
  const entries = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (isWeekend(d) || holidays.has(d)) continue
    // 07:00 + hours, split by a 30 min break so no break is deducted.
    const half = (hours * 60) / 2
    const t = (min: number) =>
      `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
    entries.push(dayEntry(d, [iv('07:00', t(420 + half)), iv(t(450 + half), t(450 + 2 * half))]))
  }
  return withDays(data, entries)
}

export function sapData(): AppData {
  const data = testData(TODAY, [2026])
  data.settings.subPositions = {
    kinds: [
      {
        id: 'kind-af',
        prefixes: ['AF', 'MAF'],
        defaults: [
          { id: 'tpl-1', name: 'Plant design', ending: '.3.00.07' },
          { id: 'tpl-2', name: 'Layout planning', ending: '.3.00.05.02' }
        ]
      }
    ]
  }
  data.projects.projects = [
    testProject('prj-pump', {
      name: 'Pump station',
      code: 'MAG100100.010',
      categoryId: CATEGORY_IDS.offer
    }),
    testProject('prj-filter', {
      name: 'Filter plant',
      code: 'AG100200.020',
      categoryId: CATEGORY_IDS.offer,
      status: 'archived'
    }),
    testProject('prj-cool', {
      name: 'Cooling water',
      code: 'AF100300',
      subPositions: [
        { id: 'sub-cool-design', name: 'Plant design', ending: '.3.00.07' },
        { id: 'sub-cool-layout', name: 'Layout planning', ending: '.3.00.05.02' }
      ]
    }),
    testProject('prj-hall', { name: 'Hall 7', code: 'MAF100400' }),
    testProject('prj-meet', {
      name: 'Meetings',
      code: '4711',
      categoryId: CATEGORY_IDS.costCenter
    }),
    testProject('prj-train', {
      name: 'Training',
      code: '4711',
      categoryId: CATEGORY_IDS.costCenter
    })
  ]
  return workDays(data, '2026-09-01', '2026-10-31')
}

export function fileInput(
  rows: readonly SapBookingsSampleRow[],
  period: SapPeriod | null = OCTOBER,
  mode: SapExistingMode = 'replace',
  file = 'Buchungen_2026-10.TXT'
): SapBookingsFileInput {
  return { parsed: parseSapBookings(sapBookingsText(rows), file), period, mode }
}
