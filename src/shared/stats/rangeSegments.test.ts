import { describe, expect, it } from 'vitest'
import { eachDay, endOfMonth } from '../calendar/dates'
import { weekSegmentsOfMonth } from '../calendar/monthSegments'
import { createDemoData } from '../demo/demoData'
import { dayEntry, iv, testData, testProject, withDays } from '../demo/fixtures'
import { computeRange } from '../rules/range'
import { combineSegments, summarizeMonth } from './allocationSummary'
import { segmentsInRange, summarizeRangeSegments } from './rangeSegments'
import { weekdayAverages } from './weekdayAverages'

const TODAY = '2026-11-13'

describe('segmentsInRange', () => {
  it('gives the month segments for a calendar month', () => {
    const got = segmentsInRange({ from: '2026-11-01', to: '2026-11-30' })
    expect(got.map((s) => s.dates)).toEqual(weekSegmentsOfMonth(2026, 11).map((s) => s.dates))
  })

  it('covers every day of any range exactly once, cut at its edges', () => {
    const range = { from: '2026-02-25', to: '2026-04-02' }
    const got = segmentsInRange(range)
    expect(got.flatMap((s) => s.dates)).toEqual(eachDay(range))
    expect(got[0].range).toEqual({ from: '2026-02-25', to: '2026-02-28' })
    expect(got[0].partial).toBe(true)
    expect(got[got.length - 1].range).toEqual({ from: '2026-04-01', to: '2026-04-02' })
  })
})

describe('summarizeRangeSegments', () => {
  it('adds up a month exactly like summarizeMonth (demo data)', () => {
    const data = createDemoData(TODAY)
    for (const month of [1, 6, 9, 10, 11]) {
      const from = `2026-${String(month).padStart(2, '0')}-01`
      const range = { from, to: endOfMonth(from) }
      const { segments } = summarizeRangeSegments(data, range, TODAY)
      const { segments: _ignored, ...expected } = summarizeMonth(data, 2026, month, TODAY)
      expect(combineSegments(segments)).toEqual(expected)
    }
  })

  it('counts week-level hours only when the segment start lies in the range', () => {
    const data = testData(TODAY)
    data.projects.projects = [testProject('a')]
    withDays(data, [
      dayEntry('2026-11-09', [iv('07:00', '15:30')]),
      dayEntry('2026-11-11', [iv('07:00', '15:30')])
    ])
    data.weekAllocations = { '2026-11-09': [{ projectId: 'a', hc: 600 }] }
    const whole = combineSegments(
      summarizeRangeSegments(data, { from: '2026-11-09', to: '2026-11-10' }, TODAY).segments
    )
    expect(whole.weekAssignedHc).toBe(600)
    const cut = combineSegments(
      summarizeRangeSegments(data, { from: '2026-11-10', to: '2026-11-13' }, TODAY).segments
    )
    expect(cut.weekAssignedHc).toBe(0)
    expect(cut.restHc).toBe(800)
  })
})

describe('weekdayAverages', () => {
  it('averages normal working days only and keeps the schedule per weekday', () => {
    const data = testData(TODAY)
    withDays(data, [
      dayEntry('2026-11-02', [iv('07:00', '15:30')]), // Monday 8 h (with break rule)
      dayEntry('2026-11-09', [iv('07:00', '17:30')]), // Monday longer
      dayEntry('2026-11-10', [iv('07:00', '11:00')], { absence: { type: 'vacation', hc: 400 } }),
      dayEntry('2026-11-14', [iv('08:00', '10:00')]) // Saturday
    ])
    const days = computeRange(data, { from: '2026-11-01', to: '2026-11-15' }, '2026-11-15')
    const rows = weekdayAverages(days, data.settings.targetHcByWeekday)
    const monday = rows[0]
    const mondays = days.filter((d) => d.weekday === 0 && d.workOnlyHc > 0)
    expect(monday.days).toBe(2)
    expect(monday.workedHc).toBe(mondays[0].workOnlyHc + mondays[1].workOnlyHc)
    expect(monday.averageHc).toBe(Math.round(monday.workedHc / 2))
    expect(monday.scheduleHc).toBe(data.settings.targetHcByWeekday[0])
    // Tuesday had a vacation: not counted.
    expect(rows[1].days).toBe(0)
    expect(rows[1].averageHc).toBe(0)
    // Saturday appears because it was worked; Sunday (no schedule, no days) does not.
    expect(rows.map((r) => r.weekday)).toEqual([0, 1, 2, 3, 4, 5])
    expect(rows[5].days).toBe(1)
  })
})
