import { describe, expect, it } from 'vitest'
import { dayName, monthTitle, monthWeeksLabel, weekRangeLabel, weekTitle } from './weekLabel'

describe('week labels', () => {
  it('names the week and its working days', () => {
    expect(weekTitle('2026-11-09')).toBe('Week 46')
    expect(weekRangeLabel('2026-10-05')).toBe('5 - 9 Oct')
    expect(weekRangeLabel('2026-09-28')).toBe('28 Sep - 2 Oct')
    expect(weekRangeLabel('2026-10-26', false, true)).toBe('26 Oct - 1 Nov')
    expect(weekRangeLabel('2026-10-05', true)).toBe('5 - 10 Oct')
  })
  it('names the month and its weeks', () => {
    expect(monthTitle(2026, 10)).toBe('October 2026')
    expect(monthWeeksLabel(2026, 10)).toBe('Weeks 40 - 44')
    expect(monthWeeksLabel(2027, 1)).toBe('Weeks 1 - 4')
  })
  it('gives days an accessible name', () => {
    expect(dayName('2026-11-10')).toBe('Tuesday 10 November')
  })
})
