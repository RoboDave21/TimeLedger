import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import { calculationLines, doctorMinutes } from './dayResult'

const TODAY = '2026-11-13'
const ctx = makeDayContext(testData(TODAY), TODAY)
const DAY = '2026-11-10' // Tuesday: frame 06:45-19:00, minimum break 30 min
const lines = (e: DayEntry) => calculationLines(computeDay(e.date, e, ctx), e.intervals)

describe('calculationLines', () => {
  it('shows clocked time, the cut and the break in minutes', () => {
    // 06:32-12:00 and 12:00-17:42: 11 h 10 min clocked, 13 min before 06:45, no break.
    const e = dayEntry(DAY, [iv('06:32', '12:00'), iv('12:00', '17:42')])
    expect(lines(e)).toEqual([
      { kind: 'clocked', min: 670 },
      { kind: 'outsideFrame', min: 13 },
      { kind: 'break', min: 30 }
    ])
  })

  it('leaves out zero deductions', () => {
    const e = dayEntry(DAY, [iv('07:00', '12:00'), iv('12:30', '16:00')])
    expect(lines(e)).toEqual([{ kind: 'clocked', min: 510 }])
  })

  it('has no stamping lines on a day whose times are all vacation / sick', () => {
    const e = dayEntry(DAY, [iv('07:45', '12:00', 'vacation'), iv('12:00', '16:15', 'sick')])
    expect(lines(e)).toEqual([])
    expect(lines(dayEntry(DAY, [], { absence: { type: 'vacation' } }))).toEqual([])
  })

  it('keeps vacation intervals out of the clocked time', () => {
    const e = dayEntry(DAY, [iv('07:45', '12:00'), iv('12:00', '16:15', 'vacation')])
    expect(lines(e)).toEqual([{ kind: 'clocked', min: 255 }])
  })

  it('names hours taken from the time system and doctor visits', () => {
    const e = dayEntry(DAY, [iv('07:00', '12:00'), iv('12:30', '14:00', 'paidAbsence')], {
      workedOverrideHc: 500
    })
    expect(lines(e)).toEqual([
      { kind: 'clocked', min: 390 },
      { kind: 'rules' },
      { kind: 'taken', from: 'unknown' },
      { kind: 'doctor', min: 90 }
    ])
  })

  it('shows a whole day of training as its own line (its target counts as worked)', () => {
    expect(lines(dayEntry(DAY, [], { absence: { type: 'training' } }))).toEqual([
      { kind: 'trainingDay' }
    ])
  })

  it('turns doctor hours back into exact minutes', () => {
    for (const min of [1, 13, 59, 61, 95, 479]) {
      expect(doctorMinutes({ doctorHc: Math.round((min * 100) / 60) })).toBe(min)
    }
  })
})
