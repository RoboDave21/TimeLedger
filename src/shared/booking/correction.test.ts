import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData, BookedItem, BookingRecord } from '../types'
import { buildBooking, createBookingRecord } from './aggregate'
import { bookedIndex, dayBookingStatus } from './booked'
import { bookingColumnToText } from './clipboard'
import {
  bookingDifferences,
  createCorrectionRecord,
  dependentCorrections,
  isCorrectionRecord
} from './correction'
import { defaultBookingPeriod, latestUnbookedDate } from './defaultPeriod'
import { periodForDay, periodForMonth, periodForWeek } from './period'
import { cutSegmentsWithWeekHours } from './segmentCuts'

/** Corrections after booking, the default period and week segments cut by a period. */

const TODAY = '2026-11-13'

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [testProject('a', { name: 'Alpha' }), testProject('b', { name: 'Beta' })]
  withDays(data, [
    dayEntry('2026-10-05', [iv('07:00', '15:30')], {
      allocations: [
        { projectId: 'a', hc: 500 },
        { projectId: 'b', hc: 300 }
      ]
    }),
    dayEntry('2026-10-06', [iv('07:00', '15:30')], { allocations: [{ projectId: 'a', hc: 800 }] })
  ])
  data.weekAllocations = { '2026-10-05': [{ projectId: 'b', hc: 400 }] }
  return data
}

function record(id: string, createdAt: string, items: BookedItem[]): BookingRecord {
  return { id, createdAt, from: '2026-10-01', to: '2026-10-31', periodLabel: '', lines: [], items }
}

const OCTOBER = periodForMonth('2026-10-01')

function bookOctober(data: AppData): BookingRecord {
  const preview = buildBooking(data, OCTOBER, { onlyUnbooked: true }, TODAY)
  const r = createBookingRecord(preview, '2026-10-31T16:00:00')
  data.bookings.records.push(r)
  return r
}

describe('bookingDifferences', () => {
  it('lists hours reduced or removed after booking, per date, project and scope', () => {
    const data = sample()
    bookOctober(data)
    expect(bookingDifferences(data, OCTOBER.range)).toEqual([])
    data.days['2026']!['2026-10-05']!.allocations = [{ projectId: 'a', hc: 350 }]
    data.weekAllocations['2026-10-05'] = [{ projectId: 'b', hc: 100 }]
    expect(bookingDifferences(data, OCTOBER.range)).toEqual([
      { date: '2026-10-05', projectId: 'a', bookedHc: 500, currentHc: 350, diffHc: 150 },
      { date: '2026-10-05', projectId: 'b', bookedHc: 300, currentHc: 0, diffHc: 300 },
      {
        date: '2026-10-05',
        projectId: 'b',
        scope: 'week',
        bookedHc: 400,
        currentHc: 100,
        diffHc: 300
      }
    ])
  })
})

describe('createCorrectionRecord', () => {
  it('records negative items and lines so booked equals the current values again', () => {
    const data = sample()
    bookOctober(data)
    data.days['2026']!['2026-10-05']!.allocations = [{ projectId: 'a', hc: 350 }]
    const diffs = bookingDifferences(data, OCTOBER.range)
    const correction = createCorrectionRecord(data, OCTOBER, diffs, '2026-11-02T09:00:00')!
    expect(correction.periodLabel).toBe('Oktober 2026')
    expect(correction.items).toEqual([
      { date: '2026-10-05', projectId: 'a', hc: -150 },
      { date: '2026-10-05', projectId: 'b', hc: -300 }
    ])
    expect(correction.lines.map((l) => [l.name, l.hc, l.receiver])).toEqual([
      ['Alpha', -150, 'AB100200.010'],
      ['Beta', -300, 'AB100200.010']
    ])
    expect(isCorrectionRecord(correction)).toBe(true)

    data.bookings.records.push(correction)
    const index = bookedIndex(data.bookings)
    expect(bookingDifferences(data, OCTOBER.range, index)).toEqual([])
    expect(dayBookingStatus(data.days['2026']!['2026-10-05'], index)).toBe('booked')
    const open = buildBooking(data, OCTOBER, { onlyUnbooked: true }, TODAY)
    expect(open.lines).toEqual([])
  })
  it('returns null without differences', () => {
    expect(createCorrectionRecord(sample(), OCTOBER, [], 'x')).toBeNull()
  })
})

describe('dependentCorrections', () => {
  it('finds later corrections that touch the record', () => {
    const records = [
      record('r1', '2026-10-31T16:00:00', [{ date: '2026-10-05', projectId: 'a', hc: 500 }]),
      record('c1', '2026-11-02T09:00:00', [{ date: '2026-10-05', projectId: 'a', hc: -100 }]),
      record('c2', '2026-11-02T09:00:00', [{ date: '2026-10-06', projectId: 'a', hc: -100 }]),
      record('c3', '2026-11-02T09:00:00', [
        { date: '2026-10-05', projectId: 'a', hc: -100, scope: 'week' }
      ])
    ]
    expect(dependentCorrections(records, 'r1')).toEqual(['c1'])
    expect(dependentCorrections(records, 'c1')).toEqual([])
    expect(isCorrectionRecord(records[0]!)).toBe(false)
  })
})

describe('defaultBookingPeriod', () => {
  it('picks the latest month with unbooked hours, else the current month', () => {
    const data = sample()
    expect(latestUnbookedDate(data, '2026-11-30')).toBe('2026-10-06')
    expect(defaultBookingPeriod(data, TODAY)).toEqual(OCTOBER)
    bookOctober(data)
    expect(latestUnbookedDate(data, '2026-11-30')).toBeNull()
    expect(defaultBookingPeriod(data, TODAY)).toEqual(periodForMonth(TODAY))
    // Week-level hours count too, dated on their segment start.
    data.weekAllocations['2026-09-28'] = [{ projectId: 'a', hc: 100 }]
    expect(defaultBookingPeriod(data, TODAY)).toEqual(periodForMonth('2026-09-01'))
    // Hours planned after the current month are ignored.
    withDays(data, [dayEntry('2026-12-01', [], { allocations: [{ projectId: 'a', hc: 100 }] })])
    expect(defaultBookingPeriod(data, TODAY)).toEqual(periodForMonth('2026-09-01'))
  })
})

describe('cutSegmentsWithWeekHours', () => {
  it('names segments with week-level hours that a period cuts through', () => {
    const data = sample()
    expect(cutSegmentsWithWeekHours(data, OCTOBER.range)).toEqual([])
    expect(cutSegmentsWithWeekHours(data, periodForWeek('2026-10-07').range)).toEqual([])
    const monday = cutSegmentsWithWeekHours(data, periodForDay('2026-10-05').range)
    expect(monday.map((c) => [c.segment.range.from, c.weekHc, c.countedHere])).toEqual([
      ['2026-10-05', 400, true]
    ])
    const tuesday = cutSegmentsWithWeekHours(data, periodForDay('2026-10-06').range)
    expect(tuesday.map((c) => [c.segment.range.from, c.countedHere])).toEqual([
      ['2026-10-05', false]
    ])
    expect(cutSegmentsWithWeekHours(data, periodForDay('2026-10-13').range)).toEqual([])
  })
})

describe('bookingColumnToText', () => {
  it('copies one column, one value per line', () => {
    const preview = buildBooking(sample(), OCTOBER, { onlyUnbooked: false }, TODAY)
    const booking = sample().settings.booking
    expect(bookingColumnToText(preview.lines, 'name', booking)).toBe('Alpha\r\nBeta')
    expect(bookingColumnToText(preview.lines, 'hours', booking)).toBe('13\r\n7')
  })
})
