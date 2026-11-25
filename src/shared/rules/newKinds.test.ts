import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '../demo/fixtures'
import { summarizeRange } from '../stats/totals'
import type { DayEntry, TimeInterval } from '../types'
import { planAbsenceRange } from './absenceRange'
import { makeDayContext } from './context'
import { computeDay } from './dayComputation'

/**
 * Business trip, passive travel time and training as kinds of a clock-time
 * line, a whole day of training and a whole day of short-time work
 * (docs/features/time-rules.md).
 */

const MON = '2026-11-09'
const HOLIDAY = '2026-12-08'
const TODAY = '2026-11-20'
const data = testData(TODAY)
const ctx = makeDayContext(data, TODAY)

function run(date: string, intervals: TimeInterval[], extra: Partial<DayEntry> = {}) {
  return computeDay(date, dayEntry(date, intervals, extra), ctx)
}

describe('business trip, passive travel time and training as interval kinds', () => {
  it('count exactly like office: credited, frame time and break rule apply', () => {
    const office = run(MON, [iv('06:20', '12:00'), iv('12:10', '17:00')])
    for (const kind of ['businessTrip', 'passiveTravel', 'training'] as const) {
      const d = run(MON, [iv('06:20', '12:00', kind), iv('12:10', '17:00', kind)])
      expect(d.workedHc).toBe(office.workedHc)
      expect(d.workOnlyHc).toBe(office.workOnlyHc)
      expect(d.frameCutMin).toBe(office.frameCutMin)
      expect(d.breakDeductMin).toBe(office.breakDeductMin)
      expect(d.flexDeltaHc).toBe(office.flexDeltaHc)
      expect(d.absenceHc).toBe(0)
    }
  })

  it('marks the day as a business trip or training day', () => {
    const trip = run(MON, [
      iv('06:50', '07:55', 'passiveTravel'),
      iv('08:00', '12:00', 'businessTrip')
    ])
    expect(trip.businessTrip).toBe(true)
    expect(trip.training).toBe(false)
    expect(run(MON, [iv('08:00', '12:00', 'training')]).training).toBe(true)
    expect(run(MON, [iv('08:00', '12:00')]).businessTrip).toBe(false)
  })
})

describe('a whole day of training', () => {
  it('counts its target as worked: overtime 0, flextime unchanged, hours stay unassigned', () => {
    const d = run(MON, [], { absence: { type: 'training' } })
    expect(d.trainingDayHc).toBe(850)
    expect(d.workedHc).toBe(850)
    expect(d.workOnlyHc).toBe(850)
    expect(d.absenceHc).toBe(0)
    expect(d.absenceCreditHc).toBe(0)
    expect(d.effectiveTargetHc).toBe(850)
    expect(d.overtimeHc).toBe(0)
    expect(d.flexDeltaHc).toBe(0)
    expect(d.unassignedHc).toBe(850)
    expect(d.training).toBe(true)
    expect(d.coreGaps).toEqual([])
  })

  it('its hours can be assigned to projects', () => {
    const d = run(MON, [], {
      absence: { type: 'training' },
      allocations: [{ projectId: 'p', hc: 300 }]
    })
    expect(d.unassignedHc).toBe(550)
    expect(d.overAllocatedHc).toBe(0)
  })

  it('is 0 h on a public holiday', () => {
    const d = run(HOLIDAY, [], { absence: { type: 'training' } })
    expect(d.workOnlyHc).toBe(0)
    expect(d.overtimeHc).toBe(0)
  })
})

describe('a whole day of short-time work (Kurzarbeit)', () => {
  it('counts like flextime off: nothing credited, flextime minus the target, overtime 0', () => {
    const d = run(MON, [], { absence: { type: 'shortTime' } })
    expect(d.workedHc).toBe(0)
    expect(d.absenceCreditHc).toBe(0)
    expect(d.absenceByKind.shortTime).toBe(850)
    expect(d.absenceByKind.flextimeOff).toBe(0)
    expect(d.absenceHc).toBe(850)
    expect(d.effectiveTargetHc).toBe(0)
    expect(d.overtimeHc).toBe(0)
    expect(d.flexDeltaHc).toBe(-850)
    expect(d.vacationHc).toBe(0)
  })
})

describe('several days and Insights counts', () => {
  it('a range of training days skips only days with clock times (project hours fit)', () => {
    const withDays = testData(TODAY)
    withDays.days['2026'] = {
      '2026-11-10': dayEntry('2026-11-10', [], { allocations: [{ projectId: 'p', hc: 100 }] }),
      '2026-11-11': dayEntry('2026-11-11', [iv('08:00', '12:00')])
    }
    const range = { from: '2026-11-09', to: '2026-11-11' }
    expect(planAbsenceRange(withDays, range, 'training', TODAY)).toMatchObject({
      days: ['2026-11-09', '2026-11-10'],
      skipped: ['2026-11-11']
    })
    expect(planAbsenceRange(withDays, range, 'shortTime', TODAY).skipped).toEqual([
      '2026-11-10',
      '2026-11-11'
    ])
  })

  it('counts business-trip, training and short-time work days', () => {
    const withDays = testData(TODAY)
    withDays.days['2026'] = {
      '2026-11-09': dayEntry('2026-11-09', [
        iv('06:50', '07:55', 'passiveTravel'),
        iv('08:00', '16:00', 'businessTrip')
      ]),
      '2026-11-10': dayEntry('2026-11-10', [], { absence: { type: 'training' } }),
      '2026-11-11': dayEntry('2026-11-11', [iv('08:00', '12:00', 'training')]),
      '2026-11-12': dayEntry('2026-11-12', [], { absence: { type: 'shortTime' } })
    }
    const s = summarizeRange(withDays, { from: '2026-11-09', to: '2026-11-13' }, TODAY)
    expect(s.businessTripDays).toBe(1)
    expect(s.trainingDays).toBe(2)
    expect(s.shortTimeDays).toBe(1)
    expect(s.time.absenceByKind.shortTime).toBe(850)
  })
})
