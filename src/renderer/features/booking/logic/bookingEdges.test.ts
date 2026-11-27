import { describe, expect, it } from 'vitest'
import {
  bookedIndex,
  createBookingRecord,
  buildBooking,
  periodForMonth,
  periodTotals
} from '@shared/booking'
import { dayEntry, iv, testData, testProject, withDays } from '@shared/demo/fixtures'
import { summarizeMonth } from '@shared/stats'
import type { AppData } from '@shared/types'
import { bookingModel } from './bookingModel'

/** SAP Booking edge cases from two independent reviews (fictitious data). */

const TODAY = '2026-11-11'
const NOVEMBER = periodForMonth('2026-11-01')
const model = (data: AppData) =>
  bookingModel(
    data,
    NOVEMBER,
    { onlyUnbooked: true, textOverride: '' },
    TODAY,
    bookedIndex(data.bookings)
  )

describe('hours on projects that no longer exist', () => {
  it('are named in the attention list; a period with only such hours is not "everything booked"', () => {
    const data = testData(TODAY)
    data.projects.projects = [testProject('a')]
    withDays(data, [
      dayEntry('2026-11-02', [iv('08:00', '16:30')], {
        allocations: [{ projectId: 'gone', hc: 300 }]
      })
    ])
    const m = model(data)
    expect(m.unknownTargets).toEqual([{ projectId: 'gone', hc: 300 }])
    expect(m.empty).toBe('unknownOnly')
  })

  it('a period with booked hours and unknown ones left is "partly booked"', () => {
    const data = testData(TODAY)
    data.projects.projects = [testProject('a')]
    withDays(data, [
      dayEntry('2026-11-02', [iv('08:00', '16:30')], { allocations: [{ projectId: 'a', hc: 400 }] })
    ])
    data.bookings.records = [
      createBookingRecord(buildBooking(data, NOVEMBER, { onlyUnbooked: true }, TODAY), TODAY)
    ]
    expect(model(data).status).toBe('booked')
    withDays(data, [
      dayEntry('2026-11-02', [iv('08:00', '16:30')], {
        allocations: [
          { projectId: 'a', hc: 400 },
          { projectId: 'gone', hc: 100 }
        ]
      })
    ])
    const m = model(data)
    expect(m.status).toBe('partial')
    expect(m.empty).toBe('unknownOnly')
  })
})

describe('future days', () => {
  it('period totals agree with the Timesheet month panel when a planned training lies ahead', () => {
    const data = testData(TODAY)
    data.projects.projects = [testProject('a')]
    withDays(data, [
      dayEntry('2026-11-02', [iv('08:00', '17:00')], {
        allocations: [{ projectId: 'a', hc: 850 }]
      }),
      // A whole day of training next week (after today) counts as worked.
      dayEntry('2026-11-16', [], { absence: { type: 'training' } })
    ])
    const month = summarizeMonth(data, 2026, 11, TODAY)
    const totals = periodTotals(data, NOVEMBER.range, TODAY)
    expect([totals.workedHc, totals.allocatedHc, totals.unassignedHc]).toEqual([
      month.workedHc,
      month.assignedHc,
      month.restHc
    ])
    expect(totals.unassignedHc).toBe(850)
  })
})
