import { describe, expect, it } from 'vitest'
import { bookedIndex, type DayBookingStatus } from '@shared/booking'
import type { BookedItem, BookingsDoc, DayEntry } from '@shared/types'
import {
  cellBookingMark,
  combinedBookingStatus,
  isFirstBookedEdit,
  weekBookingDetails
} from './weekBooking'

/** Fictitious targets "a", "b" and "p/s" (a sub-position). */

function doc(items: BookedItem[]): BookingsDoc {
  return {
    records: [
      {
        id: 'r1',
        createdAt: '2026-11-09T10:00:00',
        from: '2026-11-02',
        to: '2026-11-08',
        periodLabel: '',
        lines: [],
        items
      }
    ]
  } as unknown as BookingsDoc
}

function day(
  date: string,
  allocations: { projectId: string; hc: number; subPositionId?: string }[]
) {
  return { date, intervals: [], allocations } as unknown as DayEntry
}

const DATES = ['2026-11-02', '2026-11-03']

describe('weekBookingDetails', () => {
  it('counts day and Whole week hours alike', () => {
    const index = bookedIndex(
      doc([
        { date: '2026-11-02', projectId: 'a', hc: 400 },
        { date: '2026-11-02', projectId: 'b', hc: 200, scope: 'week' }
      ])
    )
    const d = weekBookingDetails(
      '2026-11-02',
      DATES,
      [
        day('2026-11-02', [{ projectId: 'a', hc: 400 }]),
        day('2026-11-03', [{ projectId: 'a', hc: 150 }])
      ],
      [{ projectId: 'b', hc: 200 }],
      index
    )
    expect(d.bookedHc).toBe(600)
    expect(d.openHc).toBe(150)
    expect(d.open).toEqual([{ date: '2026-11-03', key: 'a', bookedHc: 0, nowHc: 150 }])
    expect(d.changed).toEqual([])
  })

  it('lists booked cells that differ now, removed ones included', () => {
    const index = bookedIndex(
      doc([
        { date: '2026-11-02', projectId: 'a', hc: 525 },
        { date: '2026-11-03', projectId: 'p', subPositionId: 's', hc: 300 },
        { date: '2026-11-02', projectId: 'b', hc: 100, scope: 'week' }
      ])
    )
    const d = weekBookingDetails(
      '2026-11-02',
      DATES,
      [day('2026-11-02', [{ projectId: 'a', hc: 425 }]), undefined],
      [{ projectId: 'b', hc: 175 }],
      index
    )
    expect(d.changed).toEqual([
      { date: '2026-11-02', key: 'a', bookedHc: 525, nowHc: 425 },
      { date: '2026-11-03', key: 'p/s', bookedHc: 300, nowHc: 0 },
      { date: null, key: 'b', bookedHc: 100, nowHc: 175 }
    ])
    // The raised Whole week cell is open by its difference.
    expect(d.openHc).toBe(75)
  })
})

describe('cellBookingMark', () => {
  it('marks only what differs from the week', () => {
    expect(cellBookingMark(400, 400, true)).toBeNull()
    expect(cellBookingMark(350, 400, true)).toBe('changed')
    expect(cellBookingMark(0, 400, false)).toBe('changed')
    expect(cellBookingMark(300, 0, true)).toBe('open')
    expect(cellBookingMark(300, 0, false)).toBeNull()
    expect(cellBookingMark(0, 0, true)).toBeNull()
  })
})

describe('isFirstBookedEdit', () => {
  it('is true once, when a matching booked cell changes in a week not yet amber', () => {
    expect(isFirstBookedEdit(400, 350, 400, 'booked')).toBe(true)
    expect(isFirstBookedEdit(400, 500, 400, 'partial')).toBe(true)
    // typing on in the same cell
    expect(isFirstBookedEdit(350, 300, 400, 'changed')).toBe(false)
    expect(isFirstBookedEdit(500, 600, 400, 'partial')).toBe(false)
    // the week already says "Changed"
    expect(isFirstBookedEdit(400, 350, 400, 'changed')).toBe(false)
    // not booked, or nothing changed
    expect(isFirstBookedEdit(0, 300, 0, 'booked')).toBe(false)
    expect(isFirstBookedEdit(400, 400, 400, 'booked')).toBe(false)
  })
})

describe('combinedBookingStatus (the collapsed "Whole month" line)', () => {
  const w = (booking: DayBookingStatus, assignedHc = 100) => ({ booking, assignedHc })
  it('is booked when every week with hours is booked; empty weeks do not count', () => {
    expect(combinedBookingStatus([w('booked'), w('booked'), w('none', 0)])).toBe('booked')
  })
  it('is partly booked when only some weeks are', () => {
    expect(combinedBookingStatus([w('booked'), w('none')])).toBe('partial')
    expect(combinedBookingStatus([w('partial'), w('booked')])).toBe('partial')
  })
  it('says changed first, and nothing when nothing is booked', () => {
    expect(combinedBookingStatus([w('booked'), w('changed'), w('none')])).toBe('changed')
    expect(combinedBookingStatus([w('none'), w('none', 0)])).toBe('none')
    expect(combinedBookingStatus([])).toBe('none')
  })
})
