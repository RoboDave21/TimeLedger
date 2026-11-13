import { describe, expect, it } from 'vitest'
import { defaultExpandedWeeks, type WeekState } from './expandedWeeks'

const weeks: WeekState[] = [
  { monday: '2026-09-28', workedHc: 3900, fullyBooked: true },
  { monday: '2026-10-05', workedHc: 4000, fullyBooked: false },
  { monday: '2026-10-12', workedHc: 3100, fullyBooked: false },
  { monday: '2026-10-19', workedHc: 0, fullyBooked: false }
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
