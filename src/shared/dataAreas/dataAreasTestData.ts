/**
 * Fictitious data for the "Your data" tests: two projects (one with
 * sub-positions), a few days with clock times and project hours, Whole week
 * hours and booking records incl. a correction. Not used by the app.
 */
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData, BookingRecord } from '../types'

export const TODAY = '2026-11-26'

export function record(id: string, over: Partial<BookingRecord> = {}): BookingRecord {
  return {
    id,
    createdAt: '2026-11-02T08:00:00.000Z',
    from: '2026-10-01',
    to: '2026-10-31',
    periodLabel: 'Oktober 2026',
    lines: [],
    items: [{ date: '2026-10-05', projectId: 'prj-a', hc: 400 }],
    ...over
  }
}

export function sampleData(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [
    testProject('prj-a', { name: 'Alpha', code: 'AG100200.010' }),
    testProject('prj-b', {
      name: 'Beta',
      code: 'AF300400',
      subPositions: [
        { id: 'sub-1', name: 'Design', ending: '.3.00.07' },
        { id: 'sub-2', name: 'Build', ending: '.3.00.08' }
      ]
    })
  ]
  withDays(data, [
    dayEntry('2026-10-05', [iv('07:30', '16:00', 'homeoffice')], {
      note: 'Workshop',
      allocations: [
        { projectId: 'prj-a', hc: 400, note: 'Review' },
        { projectId: 'prj-b', subPositionId: 'sub-1', hc: 300 }
      ]
    }),
    dayEntry('2026-10-06', [iv('08:00', '16:30')], {
      allocations: [{ projectId: 'prj-b', subPositionId: 'sub-2', hc: 800 }]
    }),
    dayEntry('2026-10-07', [], { absence: { type: 'vacation' } }),
    dayEntry('2025-12-30', [iv('08:00', '12:00')], {
      workedOverrideHc: 450,
      workedOverrideSource: 'sapStatement'
    })
  ])
  data.weekAllocations = { '2026-10-12': [{ projectId: 'prj-a', hc: 1000 }] }
  data.bookings.records = [
    record('bkg-1', { documentNo: '100200300' }),
    record('bkg-2', {
      items: [
        { date: '2026-10-06', projectId: 'prj-b', subPositionId: 'sub-2', hc: 800 },
        { date: '2026-10-05', projectId: 'prj-a', hc: 100 }
      ]
    }),
    record('bkg-3', {
      createdAt: '2026-11-10T08:00:00.000Z',
      corrects: ['bkg-1'],
      items: [{ date: '2026-10-05', projectId: 'prj-a', hc: -100 }]
    })
  ]
  data.adjustments.flextime = [{ id: 'adj-1', date: '2026-06-30', hc: -1000, note: 'Payout' }]
  data.sapBalances = {
    '2026-09': {
      month: '2026-09',
      flexStartHc: 0,
      flexEndHc: 100,
      vacationRemainingHc: 0,
      printed: null
    }
  }
  return data
}
