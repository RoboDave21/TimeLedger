import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo'
import type { BookingsDoc } from '@shared/types'
import { differingFields, sideFacts } from './mergeFacts'

describe('sideFacts', () => {
  it('sums hours, finds the months with hours and the net booked hours', () => {
    const months = new Map([
      ['2025-03', 300],
      ['2025-01', 100],
      ['2025-05', 0]
    ])
    const bookings: BookingsDoc = {
      records: [
        {
          id: 'b',
          createdAt: '',
          from: '2025-01-01',
          to: '2025-05-31',
          periodLabel: '',
          lines: [],
          items: [
            { date: '2025-01-10', projectId: 'p', hc: 100 },
            { date: '2025-05-10', projectId: 'p', hc: 50 },
            { date: '2025-05-10', projectId: 'p', hc: -50 },
            { date: '2025-05-10', projectId: 'other', hc: 70 }
          ]
        }
      ]
    }
    expect(sideFacts('p', months, bookings)).toEqual({
      hc: 400,
      firstMonth: '2025-01',
      lastMonth: '2025-03',
      bookedHc: 100
    })
    expect(sideFacts('q', new Map(), bookings)).toEqual({ hc: 0, bookedHc: 0 })
  })
})

describe('differingFields', () => {
  it('offers only what differs; a note only when both have different ones', () => {
    const a = testProject('a', { name: 'Pump  station', notes: 'x' })
    expect(differingFields(a, testProject('b', { name: 'pump station' }))).toEqual([])
    expect(
      differingFields(a, testProject('b', { name: 'Pump', categoryId: 'c2', color: '#111', notes: 'y' }))
    ).toEqual(['name', 'categoryId', 'color', 'notes'])
  })
})
