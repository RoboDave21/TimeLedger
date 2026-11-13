import { describe, expect, it } from 'vitest'
import { bookedIndex } from '@shared/booking'
import { weekSegmentOf } from '@shared/calendar'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import {
  offKinds,
  projectHcIn,
  projectHcOn,
  projectNoteOn,
  projectWeekHc,
  summarizeWeek,
  weekOvertimeHc
} from './weekSummary'

const MON = '2026-11-09'
const NO_BOOKINGS = bookedIndex({ records: [] })

function entry(date: string, rows: [string, number, string?][]): DayEntry {
  return dayEntry(date, [iv('08:00', '12:00')], {
    allocations: rows.map(([projectId, hc, note]) =>
      note ? { projectId, hc, note } : { projectId, hc }
    )
  })
}

describe('summarizeWeek', () => {
  it('sums worked, target, overtime and hours on projects (day and week-level)', () => {
    const data = withDays(testData('2026-11-13'), [
      entry('2026-11-09', [['a', 100]]), // 4 h worked
      entry('2026-11-10', [['a', 300]]) // 4 h worked
    ])
    const days = computeRange(data, { from: MON, to: '2026-11-15' }, '2026-11-13')
    const entries = days.map((d) => data.days['2026']?.[d.date])
    const s = summarizeWeek(
      weekSegmentOf(MON),
      days,
      entries,
      [{ projectId: 'b', hc: 200 }],
      NO_BOOKINGS
    )
    expect(s.workedHc).toBe(800)
    expect(s.dayAssignedHc).toBe(400)
    expect(s.weekAssignedHc).toBe(200)
    expect(s.restHc).toBe(200)
    expect(s.sharePct).toBe(75)
    expect(s.byProject).toEqual([
      { projectId: 'a', dayHc: 400, weekHc: 0, totalHc: 400 },
      { projectId: 'b', dayHc: 0, weekHc: 200, totalHc: 200 }
    ])
    expect(s.booking).toBe('none')
    expect(s.offKinds).toBeNull()
    // Only Monday and Tuesday have times: the target of the other days does not count.
    expect(s.targetHc).toBe(1700)
    expect(s.overtimeHc).toBe(-900)
    expect(weekOvertimeHc(s)).toBe(-900)
  })

  it('shows no overtime for a week without data', () => {
    const data = testData('2026-11-13')
    const days = computeRange(data, { from: MON, to: '2026-11-15' }, '2026-11-13')
    const s = summarizeWeek(
      weekSegmentOf(MON),
      days,
      days.map(() => undefined),
      [],
      NO_BOOKINGS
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
    expect(projectHcIn([{ projectId: 'a', hc: 75 }], 'a')).toBe(75)
    expect(projectNoteOn(e1, 'a')).toBe('Workshop')
    expect(projectNoteOn(e2, 'a')).toBeUndefined()
    expect(projectWeekHc([e1, undefined, e2], 'a')).toBe(450)
  })
})

describe('offKinds', () => {
  it('names a week that is entirely vacation and holidays', () => {
    const data = withDays(testData('2026-11-13'), [
      ...['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map((d) =>
        dayEntry(d, [], { absence: { type: 'vacation' } })
      )
    ])
    // 25 Dec 2026 is a holiday (Friday).
    const days = computeRange(data, { from: '2026-12-21', to: '2026-12-27' }, '2026-11-13')
    expect(offKinds(days)).toEqual(['vacation', 'holiday'])
  })
  it('is null when a working day is neither', () => {
    const data = testData('2026-11-13')
    const days = computeRange(data, { from: MON, to: '2026-11-15' }, '2026-11-13')
    expect(offKinds(days)).toBeNull()
  })
})
