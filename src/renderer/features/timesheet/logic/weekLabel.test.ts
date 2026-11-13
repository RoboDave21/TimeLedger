import { describe, expect, it } from 'vitest'
import { dayName, weekRangeLabel, weekTitle } from './weekLabel'

describe('weekLabel', () => {
  it('names the ISO week', () => {
    expect(weekTitle('2026-11-09')).toBe('Week 46')
    expect(weekTitle('2026-12-28')).toBe('Week 53')
  })

  it('formats the date range compactly', () => {
    expect(weekRangeLabel('2026-11-09')).toBe('9 - 15 Nov 2026')
    expect(weekRangeLabel('2026-11-30')).toBe('30 Nov - 6 Dec 2026')
    expect(weekRangeLabel('2026-12-28')).toBe('28 Dec 2026 - 3 Jan 2027')
  })

  it('names a day for screen readers', () => {
    expect(dayName('2026-11-10')).toBe('Tuesday 10 November')
  })
})
