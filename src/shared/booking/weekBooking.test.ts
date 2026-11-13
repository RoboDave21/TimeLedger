import { describe, expect, it } from 'vitest'
import { weekSegmentOf } from '../calendar/monthSegments'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData, BookedItem } from '../types'
import { buildBooking } from './aggregate'
import { bookedHc, bookedIndex, bookedOnDate } from './booked'
import { periodForDay, periodForMonth } from './period'
import { combineBookingStatuses, segmentBookingStatus } from './segmentStatus'

/** Week-level allocations in bookings: dated on their segment start, scope 'week'. */

const TODAY = '2026-11-13'

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [testProject('a'), testProject('b')]
  withDays(data, [
    dayEntry('2026-10-05', [iv('07:00', '15:30')], { allocations: [{ projectId: 'a', hc: 300 }] }),
    dayEntry('2026-10-06', [iv('07:00', '15:30')])
  ])
  data.weekAllocations = {
    '2026-10-05': [
      { projectId: 'a', hc: 400 },
      { projectId: 'b', hc: 500 }
    ]
  }
  return data
}

function book(data: AppData, items: BookedItem[]): void {
  data.bookings.records.push({
    id: `r${data.bookings.records.length}`,
    createdAt: '2026-10-10T10:00:00',
    from: '2026-10-05',
    to: '2026-10-11',
    periodLabel: '',
    lines: [],
    items
  })
}

describe('booked index with scopes', () => {
  it('keeps day and week-level hours of the same project and date apart', () => {
    const data = sample()
    book(data, [
      { date: '2026-10-05', projectId: 'a', hc: 300 },
      { date: '2026-10-05', projectId: 'a', hc: 400, scope: 'week' }
    ])
    const index = bookedIndex(data.bookings)
    expect(bookedHc(index, '2026-10-05', 'a')).toBe(300)
    expect(bookedHc(index, '2026-10-05', 'a', 'week')).toBe(400)
    expect([...bookedOnDate(index, '2026-10-05')]).toEqual([['a', 300]])
    expect([...bookedOnDate(index, '2026-10-05', 'week')]).toEqual([['a', 400]])
  })
})

describe('buildBooking with week-level hours', () => {
  it('includes them in the period that contains the segment start', () => {
    const p = buildBooking(sample(), periodForMonth('2026-10-01'), { onlyUnbooked: false }, TODAY)
    expect(p.lines.map((l) => [l.projectId, l.hc])).toEqual([
      ['a', 700],
      ['b', 500]
    ])
    expect(p.items).toEqual([
      { date: '2026-10-05', projectId: 'a', hc: 300 },
      { date: '2026-10-05', projectId: 'a', hc: 400, scope: 'week' },
      { date: '2026-10-05', projectId: 'b', hc: 500, scope: 'week' }
    ])
    expect(p.workedHc).toBe(1600)
    expect(p.allocatedHc).toBe(1200)
    // Rest per segment: 16 h worked - 3 h on days - 9 h for the week.
    expect(p.unassignedHc).toBe(400)
    expect(p.unassignedDates).toEqual(['2026-10-05', '2026-10-06'])
    // A day period without the segment start leaves the week-level hours out.
    const tue = buildBooking(sample(), periodForDay('2026-10-06'), { onlyUnbooked: false }, TODAY)
    expect(tue.lines).toEqual([])
    expect(tue.unassignedHc).toBe(800)
  })
  it('subtracts booked week-level hours of the same scope only', () => {
    const data = sample()
    book(data, [
      { date: '2026-10-05', projectId: 'a', hc: 300 },
      { date: '2026-10-05', projectId: 'b', hc: 600, scope: 'week' }
    ])
    const p = buildBooking(data, periodForMonth('2026-10-01'), { onlyUnbooked: true }, TODAY)
    expect(p.items).toEqual([{ date: '2026-10-05', projectId: 'a', hc: 400, scope: 'week' }])
    expect(p.alreadyBookedHc).toBe(900)
    expect(p.warnings).toContainEqual({
      kind: 'bookedMoreThanAllocated',
      projectId: 'b',
      date: '2026-10-05',
      hc: 100,
      scope: 'week'
    })
  })
})

describe('segmentBookingStatus', () => {
  const seg = weekSegmentOf('2026-10-05')
  it('covers the days and the week-level hours', () => {
    const data = sample()
    expect(segmentBookingStatus(data, seg, bookedIndex(data.bookings))).toBe('none')
    book(data, [{ date: '2026-10-05', projectId: 'a', hc: 300 }])
    expect(segmentBookingStatus(data, seg, bookedIndex(data.bookings))).toBe('partial')
    book(data, [
      { date: '2026-10-05', projectId: 'a', hc: 400, scope: 'week' },
      { date: '2026-10-05', projectId: 'b', hc: 500, scope: 'week' }
    ])
    expect(segmentBookingStatus(data, seg, bookedIndex(data.bookings))).toBe('booked')
    data.weekAllocations['2026-10-05'] = [{ projectId: 'a', hc: 400 }]
    expect(segmentBookingStatus(data, seg, bookedIndex(data.bookings))).toBe('changed')
  })
  it('combines part states', () => {
    const none = { status: 'none' as const, hasHours: false }
    const open = { status: 'none' as const, hasHours: true }
    const booked = { status: 'booked' as const, hasHours: true }
    expect(combineBookingStatuses([none, none])).toBe('none')
    expect(combineBookingStatuses([open, none])).toBe('none')
    expect(combineBookingStatuses([booked, open])).toBe('partial')
    expect(combineBookingStatuses([booked, none])).toBe('booked')
    expect(combineBookingStatuses([booked, { status: 'changed', hasHours: true }])).toBe('changed')
  })
})
