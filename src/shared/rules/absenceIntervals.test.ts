import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { summarizeRange } from '../stats/totals'
import type { DayEntry, TimeInterval } from '../types'
import { makeDayContext } from './context'
import { computeDay } from './dayComputation'
import { vacationRemainingAt, vacationSummary } from './vacation'

/**
 * Vacation and sick as a kind of clock interval ("12:00-16:15 Vacation"):
 * they count exactly like a partial absence of the same hours.
 */

const MON = '2026-11-09'
const TODAY = '2026-11-20'
const ctx = makeDayContext(testData(TODAY), TODAY)

function run(intervals: TimeInterval[], extra: Partial<DayEntry> = {}) {
  return computeDay(MON, dayEntry(MON, intervals, extra), ctx)
}

/** The figures a vacation interval must share with the partial absence form. */
function figures(d: ReturnType<typeof run>) {
  const { workedHc, workOnlyHc, absenceCreditHc, vacationHc, flexDeltaHc } = d
  const { absenceHc, effectiveTargetHc, overtimeHc, absenceByKind, uncreditedMin } = d
  return {
    workedHc,
    workOnlyHc,
    absenceCreditHc,
    vacationHc,
    flexDeltaHc,
    absenceHc,
    effectiveTargetHc,
    overtimeHc,
    absenceByKind,
    uncreditedMin
  }
}

describe('vacation interval', () => {
  it('counts exactly like a partial vacation of the same hours', () => {
    const asInterval = run([iv('07:45', '12:00'), iv('12:00', '16:15', 'vacation')])
    const asAbsence = run([iv('07:45', '12:00')], { absence: { type: 'vacation', hc: 425 } })
    expect(figures(asInterval)).toEqual(figures(asAbsence))
    expect(asInterval.vacationHc).toBe(425)
    expect(asInterval.workOnlyHc).toBe(425)
    expect(asInterval.flexDeltaHc).toBe(0)
    expect(asInterval.overtimeHc).toBe(0)
  })

  it('is not worked time for the break rule', () => {
    // 6.5 h of work, then vacation right after: the break is still missing and
    // is deducted from the work only (gross stays 390 min).
    const d = run([iv('07:00', '13:30'), iv('13:30', '15:30', 'vacation')])
    expect(d.grossMin).toBe(390)
    expect(d.breakDeductMin).toBe(30)
    expect(d.workedHc).toBe(600)
    expect(d.vacationHc).toBe(200)
  })

  it('is not cut by the frame time and is never uncredited time', () => {
    const d = run([iv('16:00', '20:00', 'vacation')])
    expect(d.vacationHc).toBe(400)
    expect(d.frameCutMin).toBe(0)
    expect(d.uncreditedMin).toBe(0)
    expect(d.workedHc).toBe(0)
  })

  it('never counts vacation twice when both forms are on one day', () => {
    const d = run([iv('07:45', '12:00'), iv('12:00', '14:00', 'vacation')], {
      absence: { type: 'vacation', hc: 225 }
    })
    expect(d.vacationHc).toBe(425)
    expect(d.absenceByKind.vacation).toBe(425)
    expect(d.absenceHc).toBe(425)
    expect(d.absenceCreditHc).toBe(425)
    expect(d.flexDeltaHc).toBe(0)
  })

  it('covers core time like a doctor visit', () => {
    expect(run([iv('07:45', '12:00'), iv('12:00', '16:15', 'vacation')]).coreGaps).toEqual([])
    expect(run([iv('07:45', '12:00'), iv('12:00', '14:30', 'vacation')]).coreGaps).toEqual([
      { start: 14 * 60 + 30, end: 16 * 60 }
    ])
  })
})

describe('sick interval', () => {
  it('counts like a partial sick leave: credited, consumes nothing', () => {
    const asInterval = run([iv('07:45', '12:00'), iv('12:00', '16:15', 'sick')])
    const asAbsence = run([iv('07:45', '12:00')], { absence: { type: 'sick', hc: 425 } })
    expect(figures(asInterval)).toEqual(figures(asAbsence))
    expect(asInterval.absenceByKind.sick).toBe(425)
    expect(asInterval.vacationHc).toBe(0)
    expect(asInterval.flexDeltaHc).toBe(0)
  })
})

describe('vacation account and period figures', () => {
  const data = withDays(testData(TODAY), [
    dayEntry('2026-11-09', [iv('07:45', '12:00'), iv('12:00', '16:15', 'vacation')]),
    dayEntry('2026-11-10', [iv('07:00', '12:00'), iv('12:00', '15:30', 'sick')]),
    dayEntry('2026-11-30', [iv('08:00', '12:00'), iv('12:00', '16:30', 'vacation')])
  ])

  it('takes and plans vacation intervals like partial vacation', () => {
    const s = vacationSummary(data, 2026, TODAY)
    expect(s.takenHc).toBe(425)
    expect(s.plannedHc).toBe(450)
    expect(vacationRemainingAt(data, '2026-11-20', TODAY)).toBe(s.entitlementHc - 425)
  })

  it('counts vacation and sick days and their hours', () => {
    const range = { from: '2026-11-01', to: '2026-11-30' }
    const s = summarizeRange(data, range, TODAY)
    expect(s.vacationDays).toBe(2)
    expect(s.sickDays).toBe(1)
    expect(s.vacationHc).toBe(875)
    expect(s.time.absenceHc).toBe(425 + 350 + 450)
  })
})
