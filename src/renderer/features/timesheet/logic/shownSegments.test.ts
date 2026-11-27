import { describe, expect, it } from 'vitest'
import type { DayComputed } from '@shared/rules'
import { isSegmentShown } from './shownSegments'

/** A month starting on a Sunday: its first segment holds only that Sunday. */
const sunday = { isWeekend: true, hasData: false } as DayComputed

describe('isSegmentShown', () => {
  it('hides a weekend-only segment without data when weekends are hidden', () => {
    expect(isSegmentShown([sunday], { booking: 'none' }, 0, false)).toBe(false)
    expect(isSegmentShown([sunday], { booking: 'none' }, 0, true)).toBe(true)
  })

  it('keeps a weekend-only segment "changed after booking" visible', () => {
    expect(isSegmentShown([sunday], { booking: 'changed' }, 0, false)).toBe(true)
  })

  it('keeps one with data or whole-week hours', () => {
    expect(isSegmentShown([{ ...sunday, hasData: true }], undefined, 0, false)).toBe(true)
    expect(isSegmentShown([sunday], undefined, 1, false)).toBe(true)
  })
})
