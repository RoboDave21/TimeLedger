import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '../demo/fixtures'
import type { DayEntry, TimeInterval } from '../types'
import { makeDayContext } from './context'
import { computeDay } from './dayComputation'

const MON = '2026-11-09'
const THU = '2026-11-12'
const FRI = '2026-11-13'
const TODAY = '2026-11-20'
const ctx = makeDayContext(testData(TODAY), TODAY)

function run(date: string, intervals: TimeInterval[], extra: Partial<DayEntry> = {}) {
  return computeDay(date, dayEntry(date, intervals, extra), ctx)
}

describe('mandatory rule vectors (default settings)', () => {
  const cases: [string, string, TimeInterval[], number][] = [
    ['full break deducted', MON, [iv('07:45', '16:23')], 813],
    ['gap 27 min, 3 deducted', MON, [iv('07:33', '11:39'), iv('12:06', '17:18')], 925],
    ['frame cut before, 40 min break', MON, [iv('06:40', '12:39'), iv('13:19', '16:47')], 937],
    ['gap outside window', THU, [iv('07:36', '16:48'), iv('17:15', '19:13')], 1045],
    [
      'three intervals, 10 deducted',
      THU,
      [iv('07:06', '11:47'), iv('12:07', '16:20'), iv('16:42', '19:14')],
      1103
    ],
    // HR's explanation (2026-11): the stamped break counts towards the 30 min, it
    // is not added to them - 6 h by 13:00, out 13:00-13:30 = 30 min break in total.
    [
      'HR example: stamped 30 min = the whole break',
      THU,
      [iv('07:00', '13:00'), iv('13:30', '16:00')],
      850
    ],
    ['HR example: no stamped break, 6 h 30 min', THU, [iv('07:00', '13:30')], 600],
    ['Friday without break rule', FRI, [iv('07:47', '15:07')], 733],
    ['Friday frame cut', FRI, [iv('06:44', '12:02')], 528],
    [
      'mixed kinds',
      MON,
      [
        iv('07:05', '08:00'),
        iv('08:00', '08:30', 'paidAbsence'),
        iv('08:30', '12:13'),
        iv('13:29', '16:24', 'homeoffice')
      ],
      805
    ],
    [
      'flextime not credited',
      MON,
      [iv('08:30', '09:14', 'flextime'), iv('09:14', '17:42', 'homeoffice')],
      797
    ],
    ['rounding half up', MON, [iv('07:33', '11:40'), iv('12:11', '16:32')], 847],
    ['only time beyond 6 h deductible', MON, [iv('07:00', '13:10')], 600],
    ['under 6 h, nothing deducted', MON, [iv('07:00', '12:00')], 500]
  ]
  for (const [name, date, intervals, expected] of cases) {
    it(name, () => {
      expect(run(date, intervals).ruleWorkedHc).toBe(expected)
    })
  }

  it('reports the intermediate minutes', () => {
    const d = run(THU, [iv('07:06', '11:47'), iv('12:07', '16:20'), iv('16:42', '19:14')])
    expect(d.grossMin).toBe(672)
    expect(d.frameCutMin).toBe(14)
    expect(d.breakTakenMin).toBe(20)
    expect(d.breakDeductMin).toBe(10)
    const f = run(MON, [iv('06:40', '12:39'), iv('13:19', '16:47')])
    expect(f.frameCutMin).toBe(5)
    expect(f.breakTakenMin).toBe(40)
    expect(f.breakDeductMin).toBe(0)
  })
})

describe('interval issues', () => {
  it('ignores open intervals and flags them', () => {
    const d = run(MON, [iv('07:00', '12:00'), iv('12:30', null)])
    expect(d.ruleWorkedHc).toBe(500)
    expect(d.issues).toContain('openInterval')
  })
  it('flags invalid intervals', () => {
    const d = run(MON, [iv('12:00', '11:00'), iv('08:00', '08:00')])
    expect(d.ruleWorkedHc).toBe(0)
    expect(d.issues).toEqual(expect.arrayContaining(['invalidInterval']))
  })
  it('flags overlaps but still sums as-is', () => {
    const d = run(FRI, [iv('09:00', '11:00'), iv('08:00', '10:00')])
    expect(d.issues).toContain('overlap')
    expect(d.ruleWorkedHc).toBe(400)
  })
  it('respects unbounded frames', () => {
    const data = testData(TODAY)
    data.settings.timeRules.frameStart = null
    data.settings.timeRules.frameEnd = null
    const c = makeDayContext(data, TODAY)
    const d = computeDay(FRI, dayEntry(FRI, [iv('05:00', '20:00')]), c)
    expect(d.frameCutMin).toBe(0)
    expect(d.ruleWorkedHc).toBe(1500)
  })
  it('detects homeoffice', () => {
    expect(run(MON, [iv('08:00', '12:00', 'homeoffice')]).homeOffice).toBe(true)
    expect(run(MON, [iv('08:00', '12:00')]).homeOffice).toBe(false)
  })
  it('tells a whole home-office day from a partial one', () => {
    const whole = run(MON, [iv('08:00', '12:00', 'homeoffice'), iv('12:30', '16:30', 'homeoffice')])
    expect(whole.homeOffice).toBe(true)
    expect(whole.homeOfficeOnly).toBe(true)
    const part = run(MON, [iv('08:00', '12:00', 'homeoffice'), iv('12:30', '16:30')])
    expect(part.homeOffice).toBe(true)
    expect(part.homeOfficeOnly).toBe(false)
    const training = run(MON, [
      iv('08:00', '12:00', 'homeoffice'),
      iv('12:30', '16:30', 'training')
    ])
    expect(training.homeOfficeOnly).toBe(false)
    expect(run(MON, [iv('08:00', '12:00')]).homeOfficeOnly).toBe(false)
  })
  it('keeps a home-office day whole beside time away', () => {
    // A doctor's visit or flextime is not work: the work itself was all at home.
    const d = run(MON, [iv('08:00', '09:00', 'flextime'), iv('09:00', '16:00', 'homeoffice')])
    expect(d.homeOfficeOnly).toBe(true)
  })
  it('does not change any hours for a partial home-office day', () => {
    const office = run(MON, [iv('08:00', '12:00'), iv('12:30', '16:30')])
    const part = run(MON, [iv('08:00', '12:00', 'homeoffice'), iv('12:30', '16:30')])
    expect(part.workedHc).toBe(office.workedHc)
    expect(part.overtimeHc).toBe(office.overtimeHc)
  })
})

