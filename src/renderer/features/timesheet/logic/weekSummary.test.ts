import { describe, expect, it } from 'vitest'
import { bookedIndex } from '@shared/booking'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import type { BookingsDoc, DayEntry } from '@shared/types'
import {
  projectHcOn,
  projectNoteOn,
  projectWeekHc,
  offLabel,
  summarizeWeek,
  weekBookingStatus,
  weekOvertimeHc
} from './weekSummary'

const MON = '2026-11-09'
const dates = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']

function entry(date: string, rows: [string, number, string?][]): DayEntry {
  return dayEntry(date, [iv('08:00', '12:00')], {
    allocations: rows.map(([projectId, hc, note]) =>
      note ? { projectId, hc, note } : { projectId, hc }
    )
  })
}

describe('summarizeWeek', () => {
  it('sums worked, target, flextime and open/over hours per day', () => {
    const data = withDays(testData('2026-11-13'), [
      entry('2026-11-09', [['a', 100]]), // 4 h worked, 3 h open
      entry('2026-11-10', [['a', 500]]) // 4 h worked, 1 h over
    ])
    const days = computeRange(data, { from: MON, to: '2026-11-15' }, '2026-11-13')
    const entries = days.map((d) => data.days['2026']?.[d.date])
    const s = summarizeWeek(days, entries, bookedIndex({ records: [] }))
    expect(s.workedHc).toBe(800)
    expect(s.assignedHc).toBe(600)
    expect(s.restHc).toBe(200)
    expect(s.overHc).toBe(100)
    expect(s.sharePct).toBe(75)
    expect(s.byProject).toEqual([{ projectId: 'a', hc: 600 }])
    expect(s.booking).toBe('none')
    expect(s.offLabel).toBeNull()
    // Only Monday and Tuesday have times: the target of the other days does not count.
    expect(s.targetHc).toBe(days[0].targetHc + days[1].targetHc)
    expect(s.flexDeltaHc).toBe(days.reduce((t, d) => t + d.flexDeltaHc, 0))
    expect(s.absenceCreditHc).toBe(0)
    expect(weekOvertimeHc(s)).toBe(s.flexDeltaHc)
  })

  it('shows no overtime for a week without data', () => {
    const data = testData('2026-11-13')
    const days = computeRange(data, { from: MON, to: '2026-11-15' }, '2026-11-13')
    const s = summarizeWeek(
      days,
      days.map(() => undefined),
      bookedIndex({ records: [] })
    )
    expect(weekOvertimeHc(s)).toBeNull()
  })
})

describe('project hours', () => {
  const e1 = entry('2026-11-09', [
    ['a', 100],
    ['a', 50, 'Workshop'],
    ['b', 200]
  ])
  const e2 = entry('2026-11-10', [['a', 300]])
  it('sums duplicate rows and finds the note', () => {
    expect(projectHcOn(e1, 'a')).toBe(150)
    expect(projectHcOn(undefined, 'a')).toBe(0)
    expect(projectNoteOn(e1, 'a')).toBe('Workshop')
    expect(projectNoteOn(e2, 'a')).toBeUndefined()
    expect(projectWeekHc([e1, undefined, e2], 'a')).toBe(450)
  })
})

describe('weekBookingStatus', () => {
  const entries = [
    entry(dates[0], [['a', 400]]),
    entry(dates[1], [['a', 400]]),
    undefined,
    undefined,
    undefined
  ]
  function doc(items: { date: string; projectId: string; hc: number }[]): BookingsDoc {
    return {
      records: [{ id: 'r', createdAt: '', from: MON, to: MON, periodLabel: '', lines: [], items }]
    }
  }
  it('is none without bookings', () => {
    expect(weekBookingStatus(dates, entries, bookedIndex({ records: [] }))).toBe('none')
  })
  it('is partial when only some days are booked', () => {
    const idx = bookedIndex(doc([{ date: dates[0], projectId: 'a', hc: 400 }]))
    expect(weekBookingStatus(dates, entries, idx)).toBe('partial')
  })
  it('is booked when every day with hours matches', () => {
    const idx = bookedIndex(
      doc([
        { date: dates[0], projectId: 'a', hc: 400 },
        { date: dates[1], projectId: 'a', hc: 400 }
      ])
    )
    expect(weekBookingStatus(dates, entries, idx)).toBe('booked')
  })
  it('is changed when a day has less than was booked', () => {
    const idx = bookedIndex(doc([{ date: dates[0], projectId: 'a', hc: 500 }]))
    expect(weekBookingStatus(dates, entries, idx)).toBe('changed')
  })
})

describe('offLabel', () => {
  it('names a week that is entirely vacation and holidays', () => {
    const data = withDays(testData('2026-11-13'), [
      ...['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map((d) =>
        dayEntry(d, [], { absence: { type: 'vacation' } })
      )
    ])
    // 25 Dec 2026 is a holiday (Friday).
    const days = computeRange(data, { from: '2026-12-21', to: '2026-12-27' }, '2026-11-13')
    expect(offLabel(days)).toBe('Vacation, Holiday')
  })
  it('is null when a working day is neither', () => {
    const data = testData('2026-11-13')
    const days = computeRange(data, { from: MON, to: '2026-11-15' }, '2026-11-13')
    expect(offLabel(days)).toBeNull()
  })
})
