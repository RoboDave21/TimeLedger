import { describe, expect, it } from 'vitest'
import { bookedIndex } from '../booking/booked'
import { eachDay } from '../calendar/dates'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { computeDay, getDayEntry, makeDayContext } from '../rules'
import type { AppData, DateRange } from '../types'
import { monthMark, sharePct, summarizeAllocations } from './allocationSummary'

const TODAY = '2026-11-13'

function summarize(data: AppData, range: DateRange) {
  const ctx = makeDayContext(data, TODAY)
  const dates = eachDay(range)
  const entries = dates.map((d) => getDayEntry(data, d))
  const days = dates.map((d, i) => computeDay(d, entries[i], ctx))
  return summarizeAllocations(days, entries, bookedIndex(data.bookings))
}

function sample(): AppData {
  const data = testData(TODAY)
  withDays(data, [
    // 07:00-15:30 with 30 min break = 8 h
    dayEntry('2026-11-02', [iv('07:00', '15:30')], {
      allocations: [
        { projectId: 'a', hc: 500 },
        { projectId: 'b', hc: 200 }
      ]
    }),
    dayEntry('2026-11-03', [iv('07:00', '15:30')], { allocations: [{ projectId: 'b', hc: 900 }] })
  ])
  return data
}

describe('summarizeAllocations', () => {
  it('splits worked hours into projects and rest', () => {
    const s = summarize(sample(), { from: '2026-11-02', to: '2026-11-08' })
    expect(s.workedHc).toBe(1600)
    expect(s.assignedHc).toBe(1600)
    expect(s.overHc).toBe(100)
    expect(s.restHc).toBe(0)
    expect(s.sharePct).toBe(100)
    expect(s.byProject).toEqual([
      { projectId: 'b', hc: 1100 },
      { projectId: 'a', hc: 500 }
    ])
    expect(s.fullyBooked).toBe(false)
    expect(monthMark(s)).toBe('open')
  })
  it('knows when everything on projects is booked', () => {
    const data = sample()
    data.bookings.records.push({
      id: 'r',
      createdAt: '2026-11-10T10:00:00',
      from: '2026-11-02',
      to: '2026-11-03',
      periodLabel: '',
      lines: [],
      items: [
        { date: '2026-11-02', projectId: 'a', hc: 500 },
        { date: '2026-11-02', projectId: 'b', hc: 200 },
        { date: '2026-11-03', projectId: 'b', hc: 900 }
      ]
    })
    const s = summarize(data, { from: '2026-11-01', to: '2026-11-30' })
    expect(s.bookedHc).toBe(1600)
    expect(s.fullyBooked).toBe(true)
    expect(monthMark(s)).toBe('booked')
  })
  it('marks a month without data as none', () => {
    const s = summarize(sample(), { from: '2026-12-01', to: '2026-12-31' })
    expect(s.sharePct).toBeNull()
    expect(monthMark(s)).toBe('none')
  })
})

describe('sharePct', () => {
  it('rounds to whole percent', () => {
    expect(sharePct(1627, 1800)).toBe(90)
    expect(sharePct(0, 0)).toBeNull()
  })
})
