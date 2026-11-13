import { describe, expect, it } from 'vitest'
import {
  bookedIndex,
  customPeriod,
  periodForDay,
  periodForMonth,
  periodForWeek
} from '@shared/booking'
import { dayEntry, iv, testData, testProject, withDays } from '@shared/demo/fixtures'
import { initialPeriod, postingDate, reachesToday, switchPeriodKind } from './periodNav'

const TODAY = '2026-11-13'

describe('initialPeriod', () => {
  const data = testData(TODAY)
  data.projects.projects = [testProject('a')]
  withDays(data, [
    dayEntry('2026-09-10', [iv('07:00', '15:00')], { allocations: [{ projectId: 'a', hc: 100 }] })
  ])
  const index = bookedIndex(data.bookings)
  it('opens the month (or the requested kind) of a requested date', () => {
    expect(initialPeriod({ date: '2026-10-07' }, data, TODAY, index)).toEqual(
      periodForMonth('2026-10-01')
    )
    expect(initialPeriod({ date: '2026-10-07', kind: 'week' }, data, TODAY, index)).toEqual(
      periodForWeek('2026-10-07')
    )
  })
  it('otherwise opens the latest month with unbooked hours', () => {
    expect(initialPeriod({}, data, TODAY, index)).toEqual(periodForMonth('2026-09-01'))
  })
})

describe('switchPeriodKind', () => {
  it('stays near today when the period contains it, else at its start', () => {
    expect(switchPeriodKind(periodForMonth(TODAY), 'week', TODAY)).toEqual(periodForWeek(TODAY))
    expect(switchPeriodKind(periodForMonth('2026-10-01'), 'day', TODAY)).toEqual(
      periodForDay('2026-10-01')
    )
    expect(switchPeriodKind(periodForWeek('2026-10-07'), 'month', TODAY)).toEqual(
      periodForMonth('2026-10-05')
    )
  })
  it('starts a custom range as the current range', () => {
    expect(switchPeriodKind(periodForWeek('2026-10-07'), 'custom', TODAY)).toEqual(
      customPeriod('2026-10-05', '2026-10-11')
    )
  })
})

describe('postingDate and reachesToday', () => {
  it('uses the last day of the period', () => {
    expect(postingDate(periodForMonth('2026-10-01'))).toBe('2026-10-31')
    expect(reachesToday(periodForMonth('2026-10-01'), TODAY)).toBe(false)
    expect(reachesToday(periodForMonth(TODAY), TODAY)).toBe(true)
    expect(reachesToday(periodForDay(TODAY), TODAY)).toBe(true)
  })
})
