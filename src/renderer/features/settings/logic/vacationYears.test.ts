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
})

describe('daysTenths', () => {
  it('converts hours to tenths of a day', () => {
    expect(daysTenths(19250, 850)).toBe(226)
    expect(daysTenths(850, 0)).toBeNull()
  })
})
