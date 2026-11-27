import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { hasWorkEntries, planAbsenceRange } from './absenceRange'

const TODAY = '2026-11-13'
/** The whole vacation change of a plan, over all vacation years. */
const delta = (plan: { vacationYears: { deltaHc: number }[] }): number =>
  plan.vacationYears.reduce((sum, y) => sum + y.deltaHc, 0)

describe('planAbsenceRange', () => {
  it('takes working days only: weekends and public holidays are left out', () => {
    // 7-13 Dec 2026: Tue 8th is a public holiday, 12th/13th the weekend.
    const plan = planAbsenceRange(
      testData(TODAY),
      { from: '2026-12-07', to: '2026-12-13' },
      'vacation',
      TODAY
    )
    expect(plan.days).toEqual(['2026-12-07', '2026-12-09', '2026-12-10', '2026-12-11'])
    expect(plan.skipped).toEqual([])
    // Mon, Wed, Thu 8.5 h + Fri 4.5 h
    expect(plan.hc).toBe(3 * 850 + 450)
    expect(delta(plan)).toBe(plan.hc)
  })

  it('skips days with clock times or project hours and names them', () => {
    const data = withDays(testData(TODAY), [
      dayEntry('2026-11-17', [iv('08:00', '12:00')]),
      dayEntry('2026-11-18', [], { allocations: [{ projectId: 'p', hc: 200 }] }),
      dayEntry('2026-11-19', [], { note: 'only a note' })
    ])
    const plan = planAbsenceRange(data, { from: '2026-11-16', to: '2026-11-20' }, 'vacation', TODAY)
    expect(plan.skipped).toEqual(['2026-11-17', '2026-11-18'])
    expect(plan.days).toEqual(['2026-11-16', '2026-11-19', '2026-11-20'])
  })

  it('counts days with another absence as replaced and corrects the vacation change', () => {
    const data = withDays(testData(TODAY), [
      dayEntry('2026-11-16', [], { absence: { type: 'sick' } }),
      dayEntry('2026-11-17', [], { absence: { type: 'vacation' } }),
      dayEntry('2026-11-18', [], { absence: { type: 'vacation', hc: 200 } })
    ])
    const plan = planAbsenceRange(data, { from: '2026-11-16', to: '2026-11-18' }, 'vacation', TODAY)
    expect(plan.replaced).toEqual(['2026-11-16', '2026-11-18'])
    // 3 x 8.5 h new, minus 8.5 h + 2 h that were vacation already.
    expect(delta(plan)).toBe(3 * 850 - 850 - 200)
  })

  it('a sick range changes no vacation, except vacation it replaces', () => {
    const data = withDays(testData(TODAY), [
      dayEntry('2026-11-16', [], { absence: { type: 'vacation' } })
    ])
    const plan = planAbsenceRange(data, { from: '2026-11-16', to: '2026-11-17' }, 'sick', TODAY)
    expect(delta(plan)).toBe(-850)
  })

  it('hasWorkEntries: clock times, taken-over hours or project hours, nothing else', () => {
    expect(hasWorkEntries(undefined)).toBe(false)
    expect(hasWorkEntries(dayEntry('2026-11-16', [], { note: 'x' }))).toBe(false)
    expect(hasWorkEntries(dayEntry('2026-11-16', [iv('08:00', null)]))).toBe(true)
    const taken = dayEntry('2026-11-16', [], { workedOverrideHc: 850 })
    expect(hasWorkEntries(taken, 'vacation')).toBe(true)
    expect(hasWorkEntries(taken, 'training')).toBe(true)
  })

  it('skips a day with worked hours taken over and no clock times (no phantom flextime)', () => {
    const data = withDays(testData(TODAY), [
      dayEntry('2026-11-16', [], { workedOverrideHc: 850, workedOverrideSource: 'legacyExcel' })
    ])
    const plan = planAbsenceRange(data, { from: '2026-11-16', to: '2026-11-17' }, 'vacation', TODAY)
    expect(plan.skipped).toEqual(['2026-11-16'])
    expect(plan.days).toEqual(['2026-11-17'])
  })

  it('counts vacation per vacation year (start 1 September)', () => {
    const data = testData(TODAY)
    data.settings.vacation.yearStart = { month: 9, day: 1 }
    // 28 Dec 2026 - 8 Jan 2027 lies wholly in the vacation year 2026/27.
    const newYear = planAbsenceRange(
      data,
      { from: '2026-12-28', to: '2027-01-08' },
      'vacation',
      TODAY
    )
    expect(newYear.vacationYears).toEqual([{ startYear: 2026, deltaHc: newYear.hc }])
    // 27 Aug - 4 Sep 2026 crosses into the next vacation year: two parts.
    const cross = planAbsenceRange(
      data,
      { from: '2026-08-27', to: '2026-09-04' },
      'vacation',
      TODAY
    )
    // Thu 27, Fri 28, Mon 31 Aug | Tue 1 - Fri 4 Sep.
    expect(cross.vacationYears).toEqual([
      { startYear: 2025, deltaHc: 850 + 450 + 850 },
      { startYear: 2026, deltaHc: 3 * 850 + 450 }
    ])
  })
})
