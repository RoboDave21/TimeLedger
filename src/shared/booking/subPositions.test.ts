import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData } from '../types'
import { buildBooking, createBookingRecord } from './aggregate'
import { bookedHc, bookedIndex, dayBookingStatus } from './booked'
import { bookingCell, bookingLineName } from './clipboard'
import { bookingDifferences } from './correction'
import { periodForMonth } from './period'

/** SAP booking of sub-positions: one line each, full receiver, booked per sub-position. */

const TODAY = '2026-11-13'

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [
    testProject('af', {
      name: 'Cooling North',
      code: 'AF100001',
      subPositions: [
        { id: 's1', name: 'Plant design', ending: '.3.00.07' },
        { id: 's2', name: 'Layout planning', ending: '.3.00.05.02' }
      ]
    }),
    testProject('ag', { name: 'Offer West', code: 'AG100100.010' })
  ]
  withDays(data, [
    dayEntry('2026-10-05', [iv('07:00', '16:00')], {
      allocations: [
        { projectId: 'af', subPositionId: 's2', hc: 200 },
        { projectId: 'af', subPositionId: 's1', hc: 300 },
        { projectId: 'ag', hc: 300 }
      ]
    })
  ])
  data.weekAllocations['2026-10-05'] = [{ projectId: 'af', subPositionId: 's1', hc: 100 }]
  return data
}

describe('booking sub-positions', () => {
  it('makes one line per sub-position with the full receiver, in sub-position order', () => {
    const preview = buildBooking(
      sample(),
      periodForMonth('2026-10-01'),
      { onlyUnbooked: false },
      TODAY
    )
    const af = preview.lines.filter((l) => l.projectId === 'af')
    expect(af.map((l) => [l.receiver, l.hc])).toEqual([
      ['AF100001.3.00.07', 400],
      ['AF100001.3.00.05.02', 200]
    ])
    expect(bookingLineName(af[0])).toBe('Cooling North · Plant design')
    expect(bookingCell(af[0], 'name', sample().settings.booking)).toBe(
      'Cooling North · Plant design'
    )
    expect(preview.lines.find((l) => l.projectId === 'ag')?.receiver).toBe('AG100100.010')
    expect(preview.totalHc).toBe(900)
  })

  it('tracks booked hours per sub-position', () => {
    const data = sample()
    const period = periodForMonth('2026-10-01')
    const record = createBookingRecord(
      buildBooking(data, period, { onlyUnbooked: true }, TODAY),
      'x'
    )
    data.bookings.records.push(record)
    const index = bookedIndex(data.bookings)
    expect(bookedHc(index, '2026-10-05', 'af/s1')).toBe(300)
    expect(bookedHc(index, '2026-10-05', 'af/s1', 'week')).toBe(100)
    expect(bookedHc(index, '2026-10-05', 'af/s2')).toBe(200)
    expect(dayBookingStatus(data.days['2026']['2026-10-05'], index)).toBe('booked')

    // Fewer hours on one sub-position afterwards: a difference of that sub-position only.
    data.days['2026']['2026-10-05'].allocations[0] = {
      projectId: 'af',
      subPositionId: 's2',
      hc: 100
    }
    expect(bookingDifferences(data, period.range)).toEqual([
      expect.objectContaining({ projectId: 'af', subPositionId: 's2', diffHc: 100 })
    ])
    const left = buildBooking(data, period, { onlyUnbooked: true }, TODAY)
    expect(left.lines).toEqual([])
  })

  it('reports hours on a sub-position the project no longer has', () => {
    const data = sample()
    data.projects.projects[0].subPositions = [
      { id: 's1', name: 'Plant design', ending: '.3.00.07' }
    ]
    const preview = buildBooking(data, periodForMonth('2026-10-01'), { onlyUnbooked: false }, TODAY)
    expect(preview.warnings).toContainEqual(
      expect.objectContaining({ kind: 'unknownProject', projectId: 'af', subPositionId: 's2' })
    )
  })
})
