import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '../demo/fixtures'
import type { DayEntry, TimeInterval } from '../types'
import { makeDayContext } from './context'
import { computeDay } from './dayComputation'

/** The owner's figures of a day: Worked (workOnlyHc), Target, Absence, Overtime. */

const MON = '2026-11-09'
const HOLIDAY = '2026-12-08'
const TODAY = '2026-11-20'
const ctx = makeDayContext(testData(TODAY), TODAY)

function run(date: string, intervals: TimeInterval[], extra: Partial<DayEntry> = {}) {
  return computeDay(date, dayEntry(date, intervals, extra), ctx)
}

describe("owner's day figures", () => {
  it('plain working day: overtime equals the flextime delta', () => {
    const d = run(MON, [iv('07:45', '16:23')])
    expect(d.workOnlyHc).toBe(813)
    expect(d.absenceHc).toBe(0)
    expect(d.effectiveTargetHc).toBe(850)
    expect(d.overtimeHc).toBe(-37)
    expect(d.flexDeltaHc).toBe(-37)
    expect(d.hasTimeData).toBe(true)
  })
  it('vacation day: target 0, no overtime', () => {
    const d = run(MON, [], { absence: { type: 'vacation' } })
    expect(d.absenceByKind).toEqual({
      vacation: 850,
      sick: 0,
      flextimeOff: 0,
      doctor: 0,
      other: 0,
      shortTime: 0
    })
    expect(d.absenceHc).toBe(850)
    expect(d.effectiveTargetHc).toBe(0)
    expect(d.overtimeHc).toBe(0)
  })
  it('sick day', () => {
    const d = run(MON, [], { absence: { type: 'sick' } })
    expect(d.absenceByKind.sick).toBe(850)
    expect(d.effectiveTargetHc).toBe(0)
    expect(d.overtimeHc).toBe(0)
  })
  it('flextime day off: overtime 0 while the balance drops by the schedule', () => {
    const d = run(MON, [], { absence: { type: 'flextime' } })
    expect(d.absenceByKind.flextimeOff).toBe(850)
    expect(d.effectiveTargetHc).toBe(0)
    expect(d.overtimeHc).toBe(0)
    expect(d.flexDeltaHc).toBe(-850)
  })
  it('partial flextime interval counts as time off in lieu', () => {
    const d = run(MON, [iv('07:00', '11:00'), iv('11:00', '15:30', 'flextime')])
    expect(d.workOnlyHc).toBe(400)
    expect(d.absenceByKind.flextimeOff).toBe(450)
    expect(d.effectiveTargetHc).toBe(400)
    expect(d.overtimeHc).toBe(0)
    expect(d.flexDeltaHc).toBe(-450)
  })
  it("doctor's visit is absence, not worked time", () => {
    const d = run(MON, [
      iv('07:00', '10:00'),
      iv('10:00', '12:00', 'paidAbsence'),
      iv('12:30', '16:00')
    ])
    expect(d.workedHc).toBe(850)
    expect(d.doctorHc).toBe(200)
    expect(d.workOnlyHc).toBe(650)
    expect(d.absenceByKind.doctor).toBe(200)
    expect(d.effectiveTargetHc).toBe(650)
    expect(d.overtimeHc).toBe(0)
    expect(d.flexDeltaHc).toBe(0)
  })
  it("only worked hours can go to projects (doctor's visit excluded)", () => {
    const d = run(
      MON,
      [iv('07:00', '10:00'), iv('10:00', '12:00', 'paidAbsence'), iv('12:30', '16:00')],
      {
        allocations: [{ projectId: 'p', hc: 700 }]
      }
    )
    expect(d.unassignedHc).toBe(0)
    expect(d.overAllocatedHc).toBe(50)
  })
  it('public holiday without work', () => {
    const d = computeDay(HOLIDAY, undefined, ctx)
    expect(d.effectiveTargetHc).toBe(0)
    expect(d.overtimeHc).toBe(0)
    expect(d.hasTimeData).toBe(false)
  })
  it('public holiday with work: all of it is overtime', () => {
    const d = run(HOLIDAY, [iv('08:00', '10:00')])
    expect(d.effectiveTargetHc).toBe(0)
    expect(d.overtimeHc).toBe(200)
  })
  it('full-day absence on a holiday covers nothing', () => {
    expect(run(HOLIDAY, [], { absence: { type: 'vacation' } }).absenceHc).toBe(0)
  })
  it('day without data counts 0 overtime', () => {
    const d = computeDay(MON, undefined, ctx)
    expect(d.hasTimeData).toBe(false)
    expect(d.overtimeHc).toBe(0)
    expect(d.effectiveTargetHc).toBe(850)
  })
  it('other paid leave is kept as its own kind', () => {
    const d = run(MON, [iv('07:00', '11:00')], { absence: { type: 'otherPaid', hc: 450 } })
    expect(d.absenceByKind.other).toBe(450)
    expect(d.effectiveTargetHc).toBe(400)
    expect(d.overtimeHc).toBe(0)
  })
})
