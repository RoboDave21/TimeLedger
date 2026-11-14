import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { hasWorkEntries, planAbsenceRange } from './absenceRange'

const TODAY = '2026-11-13'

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
    expect(plan.vacationDeltaHc).toBe(plan.hc)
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
    expect(plan.vacationDeltaHc).toBe(3 * 850 - 850 - 200)
  })

  it('a sick range changes no vacation, except vacation it replaces', () => {
    const data = withDays(testData(TODAY), [
      dayEntry('2026-11-16', [], { absence: { type: 'vacation' } })
    ])
    const plan = planAbsenceRange(data, { from: '2026-11-16', to: '2026-11-17' }, 'sick', TODAY)
    expect(plan.vacationDeltaHc).toBe(-850)
  })

  it('hasWorkEntries: clock times or project hours, nothing else', () => {
    expect(hasWorkEntries(undefined)).toBe(false)
    expect(hasWorkEntries(dayEntry('2026-11-16', [], { note: 'x' }))).toBe(false)
    expect(hasWorkEntries(dayEntry('2026-11-16', [iv('08:00', null)]))).toBe(true)
  })
})
