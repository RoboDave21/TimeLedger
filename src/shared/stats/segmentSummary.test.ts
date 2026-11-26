import { describe, expect, it } from 'vitest'
import { weekSegmentOf } from '../calendar/monthSegments'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import type { AppData, BookedItem } from '../types'
import { monthMark, summarizeMonth } from './allocationSummary'
import { fillDayAmount, fillWeekAmount } from './fill'
import { sharePct, summarizeSegment } from './segmentSummary'

const TODAY = '2026-11-13'

function sample(): AppData {
  const data = testData(TODAY)
  data.projects.projects = [testProject('a'), testProject('b')]
  withDays(data, [
    // 07:00-15:30 without a break = 8 h; Friday without break rule.
    dayEntry('2026-10-26', [iv('07:00', '15:30')], { allocations: [{ projectId: 'a', hc: 300 }] }),
    dayEntry('2026-10-30', [iv('07:00', '11:00')]),
    dayEntry('2026-11-02', [iv('07:00', '15:30')], {
      allocations: [
        { projectId: 'a', hc: 500 },
        { projectId: 'b', hc: 200 }
      ]
    }),
    dayEntry('2026-11-03', [iv('07:00', '15:30')])
  ])
  data.weekAllocations = {
    '2026-10-26': [{ projectId: 'b', hc: 600 }],
    // 1 Nov 2026 is a Sunday (and a holiday): a one-day segment without work.
    '2026-11-01': [{ projectId: 'b', hc: 50 }],
    '2026-11-02': [{ projectId: 'a', hc: 400 }]
  }
  return data
}

function book(data: AppData, items: BookedItem[]): void {
  data.bookings.records.push({
    id: `r${data.bookings.records.length}`,
    createdAt: '2026-11-10T10:00:00',
    from: '2026-11-01',
    to: '2026-11-08',
    periodLabel: '',
    lines: [],
    items
  })
}

describe('summarizeSegment', () => {
  it('adds week-level hours to the day allocations', () => {
    const s = summarizeSegment(sample(), weekSegmentOf('2026-10-27'), TODAY)
    expect(s.segment.range).toEqual({ from: '2026-10-26', to: '2026-10-31' })
    expect(s.workedHc).toBe(1200)
    expect(s.dayAssignedHc).toBe(300)
    expect(s.weekAssignedHc).toBe(600)
    expect(s.assignedHc).toBe(900)
    expect(s.restHc).toBe(300)
    expect(s.overAssignedHc).toBe(0)
    expect(s.sharePct).toBe(75)
    expect(s.byProject).toEqual([
      { projectId: 'b', dayHc: 0, weekHc: 600, totalHc: 600 },
      { projectId: 'a', dayHc: 300, weekHc: 0, totalHc: 300 }
    ])
    expect(s.booking).toBe('none')
  })
  it('reports week-level hours without worked hours as over-assigned', () => {
    const s = summarizeSegment(sample(), weekSegmentOf('2026-11-01'), TODAY)
    expect(s.workedHc).toBe(0)
    expect(s.overAssignedHc).toBe(50)
    expect(s.restHc).toBe(0)
    expect(s.sharePct).toBeNull()
  })
  it("sums the owner's time figures of the segment", () => {
    const s = summarizeSegment(sample(), weekSegmentOf('2026-11-02'), TODAY)
    expect(s.workedHc).toBe(1600)
    // Only Monday and Tuesday have time data.
    expect(s.targetHc).toBe(1700)
    expect(s.overtimeHc).toBe(-100)
    expect(s.countedDays).toBe(2)
    expect(s.restHc).toBe(500)
    expect(s.sharePct).toBe(69)
  })
  it('tracks the booking of days and week-level hours', () => {
    const data = sample()
    book(data, [
      { date: '2026-11-02', projectId: 'a', hc: 500 },
      { date: '2026-11-02', projectId: 'b', hc: 200 }
    ])
    const seg = weekSegmentOf('2026-11-02')
    expect(summarizeSegment(data, seg, TODAY).booking).toBe('partial')
    book(data, [{ date: '2026-11-02', projectId: 'a', hc: 400, scope: 'week' }])
    const booked = summarizeSegment(data, seg, TODAY)
    expect(booked.booking).toBe('booked')
    expect(booked.bookedHc).toBe(1100)
    data.weekAllocations['2026-11-02'] = [{ projectId: 'a', hc: 300 }]
    expect(summarizeSegment(data, seg, TODAY).booking).toBe('changed')
  })
})

describe('summarizeMonth', () => {
  it('combines the segments of the calendar month', () => {
    const m = summarizeMonth(sample(), 2026, 11, TODAY)
    expect(m.segments.map((s) => s.segment.range.from)).toEqual([
      '2026-11-01',
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30'
    ])
    expect(m.workedHc).toBe(1600)
    expect(m.assignedHc).toBe(1150)
    expect(m.weekAssignedHc).toBe(450)
    expect(m.restHc).toBe(500)
    expect(m.overAssignedHc).toBe(50)
    expect(m.sharePct).toBe(72)
    expect(m.byProject).toEqual([
      { projectId: 'a', dayHc: 500, weekHc: 400, totalHc: 900 },
      { projectId: 'b', dayHc: 200, weekHc: 50, totalHc: 250 }
    ])
    expect(m.fullyBooked).toBe(false)
    expect(monthMark(m)).toBe('open')
  })
  it('knows when everything on projects is booked', () => {
    const data = sample()
    book(data, [
      { date: '2026-11-02', projectId: 'a', hc: 500 },
      { date: '2026-11-02', projectId: 'b', hc: 200 },
      { date: '2026-11-02', projectId: 'a', hc: 400, scope: 'week' },
      { date: '2026-11-01', projectId: 'b', hc: 50, scope: 'week' }
    ])
    const m = summarizeMonth(data, 2026, 11, TODAY)
    expect(m.bookedHc).toBe(1150)
    expect(m.fullyBooked).toBe(true)
    expect(monthMark(m)).toBe('booked')
  })
  it('marks a month without data as none', () => {
    const m = summarizeMonth(sample(), 2026, 12, TODAY)
    expect(m.sharePct).toBeNull()
    expect(monthMark(m)).toBe('none')
  })
})

describe('fill the rest', () => {
  it('never fills a day beyond the rest of its segment', () => {
    const data = sample()
    // Tuesday has 8 h of its own rest; the 4 h week-level hours cover half of
    // it first (it has no own project hours), so 4 h are open (segment: 5 h).
    expect(fillDayAmount(data, '2026-11-03', TODAY)).toBe(400)
    expect(fillDayAmount(data, '2026-11-02', TODAY)).toBe(100)
    expect(fillDayAmount(data, '2026-11-04', TODAY)).toBe(0)
  })
  it('fills the whole rest of a segment as week-level hours', () => {
    expect(fillWeekAmount(sample(), '2026-11-02', TODAY)).toBe(500)
    expect(fillWeekAmount(sample(), '2026-11-03', TODAY)).toBe(0)
  })
})

describe('sharePct', () => {
  it('rounds to whole percent', () => {
    expect(sharePct(1627, 1800)).toBe(90)
    expect(sharePct(0, 0)).toBeNull()
  })
})
