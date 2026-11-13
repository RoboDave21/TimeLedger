import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import { dayDetailLines, dayProblems, workedExplanation } from './dayTexts'

const data = testData('2026-11-13')
const ctx = makeDayContext(data, '2026-11-13')
const day = (date: string, entry?: DayEntry) => computeDay(date, entry, ctx)

describe('workedExplanation', () => {
  it('is null when the rules did not change anything', () => {
    expect(
      workedExplanation(day('2026-11-10', dayEntry('2026-11-10', [iv('08:00', '12:00')])))
    ).toBeNull()
  })

  it('explains a deducted break', () => {
    // Tuesday 07:00-16:18 without a break: 9:18 clocked, 0:30 deducted -> 8:48 = 8.80 h
    const d = day('2026-11-10', dayEntry('2026-11-10', [iv('07:00', '16:18')]))
    expect(workedExplanation(d)).toBe('Clocked 9:18, break deducted 0:30, credited 8.80 h')
  })

  it('mentions frame time and manual overrides', () => {
    const d = day(
      '2026-11-13',
      dayEntry('2026-11-13', [iv('06:00', '10:00')], { workedOverrideHc: 400 })
    )
    expect(workedExplanation(d)).toBe(
      'Clocked 4:00, outside frame time 0:45, credited 3.25 h, entered manually 4.00 h (rules: 3.25 h)'
    )
  })
})

describe('dayProblems', () => {
  it('lists only interval problems, not missing data or the allocation state', () => {
    expect(dayProblems(day('2026-11-10', dayEntry('2026-11-10', [iv('08:00', null)])))).toEqual([
      'A time interval has no end time'
    ])
    expect(dayProblems(day('2026-11-11'))).toEqual([])
    expect(dayProblems(day('2026-11-12', dayEntry('2026-11-12', [iv('08:00', '12:00')])))).toEqual(
      []
    )
  })
})

describe('dayDetailLines', () => {
  it('lists times, rule effects, target and flextime', () => {
    const date = '2026-11-10'
    const entry = dayEntry(date, [iv('07:00', '16:18')])
    expect(dayDetailLines(day(date, entry), entry)).toEqual([
      '07:00-16:18',
      'Clocked 9:18, break deducted 0:30, credited 8.80 h',
      'Worked 8.8 h, target 8.5 h',
      'Flextime +0.3 h'
    ])
  })
})
