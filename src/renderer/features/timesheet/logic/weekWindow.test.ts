import { describe, expect, it } from 'vitest'
import {
  extendAfter,
  extendBefore,
  lastMonday,
  windowAround,
  windowContains,
  windowEnd,
  windowMondays,
  windowShowing
} from './weekWindow'

describe('weekWindow', () => {
  const w = windowAround('2026-11-13') // Friday of the week starting 2026-11-09

  it('starts 8 weeks before the week of the date and ends 2 weeks after', () => {
    expect(w).toEqual({ first: '2026-09-14', count: 11 })
    expect(lastMonday(w)).toBe('2026-11-23')
    expect(windowEnd(w)).toBe('2026-11-29')
    expect(windowMondays(w)).toHaveLength(11)
    expect(windowMondays(w)[8]).toBe('2026-11-09')
  })

  it('grows at both ends', () => {
    expect(extendBefore(w, 2)).toEqual({ first: '2026-08-31', count: 13 })
    expect(extendAfter(w, 3)).toEqual({ first: '2026-09-14', count: 14 })
  })

  it('knows which dates it contains', () => {
    expect(windowContains(w, '2026-09-14')).toBe(true)
    expect(windowContains(w, '2026-09-13')).toBe(false)
    expect(windowContains(w, '2026-11-29')).toBe(true)
    expect(windowContains(w, '2026-11-30')).toBe(false)
  })

  it('keeps, grows or replaces the window to show a date', () => {
    expect(windowShowing(w, '2026-10-01')).toBe(w)
    // last loaded week: one more week below so it can reach the top
    expect(windowShowing(w, '2026-11-25').count).toBe(12)
    // a few weeks earlier: grows upwards with two weeks of margin
    expect(windowShowing(w, '2026-08-31')).toEqual({ first: '2026-08-17', count: 15 })
    // a few weeks later: grows downwards
    expect(windowShowing(w, '2026-12-07')).toEqual({ first: '2026-09-14', count: 15 })
    // far away: a fresh window around the date
    expect(windowShowing(w, '2024-03-06')).toEqual(windowAround('2024-03-06'))
  })
})
