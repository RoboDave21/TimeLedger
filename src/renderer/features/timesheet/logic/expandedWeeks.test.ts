import { describe, expect, it } from 'vitest'
import { defaultExpandedWeeks, type WeekState } from './expandedWeeks'

const weeks: WeekState[] = [
  { start: '2026-10-01', end: '2026-10-04', workedHc: 3900, fullyBooked: true },
  { start: '2026-10-05', end: '2026-10-11', workedHc: 4000, fullyBooked: false },
  { start: '2026-10-12', end: '2026-10-18', workedHc: 3100, fullyBooked: false },
  { start: '2026-10-19', end: '2026-10-25', workedHc: 0, fullyBooked: false }
]

describe('defaultExpandedWeeks', () => {
  it('opens the week containing today', () => {
    expect(defaultExpandedWeeks(weeks, '2026-10-17')).toEqual(['2026-10-12'])
  })
  it('otherwise opens the earliest week with hours that is not fully booked', () => {
    expect(defaultExpandedWeeks(weeks, '2026-11-13')).toEqual(['2026-10-05'])
  })
  it('opens nothing when every week is booked or empty', () => {
    expect(defaultExpandedWeeks([weeks[0], weeks[3]], '2026-11-13')).toEqual([])
  })
})
