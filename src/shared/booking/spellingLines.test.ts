import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData } from '../types'
import { buildBooking } from './aggregate'
import { bookingToTsv } from './clipboard'
import { customPeriod, periodForMonth } from './period'
import { lineKeyOf } from './spellingLines'

/** Booking with the receiver as SAP spelled it then (AG / MAG). Fictitious receivers only. */

const TODAY = '2026-11-13'

function sample(): AppData {
  const data = testData(TODAY, [2025])
  data.projects.projects = [
    testProject('pump', {
      name: 'Pump station',
      code: 'MAG100123',
      spellings: [{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }]
    }),
    testProject('hall', {
      name: 'Hall 3',
      code: 'MAF200456',
      spellings: [{ code: 'AF200456' }, { code: 'MAF200456', from: '2025-04' }],
      subPositions: [{ id: 's1', name: 'Plant design', ending: '.3.00.07' }]
    })
  ]
  withDays(data, [
    dayEntry('2025-03-24', [iv('07:00', '16:00')], {
      allocations: [
        { projectId: 'pump', hc: 300 },
        { projectId: 'hall', subPositionId: 's1', hc: 500 }
      ]
    }),
    dayEntry('2025-04-07', [iv('07:00', '16:00')], {
      allocations: [{ projectId: 'pump', hc: 800 }]
    })
  ])
  return data
}

const book = (period: ReturnType<typeof periodForMonth>) =>
  buildBooking(sample(), period, { onlyUnbooked: false }, TODAY)

describe('booking with the spelling of then', () => {
  it('a month before the change uses the old spelling, after it the new one', () => {
    expect(book(periodForMonth('2025-03-01')).lines.map((l) => l.receiver)).toEqual([
      'AF200456.3.00.07',
      'AG100123'
    ])
    expect(book(periodForMonth('2025-04-01')).lines.map((l) => l.receiver)).toEqual(['MAG100123'])
  })

  it('a period across the change: two lines, each with its days; two rows to copy', () => {
    const preview = book(customPeriod('2025-03-01', '2025-04-30'))
    const pump = preview.lines.filter((l) => l.projectId === 'pump')
    expect(pump.map((l) => [l.receiver, l.hc, l.spellingRange])).toEqual([
      ['AG100123', 300, { from: '2025-03-01', to: '2025-03-31' }],
      ['MAG100123', 800, { from: '2025-04-01', to: '2025-04-30' }]
    ])
    expect(new Set(pump.map(lineKeyOf)).size).toBe(2)
    // Hours on one side only: one line, no range, the spelling of then.
    const hall = preview.lines.filter((l) => l.projectId === 'hall')
    expect(hall).toHaveLength(1)
    expect(hall[0].receiver).toBe('AF200456.3.00.07')
    expect(hall[0].spellingRange).toBeUndefined()
    const rows = bookingToTsv(pump, { ...sample().settings.booking, includeHeaderRow: false })
    expect(rows.split('\r\n').map((r) => r.split('\t')[2])).toEqual(['AG100123', 'MAG100123'])
  })
})
