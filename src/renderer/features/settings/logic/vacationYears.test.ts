import { describe, expect, it } from 'vitest'
import { dayEntry, testData, withDays } from '@shared/demo'
import { daysTenths, vacationYears } from './vacationYears'

describe('vacationYears', () => {
  it('lists the current and next year when there is nothing else', () => {
    expect(vacationYears(testData('2026-11-13'), 2026)).toEqual([2026, 2027])
  })

  it('adds years with carry-over, corrections or vacation days', () => {
    let data = testData('2026-11-13')
    data.settings.vacation.carryOverHcByYear = { '2024': 850, '2023': 0 }
    data.adjustments.vacation = [{ id: 'a', date: '2022-05-01', hc: 100, note: '' }]
    data = withDays(data, [
      dayEntry('2025-03-03', [], { absence: { type: 'vacation' } }),
      dayEntry('2021-03-03', [], { absence: { type: 'sick' } })
    ])
    expect(vacationYears(data, 2026)).toEqual([2022, 2024, 2025, 2026, 2027])
  })

  it('names years by the start of their vacation year (start 1 September)', () => {
    let data = testData('2026-11-13')
    data.settings.vacation.yearStart = { month: 9, day: 1 }
    data.adjustments.vacation = [{ id: 'a', date: '2023-08-31', hc: 100, note: '' }]
    data = withDays(data, [dayEntry('2024-02-05', [], { absence: { type: 'vacation' } })])
    // 31 Aug 2023 -> vacation year 2022; 5 Feb 2024 -> vacation year 2023.
    expect(vacationYears(data, 2026)).toEqual([2022, 2023, 2026, 2027])
  })
})

describe('daysTenths', () => {
  it('converts hours to tenths of a day', () => {
    expect(daysTenths(19250, 850)).toBe(226)
    expect(daysTenths(850, 0)).toBeNull()
  })
})
