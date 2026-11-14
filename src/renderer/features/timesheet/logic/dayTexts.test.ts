import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import {
  dayDetailLines,
  dayOvertimeHc,
  dayProblems,
  overtimeTip,
  workedExplanation
} from './dayTexts'

const data = testData('2026-11-13')
const ctx = makeDayContext(data, '2026-11-13')
const day = (date: string, entry?: DayEntry) => computeDay(date, entry, ctx)

describe('workedExplanation', () => {
  it('is null when the rules did not change anything', () => {
    expect(
      workedExplanation('en', day('2026-11-10', dayEntry('2026-11-10', [iv('08:00', '12:00')])))
    ).toBeNull()
  })

  it('explains a deducted break', () => {
    // Tuesday 07:00-16:18 without a break: 9:18 clocked, 0:30 deducted -> 8:48 = 8.80 h
    const d = day('2026-11-10', dayEntry('2026-11-10', [iv('07:00', '16:18')]))
    expect(workedExplanation('en', d)).toBe(
      'Clocked 9 h 18 min, break deducted 30 min, credited 8.80 h'
    )
  })

  it('mentions frame time and manual overrides', () => {
    const d = day(
      '2026-11-13',
      dayEntry('2026-11-13', [iv('06:00', '10:00')], { workedOverrideHc: 400 })
    )
    expect(workedExplanation('en', d)).toBe(
      'Clocked 4 h, outside frame time 45 min, credited 3.25 h, taken from the time system 4.00 h (rules: 3.25 h)'
    )
  })
})

describe('dayProblems', () => {
  it('lists only interval problems, not missing data or the allocation state', () => {
    expect(
      dayProblems('en', day('2026-11-10', dayEntry('2026-11-10', [iv('08:00', null)])))
    ).toEqual(['A time interval has no end time'])
    expect(dayProblems('en', day('2026-11-11'))).toEqual([])
    expect(
      dayProblems('en', day('2026-11-12', dayEntry('2026-11-12', [iv('08:00', '12:00')])))
    ).toEqual([])
  })
})

describe('dayDetailLines', () => {
  it('lists times, rule effects, target and overtime', () => {
    const date = '2026-11-10'
    const entry = dayEntry(date, [iv('07:00', '16:18')])
    expect(dayDetailLines('en', day(date, entry), entry, data.settings.timeRules)).toEqual([
      '07:00-16:18',
      'No break clocked - 30 min deducted automatically',
      'Clocked 9 h 18 min, break deducted 30 min, credited 8.80 h',
      'Worked 8.8 h, target 8.5 h',
      'Overtime +0.3 h'
    ])
  })
})

describe('dayDetailLines with vacation as clock time', () => {
  it('names the vacation interval after its times', () => {
    const date = '2026-11-10'
    const entry = dayEntry(date, [iv('07:45', '12:00'), iv('12:00', '16:15', 'vacation')])
    const lines = dayDetailLines('en', day(date, entry), entry, data.settings.timeRules)
    expect(lines[0]).toBe('07:45-12:00, 12:00-16:15 Vacation')
    expect(lines).toContain('Worked 4.25 h, target 4.25 h')
  })
})

describe('dayOvertimeHc', () => {
  it('is worked minus target of a day with time data, also when it is zero', () => {
    const date = '2026-11-10'
    expect(dayOvertimeHc(day(date, dayEntry(date, [iv('07:00', '16:18')])))).toBe(30)
    expect(dayOvertimeHc(day(date, dayEntry(date, [iv('07:00', '16:00')])))).toBe(0)
  })

  it('is null without data and for a full-day vacation or flextime day', () => {
    const date = '2026-11-11'
    expect(dayOvertimeHc(day(date))).toBeNull()
    expect(
      dayOvertimeHc(day(date, dayEntry(date, [], { absence: { type: 'vacation' } })))
    ).toBeNull()
    // A flextime day off earns no overtime (the flextime balance still drops).
    expect(
      dayOvertimeHc(day(date, dayEntry(date, [], { absence: { type: 'flextime' } })))
    ).toBeNull()
  })
})

describe('overtimeTip', () => {
  it('names worked, target and the deducted absences (only when there are any)', () => {
    expect(overtimeTip('en', 3920, 0, 4000)).toBe('Worked 39.2 h, target 40 h')
    expect(overtimeTip('en', 3120, 800, 3200)).toBe(
      'Worked 31.2 h, target 32 h (absences 8 h deducted)'
    )
  })

  it('uses German words and the decimal comma', () => {
    expect(overtimeTip('de', 3120, 800, 3200)).toBe(
      'Ist 31,2 h, Soll 32 h (Abwesenheiten 8 h abgezogen)'
    )
  })
})

describe('dayDetailLines in German', () => {
  it('translates every line and the holiday name', () => {
    const date = '2026-11-10'
    const entry = dayEntry(date, [iv('07:00', '16:18', 'homeoffice')])
    expect(dayDetailLines('de', day(date, entry), entry, data.settings.timeRules)).toEqual([
      '07:00-16:18 (Homeoffice)',
      'Keine Pause gestempelt - 30 min automatisch abgezogen',
      'Gestempelt 9 h 18 min, Pause abgezogen 30 min, angerechnet 8,80 h',
      'Ist 8,8 h, Soll 8,5 h',
      'Überstunden +0,3 h'
    ])
    const christmas = '2026-12-25'
    expect(dayDetailLines('de', day(christmas), undefined, data.settings.timeRules)).toContain(
      'Christtag'
    )
  })
})