describe('targets, holidays, absences', () => {
  it('has target 0 on holidays and counts work fully', () => {
    const d = run('2026-12-08', [iv('08:00', '10:00')])
    expect(d.holiday?.name).toBe('Immaculate Conception')
    expect(d.scheduleHc).toBe(850)
    expect(d.targetHc).toBe(0)
    expect(d.flexDeltaHc).toBe(200)
  })
  it('vacation day is flextime neutral and consumes the target', () => {
    const mon = run(MON, [], { absence: { type: 'vacation' } })
    expect(mon.flexDeltaHc).toBe(0)
    expect(mon.vacationHc).toBe(850)
    expect(mon.absenceCreditHc).toBe(850)
    expect(mon.absenceType).toBe('vacation')
    const fri = run(FRI, [], { absence: { type: 'vacation' } })
    expect(fri.vacationHc).toBe(450)
    expect(fri.flexDeltaHc).toBe(0)
  })
  it('vacation on a holiday consumes nothing', () => {
    const d = run('2026-12-08', [], { absence: { type: 'vacation' } })
    expect(d.vacationHc).toBe(0)
    expect(d.flexDeltaHc).toBe(0)
  })
  it('flextime day reduces the balance by the target', () => {
    expect(run(MON, [], { absence: { type: 'flextime' } }).flexDeltaHc).toBe(-850)
    expect(run(FRI, [], { absence: { type: 'flextime' } }).flexDeltaHc).toBe(-450)
  })
  it('sick and otherPaid are neutral without consuming vacation', () => {
    for (const type of ['sick', 'otherPaid'] as const) {
      const d = run(MON, [], { absence: { type } })
      expect(d.flexDeltaHc).toBe(0)
      expect(d.vacationHc).toBe(0)
    }
  })
  it('partial vacation combined with work', () => {
    const d = run(MON, [iv('08:00', '12:15')], { absence: { type: 'vacation', hc: 425 } })
    expect(d.workedHc).toBe(425)
    expect(d.vacationHc).toBe(425)
    expect(d.flexDeltaHc).toBe(0)
  })
  it('weekend work is all plus', () => {
    const d = run('2026-11-14', [iv('09:00', '11:00')])
    expect(d.isWeekend).toBe(true)
    expect(d.targetHc).toBe(0)
    expect(d.flexDeltaHc).toBe(200)
  })
})

describe('override, allocation and data issues', () => {
  it('uses the override', () => {
    const d = run(MON, [iv('07:45', '16:23')], { workedOverrideHc: 900 })
    expect(d.ruleWorkedHc).toBe(813)
    expect(d.workedHc).toBe(900)
    expect(d.isOverridden).toBe(true)
    expect(d.flexDeltaHc).toBe(50)
  })
  it('override alone counts as time data', () => {
    const d = run(MON, [], { workedOverrideHc: 850 })
    expect(d.flexDeltaHc).toBe(0)
    expect(d.issues).not.toContain('noData')
  })
  it('computes unassigned and overAllocated', () => {
    const a = run(MON, [iv('07:45', '16:23')], { allocations: [{ projectId: 'p1', hc: 500 }] })
    expect(a.allocatedHc).toBe(500)
    expect(a.unassignedHc).toBe(313)
    expect(a.overAllocatedHc).toBe(0)
    expect(a.issues).toContain('unassigned')
    const b = run(MON, [iv('07:45', '16:23')], {
      allocations: [
        { projectId: 'p1', hc: 500 },
        { projectId: 'p2', hc: 400 }
      ]
    })
    expect(b.unassignedHc).toBe(0)
    expect(b.overAllocatedHc).toBe(87)
    expect(b.issues).toEqual(['overAllocated'])
  })
  it('does not flag unassigned in the future', () => {
    const d = computeDay('2026-11-30', dayEntry('2026-11-30', [], { workedOverrideHc: 400 }), ctx)
    expect(d.unassignedHc).toBe(400)
    expect(d.issues).not.toContain('unassigned')
  })
  it('handles days without data', () => {
    const past = computeDay(MON, undefined, ctx)
    expect(past.flexDeltaHc).toBe(0)
    expect(past.hasData).toBe(false)
    expect(past.issues).toEqual(['noData'])
    expect(computeDay(TODAY, undefined, ctx).issues).toEqual([])
    expect(computeDay('2026-11-14', undefined, ctx).issues).toEqual([])
    expect(computeDay('2026-11-01', undefined, ctx).issues).toEqual([])
  })
  it('allocations alone are data but not time data', () => {
    const d = run(MON, [], { allocations: [{ projectId: 'p1', hc: 100 }] })
    expect(d.hasData).toBe(true)
    expect(d.flexDeltaHc).toBe(0)
    expect(d.issues).toEqual(['noData', 'overAllocated'])
  })
  it('open interval alone does not move the balance', () => {
    const d = run(MON, [iv('07:00', null)])
    expect(d.flexDeltaHc).toBe(0)
    expect(d.hasData).toBe(true)
  })
})
