import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import { hasExtraWeekend, visibleDays } from './visibleDays'

function week(withSaturday: boolean) {
  const data = testData('2026-11-13')
  if (withSaturday) withDays(data, [dayEntry('2026-11-14', [iv('08:00', '10:00')])])
  return computeRange(data, { from: '2026-11-09', to: '2026-11-15' }, '2026-11-13')
}

describe('visibleDays', () => {
  it('shows Monday to Friday by default', () => {
    expect(visibleDays(week(false), false)).toEqual([
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13'
    ])
    expect(hasExtraWeekend(week(false), false)).toBe(false)
  })

  it('shows a weekend day that holds data, and all days with the toggle on', () => {
    expect(visibleDays(week(true), false)).toContain('2026-11-14')
    expect(visibleDays(week(true), false)).not.toContain('2026-11-15')
    expect(hasExtraWeekend(week(true), false)).toBe(true)
    expect(visibleDays(week(false), true)).toHaveLength(7)
    expect(hasExtraWeekend(week(true), true)).toBe(false)
  })
})
